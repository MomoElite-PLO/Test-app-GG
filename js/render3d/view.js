import {configureEnvironment,getSettings} from "../environment/climate.js";
import {loadBabylon} from "./loader.js";
import {build3DScene} from "./scene.js";
import {screenVector,movementIntent,followAngle,followTarget,swipeDelta,mobileFollowTarget,lockedLookDelta,AIM_PITCH_MIN,AIM_PITCH_MAX,lockedCameraPose,cameraVolumes,cameraBoomClearance,cameraShoulderClearance,visualGroundHeight,WORLD_SCALE} from "./coordinates.js";
import {shotFromPose} from "../physics/spatialAim.js";
import {getActiveWeapon} from "../weapons/selection.js";
import {smoothMotion,assistedAim} from "../core/touchMath.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function create3DView({state,input,hud,canvas,events},adapters={}){
 const loadEngine=adapters.loadEngine||loadBabylon,makeScene=adapters.makeScene||build3DScene;
 let walkEye=3.08;
 let scene=null,overlay=null,active=false,loading=false,yaw=state.player.angle,targetYaw=yaw,pitch=.28,quality=1,drag=null,basis=null,manualUntil=0,clock=0,auto=true,previous=null,vehicleId=null,touchLook=false;
 let walkShoulder=1,reduceSway=false,walkSway=0,walkPhase=0;
 try{walkShoulder=localStorage.getItem("vice_walk_shoulder")==="-1"?-1:1;reduceSway=localStorage.getItem("vice_walk_sway")==="off";}catch{}
 let lockedPose=null,boomDistance=null,boomShoulder=null,compatibility=false,lastError=null,previousRecoveries=[];
 let smoothed={x:0,y:0},wasDirect=false,heldDirect=false,lastHeading=null,releasePending=false,releaseAt=0,mode=input.touchSettings?.cameraMode||"locked";
 const shell=document.getElementById("game-shell"),toast=t=>events.emit("hud:toast",t);
 const panel=document.createElement("div");panel.style.cssText="position:fixed;z-index:21;left:50%;top:max(58px,env(safe-area-inset-top));transform:translateX(-50%);display:none;gap:5px;align-items:center;pointer-events:auto;white-space:nowrap;";
 function button(t,fn){const b=document.createElement("button");b.type="button";b.className="icon-btn";b.textContent=t;b.addEventListener("click",fn);panel.append(b);return b;}
 const recenter=()=>{const p=state.player,v=state.vehicles.find(v=>v.id===p.inVehicleId&&!v.wrecked);targetYaw=v?.angle??p.angle;pitch=mode==="locked"&&input.isTouch?.12:.28;basis=null;manualUntil=clock;};
 button("CENTER",recenter);
 const follow=button("LOCKED",()=>{mode=mode==="locked"?"smart":mode==="smart"?"free":mode==="free"?"follow":"locked";input.touchSettings.cameraMode=mode;input.saveTouchPreferences?.();follow.textContent=mode.toUpperCase();pitch=mode==="locked"?.12:.28;targetYaw=yaw;input.resetTouchMotion();});
 const shoulderLabel=()=>walkShoulder>0?"SHOULDER RIGHT":"SHOULDER LEFT";
 const shoulderButton=button(shoulderLabel(),()=>{walkShoulder=-walkShoulder;shoulderButton.textContent=shoulderLabel();try{localStorage.setItem("vice_walk_shoulder",String(walkShoulder));}catch{}});
 const swayLabel=()=>reduceSway?"WALK SWAY OFF":"WALK SWAY ON";
 const swayButton=button(swayLabel(),()=>{reduceSway=!reduceSway;swayButton.textContent=swayLabel();try{localStorage.setItem("vice_walk_sway",reduceSway?"off":"on");}catch{}});
 follow.textContent=mode.toUpperCase();follow.title="LOCKED: center aim; SMART: recenter; FREE: manual orbit; FOLLOW: auto turn";
 const modes=["auto","low","medium","high"],qualityLabel=m=>({auto:"AUTO",low:"SMOOTH",medium:"BALANCED",high:"SHOWCASE"})[m];const q=button("QUALITY AUTO",()=>{const mode=modes[(modes.indexOf(getSettings(state).quality)+1)%modes.length];configureEnvironment(state,{quality:mode});q.textContent="QUALITY "+qualityLabel(mode);refreshGraphics();});
 const report=document.createElement("p");report.style.cssText="width:100%;white-space:normal;text-align:center;font-size:12px;color:#a9dfdf;";panel.append(report);
 function refreshGraphics(){const r=scene?.graphicsReport?.();if(!r){report.textContent="Renderer diagnostics unavailable";return;}const actual=["SMOOTH","BALANCED","SHOWCASE"][r.quality]||"INITIALIZING",size=r.width&&r.height?r.width+" × "+r.height:"unknown resolution";report.textContent="Active: "+actual+" · "+size+" · HDR "+(r.hdr?"ON":"OFF")+" · "+(compatibility||r.compatibility?"SAFE MODE":r.failed?"EFFECTS FALLBACK":"STANDARD RENDERER");}
 shell.append(panel);
 const settings=hud.registerHudAction({id:"render3d",label:"CAM",onClick:()=>{if(active){q.textContent="QUALITY "+qualityLabel(getSettings(state).quality);refreshGraphics();if(hud.openPluginModal){panel.style.cssText="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:12px;";hud.openPluginModal("CAMERA & GRAPHICS",panel);}else panel.style.display=panel.style.display==="none"?"flex":"none";}else start();}});
 settings.setAttribute("aria-label","Camera controls");
 const status=document.createElement("div");status.style.cssText="position:absolute;inset:0;z-index:31;background:#0c1422;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;";
 const title=document.createElement("strong");title.textContent="VICE GRID VI · OCEAN DRIVE";title.style.cssText="font-size:24px;color:#82e9e4;";
 const message=document.createElement("p");message.setAttribute("role","status");message.textContent="Loading 3D city…";
 const retry=document.createElement("button");retry.className="icon-btn";retry.textContent="RETRY 3D";retry.hidden=true;retry.addEventListener("click",()=>start());status.append(title,message,retry);shell.append(status);
 // An explicit manual-look gesture temporarily suppresses movement-follow.
 function look(dx,dy){targetYaw=yaw;const r=canvas.getBoundingClientRect(),locked=input.isTouch&&mode==="locked"&&input.touchSettings?.swipeLook&&state.player.inVehicleId===null,delta=locked?lockedLookDelta(dx,dy,r.width,r.height,input.touchSettings?.lookSensitivity??1,!!input.touchSettings?.invertLook,!!input.precisionAim):swipeDelta(dx,dy,r.width,r.height,input.touchSettings?.lookSensitivity??1,!!input.touchSettings?.invertLook);targetYaw+=delta.yaw;pitch=clamp(pitch+delta.pitch,locked?AIM_PITCH_MIN:.10,locked?AIM_PITCH_MAX:.68);yaw=targetYaw;basis=null;releasePending=false;manualUntil=clock+1.8;}
 input.thirdPerson=true;
 input.resetTouchMotion=()=>{smoothed={x:0,y:0};wasDirect=false;heldDirect=false;basis=null;releasePending=false;};
 function stop(reason,error=null){if(error){lastError=String(error?.message||error).slice(0,180);compatibility=true;}active=false;input.mobileReset?.();input.projectAim=null;input.pickGround=null;input.cameraLook=null;input.keys.clear();input.mouseDown=false;drag=null;touchLook=false;basis=null;previous=null;panel.style.display="none";const oldScene=scene,oldOverlay=overlay;scene=null;overlay=null;try{previousRecoveries=oldScene?.diagnostics?.()||previousRecoveries;oldScene?.dispose();}catch(err){console.warn("3D cleanup failed",err);}finally{oldOverlay?.remove();}status.style.display="flex";message.textContent=reason+(lastError?" ("+lastError+")":"");retry.textContent=compatibility?"RETRY · SAFE GRAPHICS":"RETRY 3D";retry.hidden=false;settings.textContent="RETRY";}
 async function start(){
  if(active||loading)return;loading=true;settings.disabled=true;retry.hidden=true;status.style.display="flex";message.textContent="Loading 3D city…";
  try{
   const B=await loadEngine();if(!B.Engine.isSupported())throw new Error("WebGL unsupported");
   overlay=document.createElement("canvas");overlay.id="vg-3d-canvas";overlay.setAttribute("aria-hidden","true");overlay.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;";canvas.after(overlay);
   scene=makeScene(B,overlay,state,{compatibility});targetYaw=yaw=state.player.angle;const locked=input.isTouch&&mode==="locked"&&input.touchSettings?.swipeLook;pitch=locked?.12:.28;scene.render(.016,yaw,quality,{pitch,zoom:input.cameraScale,shake:0,locked});
   input.mobileReset?.();input.keys.clear();input.mouseDown=false;
   input.projectAim=(x,y)=>screenVector(x,y,yaw);input.pickGround=(x,y)=>scene?.pick(x,y,canvas.getBoundingClientRect());
   input.cameraLook={start(){touchLook=true;targetYaw=yaw;releasePending=false;manualUntil=clock+1.8;},move:look,end(){touchLook=false;manualUntil=clock+1.8;}};
   previous={x:state.player.x,y:state.player.y};vehicleId=state.player.inVehicleId;
   active=true;status.style.display="none";settings.textContent="CAM";
   const currentOverlay=overlay;overlay.addEventListener("webglcontextlost",e=>{e.preventDefault();if(overlay!==currentOverlay)return;stop("3D graphics context lost. Retry to resume with safer graphics.",new Error("WebGL context lost"));},{once:true});
   toast("MOVE LEFT · SWIPE TO AIM · HOLD BIG FIRE PAD");
  }catch(e){console.warn("VICE GRID 3D",e);stop("Unable to load 3D. Retry with safer graphics.",e);}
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
  setReviewPose(heading,elevation=.12){
   if(!Number.isFinite(heading)||!Number.isFinite(elevation)||state.player.inVehicleId!==null)return false;
   targetYaw=yaw=heading;pitch=clamp(elevation,AIM_PITCH_MIN,AIM_PITCH_MAX);basis=null;
   manualUntil=clock+8;releasePending=false;drag=null;touchLook=false;boomDistance=boomShoulder=null;walkSway=0;
   return true;
  },
  realismReport:()=>scene?.realismReport?.(),
  districtReport:()=>scene?.districtReport?.(),
  districtAnchors:()=>scene?.districtAnchors?.()??[],
  districtFlyby:()=>scene?.districtFlyby?.()===true,
  diagnostics:()=>({compatibility,lastError,recoveries:[...previousRecoveries,...(scene?.diagnostics?.()||[])].slice(-12)}),
  prepareInput(dt){
   clock+=dt;input.aim3d=null;lockedPose=null;
   if(!active||state.paused||state.gameOver||modal()){input.resetTouchMotion();drag=null;touchLook=false;return;}
   if(input.keys.has("q"))look(-dt*220,0);if(input.keys.has("r"))look(dt*220,0);
   const keys=[...input.keys].some(k=>["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k));
   const driving=state.player.inVehicleId!==null;
   const oldMode=mode;mode=input.touchSettings?.cameraMode||mode;if(oldMode!==mode){targetYaw=yaw;pitch=mode==="locked"?.12:.28;input.resetTouchMotion();}if(follow.textContent!==mode.toUpperCase())follow.textContent=mode.toUpperCase();
   const locked=input.isTouch&&!driving&&mode==="locked"&&input.touchSettings?.swipeLook;input.lockedAim=!!locked;
   const direct=input.isTouch&&!driving&&!keys&&input.stickMove.id!==null;
   if(direct&&!heldDirect&&mode!=="follow"){targetYaw=yaw;lastHeading=null;releasePending=false;}
   if(driving||keys||input.mobilePathActive){smoothed={x:0,y:0};wasDirect=false;heldDirect=false;releasePending=false;}
   if(!input.mobileDriving&&(keys||driving&&input.stickMove.id!==null||direct&&mode==="follow")){
    const m=movementIntent(basis,input.moveX,input.moveY,yaw);basis=m.basis;input.moveX=m.x;input.moveY=m.y;
   }else if(!driving&&!keys&&!input.mobilePathActive&&(direct||wasDirect)){
    if(!direct&&heldDirect){releasePending=true;releaseAt=clock+.18;}
    smoothed=smoothMotion(smoothed,direct?{x:input.moveX,y:input.moveY}:{x:0,y:0},dt);
    const m=screenVector(smoothed.x,smoothed.y,yaw);input.moveX=m.x;input.moveY=m.y;basis=null;
   }else basis=null;
   if(direct&&mode!=="follow"){wasDirect=true;releasePending=false;}
   else if(!direct&&Math.hypot(smoothed.x,smoothed.y)<.012)wasDirect=false;
   heldDirect=direct&&mode!=="follow";
   // During swipe-first firing, use the camera heading, not stale aim from a prior gesture.
   if(locked){input.aimX=Math.cos(yaw);input.aimY=Math.sin(yaw);targetYaw=yaw;releasePending=false;}
   else if(!driving&&input.isTouch&&(input.precisionAim||input.manualFiring||input.frameFirePulse)&&(input.touchSettings?.swipeLook||input.stickAim?.id==null||Math.hypot(input.stickAim.dx,input.stickAim.dy)<.14)){
    const p=state.player,aim=assistedAim(Math.cos(yaw),Math.sin(yaw),p,state.enemies,state.world.buildings,input.touchSettings?.aimAssist||0);input.aimX=aim.x;input.aimY=aim.y;
   }
   if(!input.isTouch&&!driving&&(input.mouseDown||input.keys.has(" "))){
    const p=state.player,point=scene.pick(input.mouseX,input.mouseY,canvas.getBoundingClientRect()),dx=point?point.x-p.x:Math.cos(yaw),dy=point?point.y-p.y:Math.sin(yaw),len=Math.hypot(dx,dy);
    if(len>.01){input.aimX=dx/len;input.aimY=dy/len;}
   }
  },
  prepareShot(dt){
   if(active)scene?.prepareEnvironment?.(dt);
   const p=state.player,locked=active&&input.isTouch&&mode==="locked"&&input.touchSettings?.swipeLook&&p.inVehicleId===null&&!state.gameOver&&!state.paused&&!modal();
   if(!locked){input.aim3d=null;lockedPose=null;boomDistance=boomShoulder=null;return;}
   const intended=!!input.precisionAim||!!input.isFiring?.();
   const cafe=state.world.walkingSpeed?.anchors.cafe;
   const sidewalk=!!cafe&&Math.hypot(p.x-cafe.x,p.y-cafe.y)<430&&!intended;
   walkEye+=( (sidewalk?2.49:3.08)-walkEye)*(1-Math.exp(-dt*(intended?20:7)));
   const volumes=cameraVolumes(state,null,p),lift=visualGroundHeight(state.world,p.x,p.y),eye=walkEye+lift;
   const requested=(input.precisionAim?4.2:sidewalk?4.9:6.1)/Math.max(.75,Math.min(1.3,input.cameraScale||1)),clear=Math.max(.25,cameraBoomClearance(p,yaw,requested,eye,eye,volumes));
   boomDistance=boomDistance===null?clear:Math.min(clear,boomDistance+(clear-boomDistance)*(1-Math.exp(-dt*6)));
   const offset=cameraShoulderClearance(p,yaw,boomDistance,walkShoulder*Math.min(input.precisionAim?1.35:1.65,boomDistance*.35),eye,volumes);
   const transitioning=boomShoulder!==null&&boomShoulder*offset<0;
   const candidate=boomShoulder===null?offset:boomShoulder+(offset-boomShoulder)*(1-Math.exp(-dt*12));
   boomShoulder=transitioning?cameraShoulderClearance(p,yaw,boomDistance,candidate,eye,volumes):Math.sign(offset)*Math.min(Math.abs(offset),Math.abs(candidate));
   const intentionalAim=input.precisionAim||input.manualFiring||input.frameFirePulse||input.mouseDown||input.keys.has(" ");
   lockedPose=lockedCameraPose(p.x*WORLD_SCALE,p.y*WORLD_SCALE,yaw,boomDistance,pitch+(intentionalAim||reduceSway?0:walkSway),boomShoulder,9,eye);lockedPose.groundHeight=lift;
   input.aim3d=shotFromPose(state,lockedPose,yaw,state.weapons?getActiveWeapon(state)?.range:1600);
  },
  render(dt){
   if(!active||!scene)return false;
   try{
    const p=state.player,v=state.vehicles.find(v=>v.id===p.inVehicleId&&!v.wrecked),focus=v||p;
    const changed=vehicleId!==p.inVehicleId;vehicleId=p.inVehicleId;
    if(changed){previous={x:focus.x,y:focus.y};input.resetTouchMotion();lastHeading=null;manualUntil=clock;drag=null;touchLook=false;if(v||mode!=="free")targetYaw=focus.angle;if(mode==="locked"&&input.isTouch){pitch=v?.28:.12;if(!v)yaw=targetYaw;}}
    const dx=previous?focus.x-previous.x:0,dy=previous?focus.y-previous.y:0;previous={x:focus.x,y:focus.y};
    const locked=input.isTouch&&!v&&mode==="locked"&&input.touchSettings?.swipeLook;
    const manual=!!drag||touchLook||clock<manualUntil,aiming=!!input.precisionAim||!!input.mouseDown||input.keys.has(" ")||input.manualFiring||input.frameFirePulse||(!locked&&Math.hypot(input.aimX,input.aimY)>.14);
    if(Math.hypot(dx,dy)>.12&&input.stickMove.id!==null&&Math.hypot(input.moveX,input.moveY)>.10)lastHeading=Math.atan2(dy,dx);
    if(!state.paused&&!state.gameOver&&!modal()){
     if(locked){targetYaw=yaw;releasePending=false;}
     else if(!input.isTouch||mode==="follow")targetYaw=followTarget({auto:mode!=="free",manual,aiming,vehicleAngle:v?v.angle:null,dx,dy,target:targetYaw});
     else {const released=releasePending&&clock>=releaseAt;if(released)releasePending=false;targetYaw=mobileFollowTarget({mode,manual,aiming,vehicleAngle:v?v.angle:null,moving:input.stickMove.id!==null,released,lastHeading,target:targetYaw});}
    }
    yaw=followAngle(yaw,targetYaw,dt,v?5:mode==="smart"?3.8:8);input.cameraYaw=yaw;
    const strolling=!v&&!aiming&&!manual&&!reduceSway&&!state.paused&&Math.hypot(dx,dy)>.08;
    if(strolling)walkPhase=(walkPhase+dt*9)%(Math.PI*2);
    walkSway+=( (strolling?Math.sin(walkPhase)*.004:0)-walkSway)*(1-Math.exp(-dt*9));
    const scenePitch=pitch+(v||aiming||manual||reduceSway?0:walkSway);
    const activePose=!!input.precisionAim||input.isFiring?.()||(!locked&&input.stickAim?.id!=null);
    scene.render(dt,yaw,quality,{pitch:scenePitch,zoom:input.cameraScale,shake:input.cameraShake?state.camera.shake:0,precision:!!input.precisionAim&&!v,playerAiming:activePose&&!v,locked,lockedPose,aim3d:input.aim3d});if(report.isConnected&&panel.getClientRects?.().length&&Math.floor(clock*2)!==Math.floor((clock-dt)*2))refreshGraphics();
    if(locked)input.reticlePoint=null;else try{input.reticlePoint=scene.aimPoint(p,canvas.getBoundingClientRect());}catch(e){input.reticlePoint={visible:false};}return true;
   }catch(e){console.warn("3D render failure",e);stop("3D rendering interrupted. Retry to resume with safer graphics.",e);return false;}
  }
 };
}
