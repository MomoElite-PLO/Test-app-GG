import { WORLD_SIZE } from "../core/config.js";
import { canTraverse, canTraverseSegment, terrainEnabled, surfaceAt } from "../map/terrain.js";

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
      if(distSq<1e-12){const sides=[[entity.x-b.x,-1,0],[b.x+b.w-entity.x,1,0],[entity.y-b.y,0,-1],[b.y+b.h-entity.y,0,1]].sort((a,b)=>a[0]-b[0]);const [depth,nx,ny]=sides[0];entity.x+=nx*(depth+r+.01);entity.y+=ny*(depth+r+.01);continue;}
      const dist = Math.sqrt(distSq);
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
 return !pointInAnyBuilding(x,y,world.buildings,radius)&&(!terrainEnabled(world)||canTraverse(x,y,{mode,radius}))&&!staticObstacleHit(world,x,y,radius);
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
  for(let i=1;i<=steps;i++){const f=i/steps;if(pointInAnyBuilding(car.x+(p.x-car.x)*f,car.y+(p.y-car.y)*f,world.buildings,radius)||staticObstacleHit(world,car.x+(p.x-car.x)*f,car.y+(p.y-car.y)*f,radius)){blocked=true;break;}}
  if(!blocked&&accept(p))return p;
 }
 return null;
}

// World-space solid proxies. Register only visible, ground-level scenery;
// building rectangles and terrain remain authoritative. Palm r is canopy size,
// not trunk size; a three-pixel proxy corresponds to the visible trunk.
export function sceneryObstacles(world){return Object.values(world.solidScenery||{}).flat();}
export function staticObstacleHit(world,x,y,radius){
 for(const p of world.palms||[])if(surfaceAt(p.x,p.y)==="land"&&p.x<3832-8&&canTraverse(p.x,p.y,{radius:5})&&Math.hypot(x-p.x,y-p.y)<radius+3)return true;
 for(const b of sceneryObstacles(world)){if(b.r!=null){if(Math.hypot(x-b.x,y-b.y)<radius+b.r)return true;}else if(circleBoxHit(x,y,radius,b))return true;}
 return false;
}
export function setSceneryObstacles(world,id,boxes){world.solidScenery??={};if(boxes?.length)world.solidScenery[id]=boxes;else delete world.solidScenery[id];}
export function circleBoxHit(x,y,r,b){const dx=Math.max(b.x-x,0,x-b.x-b.w),dy=Math.max(b.y-y,0,y-b.y-b.h);return Math.hypot(dx,dy)<r;}
export function circleVehicleHit(x,y,r,v){const c=Math.cos(v.angle||0),s=Math.sin(v.angle||0),dx=x-v.x,dy=y-v.y;return Math.hypot(Math.max(0,Math.abs(dx*c+dy*s)-(v.w||52)/2),Math.max(0,Math.abs(-dx*s+dy*c)-(v.h||26)/2))<r;}
export function vehiclesOverlap(a,b,ax=a.x,ay=a.y,angle=a.angle||0){
 const ac=Math.cos(angle),as=Math.sin(angle),bc=Math.cos(b.angle||0),bs=Math.sin(b.angle||0),d=[b.x-ax,b.y-ay],axes=[[ac,as],[-as,ac],[bc,bs],[-bs,bc]];
 return axes.every(([x,y])=>Math.abs(d[0]*x+d[1]*y)<(a.w||52)/2*Math.abs(ac*x+as*y)+(a.h||26)/2*Math.abs(-as*x+ac*y)+(b.w||52)/2*Math.abs(bc*x+bs*y)+(b.h||26)/2*Math.abs(-bs*x+bc*y)+.1);
}
export function footPositionClear(world,x,y,r,vehicles=[]){return isMovementClear(world,x,y,"foot",r)&&!vehicles.some(v=>circleVehicleHit(x,y,r,v));}
export function resolveFootMovement(entity,world,previous,vehicles=[]){
 const r=entity.radius||15,clear=(x,y)=>footPositionClear(world,x,y,r,vehicles),old={x:previous.x,y:previous.y},goal={x:entity.x,y:entity.y};
 const bounds=(x,y)=>x>=r+8&&y>=r+8&&x<=WORLD_SIZE-180&&y<=WORLD_SIZE-r-8;
 const valid=(x,y)=>bounds(x,y)&&clear(x,y);
 if(!valid(old.x,old.y)){
  // Recover to the nearest legal sampled location. Never leave a trapped
  // character inside a footprint because the closest-point normal is zero.
  for(let d=2;d<=384;d+=2)for(let i=0;i<24;i++){const a=i*Math.PI/12,x=old.x+Math.cos(a)*d,y=old.y+Math.sin(a)*d;if(valid(x,y)){entity.x=x;entity.y=y;return;}}
  const pad=world.pads?.find(p=>p.id==="safehouse");if(pad&&valid(pad.x,pad.y)){entity.x=pad.x;entity.y=pad.y;return;}
  entity.x=old.x;entity.y=old.y;return;
 }
 const dx=goal.x-old.x,dy=goal.y-old.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));let x=old.x,y=old.y;
 for(let i=0;i<n;i++){const nx=x+dx/n,ny=y+dy/n;if(valid(nx,ny)&&isTerrainSegmentClear(world,{x,y},{x:nx,y:ny},"foot",r)){x=nx;y=ny;continue;}if(valid(nx,y)&&isTerrainSegmentClear(world,{x,y},{x:nx,y},"foot",r))x=nx;if(valid(x,ny)&&isTerrainSegmentClear(world,{x,y},{x,y:ny},"foot",r))y=ny;}
 entity.x=x;entity.y=y;
}
