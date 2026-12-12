import { markHit } from "./characterVisuals.js";
import { CELL_SIZE } from "../core/config.js";
import { events } from "../core/events.js";
import { saveProfile } from "../persistence/profile.js";
import { clearWanted } from "../police/wanted.js";

export function damagePlayer(state, amount) {
  if (state.gameOver) return;
  const p = state.player;
  let remaining = amount;
  if (p.armor > 0) {
    const absorbed = Math.min(p.armor, remaining * 0.7);
    p.armor -= absorbed;
    remaining -= absorbed;
  }
  p.hp = Math.max(0, p.hp - remaining);
  markHit(p,state.time);
  state.damageFlash = 0.25;
  state.camera.shake = Math.min(18, state.camera.shake + 6);

  if (p.hp <= 0) {
    state.gameOver = true;
    p.inVehicleId = null;
    const penalty = Math.min(p.cash, 100);
    p.cash -= penalty;
    saveProfile(state);
    events.emit("player:wasted", { penalty });
  }
}

export function respawnPlayer(state) {
  const p = state.player;
  const safePad = state.world.pads.find((pad) => pad.id === "safehouse");
  p.x = safePad ? safePad.x : 4.5 * CELL_SIZE;
  p.y = safePad ? safePad.y : 4.5 * CELL_SIZE;
  p.hp = p.maxHp;
  p.armor = 50;
  clearWanted(state);
  p.inVehicleId = null;
  state.gameOver = false;
  state.bullets.length = 0;
  events.emit("hud:toast", "RESPAWNED AT DOWNTOWN SAFE HOUSE");
}
