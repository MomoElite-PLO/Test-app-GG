// Drivable Vice City vehicles (sports cars, muscle cars, police cruisers)

import { CELL_SIZE, GRID_COLS, GRID_ROWS, WORLD_SIZE } from "../core/config.js";
import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";
import { isMovementClear, isTerrainSegmentClear, findVehicleExit } from "../physics/collision.js";
import { spawnParticles } from "../effects/effects.js";
import { damageEnemy } from "../npcs/enemies.js";
export { damageVehicle } from "../core/combat.js";

import { nearestBoardableVehicle, exitClearOfOtherCars } from "./interaction.js";
import { VEHICLE_CATALOG, vehicleClearance, ENTRY_SECONDS, EXIT_SECONDS } from "./vehicleCatalog.js";
const CAR_MODELS = VEHICLE_CATALOG;

let nextVehicleId = 1;
// Three swept circles approximate the oriented chassis conservatively while
// preserving the original terrain and wall query contracts.
export function vehicleFootprint(v,x=v.x,y=v.y,angle=v.angle||0){const radius=vehicleClearance(v),offset=Math.max(0,(v.w||52)/2-radius);return [-offset,0,offset].map(t=>({x:x+Math.cos(angle)*t,y:y+Math.sin(angle)*t,radius}));}
function footprintClear(world,v,x,y,angle,previous=null){const now=vehicleFootprint(v,x,y,angle),old=previous&&vehicleFootprint(v,previous.x,previous.y,previous.angle);return now.every((p,i)=>p.x>=24&&p.x<=WORLD_SIZE-180&&p.y>=24&&p.y<=WORLD_SIZE-24&&isMovementClear(world,p.x,p.y,"vehicle",p.radius)&&(!old||isTerrainSegmentClear(world,old[i],p,"vehicle",p.radius)));}

 
// Oriented chassis rectangles use each model's length, width and heading.
// Continuous separating-axis intervals prevent a fast car from tunneling
// through another car between frames. Touching while moving away is allowed.
function chassisAxes(angle=0){
 const c=Math.cos(angle),s=Math.sin(angle);
 return [{x:c,y:s},{x:-s,y:c}];
}
function dot(a,b){return a.x*b.x+a.y*b.y;}
function chassisRadius(v,axes,axis){
 return (v.w||52)*.5*Math.abs(dot(axes[0],axis))+(v.h||26)*.5*Math.abs(dot(axes[1],axis));
}
export function sweptVehicleContact(v,other,from,to,angle=from.angle||0){
 const a=chassisAxes(angle),b=chassisAxes(other.angle||0);
 const relative={x:from.x-other.x,y:from.y-other.y},delta={x:to.x-from.x,y:to.y-from.y};
 let enter=0,leave=1;
 for(const axis of [...a,...b]){
   const extent=chassisRadius(v,a,axis)+chassisRadius(other,b,axis);
   const p=dot(relative,axis),d=dot(delta,axis);
   if(Math.abs(d)<1e-9){
     if(Math.abs(p)>=extent-1e-8)return null;
   }else{
     const t1=(-extent-p)/d,t2=(extent-p)/d;
     enter=Math.max(enter,Math.min(t1,t2));
     leave=Math.min(leave,Math.max(t1,t2));
     if(enter>=leave-1e-9)return null;
   }
 }
 return enter;
}
function firstVehicleContact(vehicles,v,from,to,angle){
 let nearest=null;
 for(const other of vehicles){
   if(other===v)continue; // Visible wrecks remain solid too.
   const t=sweptVehicleContact(v,other,from,to,angle);
   if(t!==null&&(nearest===null||t<nearest))nearest=t;
 }
 return nearest;
}
function safeSteeringAngle(state,v,previous){
 const desired=v.angle,change=desired-previous.angle;
 const steps=Math.max(1,Math.ceil(Math.abs(change)/.025));
 let last=previous.angle;
 for(let i=1;i<=steps;i++){
   const angle=previous.angle+change*i/steps;
   if(!footprintClear(state.world,v,v.x,v.y,angle,{x:v.x,y:v.y,angle:last})||
      firstVehicleContact(state.vehicles,v,v,v,angle)!==null)break;
   last=angle;
 }
 return last;
}

export function spawnInitialVehicles(state) {
  state.vehicles = [];
  for (let i = 0; i < 18; i++) {
    const model = CAR_MODELS[i % CAR_MODELS.length];
    const col = 1 + (i % (GRID_COLS - 2));
    const row = 1 + (Math.floor(i / 2) % (GRID_ROWS - 2));
    let x = col * CELL_SIZE;
    let y = row * CELL_SIZE + (i % 2 === 0 ? -18 : 18);
    const angle=i%2===0?0:Math.PI/2,valid=(a,b)=>footprintClear(state.world,model,a,b,angle)&&state.vehicles.every(v=>Math.hypot(a-v.x,b-v.y)>(model.w+v.w)*.50+4&&sweptVehicleContact(model,v,{x:a,y:b},{x:a,y:b},angle)===null);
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
      const exit=findVehicleExit(state.world,car,p.radius,point=>exitClearOfOtherCars(car,point,state.vehicles,p.radius??15));
      if(!exit){events.emit("hud:toast","NO SAFE EXIT — MOVE VEHICLE");return;}
      p.x=exit.x;p.y=exit.y;
      car.speed=0;car.entryUntil=0;car.exitUntil=(state.time||0)+EXIT_SECONDS;
    }
    p.inVehicleId = null;
    if (typeof window !== "undefined") audio.playUiClick();
    events.emit("vehicle:toggle", { inVehicle: false, vehicle:car, exit:{x:p.x,y:p.y} });
    return;
  }

  const closest = nearestBoardableVehicle(state);
  if (closest) {
    const from={x:p.x,y:p.y,angle:p.angle};
    p.inVehicleId = closest.id;
    closest.speed=0;closest.exitUntil=0;closest.entryUntil=(state.time||0)+ENTRY_SECONDS;
    if (typeof window !== "undefined") audio.playUiClick();
    events.emit("hud:toast", `ENTERED ${closest.name}`);
    events.emit("vehicle:toggle", { inVehicle: true, vehicle: closest, from });
  }
}

export function updateVehicles(state, input, dt) {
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

    if(v.angle!==previous.angle)v.angle=safeSteeringAngle(state,v,previous);
    if (Math.abs(v.speed) > 4) {
      const nx = v.x + Math.cos(v.angle) * v.speed * dt;
      const ny = v.y + Math.sin(v.angle) * v.speed * dt;

      const from={x:v.x,y:v.y,angle:v.angle},to={x:nx,y:ny};
      const impact=firstVehicleContact(state.vehicles,v,from,to,v.angle);
      // Advance to just short of first contact, then stop. Do not push the
      // parked vehicle, reverse the player, or overlap the visible chassis.
      const fraction=impact===null?1:Math.max(0,impact-.0001);
      const tx=from.x+(nx-from.x)*fraction,ty=from.y+(ny-from.y)*fraction;
      if(!footprintClear(state.world,v,tx,ty,v.angle,from)){
        v.speed *= -0.25; // Preserve established wall/terrain response.
        if(state.player.inVehicleId===v.id)events.emit("vehicle:collision",{vehicle:v});
        state.camera.shake = Math.min(10,state.camera.shake+4);
      }else{
        v.x=tx;v.y=ty;
        if(impact!==null){
          const speed=Math.abs(v.speed);
          v.speed=0;
          if(speed>25){
            if(state.player.inVehicleId===v.id)events.emit("vehicle:collision",{vehicle:v});
            state.camera.shake=Math.min(10,state.camera.shake+4);
          }
        }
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
