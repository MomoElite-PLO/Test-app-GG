// Weapon firing, ballistics, explosions, flamethrower burn, and rendering

import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";
import { pointInAnyBuilding } from "../physics/collision.js";
import { spawnParticles } from "../effects/effects.js";
import { damageEnemy } from "../npcs/enemies.js";
import { addWantedHeat } from "../police/wanted.js";
import { damageVehicle, triggerExplosion } from "../core/combat.js";
import { getActiveWeapon } from "./selection.js";
export { getActiveWeapon, selectWeapon } from "./selection.js";
export { triggerExplosion } from "../core/combat.js";
import { damagePlayer } from "../player/health.js";
import { weaponSession, consumeAmmo, updateSupply, firingInterval } from "./sandboxSettings.js";
import {projectileStep,spreadDirection,traceSpatial,verticalGap,HEIGHTS,unitVector} from "../physics/spatialAim.js";
import { fireExperimental } from "./experimentalWeapons.js";
import { recordMuzzle, recordImpact, updateWeaponVisuals, renderProjectile, renderWeaponVisuals } from "./weaponVisuals.js";

export function updateWeapons(state, input, dt) {
  const p = state.player;
  const w = getActiveWeapon(state);

  if (p.fireTimer > 0) p.fireTimer -= dt;

  const wantsFire = !state.gameOver && !state.paused && p.inVehicleId === null && input.isFiring();

  const session = weaponSession(state);
  updateSupply(state);
  updateWeaponVisuals(state, dt, wantsFire, w);

  if (wantsFire) {
    if (w.spinUpTime) {
      p.spinUp = session.settings.instantSpin ? w.spinUpTime : Math.min(w.spinUpTime, p.spinUp + dt);
    } else {
      p.spinUp = 0;
    }

    const ready = !w.spinUpTime || p.spinUp >= w.spinUpTime;
    if (ready && p.fireTimer <= 0) {
      if (consumeAmmo(state, w.id)) {
        fireWeapon(state, w, input.aim3d);
      } else if (session.emptyNotice !== w.id) {
        session.emptyNotice = w.id;
        events.emit("hud:toast", "OUT OF AMMO — REFILL IN ARSENAL OR AMMU-NATION");
      }
      p.fireTimer = firingInterval(state, w);
    }
  } else {
    p.spinUp = Math.max(0, p.spinUp - dt * 1.6);
  }

  // Update bullets
  const buildings = state.world.buildings;
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    if(b.owner==="player"&&Number.isFinite(b.z)&&Number.isFinite(b.vz)){
      if(advanceSpatialBullet(state,b,dt))state.bullets.splice(i,1);
      continue;
    }
    const stepX = b.vx * dt;
    const stepY = b.vy * dt;
    b.x += stepX;
    b.y += stepY;
    b.traveled += Math.hypot(stepX, stepY);

    if (b.explosive) {
      spawnParticles(state, b.x, b.y, 1, "#d9d9e8", 35, 0.24, 3);
    }

    // Wall collision
    if (b.traveled >= b.range || pointInAnyBuilding(b.x, b.y, buildings, 2)) {
      if (b.owner === "player") recordImpact(state, b.x, b.y, b.color, b.weaponId);
      if (b.explosive) {
        triggerExplosion(state, b.x, b.y, b.blastRadius || 125, b.damage);
      } else {
        spawnParticles(state, b.x, b.y, 4, b.color, 90, 0.2, 2);
      }
      state.bullets.splice(i, 1);
      continue;
    }

    // Barrel hits
    let removed = false;
    for (const barrel of state.world.barrels) {
      if (!barrel.alive) continue;
      if (Math.hypot(b.x - barrel.x, b.y - barrel.y) < barrel.r + 5) {
        if (b.owner === "player") recordImpact(state, b.x, b.y, b.color, b.weaponId);
        barrel.hp -= b.damage;
        spawnParticles(state, b.x, b.y, 5, "#ffd166", 110);
        if (barrel.hp <= 0 || b.explosive) {
          barrel.alive = false;
          triggerExplosion(state, barrel.x, barrel.y, 130, 120);
        }
        if (!b.pierce) {
          state.bullets.splice(i, 1);
          removed = true;
          break;
        }
      }
    }
    if (removed) continue;

    // Enemy hits (player bullets)
    if (b.owner === "player") {
      for (const e of state.enemies) {
        if (!e.alive) continue;
        if (b.hitIds && b.hitIds.has(e.id)) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + 5) {
          if (b.explosive) {
            triggerExplosion(state, b.x, b.y, b.blastRadius || 125, b.damage);
            state.bullets.splice(i, 1);
            removed = true;
            break;
          }
          damageEnemy(state, e, b.damage, !b.stealth);
          recordImpact(state, b.x, b.y, b.color, b.weaponId);
          spawnParticles(state, b.x, b.y, 5, "#ff4d6d", 120, 0.25);
          if (b.pierce) {
            b.hitIds.add(e.id);
          } else {
            state.bullets.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;

      // Vehicle hits
      for (const v of state.vehicles) {
        if (v.wrecked) continue;
        if (v.modelId ? (Math.abs((b.x-v.x)*Math.cos(v.angle)+(b.y-v.y)*Math.sin(v.angle))<v.w/2+2&&Math.abs(-(b.x-v.x)*Math.sin(v.angle)+(b.y-v.y)*Math.cos(v.angle))<v.h/2+2) : Math.hypot(b.x-v.x,b.y-v.y)<28) {
          recordImpact(state, b.x, b.y, b.color, b.weaponId);
          if (b.explosive) {
            triggerExplosion(state, b.x, b.y, b.blastRadius || 125, b.damage);
          } else {
            damageVehicle(state, v, b.damage * 0.45);
            spawnParticles(state, b.x, b.y, 4, "#00f0ff", 100, 0.2);
          }
          state.bullets.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) continue;
    } else {
      // Enemy bullet hitting player
      if (Math.hypot(b.x - p.x, b.y - p.y) < p.radius + 4) {
        damagePlayer(state, b.damage);
        state.bullets.splice(i, 1);
      }
    }
  }

  // Update flames (Flamethrower)
  for (let i = state.flames.length - 1; i >= 0; i--) {
    const f = state.flames[i];
    const spatial=Number.isFinite(f.z)&&Number.isFinite(f.vz);
    if(spatial){const hit=projectileStep(state,f,dt,{solidsOnly:true});f.x=hit.x;f.y=hit.y;f.z=hit.z;if(hit.kind){state.flames.splice(i,1);continue;}}
    else{f.x += f.vx * dt;f.y += f.vy * dt;}
    f.life -= dt;
    f.r += dt * 26;

    if (f.life <= 0 || (!spatial&&pointInAnyBuilding(f.x, f.y, buildings, 0))) {
      state.flames.splice(i, 1);
      continue;
    }

    for (const e of state.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(f.x - e.x, f.y - e.y,spatial?verticalGap(f.z,HEIGHTS.enemy):0) < e.radius + f.r * 0.7) {
        e.burnTimer = 2.6;
        damageEnemy(state, e, f.damage * dt * 7, true);
      }
    }
    for (const barrel of state.world.barrels) {
      if (!barrel.alive) continue;
      if (Math.hypot(f.x - barrel.x, f.y - barrel.y,spatial?verticalGap(f.z,HEIGHTS.barrel):0) < barrel.r + f.r * 0.6) {
        barrel.hp -= 40 * dt;
        if (barrel.hp <= 0) {
          barrel.alive = false;
          triggerExplosion(state, barrel.x, barrel.y, 130, 120);
        }
      }
    }
  }
}

// Swept 3D collision for locked mobile shots, with legacy damage and range.
export function advanceSpatialBullet(state,b,dt){
 const speed=Math.hypot(b.vx,b.vy,b.vz);let budget=Math.min(speed*dt,Math.max(0,b.range-b.traveled));
 if(speed<1e-7||budget<=0)return true;
 const direction=unitVector(b.vx,b.vy,b.vz),skip=b.spatialHits||(b.spatialHits=new Set());
 for(let n=0;n<12&&budget>1e-6;n++){
  const h=traceSpatial(state,b,direction,budget,{skip});
  b.x=h.x;b.y=h.y;b.z=h.z;b.traveled+=h.distance;budget-=h.distance;
  if(!h.kind)break;
  recordImpact(state,b.x,b.y,b.color,b.weaponId);
  if(b.explosive){triggerExplosion(state,b.x,b.y,b.blastRadius||125,b.damage,b.z);return true;}
  if(h.kind==="wall"||h.kind==="ground"){spawnParticles(state,b.x,b.y,4,b.color,90,.2,2);return true;}
  if(h.kind==="enemy"){damageEnemy(state,h.hit,b.damage,!b.stealth);spawnParticles(state,b.x,b.y,5,"#ff4d6d",120,.25);}
  if(h.kind==="vehicle"){damageVehicle(state,h.hit,b.damage*.45);return true;}
  if(h.kind==="barrel"){h.hit.hp-=b.damage;if(h.hit.hp<=0){h.hit.alive=false;triggerExplosion(state,h.hit.x,h.hit.y,130,120);}}
  if(!b.pierce)return true;
  skip.add(h.hit);if(b.hitIds&&h.kind==="enemy")b.hitIds.add(h.hit.id);
  const step=Math.min(.01,budget);b.x+=direction.x*step;b.y+=direction.y*step;b.z+=direction.z*step;b.traveled+=step;budget-=step;
 }
 // Range exhaustion dissipates an airborne shot instead of exploding on the ground.
 if(b.traveled>=b.range-1e-6){if(b.explosive)triggerExplosion(state,b.x,b.y,b.blastRadius||125,b.damage,b.z);return true;}
 return false;
}
function fireWeapon(state, w, aim3d=null) {
  const p = state.player;
  const muzzleDist = p.radius + 14;
  const mx = aim3d?.origin.x??p.x + Math.cos(p.angle) * muzzleDist;
  const my = aim3d?.origin.y??p.y + Math.sin(p.angle) * muzzleDist;

  // Reuse the existing mute-aware procedural audio API.
  if (w.energy === "beam") audio.playTone(840, 520, .07, "sine", .045);
  else if (w.energy === "arc") audio.playTone(180, 680, .16, "triangle", .10);
  else audio.playShot(w.id);
  recordMuzzle(state, w, mx, my, p.angle);

  if (!w.stealth) {
    state.camera.shake = Math.min(12, state.camera.shake + (w.explosive ? 6 : w.pellets > 1 ? 3.5 : 1.3));
  }

  if (w.energy) {
    fireExperimental(state, w, mx, my, p.angle,aim3d);
    events.emit("player:shoot", { weapon: w, x: mx, y: my });
    return;
  }

  if (w.isFlame) {
    for (let i = 0; i < w.pellets; i++) {
      const a = p.angle + (Math.random() - 0.5) * w.spread;
      const speed=w.speed*(.85+Math.random()*.3),dir=aim3d?spreadDirection(aim3d.direction,a-p.angle,(Math.random()-.5)*w.spread):null;
      state.flames.push({
        x: mx,
        y: my,
        vx: dir?dir.x*speed:Math.cos(a)*speed,
        vy: dir?dir.y*speed:Math.sin(a)*speed,
        ...(dir?{z:aim3d.origin.z,vz:dir.z*speed}:{}),
        r: 7,
        life: 0.48,
        maxLife: 0.48,
        damage: w.damage,
      });
    }
    if(aim3d)events.emit("player:shoot",{weapon:w,x:mx,y:my});
    return;
  }

  for (let i = 0; i < w.pellets; i++) {
    const a = p.angle + (Math.random() - 0.5) * w.spread;
    const dir=aim3d?spreadDirection(aim3d.direction,a-p.angle,(Math.random()-.5)*w.spread):null;
    state.bullets.push({
      owner: "player",
      weaponId: w.id,
      x: mx,
      y: my,
      vx: dir?dir.x*w.speed:Math.cos(a)*w.speed,
      vy: dir?dir.y*w.speed:Math.sin(a)*w.speed,
      ...(dir?{z:aim3d.origin.z,vz:dir.z*w.speed}:{}),
      damage: w.damage,
      range: w.range,
      traveled: 0,
      color: w.color,
      pierce: !!w.pierce,
      explosive: !!w.explosive,
      blastRadius: w.blastRadius || 0,
      stealth: !!w.stealth,
      hitIds: w.pierce ? new Set() : null,
    });
  }

  spawnParticles(state, mx, my, 3, w.color, 130, 0.12, 2.5);
  events.emit("player:shoot", { weapon: w, x: mx, y: my });
}

export function renderWeapons(ctx, state) {
  const p = state.player;
  const w = getActiveWeapon(state);

  // Heavy Sniper red laser sight
  if (w.laser && !state.gameOver && p.inVehicleId === null) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 42, 95, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.angle) * 20, p.y + Math.sin(p.angle) * 20);
    ctx.lineTo(p.x + Math.cos(p.angle) * 580, p.y + Math.sin(p.angle) * 580);
    ctx.stroke();
    ctx.restore();
  }

  // Flames
  for (const f of state.flames) {
    const alpha = Math.max(0, f.life / f.maxLife);
    const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.r);
    grad.addColorStop(0, `rgba(255, 245, 160, ${alpha})`);
    grad.addColorStop(0.5, `rgba(255, 115, 25, ${alpha * 0.85})`);
    grad.addColorStop(1, "rgba(255, 30, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    if (weaponSession(state).settings.enhanced && !weaponSession(state).settings.reduced) {
      ctx.save();
      const age = 1 - alpha;
      // Layer a warm core, drifting ember and a soft smoke wisp over each flame.
      ctx.globalAlpha = alpha * .22;
      ctx.fillStyle = "#a46b73";
      ctx.beginPath();
      ctx.arc(f.x - f.vx * .032, f.y - f.vy * .032, f.r * (1 + age * .25), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * .8;
      ctx.fillStyle = "#fff4b0";
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.x * .13) * f.r * .3, f.y + Math.cos(f.y * .11) * f.r * .3, Math.max(1, f.r * .18), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Bullets & RPG rockets
  for (const b of state.bullets) {
    ctx.save();
    const angle = Math.atan2(b.vy, b.vx);
    ctx.translate(b.x, b.y);
    ctx.rotate(angle);
    if (renderProjectile(ctx, state, b)) {
      ctx.restore();
      continue;
    }
    if (b.explosive) {
      ctx.fillStyle = "#ff5e3a";
      ctx.fillRect(-9, -3, 18, 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(5, -2, 5, 4);
    } else {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.pierce ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  renderWeaponVisuals(ctx, state);
}
