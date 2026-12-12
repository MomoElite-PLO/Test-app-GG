import { SAVE_KEY } from "../core/config.js";

export function saveProfile(state) {
  try {
    const payload = {
      cash: state.player.cash,
      kills: state.player.kills,
      appearance: state.player.appearance,
      weaponIndex: state.player.weaponIndex,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadSavedProfile(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.cash === "number") state.player.cash = saved.cash;
    if (typeof saved.kills === "number") state.player.kills = saved.kills;
    if (saved.appearance) {
      state.player.appearance = { ...state.player.appearance, ...saved.appearance };
    }
    if (typeof saved.weaponIndex === "number" && saved.weaponIndex >= 0 && saved.weaponIndex < state.weapons.length) {
      state.player.weaponIndex = saved.weaponIndex;
    }
  } catch {
    // Ignore malformed saves
  }
}
