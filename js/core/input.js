// Unified desktop and independent pointer-based mobile input.
import {audio} from "../audio/audio.js";
import {installMobileInput} from "./mobileInput.js";
export function createInput(canvas,callbacks){
 const input={keys:new Set(),mouseX:window.innerWidth/2,mouseY:window.innerHeight/2,mouseDown:false,isTouch:false,touchSensitivity:1,haptic:false,cameraScale:1,cameraShake:true,handbrake:false,moveX:0,moveY:0,aimX:0,aimY:0,aimFiring:false,manualFiring:false,justPressedCar:false,throttle:false,serviceBrake:false,mobileDriving:false,steer:0,stickMove:{id:null,ox:0,oy:0,dx:0,dy:0,raw:0},stickAim:{id:null,ox:0,oy:0,dx:0,dy:0,raw:0}};
 const modalOpen=()=>[...document.querySelectorAll(".modal-backdrop")].some(e=>!e.classList.contains("hidden"));
 installMobileInput(canvas,input,callbacks,modalOpen);
 window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(modalOpen()&&k!=="escape"&&k!=="m")return;audio.ensureContext();input.keys.add(k);if(k==="e"&&!e.repeat)input.justPressedCar=true;else if(k==="m"&&!e.repeat)callbacks.onToggleMap?.();else if(k==="escape")callbacks.onCloseModals?.();else if(k>="1"&&k<="9")callbacks.onSelectWeapon?.(+k-1);else if(k==="0")callbacks.onSelectWeapon?.(9);});
 window.addEventListener("keyup",e=>input.keys.delete(e.key.toLowerCase()));
 canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){input.mouseX=e.clientX;input.mouseY=e.clientY;}});
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button===0&&!modalOpen()){input.mouseX=e.clientX;input.mouseY=e.clientY;audio.ensureContext();input.mouseDown=true;}});
 for(const event of ["pointerup","pointercancel"])window.addEventListener(event,e=>{if(e.pointerType==="mouse")input.mouseDown=false;});
 canvas.addEventListener("wheel",e=>{if(!modalOpen())callbacks.onCycleWeapon?.(e.deltaY>0?1:-1);},{passive:true});
 window.addEventListener("blur",()=>{input.keys.clear();input.mouseDown=false;input.justPressedCar=false;});
 input.sample=(state,dt=.016)=>{
  const blocked=modalOpen()||state?.paused||state?.gameOver;
  let x=0,y=0;if(blocked){input.keys.clear();input.mouseDown=false;input.justPressedCar=false;}else{if(input.keys.has("w")||input.keys.has("arrowup"))y--;if(input.keys.has("s")||input.keys.has("arrowdown"))y++;if(input.keys.has("a")||input.keys.has("arrowleft"))x--;if(input.keys.has("d")||input.keys.has("arrowright"))x++;}
  const n=Math.max(1,Math.hypot(x,y));input.moveX=x/n;input.moveY=y/n;input.aimX=input.aimY=0;input.mobileSample(state,dt);input.frameFirePulse=!blocked&&!!input.firePulse;input.firePulse=false;
 };
 input.isFiring=()=>!modalOpen()&&(input.mouseDown||input.keys.has(" ")||input.aimFiring||input.manualFiring||input.frameFirePulse);
 input.consumeCarPress=()=>{const p=input.justPressedCar;input.justPressedCar=false;return p;};
 return input;
}
