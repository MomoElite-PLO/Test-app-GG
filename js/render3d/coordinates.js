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
