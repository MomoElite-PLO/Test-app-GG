// Original world simulation remains x/y in pixels. Babylon displays x/z in metres-like units.
import {surfaceAt} from "../map/terrain.js";
import {sceneryObstacles} from "../physics/collision.js";
export const WORLD_SCALE=1/16;
export function worldTo3D(x,y,height=0){return {x:x*WORLD_SCALE,y:height,z:y*WORLD_SCALE};}
export function screenVector(x,y,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);return {x:s*x-c*y,y:-c*x-s*y};}
export const modelYaw=angle=>Math.PI/2-angle;
export function buildingHeight(b,index=0){
 const ratio=.85+((index*37+13)%11)/25;
 const base={downtown:18,ocean_beach:9,little_havana:5.2,docks:6.4,suburbs:3.6}[b.districtId]||5;
 return base*ratio;
}
// Swept camera capsule, using a padded segment/AABB intersection rather
// than discrete samples that can skip thin poles and facade projections.
export function cameraObstacles(world,player){
 const near=b=>Math.hypot(b.x+b.w/2-player.x,b.y+b.h/2-player.y)<260+Math.hypot(b.w,b.h)/2;
 const box=b=>b.r!=null?{x:b.x-b.r,y:b.y-b.r,w:b.r*2,h:b.r*2}:b;
 return [...(world.buildings||[]),...sceneryObstacles(world).filter(b=>b.camera!==false).map(box),...(world.palms||[]).filter(p=>surfaceAt(p.x,p.y)==="land"&&p.x<3824).map(p=>box({...p,r:3}))].filter(near);
}
export function cameraSegmentFraction(x,y,dx,dy,buildings,pad=7){
 let fraction=1;
 for(const b of buildings){let lo=0,hi=1;for(const [p,d,min,max] of [[x,dx,b.x-pad,b.x+b.w+pad],[y,dy,b.y-pad,b.y+b.h+pad]]){if(Math.abs(d)<1e-9){if(p<min||p>max){lo=1;hi=0;break;}}else{const a=(min-p)/d,z=(max-p)/d;lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));if(lo>hi)break;}}if(lo<=hi&&hi>=0)fraction=Math.min(fraction,Math.max(0,lo));}
 return fraction;
}
export function cameraClearDistance(player,yaw,distance,buildings){
 const dx=-Math.cos(yaw)*distance/WORLD_SCALE,dy=-Math.sin(yaw)*distance/WORLD_SCALE,f=cameraSegmentFraction(player.x,player.y,dx,dy,buildings);
 return f===1?distance:Math.max(.30,f*distance-.22);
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
 const c=Math.cos(yaw),s=Math.sin(yaw),d=Math.max(.30,distance),r=Math.max(4,range),p=Math.max(AIM_PITCH_MIN,Math.min(AIM_PITCH_MAX,pitch));
 const position={x:x-c*d+s*shoulder,y:eyeHeight,z:z-s*d-c*shoulder};
 const target={x:x+c*r,y:position.y-Math.tan(p)*Math.hypot(d+r,shoulder),z:z+s*r};
 return {position,target,aim:{x:c,y:s},pitch:p};
}
export function lockedShoulder(player,yaw,dist,desired,buildings){
 const c=Math.cos(yaw),s=Math.sin(yaw),side=desired<0?-1:1;
 for(let magnitude=Math.abs(desired);magnitude>.05;magnitude-=.10){const offset=magnitude*side;
 if(cameraSegmentFraction(player.x,player.y,(-c*dist+s*offset)/WORLD_SCALE,(-s*dist-c*offset)/WORLD_SCALE,buildings)===1)return offset;}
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
