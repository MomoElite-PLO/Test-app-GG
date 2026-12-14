import {walkingProgress} from "../environment/walkingProgress.js";
import { SAVE_KEY } from "../core/config.js";

import {garageState} from "../vehicles/garage.js";
import {activityProgress} from "../missions/activities.js";

export function saveProfile(state) {
  try {
    const payload = {
      cash: state.player.cash,
      kills: state.player.kills,
      appearance: state.player.appearance,
      weaponIndex: state.player.weaponIndex,
      garage: garageState(state.garage),
      activities: activityProgress(state.activityProgress),
      walkingDiscovery: walkingProgress(state.walkingDiscovery),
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
    state.garage = garageState(saved.garage);
    state.activityProgress = activityProgress(saved.activities);
    state.walkingDiscovery = walkingProgress(saved.walkingDiscovery);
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
