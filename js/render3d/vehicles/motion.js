import {WORLD_SCALE as S,angleDelta} from "../coordinates.js";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,approach=(a,b,dt,r)=>lerp(a,b,1-Math.exp(-Math.max(0,dt)*r));
import {ENTRY_SECONDS,EXIT_SECONDS} from "../../vehicles/vehicleCatalog.js";
export {ENTRY_SECONDS,EXIT_SECONDS};
export function damageStage(v){const ratio=clamp(v.hp/Math.max(1,v.maxHp||v.hp||1),0,1);return v.wrecked||ratio===0?4:ratio<=.25?3:ratio<=.5?2:ratio<=.75?1:0;}
export function selectVehicleLOD(distance,quality,previous=0,active=false){if(active)return 0;const a=[12,20,27][quality]||20,b=[28,40,50][quality]||40;return previous===0?(distance>a+3?(distance>b+4?2:1):0):previous===1?(distance<a-3?0:distance>b+4?2:1):distance<a-3?0:distance<b-4?1:2;}
export function createVehicleMotion(v){return {x:v.x,y:v.y,angle:v.angle||0,speed:v.speed||0,spin:0,steer:0,roll:0,pitch:0,bob:0,clock:0,stage:damageStage(v),brake:0,reverse:false};}
export function updateVehicleMotion(m,v,dt,radius,active=false){const dx=(v.x-m.x)*S,dz=(v.y-m.y)*S,d=Math.hypot(dx,dz),yaw=angleDelta(v.angle||0,m.angle),acc=dt>0?(v.speed-m.speed)/dt:0,turn=dt>0?yaw/dt:0,dir=dx*Math.cos(v.angle||0)+dz*Math.sin(v.angle||0)<0?-1:1;
 if(d<4)m.spin=(m.spin+dir*d/Math.max(.1,radius))%(Math.PI*2);
 m.steer=approach(m.steer,Number.isFinite(v.steerAngle)?clamp(-v.steerAngle,-.56,.56):clamp(-turn*.17,-.48,.48),dt,14);m.roll=approach(m.roll,clamp(-turn*(v.speed||0)*.00028,-.105,.105),dt,8);m.pitch=approach(m.pitch,clamp(-acc*.00017,-.075,.075),dt,9);m.clock+=dt;m.bob=Math.sin(m.clock*29)*.002*(active?1:0)+Math.sin(m.spin*1.7)*Math.min(.008,d*.06);m.brake=approach(m.brake,v.braking||dt>0&&(Math.abs(m.speed)-Math.abs(v.speed||0))/dt>35?1:0,dt,15);m.reverse=v.speed<-.15;
 m.x=v.x;m.y=v.y;m.angle=v.angle||0;m.speed=v.speed||0;m.stage=damageStage(v);return m;}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function transitionPose(kind,elapsed){const duration=kind==="enter"?ENTRY_SECONDS:EXIT_SECONDS,t=clamp(elapsed/duration,0,1),enter=kind==="enter";
 const door=smooth(t/.23)*(1-smooth((t-.70)/.30))*1.14;
 return {done:t>=1,door,seatBlend:enter?smooth((t-.20)/.54):1-smooth((t-.18)/.58),progress:t,crouch:Math.sin(Math.PI*t)*.15};}
export function localToWorld(v,x,z){return {x:v.x+(Math.cos(v.angle)*z+Math.sin(v.angle)*x)/S,y:v.y+(Math.sin(v.angle)*z-Math.cos(v.angle)*x)/S};}
