export const COAST_PAINT="#ed9a65";
export function walkingProgress(raw) {
 const postcard=raw?.postcard===true;
 const closedNote=raw?.closedNote===true;
 const errandDone=raw?.errandDone===true&&postcard;
 return {postcard,closedNote,errand:errandDone||raw?.errand===true,errandDone};
}
const near=(p,a,r)=>!!a&&Math.hypot(p.x-a.x,p.y-a.y)<=r;
export function discoveryAction(state,hour){
 const route=state.world?.walkingSpeed,a=route?.anchors,p=state.player;
 if(!route?.available||!a||state.gameOver||p.inVehicleId!=null||p.hp<=0)return null;
 const d=walkingProgress(state.walkingDiscovery),closed=hour>=20.5||hour<7;
 if(near(p,a.overlook,28)&&!d.postcard)return "postcard";
 if(near(p,a.cafe,24)){
  if(d.postcard&&d.errand&&!d.errandDone)return "deliver";
  if(closed&&!d.closedNote)return "note";
  if(!closed&&!d.errand)return "order";
 }
 return null;
}
export function applyDiscovery(state,action,hour,save=()=>{}){
 if(!action||action!==discoveryAction(state,hour))return false;
 const d=walkingProgress(state.walkingDiscovery);
 if(action==="postcard")d.postcard=true;
 if(action==="note")d.closedNote=true;
 if(action==="order")d.errand=true;
 if(action==="deliver")d.errandDone=true;
 state.walkingDiscovery=d;save(state);return true;
}
