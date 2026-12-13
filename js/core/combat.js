// Shared combat orchestration.
import {WORLD_SCALE} from "../render3d/coordinates.js";
import {verticalGap,HEIGHTS} from "../physics/spatialAim.js";
import { audio } from "../audio/audio.js";
import { events } from "./events.js";
import { spawnParticles, spawnShockwave, spawnScorch } from "../effects/effects.js";
import { damageEnemy } from "../npcs/enemies.js";
import { addWantedHeat } from "../police/wanted.js";
import { damagePlayer } from "../player/health.js";

export function damageVehicle(state, v, amount) {
  if (v.wrecked) return;
  v.hp -= amount;
  if (v.hp <= 0) {
    v.wrecked = true;
    v.speed = 0;
    if (state.player.inVehicleId === v.id) {
      state.player.inVehicleId = null;
    }
    triggerExplosion(state, v.x, v.y, 135, 115);
  }
}

export function triggerExplosion(state, x, y, radius = 120, maxDamage = 125, height = null) {
  audio.playExplosion();
  state.camera.shake = Math.min(26, state.camera.shake + 15);
  spawnShockwave(state, x, y, radius, "#ff7b29");
  spawnScorch(state, x, y, radius * 0.42);
  spawnParticles(state, x, y, 28, "#ff9f43", 280);
  spawnParticles(state, x, y, 16, "#ff2e63", 200);

  // Damage enemies
  for (const e of state.enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - x, e.y - y,height===null?0:verticalGap(height,HEIGHTS.enemy));
    if (d < radius) {
      const falloff = 1 - d / radius;
      damageEnemy(state, e, maxDamage * (0.4 + 0.6 * falloff), true);
    }
  }

  // Damage vehicles
  for (const v of state.vehicles) {
    if (v.wrecked) continue;
    const d = Math.hypot(v.x - x, v.y - y,height===null?0:verticalGap(height,v.height?v.height/WORLD_SCALE:HEIGHTS.vehicle));
    if (d < radius + 24) {
      damageVehicle(state, v, maxDamage * 0.8);
    }
  }

  // Chain-react barrels
  for (const barrel of state.world.barrels) {
    if (!barrel.alive) continue;
    const d = Math.hypot(barrel.x - x, barrel.y - y,height===null?0:verticalGap(height,HEIGHTS.barrel));
    if (d < radius) {
      barrel.alive = false;
      setTimeout(() => triggerExplosion(state, barrel.x, barrel.y, 130, 120), 60);
    }
  }

  // Self splash if too close (reduced so player can still have fun)
  const pd = Math.hypot(state.player.x - x, state.player.y - y,height===null?0:verticalGap(height,HEIGHTS.enemy));
  if (pd < radius * 0.75) {
    damagePlayer(state, (1 - pd / (radius * 0.75)) * 38);
  }

  addWantedHeat(state, 14);
  events.emit("explosion", { x, y, radius });
}
