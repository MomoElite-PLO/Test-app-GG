// Geometry operates solely in fictional game-world Canvas pixels.
export function wallDistance(x,y,dx,dy,max,buildings){
  let best=max;
  for(const b of buildings){
    let near=0,far=best;
    for(const [o,d,lo,hi] of [[x,dx,b.x,b.x+b.w],[y,dy,b.y,b.y+b.h]]){
      if(Math.abs(d)<1e-9){if(o<lo||o>hi){near=Infinity;break;}}
      else{const a=(lo-o)/d,z=(hi-o)/d;near=Math.max(near,Math.min(a,z));far=Math.min(far,Math.max(a,z));}
    }
    if(near<=far)best=near;
  }
  return best;
}
export function circleDistance(x,y,dx,dy,target,radius){
  const ox=target.x-x,oy=target.y-y,projection=ox*dx+oy*dy;
  const lateral=Math.max(0,ox*ox+oy*oy-projection*projection);
  if(lateral>radius*radius)return Infinity;
  const half=Math.sqrt(radius*radius-lateral);
  return projection+half<0?Infinity:Math.max(0,projection-half);
}
export function visibleBetween(a,b,buildings){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  return d===0||wallDistance(a.x,a.y,dx/d,dy/d,d,buildings)>=d;
}
export function traceEnergy(state,x,y,angle,range){
  const dx=Math.cos(angle),dy=Math.sin(angle),limit=wallDistance(x,y,dx,dy,range,state.world.buildings);
  let distance=limit,hit=null,kind=null;
  const check=(object,radius,type)=>{const d=circleDistance(x,y,dx,dy,object,radius);if(d<distance){distance=d;hit=object;kind=type;}};
  for(const e of state.enemies)if(e.alive)check(e,e.radius+3,"enemy");
  for(const v of state.vehicles)if(!v.wrecked)check(v,28,"vehicle");
  for(const b of state.world.barrels)if(b.alive)check(b,b.r+3,"barrel");
  return {x:x+dx*distance,y:y+dy*distance,hit,kind,distance,blocked:limit<range};
}
export function findChainTarget(state,origin,visited,range){
  let best=null,distance=range;
  for(const e of state.enemies){
    if(!e.alive||visited.has(e))continue;
    const d=Math.hypot(e.x-origin.x,e.y-origin.y);
    if(d<distance&&visibleBetween(origin,e,state.world.buildings)){best=e;distance=d;}
  }
  return best;
}
