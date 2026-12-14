// Shared fictional game-space geometry. x/y are horizontal world pixels,
// z is height in the same units. All legacy planar projectiles remain valid.
import {vehicleHeight} from "../vehicles/vehicleCatalog.js";
import {buildingHeight,WORLD_SCALE} from "../render3d/coordinates.js";
const unit=1/WORLD_SCALE,EPS=1e-7;
export const HEIGHTS={enemy:2.45*unit,vehicle:1.42*unit,barrel:.85*unit};
export const unitVector=(x,y,z)=>{const n=Math.hypot(x,y,z)||1;return {x:x/n,y:y/n,z:z/n};};
export function rayBox(o,d,lo,hi,max){
 let enter=0,exit=max;
 for(const axis of ["x","y","z"]){
  if(Math.abs(d[axis])<EPS){if(o[axis]<lo[axis]||o[axis]>hi[axis])return Infinity;continue;}
  const a=(lo[axis]-o[axis])/d[axis],b=(hi[axis]-o[axis])/d[axis];
  enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));if(enter>exit)return Infinity;
 }
 return enter;
}
// Nearest swept hit, including ground, actual building height and simple actor volumes.
// skip stores object references; walls/ground always block.
export function traceSpatial(state,o,d,max,{skip=null,solidsOnly=false}={}){
 let distance=Math.max(0,max),kind=null,hit=null;
 function accept(t,k,obj){if(Number.isFinite(t)&&t>=0&&t<distance){distance=t;kind=k;hit=obj;}}
 if(d.z< -EPS)accept(Math.max(0,-o.z/d.z),"ground",null);
 const box=(x,y,w,h,height,k,obj)=>accept(rayBox(o,d,{x,y,z:0},{x:x+w,y:y+h,z:height},distance),k,obj);
 for(const [i,b] of state.world.buildings.entries())box(b.x,b.y,b.w,b.h,(buildingHeight(b,i)+.18)*unit,"wall",b);
 if(!solidsOnly){
  const check=(obj,r,height,k)=>{if(!skip?.has(obj))box(obj.x-r,obj.y-r,r*2,r*2,height,k,obj);};
  for(const e of state.enemies||[])if(e.alive)check(e,(e.radius||15)+3,HEIGHTS.enemy,"enemy");
  for(const v of state.vehicles||[])if(!v.wrecked&&!skip?.has(v)){
   if(!v.modelId){check(v,28,HEIGHTS.vehicle,"vehicle");continue;}
   const c=Math.cos(v.angle||0),s=Math.sin(v.angle||0),ox=o.x-v.x,oy=o.y-v.y;
   const origin={x:c*ox+s*oy,y:-s*ox+c*oy,z:o.z},direction={x:c*d.x+s*d.y,y:-s*d.x+c*d.y,z:d.z};
   accept(rayBox(origin,direction,{x:-v.w/2-2,y:-v.h/2-2,z:0},{x:v.w/2+2,y:v.h/2+2,z:vehicleHeight(v)*unit},distance),"vehicle",v);
  }
  for(const b of state.world.barrels||[])if(b.alive)check(b,(b.r||7)+3,HEIGHTS.barrel,"barrel");
 }
 return {x:o.x+d.x*distance,y:o.y+d.y*distance,z:o.z+d.z*distance,distance,kind,hit};
}
export function shotFromPose(state,pose,yaw,range=1600){
 const p=state.player,c=Math.cos(yaw),s=Math.sin(yaw);
 const convert=v=>({x:v.x*unit,y:v.z*unit,z:v.y*unit});
 const camera=convert(pose.position),target=convert(pose.target),ray=unitVector(target.x-camera.x,target.y-camera.y,target.z-camera.z);
 // Muzzle close to the model's held item, not the old circular sprite edge.
 const origin={x:p.x+(c*.60+s*.30)*unit,y:p.y+(s*.60-c*.30)*unit,z:(1.32+(Number.isFinite(pose.groundHeight)?pose.groundHeight:0))*unit};
 const cross=traceSpatial(state,camera,ray,Math.max(64,range)+Math.hypot(camera.x-p.x,camera.y-p.y));
 let direction=unitVector(cross.x-origin.x,cross.y-origin.y,cross.z-origin.z);
 // When the camera is against a nearby wall, don't shoot backwards.
 if(direction.x*c+direction.y*s<.02)direction=unitVector(c*Math.max(.02,Math.hypot(ray.x,ray.y)),s*Math.max(.02,Math.hypot(ray.x,ray.y)),ray.z);
 return {origin,direction,cross};
}
export function spreadDirection(d,yawOffset,pitchOffset=0){
 const yaw=Math.atan2(d.y,d.x)+yawOffset,elevation=Math.atan2(d.z,Math.hypot(d.x,d.y))+pitchOffset;
 return {x:Math.cos(yaw)*Math.cos(elevation),y:Math.sin(yaw)*Math.cos(elevation),z:Math.sin(elevation)};
}
export function projectileStep(state,b,dt,{skip=null,solidsOnly=false}={}){
 const speed=Math.hypot(b.vx,b.vy,b.vz),d=unitVector(b.vx,b.vy,b.vz),remaining=Math.max(0,(b.range??Infinity)-(b.traveled||0));
 return traceSpatial(state,b,d,Math.min(speed*dt,remaining),{skip,solidsOnly});
}
export function verticalGap(z,height){return Math.max(0,-z,z-height);}
