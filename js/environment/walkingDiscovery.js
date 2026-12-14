import { sampleClimate } from "./climate.js";
import { applyDiscovery,discoveryAction,walkingProgress } from "./walkingProgress.js";
import { saveProfile } from "../persistence/profile.js";

const LABEL={postcard:"Stamp the shoreline postcard",deliver:"Return to the café",note:"Read the window note",order:"Read the café’s order"};
const RESPONSE={
 postcard:"SHORELINE POSTCARD SAVED",
 deliver:"COASTAL AMBER PAINT UNLOCKED IN MOTOR STUDIO",
 note:"CLOSED FOR THE NIGHT · THE BOARDWALK CART IS BY THE RAIL",
 order:"ONE SHORELINE POSTCARD, PLEASE · NO RUSH"
};
export const walkingDiscoveryFeature={id:"environment:walking-discovery",init({state,hud,events}){
 const shell=typeof document==="undefined"?null:document.getElementById("game-shell");
 if(!shell||!state.world.walkingSpeed?.available)return {};
 state.walkingDiscovery=walkingProgress(state.walkingDiscovery);
 const button=document.createElement("button");button.type="button";button.className="vg-walk-discovery";button.hidden=true;
 button.style.cssText="position:fixed;z-index:25;left:50%;bottom:max(48px,calc(env(safe-area-inset-bottom) + 34px));transform:translateX(-50%);max-width:42vw;min-height:44px;padding:7px 13px;border:1px solid #84cabc;border-radius:12px;background:#102a32f2;color:#f9f1dd;font:700 12px system-ui;text-wrap:balance;touch-action:manipulation";
 shell.append(button);let shown=null;
 button.addEventListener("click",()=>{
  if(hud?.isMenuOpen?.()||state.paused)return;
  const hour=sampleClimate(state).hour;
  if(applyDiscovery(state,shown,hour,saveProfile)){events?.emit("hud:toast",RESPONSE[shown]);shown=null;button.hidden=true;}
 });
 return {update(){
  const next=hud?.isMenuOpen?.()||state.paused?null:discoveryAction(state,sampleClimate(state).hour);
  if(next!==shown){shown=next;button.hidden=!next;if(next)button.textContent=LABEL[next];}
 },dispose(){button.remove();}};
}};
