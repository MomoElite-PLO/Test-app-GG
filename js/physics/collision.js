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
    !world.buildings.some(b=>circleOverlapsBuilding(x,y,r,b)) &&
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
 return !pointInAnyBuilding(x,y,world.buildings,radius)&&(!terrainEnabled(world)||canTraverse(x,y,{mode,radius}));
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
 const segment=(a,b)=>isTerrainSegmentClear(world,a,b,"foot",radius);
 const old=previous,desired={x:entity.x,y:entity.y};
 if(valid(old)){
   if(valid(desired)&&segment(old,desired))return;
   const candidates=[{x:desired.x,y:old.y},{x:old.x,y:desired.y}].sort((a,b)=>Math.hypot(b.x-old.x,b.y-old.y)-Math.hypot(a.x-old.x,a.y-old.y));
   for(const p of candidates)if(valid(p)&&segment(old,p)){entity.x=p.x;entity.y=p.y;return;}
   entity.x=old.x;entity.y=old.y;return;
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
  if(!isMovementClear(world,p.x,p.y,"foot",radius)||!isTerrainSegmentClear(world,car,p,"foot",radius))continue;
  // Do not exit through a solid wall. Sample the short exit path conservatively.
  const steps=Math.ceil(d/4);let blocked=false;
  for(let i=1;i<=steps;i++){const f=i/steps;if(pointInAnyBuilding(car.x+(p.x-car.x)*f,car.y+(p.y-car.y)*f,world.buildings,radius)){blocked=true;break;}}
  if(!blocked&&accept(p))return p;
 }
 return null;
}
