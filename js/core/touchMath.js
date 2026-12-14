import { nearestBoardableVehicle } from "../vehicles/interaction.js";
// Pure mobile input helpers, independent of browser events.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function stickVector(origin,point,radius,sensitivity=1,follow=true){
 let ox=origin.x,oy=origin.y,dx=point.x-ox,dy=point.y-oy,d=Math.hypot(dx,dy);
 if(d>radius){const x=dx/d*radius,y=dy/d*radius;if(follow){ox=point.x-x;oy=point.y-y;}dx=x;dy=y;}
 const raw=Math.min(1,d/radius),sx=dx/radius*sensitivity,sy=dy/radius*sensitivity,n=Math.max(1,Math.hypot(sx,sy));
 return {ox,oy,dx,dy,x:sx/n,y:sy/n,raw};
}
export function movementVector(x,y,sprint=true,threshold=.9,raw=Math.hypot(x,y)){
 const m=Math.hypot(x,y);if(m<.12)return {x:0,y:0,sprinting:false};
 const f=clamp((m-.12)/.88,0,1),fast=sprint&&raw>=threshold,pace=fast?1.28:f;
 return {x:x/m*pace,y:y/m*pace,sprinting:fast};
}
export function segmentClear(a,b,buildings,pad=0){
 // Segment vs expanded rectangles, including endpoints.
 for(const box of buildings){let lo=0,hi=1;
  for(const [p,d,min,max] of [[a.x,b.x-a.x,box.x-pad,box.x+box.w+pad],[a.y,b.y-a.y,box.y-pad,box.y+box.h+pad]]){
   if(Math.abs(d)<1e-9){if(p<min||p>max){lo=1;hi=0;break;}continue;}
   let u=(min-p)/d,v=(max-p)/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)break;
  }
  if(lo<=hi)return false;
 }
 return true;
}
export function assistedAim(x,y,player,enemies,buildings,strength){
 const magnitude=Math.hypot(x,y);if(!strength||magnitude<.14)return {x,y};
 const angle=Math.atan2(y,x),cone=.30*strength;let best=null,score=Infinity;
 for(const e of enemies){if(!e.alive||!e.hostile||!e.aggro)continue;
  const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy);if(d<1||d>260)continue;
  const a=Math.atan2(dy,dx),diff=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
  if(Math.abs(diff)>cone||!segmentClear(player,e,buildings))continue;
  const cost=Math.abs(diff)+d/260*.08;if(cost<score){score=cost;best=diff;}
 }
 const out=angle+(best??0)*strength;return {x:Math.cos(out)*magnitude,y:Math.sin(out)*magnitude};
}
export function contextAction(state){
 const p=state.player,d=q=>Math.hypot(q.x-p.x,q.y-p.y);
 if(p.inVehicleId!==null)return {kind:"vehicle",label:"EXIT"};
 const car=nearestBoardableVehicle(state);
 if(car)return {kind:"vehicle",label:"ENTER",target:car};
 const pick=state.pickups.filter(q=>q.life>0&&d(q)<100).sort((a,b)=>d(a)-d(b))[0];
 const pad=state.world.pads.filter(q=>d(q)<q.r+55).sort((a,b)=>d(a)-d(b))[0];
 if(pick&&(!pad||d(pick)<d(pad)))return {kind:"pickup",label:"COLLECT",target:pick};
 if(pad)return {kind:pad.id==="safehouse"?"safehouse":"supply",label:pad.id==="safehouse"?"HEAL / SAVE":"SUPPLY",target:pad};
 return {kind:"none",label:"ACTION"};
}

// Mobile-first continuous radial response; no jump at sprint threshold.
export function mobilePace(x,y,sprint=true,threshold=.86,raw=Math.hypot(x,y),deadzone=.09){
 const m=Math.hypot(x,y);if(m<=deadzone)return {x:0,y:0,sprinting:false};
 const f=clamp((m-deadzone)/(1-deadzone),0,1);
 const t=clamp((threshold-deadzone)/(1-deadzone),.55,.99);
 const pace=sprint?(f<t?Math.pow(f/t,1.18):1+.28*clamp((f-t)/(1-t),0,1)):Math.pow(f,1.18);
 return {x:x/m*pace,y:y/m*pace,sprinting:sprint&&pace>1.01};
}
export function smoothMotion(previous,target,dt){
 const len=Math.hypot(target.x,target.y),old=Math.hypot(previous.x,previous.y);
 const rate=len<.001?38:(previous.x*target.x+previous.y*target.y<0?30:len<old?26:23);
 const a=1-Math.exp(-Math.max(0,dt)*rate);
 const x=previous.x+(target.x-previous.x)*a,y=previous.y+(target.y-previous.y)*a;
 return Math.hypot(x,y)<.012?{x:0,y:0}:{x,y};
}
export function thumbPixels(vector){return {x:vector.dx,y:vector.dy};}

// Open camera area extends into the upper movement half; an already-held
// movement pointer never changes role when it crosses the screen.
export function touchRegion(x,y,width,height,{leftHand=false,moving=false,driving=false,tapMove=false,locked=true}={}){
 const movementSide=(x<width*.48)!==leftHand;
 // Mirrored left-handed divider is exactly symmetric.
 const side=leftHand?x>width*.52:movementSide;
 if(driving)return side?"move":"look";
 if(!locked)return side?(tapMove?"tap":"move"):"look";
 if(side&&y>height*.43&&!moving)return tapMove?"tap":"move";
 return "look";
}
