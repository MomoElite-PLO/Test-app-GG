// Player controller, appearance API (for future Character Customizer branch), pads, and rendering

import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";
import { saveProfile } from "../persistence/profile.js";
import { resolveCircleBuildings, resolveFootTerrain } from "../physics/collision.js";
import { getActiveWeapon } from "../weapons/selection.js";
import { spawnFloatingText } from "../effects/effects.js";
import { tryToggleVehicle, getActiveVehicle } from "../vehicles/vehicles.js";
import { collectPickups } from "../economy/pickups.js";
import { clearWanted } from "../police/wanted.js";
export { damagePlayer, respawnPlayer } from "./health.js";

/**
 * Clean public API for a parallel Character Customizer branch!
 * Example: setPlayerAppearance(state, { bodyColor: "#ffcf33", hat: "crown" })
 */
export function setPlayerAppearance(state, partial) {
  state.player.appearance = { ...state.player.appearance, ...partial };
  saveProfile(state);
  events.emit("player:appearanceChanged", state.player.appearance);
}

export function updatePlayer(state, input, dt, canvas) {
  if (state.gameOver || state.paused) return;

  const p = state.player;
  state.interactText = "";

  // Vehicle enter/exit
  if (input.consumeCarPress()) {
    tryToggleVehicle(state);
  }

  // If driving a car, follow vehicle position
  const activeCar = getActiveVehicle(state);
  if (activeCar) {
    p.x = activeCar.x;
    p.y = activeCar.y;
    p.angle = activeCar.angle;
    state.interactText = "DRIVING — PRESS E OR TAP CAR TO EXIT";
  } else {
    // On-foot movement
    p.vx = input.moveX * p.speed;
    p.vy = input.moveY * p.speed;
    const previous={x:p.x,y:p.y};
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    resolveCircleBuildings(p, state.world.buildings);
    resolveFootTerrain(p,state.world,previous);

    // Aiming (mobile right stick or desktop mouse)
    if (Math.hypot(input.aimX, input.aimY) > 0.14) {
      p.angle = Math.atan2(input.aimY, input.aimX);
    } else if (!input.isTouch) {
      const worldMouseX = state.camera.x + (input.mouseX - canvas.width / 2) / state.camera.zoom;
      const worldMouseY = state.camera.y + (input.mouseY - canvas.height / 2) / state.camera.zoom;
      p.angle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
    } else if (Math.hypot(input.moveX, input.moveY) > 0.15) {
      p.angle = Math.atan2(input.moveY, input.moveX);
    }

    // Check nearby car prompt
    for (const v of state.vehicles) {
      if (!v.wrecked && Math.hypot(v.x - p.x, v.y - p.y) < 58) {
        state.interactText = `PRESS E / TAP CAR TO DRIVE ${v.name}`;
        break;
      }
    }
  }

  // Downtown interactive pads
  for (const pad of state.world.pads) {
    if (Math.hypot(p.x - pad.x, p.y - pad.y) < pad.r) {
      if (pad.id === "safehouse") {
        if (p.hp < p.maxHp || p.wanted > 0) {
          p.hp = p.maxHp;
          clearWanted(state);
          saveProfile(state);
          spawnFloatingText(state, p.x, p.y - 26, "HEAT CLEARED & HEALED!", "#4dff9b");
          events.emit("hud:toast", "SAFE HOUSE: WANTED CLEARED & PROGRESS SAVED");
        }
      } else if (pad.id === "ammunation") {
        if (p.armor < p.maxArmor) {
          p.armor = p.maxArmor;
          p.hp = Math.min(p.maxHp, p.hp + 30);
          audio.playCash();
          spawnFloatingText(state, p.x, p.y - 26, "FULL ARMOR + AMMO!", "#ffcf33");
          events.emit("hud:toast", "AMMU-NATION: ARMOR & ARSENAL RESUPPLIED");
        }
      }
    }
  }

  collectPickups(state, dt);
}

export function renderPlayer(ctx, state) {
  const p = state.player;
  if (p.inVehicleId !== null || state.gameOver) return;

  const w = getActiveWeapon(state);
  const app = p.appearance;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  // Subtle shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.arc(3, 4, p.radius + 1, 0, Math.PI * 2);
  ctx.fill();

  // Weapon barrel silhouette
  ctx.fillStyle = "#d9e4ff";
  const barrelLen = w.id === "sniper" || w.id === "rpg" ? 28 : w.id === "minigun" ? 24 : 18;
  const barrelW = w.id === "minigun" || w.id === "rpg" ? 7 : 4;
  ctx.fillRect(6, 4, barrelLen, barrelW);

  // Shoulders / body blob
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = app.bodyColor;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = app.trimColor;
  ctx.stroke();

  // Head / visor indicator
  ctx.beginPath();
  ctx.arc(4, 0, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = "#141226";
  ctx.fill();

  // Optional hat preview hook for future customizer
  if (app.hat === "crown") {
    ctx.fillStyle = "#ffcf33";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Minigun spin-up ring
  if (w.spinUpTime && p.spinUp > 0 && p.spinUp < w.spinUpTime) {
    const pct = p.spinUp / w.spinUpTime;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
