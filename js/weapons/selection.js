import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";
import { weaponSession } from "./sandboxSettings.js";
import { EXPERIMENTAL_WEAPONS } from "./experimentalCatalog.js";

export function getActiveWeapon(state){
  const s=weaponSession(state);
  return (s.settings.experimental&&s.selected)||state.weapons[state.player.weaponIndex]||state.weapons[0];
}
export function selectWeapon(state,index){
  const clamped=((index%state.weapons.length)+state.weapons.length)%state.weapons.length;
  const s=weaponSession(state);s.selected=null;s.charge=0;
  state.player.weaponIndex=clamped;state.player.spinUp=0;
  audio.playUiClick();
  events.emit("weapon:changed",{index:clamped,weapon:state.weapons[clamped]});
}
export function selectExperimentalWeapon(state,id){
  const s=weaponSession(state),weapon=EXPERIMENTAL_WEAPONS.find(w=>w.id===id);
  if(!weapon||!s.settings.experimental)return false;
  s.selected=weapon;s.charge=0;state.player.spinUp=0;
  audio.playUiClick();
  // Preserve the last conventional index in saved profiles.
  events.emit("weapon:changed",{index:state.player.weaponIndex,weapon});
  return true;
}
