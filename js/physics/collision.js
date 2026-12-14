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

export function resolveCircleBuildings(entity, buildings) {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const cx = Math.max(b.x, Math.min(entity.x, b.x + b.w));
    const cy = Math.max(b.y, Math.min(entity.y, b.y + b.h));
    const dx = entity.x - cx;
    const dy = entity.y - cy;
    const distSq = dx * dx + dy * dy;
    const r = entity.radius;
    if (distSq < r * r) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = r - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
    }
  }
  // Keep inside city + shoreline bounds
  entity.x = Math.max(entity.radius + 8, Math.min(WORLD_SIZE - 180, entity.x));
  entity.y = Math.max(entity.radius + 8, Math.min(WORLD_SIZE - entity.radius - 8, entity.y));
}

// Movement-only helpers; projectile and existing building queries stay unchanged.
export function isMovementClear(world,x,y,mode="foot",radius=mode==="vehicle"?18:15){
 return !pointInAnyBuilding(x,y,world.buildings,radius)&&(!terrainEnabled(world)||canTraverse(x,y,{mode,radius}));
}
export function isTerrainSegmentClear(world,a,b,mode="foot",radius=mode==="vehicle"?18:15){
 return !terrainEnabled(world)||canTraverseSegment(a,b,{mode,radius});
}
// Preserve baseline circle/building resolution; reject any resulting water crossing,
// trying each axis so actors can slide along banks.
export function resolveFootTerrain(entity,world,previous){
 if(!terrainEnabled(world))return;
 const radius=entity.radius;
 const valid=p=>canTraverse(p.x,p.y,{radius});
 const old=previous, desired={x:entity.x,y:entity.y};
 if(valid(old)&&canTraverseSegment(old,desired,{radius}))return;
 if(valid(old)){
   const candidates=[{x:desired.x,y:old.y},{x:old.x,y:desired.y}].sort((a,b)=>Math.hypot(b.x-old.x,b.y-old.y)-Math.hypot(a.x-old.x,a.y-old.y));
   for(const p of candidates)if(isMovementClear(world,p.x,p.y,"foot",radius)&&canTraverseSegment(old,p,{radius})){entity.x=p.x;entity.y=p.y;return;}
   entity.x=old.x;entity.y=old.y;return;
 }
 // Defensive recovery for old/externally moved entities; regular movement never uses this path.
 const p=findDryPosition(world,old.x,old.y,radius);
 if(p){entity.x=p.x;entity.y=p.y;}
}
export function findDryPosition(world,x,y,radius=15){
 if(isMovementClear(world,x,y,"foot",radius))return {x,y};
 for(let d=8;d<=384;d+=8)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,p={x:x+Math.cos(a)*d,y:y+Math.sin(a)*d};
  if(p.x>=radius+8&&p.y>=radius+8&&p.y<=WORLD_SIZE-radius-8&&p.x<=WORLD_SIZE-180&&isMovementClear(world,p.x,p.y,"foot",radius))return p;
 }
 const pad=world.pads?.find(p=>p.id==="safehouse");
 return pad&&isMovementClear(world,pad.x,pad.y,"foot",radius)?{x:pad.x,y:pad.y}:null;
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
