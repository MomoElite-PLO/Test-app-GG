import {COAST_PAINT} from "../environment/walkingProgress.js";
import {VEHICLE_CATALOG,vehicleSpec} from "./vehicleCatalog.js";
import {openMotorStudio} from "../render3d/vehicles/showroom.js";
import {PAINTS,TRIMS,WHEELS,FAVORITE_LIMIT,garageState,sanitizeBuild,unlockTier,buildSignature} from "./garage.js";
import {saveProfile} from "../persistence/profile.js";

export const features=[{id:"vehicles:motor-studio",init({state,hud,events}){
 if(typeof document==="undefined"||!hud?.registerHudAction)return {};
 state.garage=garageState(state.garage);
 const cars=new Set();
 function updateCars(){
  const car=state.vehicles.find(v=>v.id===state.player.inVehicleId);
  if(car)cars.add(car);
  for(const v of cars) {
   if(!state.vehicles.includes(v)){cars.delete(v);continue;}
   v.garageBuild=state.garage.equipped[vehicleSpec(v).id]||null;
  }
 }
 let controller;
 const action=hud.registerHudAction({id:"vehicles-motor-studio",label:"MOTOR STUDIO",onClick(){
  const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
  const panel=node("div");panel.style.cssText="display:grid;gap:10px;padding:6px;max-height:72dvh;overflow:auto;touch-action:pan-y;color:#e6faff";
  const canvas=node("canvas");canvas.width=520;canvas.height=295;canvas.setAttribute("aria-label","Interactive preview: drag to orbit the car");
  canvas.style.cssText="width:100%;max-width:520px;aspect-ratio:52/29.5;justify-self:center;background:#152635;border:1px solid #617e8d;border-radius:12px;touch-action:none";panel.append(canvas);
  const status=node("small","Loading Motor Studio…"),feedback=node("div");feedback.setAttribute("role","status");
  feedback.style.cssText="min-height:1.2em;color:#73edda";panel.append(status,feedback);
  const car=state.vehicles.find(v=>v.id===state.player.inVehicleId);
  const initial=car?VEHICLE_CATALOG.indexOf(vehicleSpec(car)):0;
  const cfg={index:Math.max(0,initial),damage:0,door:"none",hood:false,trunk:false,light:"studio"};
  const factory=()=>sanitizeBuild({modelId:VEHICLE_CATALOG[cfg.index].id});
  cfg.build={...(state.garage.equipped[factory().modelId]||factory())};
  const tuning=node("section");tuning.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:5px 12px;padding:9px 10px;border:1px solid #345567;border-radius:12px;background:#0e2638";panel.append(tuning);
  function row(name,control,parent=tuning){const l=node("label");l.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:44px";l.append(node("span",name),control);parent.append(l);}
  function select(items,change){
   const s=node("select");
   s.style.cssText="min-height:44px;max-width:70%;background:#162f43;color:white;border:1px solid #607e90;border-radius:7px";
   for(const [value,label] of items){const o=node("option",label);o.value=value;s.append(o);}
   s.addEventListener("change",()=>change(s.value));return s;
  }
  function button(text,fn){const b=node("button",text);b.type="button";b.style.cssText="min-height:44px;padding:6px 12px;border:1px solid #52b0ad;border-radius:9px;background:#123e50;color:#e6faff;font-weight:750";b.addEventListener("click",fn);return b;}
  const model=select(VEHICLE_CATALOG.map((v,i)=>[i,v.name]),v=>{cfg.index=Number(v);cfg.build={...(state.garage.equipped[factory().modelId]||factory())};sync();});model.value=cfg.index;row("Model",model);
  const paint=select(Object.entries(PAINTS),paint=>{cfg.build={...cfg.build,paint};sync();});row("Paint",paint);
  const trim=select(Object.entries(TRIMS),trim=>{cfg.build={...cfg.build,trim};sync();});row("Trim",trim);
  const wheel=select(Object.entries(WHEELS),wheel=>{cfg.build={...cfg.build,wheel};sync();});row("Wheels",wheel);
  row("Lighting",select([["studio","Studio"],["daylight","Daylight"]],light=>cfg.light=light));
  const equip=button("Equip for this model",()=>{
   const build=sanitizeBuild(cfg.build);if(!build||locked(build))return;
   state.garage.equipped[build.modelId]=build;updateCars();saveProfile(state);
   feedback.textContent="Equipped. This finish appears when you drive this model.";
   events?.emit("garage:equipped",{modelId:build.modelId});
  });
  const bar=node("div");bar.style.cssText="display:flex;flex-wrap:wrap;gap:8px";bar.append(equip);
  bar.append(button("Save favorite",()=>{
   const build=sanitizeBuild(cfg.build);
   if(state.garage.favorites.some(x=>buildSignature(x)===buildSignature(build))) {feedback.textContent="Already in favorites.";return;}
   if(state.garage.favorites.length>=FAVORITE_LIMIT){feedback.textContent="All six slots are full. Remove a favorite first.";return;}
   state.garage.favorites.push(build);saveProfile(state);showFavorites();feedback.textContent="Saved to favorites.";
  }),button("Factory reset",()=>{
   delete state.garage.equipped[factory().modelId];cfg.build=factory();updateCars();saveProfile(state);sync();feedback.textContent="Factory finish restored.";
  }));panel.append(bar);
  const favorites=node("div");favorites.style.cssText="display:grid;gap:5px";panel.append(favorites);
  const names=b=>[PAINTS[b.paint],TRIMS[b.trim],WHEELS[b.wheel]].join(" / ");
  function showFavorites(){
   favorites.replaceChildren(node("strong","Favorites · "+state.garage.favorites.length+" / "+FAVORITE_LIMIT));
   for(const [index,build] of state.garage.favorites.entries()){
    const line=node("div");line.style.cssText="display:flex;flex-wrap:wrap;gap:6px";
    const name=VEHICLE_CATALOG.find(m=>m.id===build.modelId).name;
    const pick=button(name+" · "+names(build),()=>{cfg.index=VEHICLE_CATALOG.findIndex(m=>m.id===build.modelId);cfg.build={...build};sync();feedback.textContent="Favorite loaded for preview.";});
    const erase=button("Remove",()=>{state.garage.favorites.splice(index,1);saveProfile(state);showFavorites();feedback.textContent="Favorite removed.";});erase.setAttribute("aria-label","Remove favorite "+name+" "+names(build));
    line.append(pick,erase);favorites.append(line);
   }
  }
  const milestones=()=>state.activityProgress?.completed?.length||0;
  const locked=build=>unlockTier(build)>milestones()||(build?.paint===COAST_PAINT&&!state.walkingDiscovery?.errandDone);
  function sync(){
   model.value=cfg.index;paint.value=cfg.build.paint;trim.value=cfg.build.trim;wheel.value=cfg.build.wheel;
   const tier=unlockTier(cfg.build);equip.disabled=locked(cfg.build);
   feedback.textContent=(cfg.build.paint===COAST_PAINT&&!state.walkingDiscovery?.errandDone)?"Preview only: bring a postcard back to the Ocean Drive café.":equip.disabled?"Preview only: complete "+tier+" different city "+(tier===1?"activity.":"activities."):"";
  }
  const details=node("details");details.append(node("summary","Inspection · condition, panels and zoom"));
  row("Condition",select([[0,"Pristine"],[25,"Scratched"],[50,"Damaged"],[75,"Severe"],[100,"Wrecked"]],v=>cfg.damage=+v),details);
  row("Door",select([["none","Closed"],["doorL","Driver"],["doorR","Passenger"],["doorLRear","Left rear"],["doorRRear","Right rear"]],v=>cfg.door=v),details);
  for(const [k,n] of [["hood","Open hood"],["trunk","Open trunk"]]){const c=node("input");c.type="checkbox";c.addEventListener("change",()=>cfg[k]=c.checked);row(n,c,details);}
  const slider=node("input");slider.type="range";slider.min="3.1";slider.max="8";slider.step=".1";slider.value="5.8";slider.addEventListener("input",()=>controller?.zoom(+slider.value));row("Zoom",slider,details);panel.append(details);
  sync();showFavorites();
  controller?.dispose();
  hud.openPluginModal("MOTOR STUDIO · CUSTOM GARAGE",panel);
  openMotorStudio(canvas,()=>cfg,status).then(c=>{if(canvas.isConnected)controller=c;else c?.dispose();});
 }});
 return {update:updateCars,dispose(){controller?.dispose();action?.remove?.();cars.clear();}};
}}];
