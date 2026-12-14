import {loadHud,saveHud,defaultHud,normalizeHud,pointInLayout,compassHeading,reticleGap,CONTROL_IDS} from "./hudLayout.js";
import {getActiveWeapon} from "../weapons/selection.js";
import {ammoRemaining} from "../weapons/sandboxSettings.js";
import {contextAction} from "../core/touchMath.js";
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;};
const button=(label,fn)=>{const b=el("button","vg-btn",label);b.type="button";b.addEventListener("click",fn);return b;};
function weaponThumbnail(w){
 const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 64 26");s.setAttribute("aria-hidden","true");
 const p=document.createElementNS(s.namespaceURI,"path");
 p.setAttribute("d",w.energy?"M5 8H18L24 3H49L58 9V17H39L34 24H25L26 16H5Z":w.role==="SIDEARM"||w.stealth?"M7 5H47V8H58V14H29L24 24H13L15 14H7Z":w.explosive?"M4 11L15 5H53L62 11L53 17H35L31 24H24L25 17H4Z":"M3 10H14V6H43V9H61V13H42L37 24H27L30 15H15L7 20H3Z");p.setAttribute("fill",w.color||"#a9efff");s.append(p);return s;
}
export function hud3d({state,input,hud,events}){
 if(typeof document==="undefined"||!input||!hud)return {};
 const shell=$("game-shell"),root=$("mobile-controls"),sheet=el("link");sheet.rel="stylesheet";sheet.href=new URL("./thirdPerson.css?v=3d-4.1.1",import.meta.url).href;document.head.append(sheet);shell.classList.add("vg-third-person");
 let cfg;try{cfg=loadHud(localStorage);}catch{cfg=defaultHud();}input.touchSettings.joystickSize=cfg.joystickSize;for(const k of ["swipeLook","lookSensitivity","drivingLookSensitivity","drivingSteerSensitivity","invertSteering","invertLook","cameraMode"])input.touchSettings[k]=cfg[k];
 input.precisionAim=false;
 const aim=button("AIM",()=>{if(state.player.inVehicleId!==null)return;input.precisionAim=!input.precisionAim;aim.setAttribute("aria-pressed",String(input.precisionAim));});aim.className="vg3-precision";aim.setAttribute("aria-pressed","false");root.append(aim);
 const compass=el("div","vg3-compass"),build=el("div","vg3-build","3D · V4.1.1"),reticle=el("div","vg3-reticle");reticle.setAttribute("aria-hidden","true");
 for(let i=0;i<4;i++)reticle.append(el("i","vg3-line vg3-line-"+i));reticle.append(el("b","vg3-dot"));
 shell.append(compass,build,reticle);
 const controls={move:$("stick-move"),aim:$("stick-aim"),fire:root.querySelector(".vg-touch-fire"),action:$("btn-mobile-car"),precision:aim};
 const status=el("span","vg3-ammo-detail"),weaponIcon=el("span","vg3-weapon-icon");$("active-weapon-pill").prepend(weaponIcon);$("active-weapon-pill").append(status);
 const hint=button("",()=>input.performContext?.());hint.className="vg3-context-detail";shell.append(hint);
 const modal=()=>[...document.querySelectorAll(".modal-backdrop")].some(x=>!x.classList.contains("hidden"));
 const mode=()=>innerWidth>innerHeight?"landscape":"portrait";
 function persist(){cfg.joystickSize=input.touchSettings.joystickSize;for(const k of ["swipeLook","lookSensitivity","drivingLookSensitivity","drivingSteerSensitivity","invertSteering","invertLook","cameraMode"])cfg[k]=input.touchSettings[k];try{saveHud(localStorage,cfg);}catch{}}
 input.saveHudLayout=()=>{persist();apply();};input.saveTouchPreferences=persist;
 function apply(){
  shell.style.setProperty("--vg3-opacity",cfg.opacity);shell.style.setProperty("--vg3-scale",cfg.scale);shell.classList.toggle("vg3-left",cfg.leftHand);input.leftHand=cfg.leftHand;
  input.touchSettings.joystickSize=cfg.joystickSize;
  for(const id of CONTROL_IDS){const b=controls[id];if(!b)continue;const p=cfg.positions[mode()][id];
   if(!p){b.classList.remove("vg3-custom");b.style.removeProperty("--vg3-x");b.style.removeProperty("--vg3-y");continue;}
   const w=innerWidth,h=innerHeight,r=b.getBoundingClientRect(),safe=20;
   const q=pointInLayout(p.x*w,p.y*h,w,h,(r.width||60)/2+safe,(r.height||60)/2+safe);
   b.classList.add("vg3-custom");b.style.setProperty("--vg3-x",q.x+"px");b.style.setProperty("--vg3-y",q.y+"px");
  }
 }
 const resize=()=>apply();window.addEventListener("resize",resize);apply();
 const edit=hud.registerHudAction({id:"ui-layout3d",label:"LAYOUT",onClick(){
  const panel=el("div","vg3-editor"),description=el("p","","Drag controls on the preview. The larger FIRE pad also lets you drag to aim. Portrait and landscape save separately.");panel.append(description);
  const screen=el("div","vg3-editor-screen");panel.append(screen);
  let orientation=mode();const defaults={move:{x:.17,y:.79},aim:{x:.83,y:.79},fire:{x:.83,y:.69},action:{x:.65,y:.8},precision:{x:.84,y:.91}},dots={};
  function refresh(){screen.dataset.orientation=orientation;for(const id of CONTROL_IDS){const d=dots[id],p=cfg.positions[orientation][id]||{x:cfg.leftHand?1-defaults[id].x:defaults[id].x,y:defaults[id].y};d.style.left=p.x*100+"%";d.style.top=p.y*100+"%";d.style.opacity=id==="aim"&&cfg.swipeLook?.3:cfg.opacity;d.style.width=(id==="move"||id==="aim"?42*cfg.joystickSize/130:(id==="fire"?52:34)*cfg.scale)+"px";d.style.height=d.style.width;}}
  for(const id of CONTROL_IDS){const d=button(id.toUpperCase(),()=>{});d.className="vg3-editor-dot";if(id==="aim")d.title="Optional twin-stick mode";screen.append(d);dots[id]=d;let held=null;
   d.addEventListener("pointerdown",e=>{held=e.pointerId;d.setPointerCapture(held);e.preventDefault();});
   d.addEventListener("pointermove",e=>{if(e.pointerId!==held)return;const r=screen.getBoundingClientRect();cfg.positions[orientation][id]={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};cfg=normalizeHud(cfg);refresh();apply();persist();});
   for(const ev of ["pointerup","pointercancel","lostpointercapture"])d.addEventListener(ev,()=>held=null);
  }
  const select=el("select");for(const o of ["portrait","landscape"]){const opt=el("option","",o);opt.value=o;select.append(opt);}select.value=orientation;select.addEventListener("change",()=>{orientation=select.value;refresh();});panel.append(select);
  function range(label,key,min,max,step){const l=el("label"),s=el("span","",label),i=el("input");i.type="range";i.min=min;i.max=max;i.step=step;i.value=cfg[key];i.addEventListener("input",()=>{cfg[key]=+i.value;apply();persist();refresh();});l.append(s,i);panel.append(l);}
  range("Control opacity","opacity",.2,1,.05);range("Action button size","scale",.7,1.5,.05);range("Joystick size","joystickSize",90,170,5);
  const left=el("label"),check=el("input");check.type="checkbox";check.checked=cfg.leftHand;check.addEventListener("change",()=>{cfg.leftHand=check.checked;input.mobileReset?.();apply();persist();refresh();});left.append(check,el("span","","Left-handed layout (default controls mirrored)"));panel.append(left);
  panel.append(button("RESET LAYOUT",()=>{cfg=defaultHud();for(const k of ["swipeLook","lookSensitivity","drivingLookSensitivity","drivingSteerSensitivity","invertSteering","invertLook","cameraMode"])input.touchSettings[k]=cfg[k];input.mobileReset?.();apply();persist();hud.closePluginModal();}),button("DONE",()=>hud.closePluginModal()));refresh();hud.openPluginModal("3D CONTROL LAYOUT",panel);
 }});
 let shotUntil=0;const offShot=events.on("player:shoot",()=>{shotUntil=state.time+.12;});
 const off=events.on("vehicle:toggle",()=>{input.precisionAim=false;aim.setAttribute("aria-pressed","false");});
 function update(){
  const p=state.player,driving=p.inVehicleId!==null,w=getActiveWeapon(state),n=ammoRemaining(state,w.id),a=contextAction(state),blocked=modal()||state.gameOver||state.paused;
  if(driving||blocked)input.precisionAim=false;
  aim.hidden=driving;aim.setAttribute("aria-pressed",String(input.precisionAim));
  const heading=compassHeading(input.cameraYaw??p.angle);compass.textContent=heading.name+"  "+String(heading.deg).padStart(3,"0")+"°";
  const firing=input.isFiring(),precise=!!input.precisionAim;reticle.hidden=driving||blocked;reticle.classList.toggle("precise",precise);reticle.classList.toggle("firing",firing);reticle.classList.toggle("shot",state.time<shotUntil);
  reticle.style.setProperty("--gap",reticleGap({moving:input.touchSettings.cameraMode==="locked"?0:Math.hypot(input.moveX,input.moveY),firing,precision:precise})+"px");
  const locked=input.isTouch&&input.touchSettings.swipeLook&&input.touchSettings.cameraMode==="locked";reticle.classList.toggle("vg3-fixed",locked);const pos=locked?null:input.reticlePoint;reticle.style.left=pos&&Number.isFinite(pos.x)?pos.x+"px":"50%";reticle.style.top=pos&&Number.isFinite(pos.y)?pos.y+"px":"50%";
  if(!locked&&pos?.visible===false)reticle.hidden=true;
  if(weaponIcon.dataset.weapon!==w.id){weaponIcon.dataset.weapon=w.id;weaponIcon.replaceChildren(weaponThumbnail(w));}status.textContent=(w.spinUpTime&&p.spinUp>0&&p.spinUp<w.spinUpTime)?"CHARGE "+Math.round(p.spinUp/w.spinUpTime*100)+"%":n===0?"EMPTY · RESUPPLY":n===Infinity?"UNLIMITED":"TOTAL AMMO";
  hint.hidden=blocked||a.kind==="none";hint.textContent=a.kind==="vehicle"?(driving?"EXIT VEHICLE":"ENTER NEARBY VEHICLE"):a.kind==="pickup"?"COLLECT NEARBY ITEM":a.kind==="safehouse"?"SAFE HOUSE · HEAL / SAVE":"AMMU-NATION · RESUPPLY";
  controls.action.hidden=a.kind==="none";controls.action.setAttribute("aria-label",hint.textContent||"Context action");hint.classList.toggle("vg3-desktop-action",!input.isTouch);
  if(input.touchSettings.joystickSize!==cfg.joystickSize){cfg.joystickSize=input.touchSettings.joystickSize;persist();}
 }
 return {update,dispose(){off();offShot();window.removeEventListener("resize",resize);for(const x of [sheet,aim,compass,build,reticle,status,weaponIcon,hint,edit])x.remove();}};
}
