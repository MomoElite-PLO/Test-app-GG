import { EXPERIMENTAL_WEAPONS } from "./experimentalCatalog.js";
import { getActiveWeapon, selectWeapon, selectExperimentalWeapon } from "./selection.js";
import { DEFAULT_SETTINGS, weaponSession, ammoRemaining, refillAmmo } from "./sandboxSettings.js";
const options=[
  ["unlimitedAmmo","Unlimited ammunition","Off enables a finite session reserve. Refill here or at Ammu-Nation."],
  ["fastFire","Rapid-fire sandbox","Caps slower firing intervals at 0.06 seconds."],
  ["instantSpin","Instant spin-up","Skip weapon warm-up."],
  ["experimental","Experimental weapons","Enable Vortex and Arcstorm."],
  ["enhanced","Enhanced combat effects","Weapon-specific trails, flashes and impacts."],
  ["reduced","Reduced effects mode","Reduce glow layers and cap extra effects."],
];
export function makeArsenalMenu(state,hud){
  const s=weaponSession(state),root=document.createElement("div");
  root.style.cssText="display:grid;gap:10px;max-height:65vh;overflow-y:auto;padding:4px;";
  const heading=document.createElement("p");heading.textContent="COMBAT SANDBOX · Session settings · Original 10 slots preserved";root.append(heading);
  const active=document.createElement("p");
  const refresh=()=>{const w=getActiveWeapon(state),n=ammoRemaining(state,w.id);active.textContent="Equipped: "+w.name+" · Ammo: "+(n===Infinity?"∞":n);};
  refresh();root.append(active);
  const buttons=[];
  for(const w of EXPERIMENTAL_WEAPONS){
    const b=document.createElement("button");b.type="button";b.className="weapon-card";b.style.cssText="min-height:68px;text-align:left;border-color:"+w.color;
    const name=document.createElement("strong"),desc=document.createElement("p");name.textContent=w.name;name.style.color=w.color;desc.textContent=w.description;
    b.append(name,desc);b.disabled=!s.settings.experimental;b.addEventListener("click",()=>{if(selectExperimentalWeapon(state,w.id))hud.closePluginModal();});root.append(b);buttons.push(b);
  }
  const back=document.createElement("button");back.type="button";back.className="weapon-card";back.textContent="Return to conventional weapon";
  back.addEventListener("click",()=>{selectWeapon(state,state.player.weaponIndex);hud.closePluginModal();});root.append(back);
  const checks=[];
  for(const [key,label,desc] of options){
    const row=document.createElement("label");row.style.cssText="display:flex;align-items:center;gap:12px;min-height:48px;padding:8px;border:1px solid #39405b;border-radius:8px;";
    const input=document.createElement("input");input.type="checkbox";input.checked=s.settings[key];input.style.cssText="width:22px;height:22px;flex-shrink:0;accent-color:#00f0ff;";
    const body=document.createElement("span"),title=document.createElement("strong"),detail=document.createElement("small");title.textContent=label;detail.textContent=desc;detail.style.cssText="display:block;opacity:.8;";
    body.append(title,detail);row.append(input,body);root.append(row);checks.push([key,input]);
    input.addEventListener("change",()=>{s.settings[key]=input.checked;if(key==="experimental"){if(!input.checked&&s.selected)selectWeapon(state,state.player.weaponIndex);for(const b of buttons)b.disabled=!input.checked;}refresh();});
  }
  const refill=document.createElement("button");refill.type="button";refill.className="weapon-card";refill.textContent="Refill session ammo";refill.addEventListener("click",()=>{refillAmmo(state);refresh();});
  const reset=document.createElement("button");reset.type="button";reset.className="weapon-card";reset.textContent="Reset sandbox defaults";reset.addEventListener("click",()=>{Object.assign(s.settings,DEFAULT_SETTINGS);refillAmmo(state);for(const [key,check] of checks)check.checked=s.settings[key];for(const b of buttons)b.disabled=false;refresh();});
  root.append(refill,reset);return root;
}
