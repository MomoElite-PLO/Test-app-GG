// Civilians, Little Havana rival gangs, Police & SWAT AI + 0-5 star Wanted System

import { WANTED_HEAT_LEVELS, WORLD_SIZE } from "../core/config.js";
import { events } from "../core/events.js";
import { saveProfile } from "../core/state.js";
import { getDistrictAt, pointInAnyBuilding, resolveCircleBuildings } from "../map/map.js";
import { spawnFloatingText, spawnParticles } from "./effects.js";

let nextEnemyId = 1;

const ENEMY_TYPES = {
  civilian: { color: "#9ee6cf", trim: "#ffffff", hp: 35, speed: 75, cash: 18, hostile: false, heatOnKill: 18 },
  gang:     { color: "#b84dff", trim: "#ff4fd8", hp: 70, speed: 125, cash: 45, hostile: true, fireRate: 1.15, damage: 7, heatOnKill: 10 },
  police:   { color: "#2b7fff", trim: "#ff2b55", hp: 85, speed: 155, cash: 60, hostile: true, fireRate: 0.9, damage: 9, heatOnKill: 26 },
  swat:     { color: "#1d2638", trim: "#00f0ff", hp: 165, speed: 170, cash: 110, hostile: true, fireRate: 0.55, damage: 12, heatOnKill: 35 },
};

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

export function damageEnemy(state, e, amount, loud = true) {
  if (!e.alive) return;
  e.hp -= amount;
  e.aggro = true;
  if (e.hp <= 0) {
    e.alive = false;
    state.player.kills += 1;
    state.pickups.push({
      x: e.x,
      y: e.y,
      type: Math.random() < 0.2 ? (Math.random() < 0.5 ? "hp" : "armor") : "cash",
      amount: e.cash,
      life: 18,
    });
    spawnParticles(state, e.x, e.y, 12, e.color, 150);
    spawnFloatingText(state, e.x, e.y - 16, `+KO`, "#ff79c6");
    if (loud) {
      addWantedHeat(state, e.heatOnKill);
    }
    saveProfile(state);
    events.emit("enemy:killed", { enemy: e });
  }
}

function spawnEnemyNearPlayer(state, typeKey) {
  const p = state.player;
  const spec = ENEMY_TYPES[typeKey];
  for (let attempt = 0; attempt < 10; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 420 + Math.random() * 340;
    const x = Math.max(40, Math.min(WORLD_SIZE - 200, p.x + Math.cos(angle) * dist));
    const y = Math.max(40, Math.min(WORLD_SIZE - 40, p.y + Math.sin(angle) * dist));
    if (!pointInAnyBuilding(x, y, state.world.buildings, 20)) {
      state.enemies.push({
        id: nextEnemyId++,
        type: typeKey,
        x,
        y,
        angle: Math.random() * Math.PI * 2,
        radius: typeKey === "swat" ? 16 : 14,
        hp: spec.hp,
        maxHp: spec.hp,
        speed: spec.speed,
        color: spec.color,
        trim: spec.trim,
        cash: spec.cash,
        hostile: spec.hostile,
        heatOnKill: spec.heatOnKill,
        fireRate: spec.fireRate || 1.2,
        damage: spec.damage || 6,
        fireTimer: 0.6 + Math.random(),
        wanderTimer: 0,
        burnTimer: 0,
        aggro: typeKey === "police" || typeKey === "swat",
        alive: true,
      });
      return;
    }
  }
}

export function updateEnemies(state, dt) {
  if (state.paused) return;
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

  // Cleanup dead or very distant NPCs
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (!e.alive || Math.hypot(e.x - p.x, e.y - p.y) > 1250) {
      state.enemies.splice(i, 1);
    }
  }

  // Maintain ambient population + police escalation
  const targetCivs = 10;
  const targetGangs = getDistrictAt(p.x, p.y).id === "little_havana" ? 8 : 3;
  const targetPolice = p.wanted > 0 ? Math.min(12, p.wanted * 2 + 1) : 0;

  let civCount = 0, gangCount = 0, policeCount = 0;
  for (const e of state.enemies) {
    if (e.type === "civilian") civCount++;
    else if (e.type === "gang") gangCount++;
    else policeCount++;
  }

  if (civCount < targetCivs) spawnEnemyNearPlayer(state, "civilian");
  if (gangCount < targetGangs) spawnEnemyNearPlayer(state, "gang");
  if (policeCount < targetPolice) {
    spawnEnemyNearPlayer(state, p.wanted >= 3 && Math.random() < 0.45 ? "swat" : "police");
  }

  // Update AI behaviors
  for (const e of state.enemies) {
    if (!e.alive) continue;

    // Burn DoT from Flamethrower
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      damageEnemy(state, e, 16 * dt, false);
      if (Math.random() < 0.25) {
        spawnParticles(state, e.x, e.y, 1, "#ff8c1a", 50, 0.25, 4);
      }
      if (!e.alive) continue;
    }

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.type === "civilian") {
      if (e.aggro || (p.wanted >= 2 && dist < 240)) {
        // Flee away from player
        e.angle = Math.atan2(-dy, -dx);
        e.x += Math.cos(e.angle) * e.speed * 1.45 * dt;
        e.y += Math.sin(e.angle) * e.speed * 1.45 * dt;
      } else {
        e.wanderTimer -= dt;
        if (e.wanderTimer <= 0) {
          e.angle += (Math.random() - 0.5) * 2.2;
          e.wanderTimer = 1.4 + Math.random() * 2;
        }
        e.x += Math.cos(e.angle) * e.speed * 0.65 * dt;
        e.y += Math.sin(e.angle) * e.speed * 0.65 * dt;
      }
    } else {
      const shouldEngage = e.aggro || (e.type === "gang" && dist < 320);
      if (shouldEngage && !state.gameOver) {
        e.angle = Math.atan2(dy, dx);
        const preferredDist = e.type === "swat" ? 185 : 150;
        if (dist > preferredDist) {
          e.x += (dx / dist) * e.speed * dt;
          e.y += (dy / dist) * e.speed * dt;
        }

        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 430) {
          e.fireTimer = e.fireRate * (0.85 + Math.random() * 0.35);
          const spread = (Math.random() - 0.5) * 0.16;
          const a = e.angle + spread;
          state.bullets.push({
            owner: "enemy",
            x: e.x + Math.cos(a) * 16,
            y: e.y + Math.sin(a) * 16,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            damage: e.damage,
            range: 460,
            traveled: 0,
            color: e.type === "gang" ? "#e066ff" : "#ff5252",
          });
        }
      } else {
        e.wanderTimer -= dt;
        if (e.wanderTimer <= 0) {
          e.angle += (Math.random() - 0.5) * 1.8;
          e.wanderTimer = 1.6 + Math.random() * 2;
        }
        e.x += Math.cos(e.angle) * e.speed * 0.45 * dt;
        e.y += Math.sin(e.angle) * e.speed * 0.45 * dt;
      }
    }

    resolveCircleBuildings(e, state.world.buildings);
  }
}

export function renderEnemies(ctx, state, view) {
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.x < view.minX - 30 || e.x > view.maxX + 30 || e.y < view.minY - 30 || e.y > view.maxY + 30) continue;

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);

    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = e.color;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = e.trim;
    ctx.stroke();

    // Facing indicator
    ctx.fillStyle = "#0e0c1a";
    ctx.beginPath();
    ctx.arc(4, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mini HP bar when damaged
    if (e.hp < e.maxHp) {
      const w = 28;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(e.x - w / 2, e.y - e.radius - 9, w, 4);
      ctx.fillStyle = "#ff4d6d";
      ctx.fillRect(e.x - w / 2, e.y - e.radius - 9, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }
}
