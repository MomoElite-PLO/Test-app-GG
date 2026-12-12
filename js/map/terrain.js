// Proposed V3 wet geography. Pure map-owned geometry, intentionally not activated.
// The same source can drive movement, GPS, NPC spawns and rendering after integration review.
import { CELL_SIZE, WORLD_SIZE } from "../core/config.js";
const freeze=o=>Object.freeze(o);
const C=CELL_SIZE;
const band=(id,x1,y1,x2,y2)=>freeze({id,x1,y1,x2,y2});
export const WATER_REGIONS=freeze([
  // Connected stepped canal. Horizontal road bridges are cut out by crossing rectangles.
  band("canal-north",3056,3*C+64,3184,4*C+132),
  band("canal-bend",3080,4*C+80,3208,5*C+154),
  band("canal-central",3056,5*C+102,3184,6*C+154),
  band("canal-south",3028,6*C+102,3156,7*C-64),
  // Lake is an overlapping rectangular approximation of an irregular basin in the existing park.
  band("park-lake-core",6*C+112,2*C+152,6*C+278,2*C+254),
  band("park-lake-west",6*C+86,2*C+178,6*C+130,2*C+230),
  band("park-lake-east",6*C+260,2*C+173,6*C+299,2*C+235)
]);
const crossing=(id,kind,x1,y1,x2,y2)=>freeze({...band(id,x1,y1,x2,y2),kind});
export const CROSSINGS=freeze([
  crossing("north-concrete","road",3018,4*C-48,3234,4*C+48),
  crossing("central-steel","road",3018,5*C-48,3234,5*C+48),
  crossing("south-causeway","road",2990,6*C-48,3234,6*C+48),
  crossing("market-footbridge","foot",3020,4*C+188,3250,4*C+232),
  crossing("park-footbridge","foot",6*C+72,2*C+181,6*C+310,2*C+225)
]);
export const PROPOSED_CLEAR_CELLS=freeze(["7,3","7,4","7,5","7,6"]);
export function surfaceAt(x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>WORLD_SIZE||y>WORLD_SIZE)return "outside";
  const inside=(r)=>x>=r.x1&&x<=r.x2&&y>=r.y1&&y<=r.y2;
  if(!WATER_REGIONS.some(inside))return "land";
  const bridge=CROSSINGS.find(inside);
  return bridge?bridge.kind==="road"?"roadBridge":"footBridge":"water";
}
// Conservative AABB clearance: split water bands by permitted crossings rather than sampling.
export function blockedRects(mode="foot"){
  let result=[];
  for(const r of WATER_REGIONS){
    let parts=[r];
    for(const b of CROSSINGS.filter(b=>b.kind==="road"||mode==="foot")){
      parts=parts.flatMap(p=>{
        const x1=Math.max(p.x1,b.x1),y1=Math.max(p.y1,b.y1),x2=Math.min(p.x2,b.x2),y2=Math.min(p.y2,b.y2);
        if(x1>=x2||y1>=y2)return [p];
        return [band(p.id,p.x1,p.y1,x1,p.y2),band(p.id,x2,p.y1,p.x2,p.y2),band(p.id,x1,p.y1,x2,y1),band(p.id,x1,y2,x2,p.y2)].filter(q=>q.x2>q.x1&&q.y2>q.y1);
      });
    }
    result.push(...parts);
  }
  return result;
}
const FOOT=blockedRects("foot"),VEHICLE=blockedRects("vehicle");
export function canTraverse(x,y,{mode="foot",radius=mode==="vehicle"?18:15}={}){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(radius)||radius<0||!["foot","vehicle"].includes(mode))return false;
  if(x-radius<0||y-radius<0||x+radius>WORLD_SIZE||y+radius>WORLD_SIZE)return false;
  return !(mode==="foot"?FOOT:VEHICLE).some(r=>x+radius>r.x1&&x-radius<r.x2&&y+radius>r.y1&&y-radius<r.y2);
}
export function canTraverseSegment(a,b,options={}){
  const {mode="foot",radius=mode==="vehicle"?18:15}=options;
  if(!canTraverse(a.x,a.y,{mode,radius})||!canTraverse(b.x,b.y,{mode,radius}))return false;
  // Swept point against rectangles inflated by actor radius.
  for(const r of mode==="foot"?FOOT:VEHICLE){
    let lo=0,hi=1;
    for(const [p,d,min,max] of [[a.x,b.x-a.x,r.x1-radius,r.x2+radius],[a.y,b.y-a.y,r.y1-radius,r.y2+radius]]){
      if(d===0){if(p<=min||p>=max){lo=1;hi=0;break;}}
      else{const u=(min-p)/d,v=(max-p)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>=hi)break;}
    }
    if(lo<hi)return false;
  }
  return true;
}
