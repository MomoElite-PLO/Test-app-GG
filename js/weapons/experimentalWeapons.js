import {traceSpatial} from "../physics/spatialAim.js";
import { damageEnemy } from "../npcs/enemies.js";
import { damageVehicle, triggerExplosion } from "../core/combat.js";
import { spawnParticles } from "../effects/effects.js";
import { traceEnergy, findChainTarget, visibleBetween } from "./energyGeometry.js";
import { recordEnergy, recordImpact } from "./weaponVisuals.js";
import { weaponSession } from "./sandboxSettings.js";
function applyHit(state,target,kind,damage){
  if(kind==="enemy")damageEnemy(state,target,damage,true);
  else if(kind==="vehicle")damageVehicle(state,target,damage*.45);
  else if(kind==="barrel"){target.hp-=damage;if(target.hp<=0){target.alive=false;triggerExplosion(state,target.x,target.y,130,120);}}
}
export function fireExperimental(state,w,x,y,angle,aim3d=null){
  const s=weaponSession(state),p=state.player;
  if(!visibleBetween(p,{x,y},state.world.buildings))return;
  const hit=aim3d?traceSpatial(state,aim3d.origin,aim3d.direction,w.range):traceEnergy(state,x,y,angle,w.range),points=[{x,y,...(aim3d?{z:aim3d.origin.z}:{})},{x:hit.x,y:hit.y,...(aim3d?{z:hit.z}:{})}];
  if(hit.hit&&["enemy","vehicle","barrel"].includes(hit.kind)){
    applyHit(state,hit.hit,hit.kind,w.damage);
    if(w.energy==="arc"&&hit.kind==="enemy"){
      const visited=new Set([hit.hit]);let origin=hit.hit;
      for(let i=0;i<3;i++){
        const next=findChainTarget(state,origin,visited,w.chainRange);if(!next)break;
        visited.add(next);points.push({x:origin.x,y:origin.y},{x:next.x,y:next.y});
        damageEnemy(state,next,w.damage*Math.pow(.72,i+1),true);origin=next;
      }
    }
  }
  recordEnergy(state,points,w.energy,s.charge);
  if(hit.hit||hit.blocked||hit.kind==="ground"){recordImpact(state,hit.x,hit.y,w.color,w.id);if(s.settings.enhanced&&!s.settings.reduced)spawnParticles(state,hit.x,hit.y,3,w.color,80,.16,2);}
}
