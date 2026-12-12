import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";

export function getActiveWeapon(state) {
  return state.weapons[state.player.weaponIndex] || state.weapons[0];
}

export function selectWeapon(state, index) {
  const clamped = ((index % state.weapons.length) + state.weapons.length) % state.weapons.length;
  state.player.weaponIndex = clamped;
  state.player.spinUp = 0;
  audio.playUiClick();
  events.emit("weapon:changed", { index: clamped, weapon: state.weapons[clamped] });
}
