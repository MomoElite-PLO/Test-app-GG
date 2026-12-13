// Drivable Vice City vehicles (sports cars, muscle cars, police cruisers)

import { CELL_SIZE, GRID_COLS, GRID_ROWS, WORLD_SIZE } from "../core/config.js";
import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";
import { pointInAnyBuilding, isMovementClear, isTerrainSegmentClear, findVehicleExit } from "../physics/collision.js";
import { spawnParticles } from "../effects/effects.js";
import { damageEnemy } from "../npcs/enemies.js";
export { damageVehicle } from "../core/combat.js";

import { VEHICLE_CATALOG, vehicleClearance, ENTRY_SECONDS, EXIT_SECONDS } from "./vehicleCatalog.js";
const CAR_MODELS = VEHICLE_CATALOG;

let nextVehicleId = 1;
// Three swept circles approximate the oriented chassis conservatively while
// preserving the original terrain and wall query contracts.
export function vehicleFootprint(v,x=v.x,y=v.y,angle=v.angle||0){const radius=vehicleClearance(v),offset=Math.max(0,(v.w||52)/2-radius);return [-offset,0,offset].map(t=>({x:x+Math.cos(angle)*t,y:y+Math.sin(angle)*t,radius}));}
function footprintClear(world,v,x,y,angle,previous=null){const now=vehicleFootprint(v,x,y,angle),old=previous&&vehicleFootprint(v,previous.x,previous.y,previous.angle);return now.every((p,i)=>p.x>=24&&p.x<=WORLD_SIZE-180&&p.y>=24&&p.y<=WORLD_SIZE-24&&isMovementClear(world,p.x,p.y,"vehicle",p.radius)&&(!old||isTerrainSegmentClear(world,old[i],p,"vehicle",p.radius)));}
function boardingClear(world,p,v){if(!isTerrainSegmentClear(world,p,v,"foot",p.radius))return false;const d=Math.hypot(v.x-p.x,v.y-p.y),n=Math.max(1,Math.ceil(d/5));for(let i=1;i<=n;i++)if(pointInAnyBuilding(p.x+(v.x-p.x)*i/n,p.y+(v.y-p.y)*i/n,world.buildings,p.radius))return false;return true;}

export function spawnInitialVehicles(state) {
  state.vehicles = [];
  for (let i = 0; i < 18; i++) {
    const model = CAR_MODELS[i % CAR_MODELS.length];
    const col = 1 + (i % (GRID_COLS - 2));
    const row = 1 + (Math.floor(i / 2) % (GRID_ROWS - 2));
    let x = col * CELL_SIZE;
    let y = row * CELL_SIZE + (i % 2 === 0 ? -18 : 18);
    const angle=i%2===0?0:Math.PI/2,valid=(a,b)=>footprintClear(state.world,model,a,b,angle)&&state.vehicles.every(v=>Math.hypot(a-v.x,b-v.y)>(model.w+v.w)*.50+4);
    if(!valid(x,y)){let found=false;for(let d=26;d<=260&&!found;d+=26)for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]]){if(valid(x+dx,y+dy)){x+=dx;y+=dy;found=true;break;}}if(!found)continue;}
    state.vehicles.push({
      ...model,
      modelId:model.id,
      id:nextVehicleId++,
      x,
      y,
      angle,
      speed: 0,
      w: model.w,
      h: model.h,
      maxHp: model.hp,
      wrecked: false,
    });
  }
}

export function getActiveVehicle(state) {
  if (state.player.inVehicleId === null) return null;
  return state.vehicles.find((v) => v.id === state.player.inVehicleId && !v.wrecked) || null;
}

export function tryToggleVehicle(state) {
  const p = state.player;
  if (p.inVehicleId !== null) {
    const car = getActiveVehicle(state);
    if (car) {
      const exit=findVehicleExit(state.world,car,p.radius);
      if(!exit){events.emit("hud:toast","NO SAFE EXIT — MOVE VEHICLE");return;}
      p.x=exit.x;p.y=exit.y;
      car.speed=0;car.entryUntil=0;car.exitUntil=(state.time||0)+EXIT_SECONDS;
    }
    p.inVehicleId = null;
    audio.playUiClick();
    events.emit("vehicle:toggle", { inVehicle: false, vehicle:car, exit:{x:p.x,y:p.y} });
    return;
  }

  let closest = null;
  let bestDist = 64;
  for (const v of state.vehicles) {
    if (v.wrecked) continue;
    const d = Math.hypot(v.x - p.x, v.y - p.y);
    if (d < bestDist && boardingClear(state.world,p,v)) {
      bestDist = d;
      closest = v;
    }
  }
  if (closest) {
    const from={x:p.x,y:p.y,angle:p.angle};
    p.inVehicleId = closest.id;
    closest.speed=0;closest.exitUntil=0;closest.entryUntil=(state.time||0)+ENTRY_SECONDS;
    audio.playUiClick();
    events.emit("hud:toast", `ENTERED ${closest.name}`);
    events.emit("vehicle:toggle", { inVehicle: true, vehicle: closest, from });
  }
}

export function updateVehicles(state, input, dt) {
  const buildings = state.world.buildings;

  for (const v of state.vehicles) {
    if (v.wrecked) continue;
    const previous={x:v.x,y:v.y,angle:v.angle};
    if((state.time||0)<Math.max(v.entryUntil||0,v.exitUntil||0)){v.speed=0;continue;}

    if (state.player.inVehicleId === v.id && !state.gameOver && !state.paused) {
      const hasInput = Math.hypot(input.moveX, input.moveY) > 0.14;
      if (input.mobileDriving) {
        const steering = input.steer || 0;
        v.angle += steering * dt * 2.7 * (0.35 + 0.65*Math.min(1,Math.abs(v.speed)/120));
        if(input.handbrake) v.speed *= Math.max(0,1-dt*8);
        else if(input.serviceBrake) v.speed *= Math.max(0,1-dt*5.5);
        else if(input.throttle) v.speed = Math.min(v.maxSpeed,v.speed+v.accel*dt);
        else v.speed *= Math.max(0,1-dt*1.8);
      } else if (input.handbrake || input.keys?.has("shift")) {
        v.speed *= Math.max(0, 1 - dt * 8);
      } else if (hasInput) {
        const targetAngle = Math.atan2(input.moveY, input.moveX);
        let diff = targetAngle - v.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.angle += diff * Math.min(1, dt * 6.5);
        v.speed = Math.min(v.maxSpeed, v.speed + v.accel * dt);
      } else {
        v.speed *= Math.max(0, 1 - dt * 3.2);
      }
    } else {
      v.speed *= Math.max(0, 1 - dt * 4.0);
    }

    if(v.angle!==previous.angle&&!footprintClear(state.world,v,v.x,v.y,v.angle,previous))v.angle=previous.angle;
    if (Math.abs(v.speed) > 4) {
      const nx = v.x + Math.cos(v.angle) * v.speed * dt;
      const ny = v.y + Math.sin(v.angle) * v.speed * dt;

      if (!footprintClear(state.world,v,nx,ny,v.angle,previous)
      ) {
        v.speed *= -0.25;
        state.camera.shake = Math.min(10, state.camera.shake + 4);
      } else {
        v.x = nx;
        v.y = ny;
      }

      // Run over enemies at speed
      if (Math.abs(v.speed) > 160 && state.player.inVehicleId === v.id) {
        for (const e of state.enemies) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - v.x, e.y - v.y) < 30) {
            damageEnemy(state, e, 95, true);
            spawnParticles(state, e.x, e.y, 8, "#ff4d6d", 160);
          }
        }
      }
    }
  }
}

export function renderVehicles(ctx, state, view) {
  for (const v of state.vehicles) {
    if (v.x < view.minX - 60 || v.x > view.maxX + 60 || v.y < view.minY - 60 || v.y > view.maxY + 60) continue;
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.rotate(v.angle);

    // Underglow
    if (!v.wrecked) {
      ctx.shadowColor = v.accent;
      ctx.shadowBlur = 12;
    }

    // Chassis
    ctx.fillStyle = v.wrecked ? "#262630" : v.color;
    ctx.fillRect(-v.w / 2, -v.h / 2, v.w, v.h);
    ctx.shadowBlur = 0;

    // Windshield & roof
    ctx.fillStyle = "rgba(12, 18, 34, 0.85)";
    ctx.fillRect(-10, -v.h / 2 + 4, 24, v.h - 8);

    // Racing stripe / accent
    ctx.strokeStyle = v.wrecked ? "#555" : v.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(-v.w / 2, -v.h / 2, v.w, v.h);

    // Headlights
    if (!v.wrecked) {
      ctx.fillStyle = "#fff9c4";
      ctx.fillRect(v.w / 2 - 3, -v.h / 2 + 3, 3, 5);
      ctx.fillRect(v.w / 2 - 3, v.h / 2 - 8, 3, 5);
    }

    // Police lightbar
    if (v.police && !v.wrecked) {
      const flash = Math.floor(state.time * 8) % 2 === 0;
      ctx.fillStyle = flash ? "#ff2b55" : "#26b7ff";
      ctx.fillRect(-4, -9, 7, 9);
      ctx.fillStyle = flash ? "#26b7ff" : "#ff2b55";
      ctx.fillRect(-4, 0, 7, 9);
    }

    ctx.restore();
  }
}
