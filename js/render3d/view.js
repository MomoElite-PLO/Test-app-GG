import {loadBabylon} from "./loader.js";
import {build3DScene} from "./scene.js";
import {screenVector,movementIntent,followAngle,followTarget} from "./coordinates.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function create3DView({state,input,hud,canvas,events}){
 let scene=null,overlay=null,active=false,loading=false,yaw=state.player.angle,targetYaw=yaw,pitch=.28,quality=1,drag=null,basis=null,manualUntil=0,clock=0,auto=true,previous=null,vehicleId=null,touchLook=false;
 const shell=document.getElementById("game-shell"),toast=t=>events.emit("hud:toast",t);
 const panel=document.createElement("div");panel.style.cssText="position:fixed;z-index:21;left:50%;top:max(58px,env(safe-area-inset-top));transform:translateX(-50%);display:none;gap:5px;align-items:center;pointer-events:auto;white-space:nowrap;";
 function button(t,fn){const b=document.createElement("button");b.type="button";b.className="icon-btn";b.textContent=t;b.addEventListener("click",fn);panel.append(b);return b;}
 const recenter=()=>{const p=state.player,v=state.vehicles.find(v=>v.id===p.inVehicleId&&!v.wrecked);targetYaw=v?.angle??p.angle;pitch=.28;basis=null;manualUntil=clock;};
 button("CENTER",recenter);
 const follow=button("FOLLOW ON",()=>{auto=!auto;follow.textContent=auto?"FOLLOW ON":"FOLLOW OFF";if(auto)recenter();});
 const q=button("3D MED",()=>{quality=(quality+1)%3;scene?.setQuality(quality);q.textContent=["3D LOW","3D MED","3D HIGH"][quality];});
 shell.append(panel);
 const settings=hud.registerHudAction({id:"render3d",label:"CAM",onClick:()=>{if(active)panel.style.display=panel.style.display==="none"?"flex":"none";else start();}});
 settings.setAttribute("aria-label","Camera controls");
 const status=document.createElement("div");status.style.cssText="position:absolute;inset:0;z-index:31;background:#0c1422;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;";
 const title=document.createElement("strong");title.textContent="VICE GRID VI · 3D V2.0.0";title.style.cssText="font-size:24px;color:#82e9e4;";
 const message=document.createElement("p");message.setAttribute("role","status");message.textContent="Loading 3D city…";
 const retry=document.createElement("button");retry.className="icon-btn";retry.textContent="RETRY 3D";retry.hidden=true;retry.addEventListener("click",()=>start());status.append(title,message,retry);shell.append(status);
 // An explicit manual-look gesture temporarily suppresses movement-follow.
 function look(dx,dy){targetYaw-=dx*.007;pitch=clamp(pitch+dy*.0035,.10,.68);manualUntil=clock+1.8;}
 input.thirdPerson=true;
 function stop(reason){active=false;input.projectAim=null;input.pickGround=null;input.cameraLook=null;input.mobileReset?.();input.keys.clear();input.mouseDown=false;drag=null;touchLook=false;basis=null;previous=null;panel.style.display="none";scene?.dispose();scene=null;overlay?.remove();overlay=null;status.style.display="flex";message.textContent=reason;retry.hidden=false;settings.textContent="RETRY";}
 async function start(){
  if(active||loading)return;loading=true;settings.disabled=true;retry.hidden=true;status.style.display="flex";message.textContent="Loading 3D city…";
  try{
   const B=await loadBabylon();if(!B.Engine.isSupported())throw new Error("WebGL unsupported");
   overlay=document.createElement("canvas");overlay.id="vg-3d-canvas";overlay.setAttribute("aria-hidden","true");overlay.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;";canvas.after(overlay);
   scene=build3DScene(B,overlay,state);scene.setQuality(quality);targetYaw=yaw=state.player.angle;scene.render(.016,yaw,quality,{pitch,zoom:input.cameraScale,shake:0});
   input.mobileReset?.();input.keys.clear();input.mouseDown=false;
   input.projectAim=(x,y)=>screenVector(x,y,yaw);input.pickGround=(x,y)=>scene?.pick(x,y,canvas.getBoundingClientRect());
   input.cameraLook={start(){touchLook=true;manualUntil=clock+1.8;},move:look,end(){touchLook=false;manualUntil=clock+1.8;}};
   previous={x:state.player.x,y:state.player.y};vehicleId=state.player.inVehicleId;
   active=true;status.style.display="none";settings.textContent="CAM";
   overlay.addEventListener("webglcontextlost",e=>{e.preventDefault();stop("3D graphics context lost. Retry to resume.");},{once:true});
   toast("3D · LEFT STICK MOVE · DRAG RIGHT SCREEN TO LOOK");
  }catch(e){console.warn("VICE GRID 3D",e);stop("Unable to load 3D. Check your connection or graphics support and retry.");}
  finally{loading=false;settings.disabled=false;}
 }
 const modal=()=>[...document.querySelectorAll(".modal-backdrop")].some(e=>!e.classList.contains("hidden"));
 canvas.addEventListener("contextmenu",e=>{if(active)e.preventDefault();});
 canvas.addEventListener("pointerdown",e=>{if(active&&!modal()&&e.pointerType==="mouse"&&e.button===2){e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY};manualUntil=clock+1.8;canvas.setPointerCapture(e.pointerId);}});
 canvas.addEventListener("pointermove",e=>{if(drag?.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId){drag=null;manualUntil=clock+1.8;}});
 window.addEventListener("resize",()=>scene?.resize());window.addEventListener("blur",()=>{drag=null;touchLook=false;basis=null;});document.addEventListener("visibilitychange",()=>{if(document.hidden){drag=null;touchLook=false;basis=null;}});
 start();
 return {
  ready:()=>active,
  prepareInput(dt){
   clock+=dt;
   if(!active||state.paused||state.gameOver||modal()){basis=null;drag=null;touchLook=false;return;}
   if(input.keys.has("q"))look(-dt*220,0);if(input.keys.has("r"))look(dt*220,0);
   const keys=[...input.keys].some(k=>["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k));
   const driving=state.player.inVehicleId!==null;
   if(!input.mobileDriving&&(keys||input.stickMove.id!==null)){
    const m=movementIntent(basis,input.moveX,input.moveY,yaw);basis=m.basis;input.moveX=m.x;input.moveY=m.y;
   }else basis=null;
   if(!driving&&input.precisionAim&&(input.stickAim?.id==null||Math.hypot(input.stickAim.dx,input.stickAim.dy)<.14)&&input.isTouch){input.aimX=Math.cos(yaw);input.aimY=Math.sin(yaw);}
   if(!input.isTouch&&!driving&&(input.mouseDown||input.keys.has(" "))){
    const p=state.player,point=scene.pick(input.mouseX,input.mouseY,canvas.getBoundingClientRect()),dx=point?point.x-p.x:Math.cos(yaw),dy=point?point.y-p.y:Math.sin(yaw),len=Math.hypot(dx,dy);
    if(len>.01){input.aimX=dx/len;input.aimY=dy/len;}
   }
  },
  render(dt){
   if(!active||!scene)return false;
   try{
    const p=state.player,v=state.vehicles.find(v=>v.id===p.inVehicleId&&!v.wrecked),focus=v||p;
    const changed=vehicleId!==p.inVehicleId;vehicleId=p.inVehicleId;
    if(changed){previous={x:focus.x,y:focus.y};basis=null;if(auto){targetYaw=focus.angle;manualUntil=clock;}}
    const dx=previous?focus.x-previous.x:0,dy=previous?focus.y-previous.y:0;previous={x:focus.x,y:focus.y};
    const manual=!!drag||touchLook||clock<manualUntil,aiming=!!input.precisionAim||!!input.mouseDown||input.keys.has(" ")||input.manualFiring||Math.hypot(input.aimX,input.aimY)>.14;
    if(!state.paused&&!state.gameOver&&!modal())targetYaw=followTarget({auto,manual,aiming,vehicleAngle:v?v.angle:null,dx,dy,target:targetYaw});
    yaw=followAngle(yaw,targetYaw,dt,v?5:8);input.cameraYaw=yaw;
    scene.render(dt,yaw,quality,{pitch,zoom:input.cameraScale,shake:input.cameraShake?state.camera.shake:0,precision:!!input.precisionAim&&!v});
    try{input.reticlePoint=scene.aimPoint(p,canvas.getBoundingClientRect());}catch(e){input.reticlePoint={visible:false};}return true;
   }catch(e){console.warn("3D render failure",e);stop("3D rendering interrupted. Retry to resume.");return false;}
  }
 };
}
