import { createActivityBoard, ACTIVITIES } from "./activities.js";
import { saveProfile } from "../persistence/profile.js";
import { getGridLabelAt } from "../map/districts.js";

export const features=[{id:"missions:city-activities",init({state,events,hud,minimap}){
 if(typeof document==="undefined"||!hud?.registerHudAction)return {};
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const btn=(text,action)=>{const el=node("button",text);el.type="button";el.style.cssText="min-height:44px;padding:6px 13px;border:1px solid #466473;background:#12314a;color:#e6faff;border-radius:9px;font:inherit;font-weight:750;pointer-events:auto";el.addEventListener("click",action);return el;};
 const notify=message=>events?.emit("hud:toast",message);
 const board=createActivityBoard({state,save:saveProfile,notify,mark:p=>minimap?.setActivityTarget?.(p),clear:()=>minimap?.clearActivityTarget?.()});
 const badge=node("aside");badge.setAttribute("aria-label","Current activity");
 badge.style.cssText="position:fixed;z-index:22;inset:max(6px,env(safe-area-inset-top)) auto auto 50%;transform:translateX(-50%);width:min(39vw,360px);padding:7px 10px;border-left:2px solid #60e2cf;border-radius:9px;background:#081321e8;color:#e6faff;font:650 12px/1.35 system-ui;pointer-events:none;text-align:center";
 const text=node("span"),capture=btn("Capture",()=>{if(board.capture())refresh();});
 capture.style.marginLeft="6px";badge.append(text,capture);badge.hidden=true;
 document.getElementById("game-shell")?.append(badge);
 let last="";
 function refresh(){
  if(state.gameOver)board.cancel();
  const run=board.snapshot();badge.hidden=!run;
  if(!run)return;
  const seconds=run.remaining===null?"": " · "+Math.ceil(run.remaining)+"s";
  const label=run.name+" "+(run.index+1)+"/"+run.total+" · "+run.target.label+" · "+getGridLabelAt(run.target.x,run.target.y)+seconds;
  if(label!==last){text.textContent=label;last=label;}
  capture.hidden=!run.canCapture;
 }
 const offCollision=events?.on("vehicle:collision",({vehicle}={})=>{board.collision(vehicle);refresh();});
 const registration=hud.registerHudAction({id:"missions-activities",label:"Activities",onClick(){
  const panel=node("div");panel.style.cssText="display:grid;gap:11px;margin:auto;max-width:620px;color:#e6faff";
  const milestones=state.activityProgress.completed.length;
  const summary=node("p",milestones+" / 3 first clears · One clear unlocks Blue Hour paint and Bronze trim. All three unlock Sunset Gold and Grand Touring wheels.");
  summary.style.cssText="margin:0;padding:8px 10px;background:#0d283c;border-radius:9px";panel.append(summary);
  const current=board.snapshot();
  if(current)panel.append(btn("End current activity",()=>{board.cancel();hud.closePluginModal();refresh();}));
  for(const a of ACTIVITIES){
   const card=node("section");card.style.cssText="background:#0f2136;border:1px solid #276378;border-radius:12px;padding:12px;display:grid;gap:5px";
   const done=state.activityProgress.completed.includes(a.id);
   const tag=node("small",a.tag+(done?" · FIRST CLEAR RECORDED":""));tag.style.color="#73edda";
   const title=node("strong",a.name),detail=node("span",a.detail);
   const reward=node("small",done?"Repeat reward: $"+Math.floor(a.reward/4):"First clear: $"+a.reward);
   const start=btn("Set route",()=>{if(board.start(a.id)){hud.closePluginModal();refresh();}});start.disabled=!!current;
   card.append(tag,title,detail,reward,start);panel.append(card);
  }
  hud.openPluginModal("VICE CITY · ACTIVITIES",panel);
 }});
 return {update(dt){board.update(dt);refresh();},dispose(){offCollision?.();board.cancel();badge.remove();registration?.remove?.();}};
}}];
