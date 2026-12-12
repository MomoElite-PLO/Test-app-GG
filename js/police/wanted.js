import { WANTED_HEAT_LEVELS } from "../core/config.js";
import { events } from "../core/events.js";

export function addWantedHeat(state, amount) {
  const p = state.player;
  p.wantedHeat = Math.min(500, p.wantedHeat + amount);
  p.wantedDecayTimer = 11.0;

  let stars = 0;
  for (let i = 1; i < WANTED_HEAT_LEVELS.length; i++) {
    if (p.wantedHeat >= WANTED_HEAT_LEVELS[i]) stars = i;
  }
  if (stars !== p.wanted) {
    p.wanted = stars;
    events.emit("wanted:changed", { stars });
    if (stars > 0) {
      events.emit("hud:toast", `WANTED LEVEL ${"★".repeat(stars)} — ${stars >= 3 ? "SWAT DEPLOYED!" : "VCPD IN PURSUIT"}`);
    }
  }
}

export function updateWanted(state, dt) {
  const p = state.player;
  // Wanted decay when laying low
  if (p.wantedHeat > 0) {
    p.wantedDecayTimer -= dt;
    if (p.wantedDecayTimer <= 0) {
      p.wantedHeat = Math.max(0, p.wantedHeat - dt * 16);
      let stars = 0;
      for (let i = 1; i < WANTED_HEAT_LEVELS.length; i++) {
        if (p.wantedHeat >= WANTED_HEAT_LEVELS[i]) stars = i;
      }
      if (stars !== p.wanted) {
        p.wanted = stars;
        events.emit("wanted:changed", { stars });
      }
    }
  }

}

export function clearWanted(state) {
  const previous = state.player.wanted;
  state.player.wanted = 0;
  state.player.wantedHeat = 0;
  if (previous !== 0) events.emit("wanted:changed", { stars: 0 });
}
