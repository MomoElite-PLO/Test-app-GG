import {environmentColliders} from "../physics/collision.js";
// Original world simulation remains x/y in pixels. Babylon displays x/z in metres-like units.
export const WORLD_SCALE=1/16;
export function worldTo3D(x,y,height=0){return {x:x*WORLD_SCALE,y:height,z:y*WORLD_SCALE};}
export function screenVector(x,y,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);return {x:s*x-c*y,y:-c*x-s*y};}
export const modelYaw=angle=>Math.PI/2-angle;
export function buildingHeight(b,index=0){
 const ratio=.85+((index*37+13)%11)/25;
 const base={downtown:18,ocean_beach:9,little_havana:5.2,docks:6.4,suburbs:3.6}[b.districtId]||5;
 return base*ratio;
}
export function cameraClearDistance(player,yaw,distance,buildings){
 // Conservative footprint check for camera only, never modifies physical collision.
 for(let d=.65;d<distance;d+=.35){
  const x=player.x-Math.cos(yaw)*d/WORLD_SCALE,y=player.y-Math.sin(yaw)*d/WORLD_SCALE;
  if(buildings.some(b=>x>b.x-4&&x<b.x+b.w+4&&y>b.y-4&&y<b.y+b.h+4))return Math.max(.65,d-.45);
 }
 return distance;
}

// Camera-only height volumes; never change movement or projectile geometry.
const propHeight=kind=>({lamp:3.8,"golden-lane-lamp":3.8,"golden-lookout-lamp":3.8,signal:3.1,"palm-trunk":4.8,palm:4.3,bench:.85,planter:.50,bin:.67,cafe:.80,"cafe-chair":.55,menu:.85,hydrant:.65,bollard:.55,"pier-rail":1,"golden-rail-run":1.05,"golden-rail-post":1.05,"golden-passage-cart":.85})[kind]??1.1;
export function cameraVolumes(state,ignore=null,focus=null,reach=300){
 const {world}=state;
 const list=[],near=b=>!focus||!(b.x>focus.x+reach||b.x+b.w<focus.x-reach||b.y>focus.y+reach||b.y+b.h<focus.y-reach);
 world.buildings.forEach((b,i)=>{if(near(b))list.push({...b,minHeight:0,maxHeight:buildingHeight(b,i)+.18});});
 for(const b of environmentColliders(world))if(near(b))list.push({...b,minHeight:b.minHeight??0,maxHeight:b.maxHeight??propHeight(b.kind)});
 for(const v of state.vehicles||[]){
  if(v===ignore)continue;
  const c=Math.abs(Math.cos(v.angle||0)),s=Math.abs(Math.sin(v.angle||0)),w=c*(v.w||52)+s*(v.h||26),h=s*(v.w||52)+c*(v.h||26);
  const b={x:v.x-w/2,y:v.y-h/2,w,h,minHeight:0,maxHeight:v.height||1.55};if(near(b))list.push(b);
 }
 for(const b of world.barrels||[])if(b.alive){const box={x:b.x-5.2,y:b.y-5.2,w:10.4,h:10.4,minHeight:0,maxHeight:.85};if(near(box))list.push(box);}
 return list;
}
// Exact 3-axis segment slab test, inflated by camera near-plane margin.
// Coordinates x/y are simulation pixels; z is renderer height.
export function clipCameraSegment(a,b,volumes,margin=.18){
 let fraction=1;const pad=margin/WORLD_SCALE;
 for(const v of volumes){
  let lo=0,hi=fraction;
  for(const [p,d,min,max] of [[a.x,b.x-a.x,v.x-pad,v.x+v.w+pad],[a.y,b.y-a.y,v.y-pad,v.y+v.h+pad],[a.z,b.z-a.z,(v.minHeight??0)-margin,(v.maxHeight??5)+margin]]){
   if(Math.abs(d)<1e-9){if(p<min||p>max){lo=1;hi=0;break;}}
   else{const u=(min-p)/d,w=(max-p)/d;lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));if(lo>hi)break;}
  }
  if(lo<=hi){
   const length=Math.hypot((b.x-a.x)*WORLD_SCALE,(b.y-a.y)*WORLD_SCALE,b.z-a.z);
   fraction=Math.min(fraction,Math.max(0,lo-.12/Math.max(.01,length)));
  }
 }
 return fraction;
}
export function cameraBoomClearance(focus,yaw,distance,fromHeight,toHeight,volumes,shoulder=0){
 const c=Math.cos(yaw),s=Math.sin(yaw),a={x:focus.x,y:focus.y,z:fromHeight};
 const b={x:focus.x+(-c*distance+s*shoulder)/WORLD_SCALE,y:focus.y+(-s*distance-c*shoulder)/WORLD_SCALE,z:toHeight};
 return distance*clipCameraSegment(a,b,volumes);
}
export function cameraShoulderClearance(focus,yaw,distance,desired,height,volumes){
 const sign=Math.sign(desired);
 for(let size=Math.abs(desired);size>.04;size-=.10){
  if(cameraBoomClearance(focus,yaw,distance,height,height,volumes,sign*size)>=distance-1e-6)return sign*size;
 }
 return 0;
}
// Visual grounding from actual rendered pavement patches. Spatial bins avoid
// scanning every road tile for every actor on each render frame.
const groundProfiles=new WeakMap(),GROUND_CELL=64;
export function setVisualGround(world,patches){
 const grid=new Map();
 for(const p of patches){
  if(![p.x1,p.y1,p.x2,p.y2,p.height].every(Number.isFinite)||p.x1>=p.x2||p.y1>=p.y2||p.height<0||p.height>.25)continue;
  for(let x=Math.floor(p.x1/GROUND_CELL);x<=Math.floor(p.x2/GROUND_CELL);x++)for(let y=Math.floor(p.y1/GROUND_CELL);y<=Math.floor(p.y2/GROUND_CELL);y++){
   const k=x+","+y;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);
  }
 }
 groundProfiles.set(world,grid);
}
export function clearVisualGround(world){groundProfiles.delete(world);}
export function visualGroundHeight(world,x,y){
 const patches=groundProfiles.get(world)?.get(Math.floor(x/GROUND_CELL)+","+Math.floor(y/GROUND_CELL))||[];
 let height=0;
 for(const p of patches)if(x>=p.x1&&x<=p.x2&&y>=p.y1&&y<=p.y2){
  const t=(x-p.x1)/(p.x2-p.x1),h=p.slope===1?.025+(p.height-.025)*t:p.slope===-1?p.height+(.025-p.height)*t:p.height;
  height=Math.max(height,h);
 }
 return height;
}
export function groundActor(rig,world,e,dt){
 const target=visualGroundHeight(world,e.x,e.y);
 const prev=rig.groundHeight;
 rig.groundHeight=prev===undefined||!Number.isFinite(prev)?target:prev+(target-prev)*(1-Math.exp(-Math.max(0,dt)*22));
 rig.root.position.y=rig.groundHeight;
 return rig.groundHeight;
}

// Camera state is visual-only. Shortest-angle smoothing never spins the long way around.
export function angleDelta(target,current){return Math.atan2(Math.sin(target-current),Math.cos(target-current));}
export function followAngle(current,target,dt,rate=7){
 return current+angleDelta(target,current)*(1-Math.exp(-Math.max(0,dt)*rate));
}
export function movementIntent(previous,x,y,yaw){
 if(Math.hypot(x,y)<.10)return {basis:null,x:0,y:0};
 const direction=Math.atan2(y,x);
 // Anchor a held direction to the camera at gesture start. Rebase on a deliberate
 // direction change or release, avoiding circular motion as auto-follow catches up.
 const basis=!previous||Math.abs(angleDelta(direction,previous.direction))>.95?{yaw,direction}:previous;
 return {basis,...screenVector(x,y,basis.yaw)};
}
export function followTarget({auto=true,manual=false,aiming=false,vehicleAngle=null,dx=0,dy=0,target}){
 if(!auto||manual)return target;
 if(Number.isFinite(vehicleAngle))return vehicleAngle;
 if(!aiming&&Math.hypot(dx,dy)>.12)return Math.atan2(dy,dx);
 return target;
}

export function swipeDelta(dx,dy,width,height,sensitivity=1,inverted=false){
 const short=Math.max(180,Math.min(width||390,height||390)),factor=Math.max(.65,Math.min(1.7,390/short))*Math.max(.35,Math.min(2.5,sensitivity));
 return {yaw:-dx*.008*factor,pitch:dy*.004*factor*(inverted?-1:1)};
}
// SMART preserves the camera while a direction is held. It can gently recenter
// once the movement gesture ends, without steering feedback or forced orbit.
export function mobileFollowTarget({mode="smart",manual=false,aiming=false,vehicleAngle=null,moving=false,released=false,lastHeading=null,target}){
 if(mode==="free"||manual||aiming)return target;
 if(Number.isFinite(vehicleAngle))return vehicleAngle;
 if(mode==="smart"&&!moving&&released&&Number.isFinite(lastHeading))return lastHeading;
 return target;
}

// Fixed shoulder boom: elevation rotates the center ray, not the camera position.
export const AIM_PLANE=1.27;
export const AIM_PITCH_MIN=-.78,AIM_PITCH_MAX=.85;
export function lockedCameraPose(x,z,yaw,distance,pitch,shoulder,range=9,eyeHeight=3.08){
 const c=Math.cos(yaw),s=Math.sin(yaw),d=Math.max(.25,distance),r=Math.max(4,range),p=Math.max(AIM_PITCH_MIN,Math.min(AIM_PITCH_MAX,pitch));
 const position={x:x-c*d+s*shoulder,y:eyeHeight,z:z-s*d-c*shoulder};
 const target={x:x+c*r,y:position.y-Math.tan(p)*Math.hypot(d+r,shoulder),z:z+s*r};
 return {position,target,aim:{x:c,y:s},pitch:p};
}
export function lockedShoulder(player,yaw,dist,desired,buildings){
 // Clip shoulder offset as well as the central boom near walls.
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const side=desired<0?-1:1;
 for(let magnitude=Math.abs(desired);magnitude>.05;magnitude-=.15){
  const offset=magnitude*side;
  let clear=true;
  for(let i=1;i<=12;i++){const t=i/12,x=player.x+(-c*dist+s*offset)*t/WORLD_SCALE,y=player.y+(-s*dist-c*offset)*t/WORLD_SCALE;
   if(buildings.some(b=>x>b.x-4&&x<b.x+b.w+4&&y>b.y-4&&y<b.y+b.h+4)){clear=false;break;}}
  if(clear)return offset;
 }
 return 0;
}
export function lockedLookDelta(dx,dy,width,height,sensitivity=1,inverted=false,precision=false){
 const short=Math.max(180,Math.min(width||390,height||390)),factor=Math.max(.65,Math.min(1.7,390/short))*Math.max(.35,Math.min(2.5,sensitivity))*(precision?.62:1);
 return {yaw:-dx*.0058*factor,pitch:dy*.0036*factor*(inverted?-1:1)};
}

export function localStride(dx,dy,yaw){
 const d=Math.hypot(dx,dy);if(d<.001)return {forward:0,side:0};
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {forward:(dx*c+dy*s)/d,side:(dx*s-dy*c)/d};
}
