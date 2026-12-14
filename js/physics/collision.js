import { WORLD_SIZE } from "../core/config.js";
import { canTraverse, canTraverseSegment, terrainEnabled } from "../map/terrain.js";

export function pointInAnyBuilding(x, y, buildings, padding = 0) {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (
      x >= b.x - padding &&
      x <= b.x + b.w + padding &&
      y >= b.y - padding &&
      y <= b.y + b.h + padding
    ) {
      return true;
    }
  }
  return false;
}

// Movement-only scenery registry; no canonical buildings or save changes.
const environmentGroups=new WeakMap(), ENV_CELL=96, ENV_SCALE=1/16;
const environmentVersions=new WeakMap();
export const environmentRevision=world=>environmentVersions.get(world)||0;
function bumpEnvironment(world){environmentVersions.set(world,environmentRevision(world)+1);}
export function environmentBox(x,y,w,h,kind="prop"){return {x:x-w/2,y:y-h/2,w,h,kind};}
export function setEnvironmentColliders(world,key,boxes){
 let e=environmentGroups.get(world);
 if(!e){if(!boxes.length)return;e={groups:new Map(),grid:null};environmentGroups.set(world,e);}
 if(boxes.length)e.groups.set(key,boxes.filter(b=>[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0&&b.w<=4160&&b.h<=4160&&b.x<WORLD_SIZE&&b.y<WORLD_SIZE&&b.x+b.w>0&&b.y+b.h>0));
 else e.groups.delete(key);
 e.grid=null;bumpEnvironment(world);
}
export function clearEnvironmentColliders(world){if(environmentGroups.delete(world))bumpEnvironment(world);}
export function environmentColliders(world){return [...(environmentGroups.get(world)?.groups.values()||[])].flat();}
function environmentNear(world,x1,y1,x2,y2){
 const e=environmentGroups.get(world),found=new Set();
 if(e){
  if(!e.grid){e.grid=new Map();for(const b of environmentColliders(world))for(let x=Math.floor(b.x/ENV_CELL);x<=Math.floor((b.x+b.w)/ENV_CELL);x++)for(let y=Math.floor(b.y/ENV_CELL);y<=Math.floor((b.y+b.h)/ENV_CELL);y++){const k=x+","+y;if(!e.grid.has(k))e.grid.set(k,[]);e.grid.get(k).push(b);}}
  for(let x=Math.floor(x1/ENV_CELL);x<=Math.floor(x2/ENV_CELL);x++)for(let y=Math.floor(y1/ENV_CELL);y<=Math.floor(y2/ENV_CELL);y++)for(const b of e.grid.get(x+","+y)||[])found.add(b);
 }
 // Barrels are live only until existing combat logic destroys them.
 for(const b of world.barrels||[])if(b.alive&&b.x+5.2>=x1&&b.x-5.2<=x2&&b.y+5.2>=y1&&b.y-5.2<=y2)found.add(environmentBox(b.x,b.y,10.4,10.4,"barrel"));
 return [...found];
}
export function isEnvironmentClear(world,x,y,radius=15){
 if(![x,y,radius].every(Number.isFinite))return false;
 return !pointInAnyBuilding(x,y,environmentNear(world,x-radius,y-radius,x+radius,y+radius),Math.max(0,radius-.0001));
}
export function isEnvironmentSegmentClear(world,a,b,radius=15){
 if(![a.x,a.y,b.x,b.y,radius].every(Number.isFinite))return false;
 const r=Math.max(0,radius-.0001);
 for(const q of environmentNear(world,Math.min(a.x,b.x)-r,Math.min(a.y,b.y)-r,Math.max(a.x,b.x)+r,Math.max(a.y,b.y)+r)){
  let lo=0,hi=1;
  for(const [p,d,min,max] of [[a.x,b.x-a.x,q.x-r,q.x+q.w+r],[a.y,b.y-a.y,q.y-r,q.y+q.h+r]]){
   if(Math.abs(d)<1e-9){if(p<min||p>max){lo=1;hi=0;break;}}
   else{const t1=(min-p)/d,t2=(max-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)break;}
  }
  if(lo<=hi)return false;
 }
 return true;
}
// Ground-level world-space mesh bounds, after scale/yaw/offset. Exclude
// thin paving and overhead-only geometry. A display car uses a body union.
export function groundedMeshColliders(meshes,kind,{union=false,maxSpan=260}={}){
 const out=[];
 for(const m of meshes){
  if(!(m.getTotalVertices?.()>0))continue;
  m.computeWorldMatrix?.(true);
  const box=m.getBoundingInfo?.()?.boundingBox,a=box?.minimumWorld,b=box?.maximumWorld;
  if(!a||!b||![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite)||a.y>.85||b.y<.18||b.y-a.y<.12)continue;
  const x=a.x/ENV_SCALE,y=a.z/ENV_SCALE,w=(b.x-a.x)/ENV_SCALE,h=(b.z-a.z)/ENV_SCALE;
  if(w>=.35&&h>=.35&&w<=maxSpan&&h<=maxSpan)out.push({x,y,w,h,kind,minHeight:a.y,maxHeight:b.y});
 }
 if(!out.length||!union)return out;
 const x=Math.min(...out.map(b=>b.x)),y=Math.min(...out.map(b=>b.y)),w=Math.max(...out.map(b=>b.x+b.w))-x,h=Math.max(...out.map(b=>b.y+b.h))-y;
 return w<=maxSpan&&h<=maxSpan?[{x,y,w,h,kind,minHeight:Math.min(...out.map(b=>b.minHeight)),maxHeight:Math.max(...out.map(b=>b.maxHeight))}]:out;
}
export function canActivateEnvironment(state,boxes){
 return !(state.vehicles||[]).some(v=>pointInAnyBuilding(v.x,v.y,boxes,Math.hypot(v.w||52,v.h||26)/2));
}

const CONTACT_EPSILON = 0.0001;
function circleOverlapsBuilding(x,y,r,b) {
  const dx=x-Math.max(b.x,Math.min(x,b.x+b.w));
  const dy=y-Math.max(b.y,Math.min(y,b.y+b.h));
  return dx*dx+dy*dy < (Math.max(0,r-CONTACT_EPSILON))**2;
}
function footWithinBounds(x,y,r) {
  return x>=r+8 && x<=WORLD_SIZE-180 && y>=r+8 && y<=WORLD_SIZE-r-8;
}
function footPoseClear(world,x,y,r) {
  return footWithinBounds(x,y,r) &&
    !world.buildings.some(b=>circleOverlapsBuilding(x,y,r,b)) && isEnvironmentClear(world,x,y,r) &&
    (!terrainEnabled(world)||canTraverse(x,y,{radius:r}));
}

// Correct both edge contacts and centers embedded in a rectangle. An inside
// center has no closest-point normal, so choose the nearest usable exit face.
export function resolveCircleBuildings(entity, buildings) {
  const r=entity.radius;
  const clamp=()=>{
    entity.x=Math.max(r+8,Math.min(WORLD_SIZE-180,entity.x));
    entity.y=Math.max(r+8,Math.min(WORLD_SIZE-r-8,entity.y));
  };
  clamp();
  for(let pass=0;pass<8;pass++){
    let corrected=false;
    for(const b of buildings){
      if(!circleOverlapsBuilding(entity.x,entity.y,r,b))continue;
      const cx=Math.max(b.x,Math.min(entity.x,b.x+b.w));
      const cy=Math.max(b.y,Math.min(entity.y,b.y+b.h));
      const dx=entity.x-cx,dy=entity.y-cy,dist=Math.hypot(dx,dy);
      if(dist>0){
        const push=r-dist+CONTACT_EPSILON;
        entity.x+=dx/dist*push;entity.y+=dy/dist*push;
      }else{
        const d=r+CONTACT_EPSILON;
        const exits=[
          {x:b.x-d,y:entity.y},{x:b.x+b.w+d,y:entity.y},
          {x:entity.x,y:b.y-d},{x:entity.x,y:b.y+b.h+d}
        ].filter(p=>footWithinBounds(p.x,p.y,r)).sort((a,z)=>
          Math.hypot(a.x-entity.x,a.y-entity.y)-Math.hypot(z.x-entity.x,z.y-entity.y));
        const exit=exits.find(p=>!buildings.some(other=>circleOverlapsBuilding(p.x,p.y,r,other)))||exits[0];
        if(exit){entity.x=exit.x;entity.y=exit.y;}
      }
      clamp();corrected=true;
    }
    if(!corrected)break;
  }
}

// Movement-only helpers; projectile and existing building queries stay unchanged.
export function isMovementClear(world,x,y,mode="foot",radius=mode==="vehicle"?18:15){
 return !pointInAnyBuilding(x,y,world.buildings,radius)&&isEnvironmentClear(world,x,y,radius)&&(!terrainEnabled(world)||canTraverse(x,y,{mode,radius}));
}
// Exact swept point against inflated building rectangles, then terrain and
// registered solid scenery. Used by path planning, not projectile collision.
export function isNavigationSegmentClear(world,a,b,mode="foot",radius=mode==="vehicle"?18:15){
 if(!isMovementClear(world,a.x,a.y,mode,radius)||!isMovementClear(world,b.x,b.y,mode,radius)||
    !isTerrainSegmentClear(world,a,b,mode,radius)||!isEnvironmentSegmentClear(world,a,b,radius))return false;
 for(const q of world.buildings){
  let lo=0,hi=1;
  for(const [p,d,min,max] of [[a.x,b.x-a.x,q.x-radius,q.x+q.w+radius],[a.y,b.y-a.y,q.y-radius,q.y+q.h+radius]]){
   if(Math.abs(d)<1e-9){if(p<min||p>max){lo=1;hi=0;break;}}
   else{const u=(min-p)/d,v=(max-p)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)break;}
  }
  if(lo<=hi)return false;
 }
 return true;
}
export function isTerrainSegmentClear(world,a,b,mode="foot",radius=mode==="vehicle"?18:15){
 return !terrainEnabled(world)||canTraverseSegment(a,b,{mode,radius});
}
// Both the player and NPCs call this after building resolution. Never restore
// a previous pose that was inside a building or in water. Allow tangent wall
// sliding with circle geometry; keep the existing conservative terrain sweep.
export function resolveFootTerrain(entity,world,previous){
 const radius=entity.radius;
 const valid=p=>footPoseClear(world,p.x,p.y,radius);
 const segment=(a,b)=>isTerrainSegmentClear(world,a,b,"foot",radius)&&isEnvironmentSegmentClear(world,a,b,radius);
 const old=previous,desired={x:entity.x,y:entity.y};
 if(valid(old)){
   if(valid(desired)&&segment(old,desired))return;
   const candidates=[{x:desired.x,y:old.y},{x:old.x,y:desired.y}].sort((a,b)=>Math.hypot(b.x-old.x,b.y-old.y)-Math.hypot(a.x-old.x,a.y-old.y));
   for(const p of candidates)if(Math.hypot(p.x-old.x,p.y-old.y)>1e-6&&valid(p)&&segment(old,p)){entity.x=p.x;entity.y=p.y;return;}
   // Preserve terrain rollback; only advance partially for a scenery obstruction.
   if(isEnvironmentSegmentClear(world,old,desired,radius)){entity.x=old.x;entity.y=old.y;return;}
   let lo=0,hi=1;for(let n=0;n<12;n++){const t=(lo+hi)/2,p={x:old.x+(desired.x-old.x)*t,y:old.y+(desired.y-old.y)*t};if(valid(p)&&segment(old,p))lo=t;else hi=t;}
   entity.x=old.x+(desired.x-old.x)*lo;entity.y=old.y+(desired.y-old.y)*lo;return;
 }
 // Existing invalid poses can be recovered locally, including when the nearest
 // wall exit points into water or another obstacle.
 if(valid(desired))return;
 const p=findDryPosition(world,old.x,old.y,radius);
 if(p){entity.x=p.x;entity.y=p.y;}
}
export function findDryPosition(world,x,y,radius=15){
 if(footWithinBounds(x,y,radius)&&isMovementClear(world,x,y,"foot",radius))return {x,y};
 for(let d=8;d<=384;d+=8)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,p={x:x+Math.cos(a)*d,y:y+Math.sin(a)*d};
  if(p.x>=radius+8&&p.y>=radius+8&&p.y<=WORLD_SIZE-radius-8&&p.x<=WORLD_SIZE-180&&isMovementClear(world,p.x,p.y,"foot",radius))return p;
 }
 const pad=world.pads?.find(p=>p.id==="safehouse");
 return pad&&footWithinBounds(pad.x,pad.y,radius)&&isMovementClear(world,pad.x,pad.y,"foot",radius)?{x:pad.x,y:pad.y}:null;
}
export function findVehicleExit(world,car,radius=15,accept=()=>true){
 for(const d of [34,42,50,62])for(const offset of [Math.PI/2,-Math.PI/2,0,Math.PI,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4]){
  const a=car.angle+offset,p={x:car.x+Math.cos(a)*d,y:car.y+Math.sin(a)*d};
  if(p.x<radius+8||p.y<radius+8||p.y>WORLD_SIZE-radius-8||p.x>WORLD_SIZE-180)continue;
  if(!isMovementClear(world,p.x,p.y,"foot",radius)||!isTerrainSegmentClear(world,car,p,"foot",radius)||!isEnvironmentSegmentClear(world,car,p,radius))continue;
  // Do not exit through a solid wall. Sample the short exit path conservatively.
  const steps=Math.ceil(d/4);let blocked=false;
  for(let i=1;i<=steps;i++){const f=i/steps;if(pointInAnyBuilding(car.x+(p.x-car.x)*f,car.y+(p.y-car.y)*f,world.buildings,radius)){blocked=true;break;}}
  if(!blocked&&accept(p))return p;
 }
 return null;
}
