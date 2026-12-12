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
