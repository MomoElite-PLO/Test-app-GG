import { TOUCH_DEFAULTS } from "../core/mobileInput.js";
import { audio } from "../audio/audio.js";
import { getActiveWeapon, selectWeapon, selectExperimentalWeapon } from "../weapons/selection.js";
import { ammoRemaining, weaponSession } from "../weapons/sandboxSettings.js";
import { EXPERIMENTAL_WEAPONS } from "../weapons/experimentalCatalog.js";
import { getActiveVehicle } from "../vehicles/vehicles.js";
import { getDistrictAt } from "../map/districts.js";
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const set=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
function btn(text,fn){const b=el("button","vg-btn",text);b.type="button";b.addEventListener("click",fn);return b;}
function icon(w){
 const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 64 26");s.setAttribute("aria-hidden","true");
 const shape=document.createElementNS(s.namespaceURI,"path");const d=w.energy?"M5 8H18L24 3H49L58 9V17H39L34 24H25L26 16H5Z":w.role==="SIDEARM"||w.stealth?"M7 5H47V8H58V14H29L24 24H13L15 14H7Z":w.explosive?"M4 11L15 5H53L62 11L53 17H35L31 24H24L25 17H4Z":"M3 10H14V6H43V9H61V13H42L37 24H27L30 15H15L7 20H3Z";
 shape.setAttribute("d",d);shape.setAttribute("fill",w.color||"#a9efff");s.append(shape);return s;
}
export function premiumHud({state,events,hud,input}){
 if(typeof document==="undefined"||!hud||!input)return {};
 const sheet=el("link");sheet.rel="stylesheet";sheet.href=new URL("./premium.css?v=3d-4.1.1",import.meta.url).href;document.head.append(sheet);
 const shell=$("game-shell");shell.classList.add("vg-premium");
 const toast=el("div","vg-notice");toast.setAttribute("aria-live","polite");shell.append(toast);
 let timeout,priorCash=state.player.cash,priorHp=state.player.hp,priorArmor=state.player.armor,priorDistrict=getDistrictAt(state.player.x,state.player.y).name;
 const notify=(s)=>{set(toast,s);toast.classList.add("show");clearTimeout(timeout);timeout=setTimeout(()=>toast.classList.remove("show"),2200);};
 const heat=el("div","vg-heat");$("wanted-stars").after(heat);
 const ammo=el("span","vg-ammo");$("active-weapon-pill").append(ammo);
 const quick=el("div","vg-quick");$("weapon-bar-wrap").append(quick);
 let previous={index:state.player.weaponIndex},current={index:state.player.weaponIndex};
 const switchBack=()=>{const p=previous;if(p.id){if(!selectExperimentalWeapon(state,p.id))selectWeapon(state,p.index);}else selectWeapon(state,p.index);};
 const wheelBtn=btn("WEAPON WHEEL",()=>{$("weapon-drawer").classList.toggle("hidden");});quick.append(wheelBtn,btn("QUICK ↔",switchBack));
 const swipe=$("active-weapon-pill");swipe.classList.add("vg-swipe-weapon");swipe.title="Swipe to cycle equipped weapons";let swipeStart=null,swipedAt=-Infinity;swipe.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;swipe.setPointerCapture(e.pointerId);swipeStart={id:e.pointerId,x:e.clientX,y:e.clientY};});swipe.addEventListener("pointerup",e=>{if(!swipeStart||e.pointerId!==swipeStart.id)return;const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)<30||Math.abs(dx)<Math.abs(dy)*1.3)return;swipedAt=performance.now();const list=[...state.weapons,...(weaponSession(state).settings.experimental?EXPERIMENTAL_WEAPONS:[])],i=list.findIndex(w=>w.id===getActiveWeapon(state).id),j=(i+(dx<0?1:-1)+list.length)%list.length;if(j<state.weapons.length)selectWeapon(state,j);else selectExperimentalWeapon(state,list[j].id);});swipe.addEventListener("pointercancel",()=>swipeStart=null);swipe.addEventListener("click",()=>{if(performance.now()-swipedAt>350)$("weapon-drawer").classList.toggle("hidden");});swipe.setAttribute("role","button");swipe.setAttribute("tabindex","0");swipe.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();$("weapon-drawer").classList.toggle("hidden");}});
 const drawer=$("weapon-drawer"),grid=$("weapon-grid"),title=drawer.querySelector("h2");title.textContent="WEAPON SELECT";
 const wheel=el("div","vg-wheel");grid.before(wheel);
 const middle=el("div","vg-wheel-center"),middleName=el("strong"),middleAmmo=el("small");middle.append(middleName,middleAmmo);wheel.append(middle);
 const fallback=btn("LIST VIEW",()=>{const list=grid.classList.toggle("vg-list");wheel.hidden=list;fallback.textContent=list?"WHEEL VIEW":"LIST VIEW";});wheel.after(fallback);const lastBtn=btn("LAST WEAPON ↔",()=>{switchBack();drawer.classList.add("hidden");});fallback.after(lastBtn);
 let slots=[],lastExperimental=null;
 function buildWheel(){
  for(const b of slots)b.remove();slots=[];for(const b of grid.querySelectorAll(".vg-experimental-list"))b.remove();const session=weaponSession(state),weapons=[...state.weapons,...(session.settings.experimental?EXPERIMENTAL_WEAPONS:[])];lastExperimental=session.settings.experimental;
  weapons.forEach((w,i)=>{const b=btn("",()=>{if(i<state.weapons.length)selectWeapon(state,i);else selectExperimentalWeapon(state,w.id);drawer.classList.add("hidden");});b.classList.add("vg-wheel-slot");b.style.setProperty("--x",50+39*Math.sin(i*2*Math.PI/weapons.length)+"%");b.style.setProperty("--y",50-39*Math.cos(i*2*Math.PI/weapons.length)+"%");b.setAttribute("aria-label",w.name);b.append(icon(w),el("strong","",w.short),el("small","",w.role),el("span","vg-slot-ammo"));b.dataset.weapon=w.id;wheel.append(b);slots.push(b);if(w.energy){const card=btn(w.name,()=>{selectExperimentalWeapon(state,w.id);drawer.classList.add("hidden");});card.classList.add("weapon-card","vg-experimental-list");card.dataset.weapon=w.id;card.append(el("small","",w.role));grid.append(card);}});
 }
 buildWheel();
 const vehicle=el("section","vg-vehicle");vehicle.hidden=true;const carName=el("strong"),speed=el("div","vg-speed"),condition=el("div","vg-condition"),conditionFill=el("i");condition.append(conditionFill);
 const exit=btn("EXIT",()=>{input.justPressedCar=true;});const carActions=el("div","vg-car-actions");const horn=btn("HORN",()=>audio.playTone(290,260,.24,"triangle",.1));const brake=btn("H-BRAKE",()=>{});brake.setAttribute("aria-label","Hold handbrake");brake.addEventListener("pointerdown",e=>{e.preventDefault();brake.setPointerCapture(e.pointerId);input.handbrake=true;});for(const t of ["pointerup","pointercancel","lostpointercapture"])brake.addEventListener(t,()=>input.handbrake=false);carActions.append(horn,brake,exit);const driveHelp=el("small","","");vehicle.append(carName,speed,driveHelp,el("small","","VEHICLE CONDITION"),condition,carActions);shell.append(vehicle);
 const action=btn("ENTER VEHICLE",()=>{input.justPressedCar=true;});action.classList.add("vg-context");action.hidden=true;shell.append(action);
 const objective=el("section","vg-objective");const disclosure=btn("CITY OBJECTIVES ▾",()=>{body.hidden=!body.hidden;disclosure.textContent=body.hidden?"CITY OBJECTIVES ▸":"CITY OBJECTIVES ▾";});const body=el("div","vg-objective-body");body.hidden=true;body.append(el("strong","","FREE ROAM"),el("p","","Explore Vice City. Visit the safe house to heal or Ammu-Nation to resupply."),btn("OPEN CITY MAP",()=>{$("fullmap-modal").classList.remove("hidden");}));objective.append(disclosure,body);shell.append(objective);
 const settings=hud.registerHudAction({id:"ui-controls",label:"HUD",onClick(){
  const panel=el("div","vg-settings");
  function range(label,min,max,step,value,onchange){const row=el("label"),caption=el("span","",label),r=el("input");r.type="range";r.min=min;r.max=max;r.step=step;r.value=value;r.addEventListener("input",()=>onchange(+r.value));row.append(caption,r);panel.append(row);}
  const ts=input.touchSettings;
  function toggle(label,key){const row=el("label"),c=el("input");c.type="checkbox";c.checked=ts[key];c.addEventListener("change",()=>{ts[key]=c.checked;input.mobileReset();input.saveTouchPreferences?.();});row.append(c,el("span","",label));panel.append(row);}
  range("Joystick size (px)",90,170,5,ts.joystickSize,v=>{ts.joystickSize=v;input.saveHudLayout?.();});
  toggle("Swipe camera (recommended; off = twin stick)","swipeLook");
  range("Look sensitivity",.35,2.5,.05,ts.lookSensitivity,v=>{ts.lookSensitivity=v;input.saveTouchPreferences?.();});
  range("Driving look sensitivity",.45,2,.05,ts.drivingLookSensitivity??1,v=>{ts.drivingLookSensitivity=v;input.saveTouchPreferences?.();});
  range("Driving steering sensitivity",.45,2,.05,ts.drivingSteerSensitivity??1,v=>{ts.drivingSteerSensitivity=v;input.saveTouchPreferences?.();});
  toggle("Invert vehicle steering","invertSteering");
  toggle("Invert vertical look","invertLook");
  toggle("Move joystick base beyond thumb range","followThumb");
  toggle("Automatic firing (twin-stick mode)","autoFire");
  range("Auto-fire threshold",.18,.85,.01,ts.fireThreshold,v=>ts.fireThreshold=v);
  range("Aim assist (legacy modes only)",0,1,.05,ts.aimAssist,v=>ts.aimAssist=v);
  toggle("Tap-to-move mode","tapMove");toggle("Automatic sprint","autoSprint");
  range("Sprint threshold",.8,1,.01,ts.sprintThreshold,v=>ts.sprintThreshold=v);
  
  
  range("Camera zoom",.75,1.3,.05,input.cameraScale||1,v=>input.cameraScale=v);
  range("Movement sensitivity",0.55,1.5,.05,input.touchSensitivity||1,v=>input.touchSensitivity=v);
  range("Control horizontal inset",8,46,2,Number(shell.dataset.inset||16),v=>{shell.dataset.inset=v;shell.style.setProperty("--vg-stick-inset",v+"px");});
  range("Control vertical offset",0,70,5,Number(shell.dataset.offset||0),v=>{shell.dataset.offset=v;shell.style.setProperty("--vg-stick-offset",v+"px");});
  const haptic=el("label"),check=el("input");check.type="checkbox";check.checked=!!input.haptic;check.addEventListener("change",()=>input.haptic=check.checked);haptic.append(check,el("span","","Haptic feedback (supported devices only)"));panel.append(haptic);
  const shake=el("label"),shakeCheck=el("input");shakeCheck.type="checkbox";shakeCheck.checked=input.cameraShake!==false;shakeCheck.addEventListener("change",()=>input.cameraShake=shakeCheck.checked);shake.append(shakeCheck,el("span","","Camera shake"));panel.append(shake);
  const reset=btn("RESET CONTROLS",()=>{Object.assign(input.touchSettings,TOUCH_DEFAULTS,{cameraMode:"locked"});input.mobileReset();input.saveHudLayout?.();input.cameraScale=1;input.cameraShake=true;input.touchSensitivity=1;input.haptic=false;delete shell.dataset.inset;delete shell.dataset.offset;shell.style.removeProperty("--vg-stick-inset");shell.style.removeProperty("--vg-stick-offset");hud.closePluginModal();});panel.append(reset);hud.openPluginModal("HUD & TOUCH CONTROLS",panel);
 }});
 const offWeapon=events.on("weapon:changed",({index,weapon})=>{const next=weapon?.energy?{index,id:weapon.id}:{index};if(next.id!==current.id||next.index!==current.index){previous=current;current=next;}});
 const offVehicle=events.on("vehicle:toggle",({inVehicle,vehicle})=>{notify(inVehicle?vehicle.name:"ON FOOT");});
 function update(){
  const p=state.player,w=getActiveWeapon(state),n=ammoRemaining(state,w.id),a=n===Infinity?"∞":String(n);
  set(ammo,a+" AMMO");set(middleName,w.name);set(middleAmmo,w.role+" · "+a);if(lastExperimental!==weaponSession(state).settings.experimental)buildWheel();
  if(!drawer.classList.contains("hidden")){[...grid.children].forEach((b,i)=>b.classList.toggle("active",b.dataset.weapon?b.dataset.weapon===w.id:!w.energy&&i===state.player.weaponIndex));}
  if(!drawer.classList.contains("hidden"))for(const b of slots){b.classList.toggle("active",b.dataset.weapon===w.id);const count=ammoRemaining(state,b.dataset.weapon);set(b.querySelector(".vg-slot-ammo"),count===Infinity?"∞":String(count));}
  const delta=Math.floor(p.cash)-Math.floor(priorCash);if(delta)notify((delta>0?"+$":"−$")+Math.abs(delta).toLocaleString());priorCash=p.cash;
  const district=getDistrictAt(p.x,p.y).name;if(district!==priorDistrict){priorDistrict=district;notify(district);}
  if(p.hp<priorHp||p.armor<priorArmor){const status=$("hud-top-right");status.classList.remove("vg-hit");void status.offsetWidth;status.classList.add("vg-hit");}priorHp=p.hp;priorArmor=p.armor;
  set(heat,p.wanted>0?(p.wantedDecayTimer<=0?"LOSING HEAT":"VCPD PURSUIT"):"NO ACTIVE PURSUIT");$("wanted-stars").classList.toggle("vg-decay",p.wanted>0&&p.wantedDecayTimer<=0);
  const car=getActiveVehicle(state);vehicle.hidden=!car;if(!car)input.handbrake=false;shell.classList.toggle("vg-driving",!!car);
  
  if(car){set(carName,car.name);set(speed,(car.speed<-.15?"R":car.speed>.15?"D":"N")+" · "+Math.round(Math.abs(car.speed))+" u/s");set(driveHelp,input.isTouch?"HOLD BRAKE TO REVERSE":"W/S · GAS/REVERSE · A/D STEER");conditionFill.style.width=Math.max(0,Math.min(100,car.hp/car.maxHp*100))+"%";brake.classList.toggle("active",input.handbrake||input.keys.has("shift"));}
  const nearby=!car&&state.vehicles.some(v=>!v.wrecked&&Math.hypot(v.x-p.x,v.y-p.y)<58);
  action.hidden=!nearby||input.isTouch;set(action,"ENTER VEHICLE · E");
  
 }
 const drawerObserver=typeof MutationObserver!=="undefined"?new MutationObserver(()=>{if(!drawer.classList.contains("hidden"))update();}):null;drawerObserver?.observe(drawer,{attributes:true,attributeFilter:["class"]});
 update();
 return {update,dispose(){drawerObserver?.disconnect();clearTimeout(timeout);offWeapon();offVehicle();sheet.remove();settings.remove();for(const x of [toast,heat,ammo,quick,wheel,fallback,lastBtn,vehicle,action,objective])x.remove();shell.classList.remove("vg-premium");}};
}
