import {VEHICLE_CATALOG} from "./vehicleCatalog.js";
import {openMotorStudio} from "../render3d/vehicles/showroom.js";
export const features=[{id:"vehicles:motor-studio",init({hud}){
 if(typeof document==="undefined"||!hud?.registerHudAction)return {};
 return hud.registerHudAction({id:"vehicles-motor-studio",label:"MOTOR STUDIO",onClick(){
  const panel=document.createElement("div");panel.style.cssText="display:grid;gap:10px;padding:6px;max-height:72dvh;overflow:auto;touch-action:pan-y";
  const canvas=document.createElement("canvas");canvas.width=520;canvas.height=330;canvas.style.cssText="width:100%;max-width:520px;aspect-ratio:52/33;justify-self:center;background:#152635;border:1px solid #617e8d;border-radius:12px;touch-action:none";panel.append(canvas);
  const status=document.createElement("small");status.textContent="Loading Motor Studio…";panel.append(status);const cfg={index:0,damage:0,door:"none",hood:false,trunk:false};
  function row(name,control){const l=document.createElement("label");l.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:42px";const text=document.createElement("span");text.textContent=name;l.append(text,control);panel.append(l);}
  function select(items,change){const s=document.createElement("select");s.style.cssText="min-height:40px;max-width:65%;background:#1e3445;color:white;border:1px solid #607e90;border-radius:7px";for(const [value,label] of items){const o=document.createElement("option");o.value=value;o.textContent=label;s.append(o);}s.addEventListener("change",()=>change(s.value));return s;}
  row("Model",select(VEHICLE_CATALOG.map((v,i)=>[i,v.name]),v=>cfg.index=+v));
  row("Condition",select([[0,"Pristine"],[25,"Scratched"],[50,"Damaged"],[75,"Severe"],[100,"Wrecked"]],v=>cfg.damage=+v));
  row("Door",select([["none","Closed"],["doorL","Driver"],["doorR","Passenger"],["doorLRear","Left rear"],["doorRRear","Right rear"]],v=>cfg.door=v));
  for(const [k,n] of [["hood","Open hood"],["trunk","Open trunk"]]){const c=document.createElement("input");c.type="checkbox";c.addEventListener("change",()=>cfg[k]=c.checked);row(n,c);}
  const slider=document.createElement("input");slider.type="range";slider.min="3.1";slider.max="8";slider.step=".1";slider.value="5.8";let controller;slider.addEventListener("input",()=>controller?.zoom(+slider.value));row("Zoom",slider);
  const note=document.createElement("small");note.textContent="Inspection only. No ownership, vehicle modifications or game state changes. Rear doors and trunk depend on the model.";panel.append(note);
  hud.openPluginModal("MOTOR STUDIO · V4.1",panel);openMotorStudio(canvas,()=>cfg,status).then(c=>controller=c);
 }});
}}];
