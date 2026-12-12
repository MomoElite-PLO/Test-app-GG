// Session-only settings; the shared state and save schema are unchanged.
const sessions = new WeakMap();
export const DEFAULT_SETTINGS = Object.freeze({unlimitedAmmo:true,fastFire:false,instantSpin:false,experimental:true,enhanced:true,reduced:false});
const limits={pistol:90,silenced:75,smg:240,pump:30,sawedoff:24,m4:180,sniper:18,minigun:300,rpg:8,flamethrower:180,vortex:100,arcstorm:24};
export function weaponSession(state){
  if(!sessions.has(state))sessions.set(state,{settings:{...DEFAULT_SETTINGS},ammo:{...limits},selected:null,emptyNotice:null,atSupply:false,visuals:[],charge:0});
  return sessions.get(state);
}
export function refillAmmo(state){const s=weaponSession(state);s.ammo={...limits};s.emptyNotice=null;}
export function ammoRemaining(state,id){const s=weaponSession(state);return s.settings.unlimitedAmmo||!Object.hasOwn(limits,id)?Infinity:s.ammo[id];}
export function consumeAmmo(state,id){
  const s=weaponSession(state),n=ammoRemaining(state,id);
  if(n===Infinity)return true;
  if(n<=0)return false;
  s.ammo[id]--;s.emptyNotice=null;return true;
}
export function updateSupply(state){
  const s=weaponSession(state),p=state.player;
  const inside=!state.gameOver&&!state.paused&&state.world.pads.some(pad=>pad.id==="ammunation"&&Math.hypot(p.x-pad.x,p.y-pad.y)<pad.r);
  if(inside&&!s.atSupply)refillAmmo(state);
  s.atSupply=inside;
}
export function firingInterval(state,w){return weaponSession(state).settings.fastFire?Math.min(w.fireRate,.06):w.fireRate;}
