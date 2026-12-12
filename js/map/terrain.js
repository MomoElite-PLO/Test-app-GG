// Active V3 terrain geometry. Movement, GPS and rendering share these immutable coordinates.
// Projectile wall collision remains separate.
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
  band("canal-ocean-outlet",3120,2328,3832,2408),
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
  crossing("east-avenue-bridge","road",8*C-48,2288,8*C+48,2448),
  crossing("ocean-boulevard-bridge","road",9*C-48,2288,9*C+48,2448),
  crossing("park-footbridge","foot",6*C+72,2*C+181,6*C+310,2*C+225)
]);
export const PROPOSED_CLEAR_CELLS=freeze(["7,3","7,4","7,5","7,6","8,5"]);
// Existing shore art uses x=3832. Deck dimensions match the renderer, including
// the widened marina deck so an actor's collision radius fits on it.
export const OCEAN=band("ocean",3832,0,WORLD_SIZE,WORLD_SIZE);
export const COAST_DECKS=freeze([
  crossing("entertainment-pier","foot",3797,966,3977,1117),
  crossing("pier-03","foot",3797,1023,3944,1057),
  crossing("pier-08","foot",3797,3103,3944,3137),
  crossing("pier-08-platform","foot",3929,3096,3951,3144),
  crossing("marina-main","foot",3797,3050,3978,3110),
  crossing("marina-west","foot",3853,3004,3895,3136),
  crossing("marina-east","foot",3905,3016,3947,3126),
  crossing("commercial-harbor","foot",3797,3350,3968,3470)
]);
const ALL_WATER=[...WATER_REGIONS,OCEAN], ALL_CROSSINGS=[...CROSSINGS,...COAST_DECKS];
export const terrainEnabled=world=>world?.terrainEnabled===true;
export function surfaceAt(x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>WORLD_SIZE||y>WORLD_SIZE)return "outside";
  const inside=(r)=>x>=r.x1&&x<=r.x2&&y>=r.y1&&y<=r.y2;
  if(!ALL_WATER.some(inside))return "land";
  const bridge=ALL_CROSSINGS.find(inside);
  return bridge?bridge.kind==="road"?"roadBridge":"footBridge":"water";
}
// Conservative AABB clearance: split water bands by permitted crossings rather than sampling.
export function blockedRects(mode="foot"){
  let result=[];
  for(const r of ALL_WATER){
    let parts=[r];
    for(const b of ALL_CROSSINGS.filter(b=>b.kind==="road"||mode==="foot")){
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
  if(x-radius<0||y-radius<0||x+radius>WORLD_SIZE||y+radius>WORLD_SIZE||x>WORLD_SIZE-180)return false;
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

// Existing dry road network and all bridge approaches remain accessible.
// Waterfront buildings are real, collidable structures, never water proxies.
export function curateWaterfront(buildings){
  const key=b=>Math.floor(b.x/C)+","+Math.floor(b.y/C);
  const result=buildings.filter(b=>!PROPOSED_CLEAR_CELLS.includes(key(b)));
  const add=(x,y,w,h,color)=>result.push({x,y,w,h,color,neon:"#86d3c8",districtId:"ocean_beach"});
  for(const row of [3,4,5,6]){
    const y=row*C;
    // leave all east/west bridge mouths, canal banks and outlet clear
    add(2968,y+64,46,64,"#d9b58c");
    if(row!==5)add(3228,y+68,44,68,"#82aeb2");
    if(row===3||row===4)add(3228,y+278,44,64,"#d49a9e");
  }
  add(3392,2144,104,100,"#dcbf9d");
  add(3548,2144,110,100,"#85b7bc");
  return result;
}
export const TERRAIN_LANDMARKS=freeze([
 freeze({name:"VICE CANAL DISTRICT",x:3000,y:1810}),
 freeze({name:"VICE CENTRAL PARK",x:2656,y:920}),
 freeze({name:"CANAL CAFÉ",x:3444,y:2258}),
 freeze({name:"OCEAN BOULEVARD BRIDGE",x:3744,y:2368}),
 freeze({name:"SUNSET ENTERTAINMENT PIER",x:3900,y:1050}),
 freeze({name:"ROYAL VICE MARINA",x:3860,y:3080}),
 freeze({name:"VICE COMMERCIAL HARBOR",x:3874,y:3410}),
 freeze({name:"SUNSET LIGHTHOUSE",x:3808,y:3760}),
 freeze({name:"VICE SPORTS COMPLEX",x:2704,y:3536}),
 freeze({name:"SOL MARKET ANNEX",x:624,y:1456}),
 freeze({name:"PLAZA DEL SOL",x:1040,y:1040}),
 freeze({name:"ABANDONED RAIL YARD",x:1040,y:3536}),
 freeze({name:"OCEAN BEACH CLUB",x:3536,y:2704})
]);
