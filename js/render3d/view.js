import {loadBabylon} from "./loader.js";
import {build3DScene} from "./scene.js";
import {screenVector} from "./coordinates.js";
export function create3DView({state,input,hud,canvas,events}){
 let scene=null,overlay=null,active=false,loading=false,yaw=-Math.PI/2,quality=1,drag=null;
 const shell=document.getElementById("game-shell"),toast=t=>events.emit("hud:toast",t);
 const panel=document.createElement("div");panel.hidden=true;panel.style.cssText="position:fixed;z-index:22;left:50%;top:max(58px,env(safe-area-inset-top));transform:translateX(-50%);display:none;gap:5px;align-items:center;pointer-events:auto;";
 function button(t,fn){const b=document.createElement("button");b.type="button";b.className="icon-btn";b.textContent=t;b.addEventListener("click",fn);panel.append(b);return b;}
 button("↶ VIEW",()=>yaw-=Math.PI/6);button("VIEW ↷",()=>yaw+=Math.PI/6);
 const q=button("3D MED",()=>{quality=(quality+1)%3;scene?.setQuality(quality);q.textContent=["3D LOW","3D MED","3D HIGH"][quality];});shell.append(panel);
 const toggle=hud.registerHudAction({id:"render3d",label:"3D",onClick:()=>active?stop():start()});
 function stop(message){active=false;input.projectAim=null;input.pickGround=null;input.mobileReset?.();drag=null;panel.hidden=true;panel.style.display="none";toggle.textContent="3D";overlay?.remove();scene?.dispose();scene=null;overlay=null;if(message)toast(message);}
 async function start(){if(active||loading)return;loading=true;toggle.disabled=true;toggle.textContent="3D…";try{
  const B=await loadBabylon();if(!B.Engine.isSupported())throw new Error("WebGL unsupported");
  overlay=document.createElement("canvas");overlay.id="vg-3d-canvas";overlay.setAttribute("aria-hidden","true");overlay.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;";canvas.after(overlay);
  scene=build3DScene(B,overlay,state);scene.setQuality(quality);yaw=state.player.angle;scene.render(.016,yaw,quality);input.mobileReset?.();
  input.projectAim=(x,y)=>screenVector(x,y,yaw);input.pickGround=(x,y)=>scene?.pick(x,y,canvas.getBoundingClientRect());
  active=true;panel.hidden=false;panel.style.display="flex";toggle.textContent="2D";overlay.addEventListener("webglcontextlost",e=>{e.preventDefault();stop("3D context lost — classic view restored");},{once:true});
  toast("3D PROTOTYPE · Q/R OR VIEW BUTTONS TO ROTATE");
 }catch(e){stop("3D unavailable — classic view restored");console.warn("VICE GRID 3D",e);}finally{loading=false;toggle.disabled=false;}}
 const modal=()=>[...document.querySelectorAll(".modal-backdrop")].some(e=>!e.classList.contains("hidden"));
 canvas.addEventListener("contextmenu",e=>{if(active)e.preventDefault();});
 canvas.addEventListener("pointerdown",e=>{if(active&&!modal()&&e.pointerType==="mouse"&&e.button===2){e.preventDefault();drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);}});
 canvas.addEventListener("pointermove",e=>{if(drag?.id===e.pointerId){yaw+=(e.clientX-drag.x)*.007;drag.x=e.clientX;}});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
 window.addEventListener("resize",()=>scene?.resize());window.addEventListener("blur",()=>drag=null);
 return {
  prepareInput(dt){
   if(!active||state.paused||state.gameOver||modal())return;
   if(input.keys.has("q"))yaw-=dt*1.7;if(input.keys.has("r"))yaw+=dt*1.7;
   const keys=[...input.keys].some(k=>["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k));
   if(!input.mobileDriving&&(keys||input.stickMove.id!==null)){const m=screenVector(input.moveX,input.moveY,yaw);input.moveX=m.x;input.moveY=m.y;}
   if(!input.isTouch){const p=state.player,point=scene.pick(input.mouseX,input.mouseY,canvas.getBoundingClientRect()),dx=point?point.x-p.x:Math.cos(yaw),dy=point?point.y-p.y:Math.sin(yaw),len=Math.hypot(dx,dy)||1;input.aimX=dx/len;input.aimY=dy/len;}
  },
  render(dt){if(!active||!scene)return false;try{scene.render(dt,yaw,quality);return true;}catch(e){console.warn("3D render failure",e);stop("3D rendering failed — classic view restored");return false;}}
 };
}
