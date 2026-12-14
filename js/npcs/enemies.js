// Civilians, Little Havana rival gangs, Police & SWAT AI + 0-5 star Wanted System

import { initNPCArt, animateMotion, markHit, markShot, deathPose, drawHumanoid, drawCorpses } from "../player/characterVisuals.js";
import { makeRouter,pedestrianCost,pedestrianSegmentCost } from "../ui/routing.js";
import { WORLD_SIZE,CELL_SIZE } from "../core/config.js";
import { events } from "../core/events.js";
import { saveProfile } from "../persistence/profile.js";
import { getDistrictAt } from "../map/districts.js";
import { pointInAnyBuilding, resolveCircleBuildings, isMovementClear, resolveFootTerrain, isNavigationSegmentClear, environmentRevision } from "../physics/collision.js";
import { addWantedHeat, updateWanted } from "../police/wanted.js";
export { addWantedHeat } from "../police/wanted.js";
import { spawnFloatingText, spawnParticles } from "../effects/effects.js";

let nextEnemyId = 1;

const ENEMY_TYPES = {
  civilian: { color: "#9ee6cf", trim: "#ffffff", hp: 35, speed: 75, cash: 18, hostile: false, heatOnKill: 18 },
  gang:     { color: "#b84dff", trim: "#ff4fd8", hp: 70, speed: 125, cash: 45, hostile: true, fireRate: 1.15, damage: 7, heatOnKill: 10 },
  police:   { color: "#2b7fff", trim: "#ff2b55", hp: 85, speed: 155, cash: 60, hostile: true, fireRate: 0.9, damage: 9, heatOnKill: 26 },
  swat:     { color: "#1d2638", trim: "#00f0ff", hp: 165, speed: 170, cash: 110, hostile: true, fireRate: 0.55, damage: 12, heatOnKill: 35 },
};

export function damageEnemy(state, e, amount, loud = true) {
  if (!e.alive) return;
  e.hp -= amount;
  markHit(e,state.time);
  e.aggro = true;
  if (e.hp <= 0) {
    e.alive = false;
    deathPose(state,e);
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
    if (isMovementClear(state.world,x,y,"foot",20)) {
      const npc = {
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
      };
      initNPCArt(npc,getDistrictAt(x,y).id);
      state.enemies.push(npc);
      return;
    }
  }
}

// Session-only goals and bounded route caches. Never serialize AI path state.
const pedestrianPlans=new WeakMap(),pedestrianRouters=new WeakMap();
const navDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function npcRouter(world,radius){
 let cache=pedestrianRouters.get(world);
 if(!cache){cache=new Map();pedestrianRouters.set(world,cache);}
 if(!cache.has(radius))cache.set(radius,makeRouter(world,WORLD_SIZE,CELL_SIZE,24,"foot",{radius,budget:2200}));
 return cache.get(radius);
}
export function choosePedestrianGoal(world,e,heading,distance=150,preferSidewalks=false){
 let best=null,bestScore=Infinity;
 // Select a reachable dry destination biased along the intended direction.
 for(const scale of [1,.7,.4])for(const offset of [0,.45,-.45,.9,-.9,1.45,-1.45,Math.PI]){
  const a=heading+offset,p={x:e.x+Math.cos(a)*distance*scale,y:e.y+Math.sin(a)*distance*scale};
  if(p.x>=24&&p.y>=24&&p.x<=WORLD_SIZE-180&&p.y<=WORLD_SIZE-24&&isMovementClear(world,p.x,p.y,"foot",e.radius+2)){
   if(!preferSidewalks)return p;
   const score=pedestrianCost(p.x,p.y,CELL_SIZE)+Math.abs(offset)*.16+(1-scale)*.50;
   if(score<bestScore){best=p;bestScore=score;}
  }
 }
 return best||{x:e.x,y:e.y};
}
function avoidsMovingObjects(state,e,p){
 // Do not use dynamic bodies in the static A* graph: local steering yields.
 for(const other of state.enemies||[]){
  if(other===e||!other.alive)continue;
  const radius=e.radius+(other.radius||14)+1;
  if(navDistance(p,other)<radius&&navDistance(p,other)<navDistance(e,other)-.01)return false;
 }
 for(const v of state.vehicles||[]){
  const c=Math.cos(v.angle||0),s=Math.sin(v.angle||0),dx=p.x-v.x,dy=p.y-v.y;
  const clearance=q=>{const x=q.x-v.x,y=q.y-v.y;return Math.hypot(Math.max(0,Math.abs(x*c+y*s)-(v.w||52)/2),Math.max(0,Math.abs(-x*s+y*c)-(v.h||26)/2));};
  if(clearance(p)<e.radius+2&&clearance(p)<clearance(e)-.01)return false;
 }
 return true;
}
export function movePedestrian(state,e,goal,speed,dt,{faceMovement=true,preferSidewalks=false}={}){
 const world=state.world,r=e.radius??14,now=state.time||0,rev=environmentRevision(world);
 if(!goal||navDistance(e,goal)<1||speed<=0||dt<=0)return false;
 let plan=pedestrianPlans.get(e);
 if(!plan){plan={path:[],goal:null,next:0,rev:-1,stuck:0};pedestrianPlans.set(e,plan);}
 const direct=isNavigationSegmentClear(world,e,goal,"foot",r);
 const preferRoute=preferSidewalks&&navDistance(e,goal)>24&&pedestrianSegmentCost(e,goal,CELL_SIZE)>navDistance(e,goal)*1.45;
 let target=goal;
 if(!direct||preferRoute){
  const changed=!plan.goal||navDistance(goal,plan.goal)>48||rev!==plan.rev;
  if(now>=plan.next&&(changed||!plan.path.length||plan.stuck>.4)){
   plan.path=npcRouter(world,r).route(e,goal);plan.goal={...goal};plan.rev=rev;plan.next=now+.65+(e.id%5||0)*.07;plan.stuck=0;
  }
  while(plan.path.length&&navDistance(e,plan.path[0])<3)plan.path.shift();
  // Only skip waypoints if the entire intervening segment remains clear.
  for(let j=Math.min(5,plan.path.length-1);j>0;j--){
   const q=plan.path[j];if(!isNavigationSegmentClear(world,e,q,"foot",r))continue;
   if(preferSidewalks){let via=pedestrianSegmentCost(e,plan.path[0],CELL_SIZE);for(let k=1;k<=j;k++)via+=pedestrianSegmentCost(plan.path[k-1],plan.path[k],CELL_SIZE);if(pedestrianSegmentCost(e,q,CELL_SIZE)>via*1.03)continue;}
   plan.path.splice(0,j);break;
  }
  target=plan.path[0]||goal;
 }else{plan.path=[];plan.goal={...goal};plan.rev=rev;}
 const heading=Math.atan2(target.y-e.y,target.x-e.x),step=Math.min(speed*Math.min(dt,.05),navDistance(e,target));
 // Walk toward the next waypoint, then try short side-steps or yield. This
 // avoids crowd and parked-car jams without expensive dynamic grid rebuilds.
 for(const offset of [0,.45,-.45,.9,-.9,1.4,-1.4]){
  const a=heading+offset,q={x:e.x+Math.cos(a)*step,y:e.y+Math.sin(a)*step};
  if(isNavigationSegmentClear(world,e,q,"foot",r)&&avoidsMovingObjects(state,e,q)){
   e.x=q.x;e.y=q.y;if(faceMovement)e.angle=a;plan.stuck=0;return true;
  }
 }
 plan.stuck+=dt;return false;
}
export function updateEnemies(state, dt) {
  if (state.paused) return;
  const p = state.player;

  updateWanted(state, dt);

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

    const previous={x:e.x,y:e.y};
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.type === "civilian") {
      if (e.aggro || (p.wanted >= 2 && dist < 240)) {
        // Flee away from player
        const heading=Math.atan2(-dy,-dx);
        if(!e.walkGoal||e.walkMode!=="flee"||e.wanderTimer<=0||navDistance(e,e.walkGoal)<12){
          e.walkGoal=choosePedestrianGoal(state.world,e,heading,220);e.walkMode="flee";e.wanderTimer=1.15;
        }
        e.wanderTimer-=dt;
        movePedestrian(state,e,e.walkGoal,e.speed*1.45,dt);
      } else {
        e.wanderTimer -= dt;
        if (!e.walkGoal||e.walkMode!=="wander"||e.wanderTimer<=0||navDistance(e,e.walkGoal)<10) {
          e.wanderTimer=2.8+Math.random()*3;e.walkMode="wander";
          e.walkGoal=choosePedestrianGoal(state.world,e,e.angle+(Math.random()-.5)*2.2,130+Math.random()*90,true);
        }
        movePedestrian(state,e,e.walkGoal,e.speed*.65,dt,{preferSidewalks:true});
      }
    } else {
      const shouldEngage = e.aggro || (e.type === "gang" && dist < 320);
      if (shouldEngage && !state.gameOver) {
        e.angle = Math.atan2(dy, dx);
        const preferredDist = e.type === "swat" ? 185 : 150;
        if (dist > preferredDist) {
          movePedestrian(state,e,p,e.speed,dt,{faceMovement:false});
        }

        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 430) {
          markShot(e,state.time);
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
        if(!e.walkGoal||e.walkMode!=="wander"||e.wanderTimer<=0||navDistance(e,e.walkGoal)<10){
          e.walkMode="wander";e.wanderTimer=3+Math.random()*3;
          e.walkGoal=choosePedestrianGoal(state.world,e,e.angle+(Math.random()-.5)*1.8,125);
        }
        movePedestrian(state,e,e.walkGoal,e.speed*.45,dt);
      }
    }

    resolveCircleBuildings(e, state.world.buildings);
    resolveFootTerrain(e,state.world,previous);
    animateMotion(e,previous,dt,state.time,{panic:e.type==="civilian"&&(e.aggro||(p.wanted>=2&&dist<240)),aiming:e.type!=="civilian"&&(e.aggro||(e.type==="gang"&&dist<320))});
  }
}

export function renderEnemies(ctx, state, view) {
  drawCorpses(ctx,state,view);
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.x < view.minX - 30 || e.x > view.maxX + 30 || e.y < view.minY - 30 || e.y > view.maxY + 30) continue;

    const gun=e.type==="civilian"?null:{id:e.type==="swat"?"m4":e.type==="gang"?"smg":"pistol"};
    drawHumanoid(ctx,e,state.time,{weapon:gun});

    // Mini HP bar when damaged
    if (e.hp < e.maxHp) {
      const w = 28;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(e.x - w / 2, e.y - e.radius - 22, w, 4);
      ctx.fillStyle = "#ff4d6d";
      ctx.fillRect(e.x - w / 2, e.y - e.radius - 22, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }
}
