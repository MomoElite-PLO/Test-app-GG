import {audio} from "../audio/audio.js";
import {WORLD_SIZE,CELL_SIZE} from "./config.js";
import {isNavigationSegmentClear,environmentRevision} from "../physics/collision.js";
import {makeRouter} from "../ui/routing.js";
import {clamp,stickVector,movementVector,mobilePace,thumbPixels,touchRegion,segmentClear,assistedAim,contextAction} from "./touchMath.js";
export const TOUCH_DEFAULTS=Object.freeze({joystickSize:130,followThumb:true,autoFire:true,fireThreshold:.34,aimAssist:.25,tapMove:false,autoSprint:true,sprintThreshold:.86,fireInset:92,fireBottom:205,swipeLook:true,lookSensitivity:1,drivingLookSensitivity:1,drivingSteerSensitivity:1,invertSteering:false,invertLook:false,cameraMode:"locked"});
export function installMobileInput(canvas,input,callbacks,modalOpen){
 const root=document.getElementById("mobile-controls"),shell=document.getElementById("game-shell");
 const move=document.getElementById("stick-move"),aim=document.getElementById("stick-aim"),action=document.getElementById("btn-mobile-car");
 const style=document.createElement("link");style.rel="stylesheet";style.href=new URL("./driveTouch.css",import.meta.url);document.head?.append(style);
 const settings=input.touchSettings={...TOUCH_DEFAULTS};
 const owners=new Map();let state=null,router=null,worldRef=null,navRevision=-1,routeGoal=null,path=[],destination=null,arrival=null,stalled=0,lastDistance=Infinity,wasBlocked=false,wasDriving=false,lastAim=null;
 const make=(label,cls)=>{const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=label;root.append(b);return b;};
 const fire=make("FIRE","vg-touch-fire"),gas=make("GAS","vg-touch-pedal vg-gas"),brake=make("BRAKE","vg-touch-pedal vg-brake"),hand=make("H-BRAKE","vg-touch-pedal vg-hand"),horn=make("HORN","vg-touch-pedal vg-horn");
 fire.setAttribute("aria-label","Hold to fire; drag to aim");gas.setAttribute("aria-label","Hold to accelerate; drag to look");brake.setAttribute("aria-label","Hold to brake; drag to look");
 const tapMode=make("TAP MOVE","vg-touch-mode");
 const sticks={move:{data:input.stickMove,zone:move},aim:{data:input.stickAim,zone:aim}};
 for(const s of Object.values(sticks)){s.base=s.zone.querySelector(".stick-base");s.knob=s.zone.querySelector(".stick-knob");}
 const enable=()=>{input.isTouch=true;root.classList.remove("hidden");};
 const releaseStick=s=>{s.data.id=null;s.data.dx=s.data.dy=s.data.raw=0;s.zone.classList.remove("vg-engaged");s.base.style.transform="";s.knob.style.transform="";};
 function reset(){const held=[...owners];owners.clear();if(held.some(([,o])=>o.kind==="look"||o.fireLook))input.cameraLook?.end();input.resetTouchMotion?.();fire.classList.remove("vg3-held");for(const pedal of [gas,brake,hand])pedal.classList.remove("vg-pedal-held");for(const [id,o] of held){try{if(o.target.hasPointerCapture?.(id))o.target.releasePointerCapture(id);}catch{}}for(const s of Object.values(sticks))releaseStick(s);input.firePulse=input.frameFirePulse=false;input.aimFiring=input.manualFiring=input.throttle=input.serviceBrake=input.handbrake=false;lastAim=null;input.steer=0;input.mobileDriving=false;}
 function cancelPath(){input.mobilePathActive=false;path=[];destination=null;routeGoal=null;arrival=null;stalled=0;lastDistance=Infinity;}
 function routeTo(point,onArrival=null){
  if(!state||state.player.inVehicleId!==null||state.paused||state.gameOver)return false;
  const p=state.player,goal={x:clamp(point.x,24,WORLD_SIZE-180),y:clamp(point.y,24,WORLD_SIZE-24)},buildings=state.world.buildings;
  cancelPath();
  const clear=(a,b)=>isNavigationSegmentClear(state.world,a,b,"foot",p.radius+1);
  if(clear(p,goal)){path=[goal];}
  else{
   if(worldRef!==buildings){router=makeRouter(state.world,WORLD_SIZE,CELL_SIZE,26,"foot",{radius:p.radius+1});worldRef=buildings;}
   const route=router.route(p,goal);if(!route.length)return false;
   const first=route.findIndex(q=>clear(p,q));if(first<0)return false;
   path=route.slice(first);if(path.some((q,i)=>i>0&&!clear(path[i-1],q))){cancelPath();return false;}if(clear(path.at(-1),goal))path.push(goal);
  }
  destination=path.at(-1);routeGoal=goal;navRevision=environmentRevision(state.world);arrival=onArrival;input.mobilePathActive=true;input.resetTouchMotion?.();return true;
 }
 input.walkTo=routeTo;
 function updateStick(kind,e){
  const s=sticks[kind],d=s.data,r=s.base.getBoundingClientRect(),radius=Math.max(30,r.width*.38);
  const v=stickVector({x:d.ox,y:d.oy},{x:e.clientX,y:e.clientY},radius,input.touchSensitivity,settings.followThumb);
  d.ox=v.ox;d.oy=v.oy;d.dx=v.x;d.dy=v.y;d.raw=v.raw;
  const rect=s.zone.getBoundingClientRect();s.base.style.transform="translate("+(v.ox-rect.left-rect.width/2)+"px,"+(v.oy-rect.top-rect.height/2)+"px)";const offset=thumbPixels(v);s.knob.style.transform="translate("+offset.x+"px,"+offset.y+"px)";
  if(kind==="aim"&&Math.hypot(v.x,v.y)>.14)lastAim={x:v.x,y:v.y};
 }
 function claim(e,kind){
  if(e.pointerType==="mouse"||modalOpen()||state?.paused||state?.gameOver||owners.has(e.pointerId)||[...owners.values()].some(o=>o.kind===kind))return;
  if(kind==="aim"&&(wasDriving||(input.thirdPerson&&settings.swipeLook)))return;
  if((kind==="move"||kind==="aim")&&sticks[kind].data.id!==null)return;
  e.preventDefault();enable();audio.ensureContext();
  const target=e.currentTarget;try{target.setPointerCapture(e.pointerId);}catch{return;}owners.set(e.pointerId,{kind,target,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false});
  if(kind==="look")input.cameraLook?.start();
  if(kind==="move"||kind==="aim"){const s=sticks[kind];s.data.id=e.pointerId;s.data.ox=e.clientX;s.data.oy=e.clientY;s.zone.classList.add("vg-engaged");if(kind==="move")cancelPath();updateStick(kind,e);if(input.haptic&&navigator.vibrate)navigator.vibrate(12);}
  if(kind==="fire"){input.manualFiring=true;input.firePulse=true;fire.classList.add("vg3-held");}
  if(["gas","brake","hand"].includes(kind))target.classList.add("vg-pedal-held");
  if(kind==="gas")input.throttle=true;
  if(kind==="brake")input.serviceBrake=true;
  if(kind==="hand")input.handbrake=true;
 }
 function cameraDelta(o,e){
  const scale=wasDriving?clamp(settings.drivingLookSensitivity,.45,2):1;
  input.cameraLook?.move((e.clientX-o.lastX)*scale,(e.clientY-o.lastY)*scale);
  o.lastX=e.clientX;o.lastY=e.clientY;
 }
 function bind(target,choose){
  target.addEventListener("pointerdown",e=>{const kind=choose(e);if(kind)claim(e,kind);});
  target.addEventListener("pointermove",e=>{const o=owners.get(e.pointerId);if(!o||o.target!==target)return;e.preventDefault();if(Math.hypot(e.clientX-o.x,e.clientY-o.y)>9)o.moved=true;if(o.kind==="move"||o.kind==="aim")updateStick(o.kind,e);if(o.kind==="look"){cameraDelta(o,e);}else if((o.kind==="gas"||o.kind==="brake")&&input.cameraLook){const hasOtherLook=[...owners.values()].some(v=>v!==o&&(v.kind==="look"||v.fireLook));if(!hasOtherLook&&o.moved){if(!o.fireLook){o.fireLook=true;input.cameraLook.start();o.lastX=e.clientX;o.lastY=e.clientY;}cameraDelta(o,e);}else{o.lastX=e.clientX;o.lastY=e.clientY;}}else if(o.kind==="fire"&&settings.swipeLook&&input.cameraLook){const hasLook=[...owners.values()].some(v=>v.kind==="look");if(!hasLook&&(o.moved||settings.cameraMode==="locked")){if(!o.fireLook){o.fireLook=true;input.cameraLook.start();}input.cameraLook.move(e.clientX-o.lastX,e.clientY-o.lastY);}o.lastX=e.clientX;o.lastY=e.clientY;}});
  const end=e=>{const o=owners.get(e.pointerId);if(!o||o.target!==target)return;owners.delete(e.pointerId);
   if(o.kind==="look"||o.fireLook){if(![...owners.values()].some(v=>v.kind==="look"||v.fireLook))input.cameraLook?.end();}
   if(o.kind==="move"||o.kind==="aim")releaseStick(sticks[o.kind]);
   if(o.kind==="fire"){input.manualFiring=false;fire.classList.remove("vg3-held");if(e.type!=="pointerup")input.firePulse=false;}if(o.kind==="gas")input.throttle=false;if(o.kind==="brake")input.serviceBrake=false;if(o.kind==="hand")input.handbrake=false;if(["gas","brake","hand"].includes(o.kind))target.classList.remove("vg-pedal-held");
   if((o.kind==="tap"||(o.kind==="aim"&&settings.tapMove&&!input.manualFiring&&!wasDriving))&&e.type==="pointerup"&&!o.moved&&!modalOpen()&&state){const rect=canvas.getBoundingClientRect(),cam=state.camera;const point=input.pickGround?input.pickGround(e.clientX,e.clientY):{x:cam.x+((e.clientX-rect.left)*canvas.width/rect.width-canvas.width/2)/cam.zoom,y:cam.y+((e.clientY-rect.top)*canvas.height/rect.height-canvas.height/2)/cam.zoom};if(point)routeTo(point);}
  };
  for(const type of ["pointerup","pointercancel","lostpointercapture"])target.addEventListener(type,end);
 }
 bind(canvas,e=>{const rect=canvas.getBoundingClientRect();if(e.pointerType==="mouse")return null;const kind=touchRegion(e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height,{leftHand:!!input.leftHand,moving:input.stickMove.id!==null,driving:wasDriving,tapMove:settings.tapMove,locked:settings.cameraMode==="locked"&&settings.swipeLook});return kind==="look"&&!input.cameraLook?(wasDriving?null:"aim"):kind;});
 bind(move,()=>settings.tapMove&&!wasDriving?"tap":"move");bind(aim,()=>input.thirdPerson&&settings.swipeLook?"look":"aim");bind(fire,()=>wasDriving?null:"fire");bind(gas,()=>wasDriving?"gas":null);bind(brake,()=>wasDriving?"brake":null);bind(hand,()=>wasDriving?"hand":null);
 horn.addEventListener("click",()=>{if(wasDriving)audio.playTone(290,260,.24,"triangle",.1);});
 tapMode.addEventListener("click",()=>{settings.tapMove=!settings.tapMove;cancelPath();reset();});
 function interact(){if(!state||modalOpen()||state.paused||state.gameOver)return;const a=contextAction(state);if(a.kind==="vehicle"){cancelPath();input.justPressedCar=true;}else if(a.target){routeTo(a.target,a.kind==="supply"?()=>callbacks.onSupply?.():null);}}
 input.performContext=interact;
 action.addEventListener("click",interact);
 input.mobileReset=()=>{reset();cancelPath();};
 input.mobileSample=(next,dt)=>{
  state=next;input.sprinting=false;if(!state)return;
  const driving=state.player.inVehicleId!==null,blocked=modalOpen()||state.paused||state.gameOver;
  if(blocked||driving!==wasDriving){if(!wasBlocked||driving!==wasDriving){reset();cancelPath();}}wasDriving=driving;wasBlocked=blocked;
  shell.classList.toggle("vg-touch-driving",driving);shell.classList.toggle("vg3-swipe-look",!!input.thirdPerson&&settings.swipeLook);shell.classList.toggle("vg3-locked",!!input.thirdPerson&&settings.swipeLook&&settings.cameraMode==="locked");shell.classList.toggle("vg-tap-mode",settings.tapMove&&!driving);
  shell.style.setProperty("--vg-joystick-size",settings.joystickSize+"px");shell.style.setProperty("--vg-fire-inset",settings.fireInset+"px");shell.style.setProperty("--vg-fire-bottom",settings.fireBottom+"px");
  fire.hidden=driving||(!input.thirdPerson&&settings.autoFire);for(const b of [gas,brake,hand,horn])b.hidden=!driving;tapMode.hidden=driving;
  const label=settings.tapMove?"JOYSTICK":"TAP MOVE";if(tapMode.textContent!==label)tapMode.textContent=label;
  const a=contextAction(state);action.disabled=a.kind==="none";if(action.textContent!==a.label)action.textContent=a.label;const prompt=a.kind==="vehicle"&&a.target?.name?"Enter "+a.target.name:a.label;
  if(action.getAttribute?.("aria-label")!==prompt){action.setAttribute("aria-label",prompt);action.title=prompt;}
  if(blocked){input.firePulse=input.frameFirePulse=false;input.mobileDriving=false;input.steer=0;return;}
  const keyboard=input.keys.has("w")||input.keys.has("a")||input.keys.has("s")||input.keys.has("d")||[...input.keys].some(k=>k.startsWith("arrow"));
  input.mobileDriving=input.isTouch&&driving&&!keyboard;
  if(input.mobileDriving){input.steer=Math.abs(input.stickMove.dx)<.12?0:clamp(input.stickMove.dx*settings.drivingSteerSensitivity,-1,1);input.aimFiring=false;return;}
  if(keyboard)cancelPath();
  if(input.stickMove.id!==null&&!driving){const v=(input.thirdPerson?mobilePace:movementVector)(input.stickMove.dx,input.stickMove.dy,settings.autoSprint,settings.sprintThreshold,input.stickMove.raw);input.moveX=v.x;input.moveY=v.y;input.sprinting=!!v.sprinting;}
  else if(path.length&&!driving&&!keyboard){
   const p=state.player;if(navRevision!==environmentRevision(state.world)||!isNavigationSegmentClear(state.world,p,path[0],"foot",p.radius+1)){const goal=routeGoal,fn=arrival;if(!goal||!routeTo(goal,fn))cancelPath();return;}
   while(path.length&&Math.hypot(path[0].x-p.x,path[0].y-p.y)<8){path.shift();lastDistance=Infinity;stalled=0;}
   if(!path.length){const fn=arrival;cancelPath();fn?.();}
   else{const q=path[0],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>=lastDistance-.15)stalled+=dt;else stalled=0;lastDistance=d;if(stalled>1.2){const goal=routeGoal,fn=arrival;if(!goal||!routeTo(goal,fn))cancelPath();}else{const pace=Math.min(.85,d/Math.max(1,p.speed*dt));input.moveX=dx/d*pace;input.moveY=dy/d*pace;}}
  }
  if(!input.isTouch)return;
  const s=input.stickAim,active=s.id!==null&&Math.hypot(s.dx,s.dy)>.14;
  if(input.thirdPerson&&settings.swipeLook){input.aimFiring=false;input.aimX=input.aimY=0;return;}
  let vector=active?{x:s.dx,y:s.dy}:input.manualFiring?(lastAim||{x:Math.cos(state.player.angle),y:Math.sin(state.player.angle)}):{x:0,y:0};
  if(input.projectAim&&(active||(input.manualFiring&&lastAim)))vector=input.projectAim(vector.x,vector.y);
  vector=assistedAim(vector.x,vector.y,state.player,state.enemies,state.world.buildings,settings.aimAssist);
  input.aimX=vector.x;input.aimY=vector.y;input.aimFiring=settings.autoFire&&active&&s.raw>=settings.fireThreshold;
 };
 input.renderMobilePath=ctx=>{if(!destination||!path.length||!state)return;ctx.save();ctx.strokeStyle="#70e8d6";ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(state.player.x,state.player.y);for(const q of path)ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(destination.x,destination.y,10,0,Math.PI*2);ctx.stroke();ctx.restore();};
 window.addEventListener("blur",input.mobileReset);window.addEventListener("pagehide",input.mobileReset);document.addEventListener("visibilitychange",()=>{if(document.hidden)input.mobileReset();});
 if(navigator.maxTouchPoints>0||"ontouchstart" in window)enable();
}
