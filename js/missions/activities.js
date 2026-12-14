// Activity progress is transient; only first-clear milestones persist.
import { CELL_SIZE } from "../core/config.js";
import { canTraverse } from "../map/terrain.js";
import { pointInAnyBuilding } from "../physics/collision.js";

const p=(x,y,label)=>Object.freeze({x:x*CELL_SIZE,y:y*CELL_SIZE,label});
const route=(...stops)=>Object.freeze(stops);
export const ACTIVITIES=Object.freeze([
 Object.freeze({id:"courier",name:"After Hours Courier",type:"courier",tag:"TIMED DELIVERY",detail:"Pick up a parcel Downtown, then take it to two neighborhood drop-offs before time runs out. Any mode of travel.",seconds:65,reward:240,stops:route(p(4,4,"Downtown dispatch"),p(3,4,"Market drop"),p(3,3,"Final delivery"))}),
 Object.freeze({id:"photo",name:"Postcards at Dusk",type:"photo",tag:"SCENIC PHOTO ROUTE",detail:"Visit three coastal viewpoints. Stop, frame a view and tap Capture to stamp your route card.",reward:180,stops:route(p(8,3,"Ocean Drive arrival"),p(8,4,"Palm boulevard"),p(9,4,"Beach promenade"))}),
 Object.freeze({id:"clean",name:"Smooth Operator",type:"clean",tag:"CLEAN DRIVING",detail:"Take the same car through three checkpoints without a crash. Start with a roadworthy car.",seconds:95,reward:320,stops:route(p(4,5,"Downtown starting line"),p(5,5,"Midtown checkpoint"),p(5,6,"South crossing"),p(6,6,"Finish"))}),
]);
const ids=new Set(ACTIVITIES.map(a=>a.id));
export function activityProgress(value) {
 const completed = Array.isArray(value?.completed) ? [...new Set(value.completed.filter(id=>ids.has(id)))] : [];
 return {completed};
}
export function createActivityBoard({state,mark=()=>{},clear=()=>{},notify=()=>{},save=()=>{}}){
 state.activityProgress=activityProgress(state.activityProgress);
 let active=null;
 const car=()=>state.vehicles?.find(v=>v.id===state.player.inVehicleId);
 const target=()=>active?.stops[active.index];
 const near=()=>!!target()&&Math.hypot(state.player.x-target().x,state.player.y-target().y)<=65;
 const reset=(message)=>{if(!active)return false;active=null;clear();notify(message);return true;};
 const step=()=>{
  const run=active;
  if(++run.index<run.stops.length){mark(target());notify("Next: "+target().label);return;}
  const first=!state.activityProgress.completed.includes(run.a.id);
  const reward=first?run.a.reward:Math.floor(run.a.reward/4);
  // Close the run before persisting or notifying so extra events cannot pay twice.
  active=null;
  if(first)state.activityProgress.completed.push(run.a.id);
  state.player.cash+=reward;save(state);clear();
  notify(run.a.name+" complete · +$"+reward+(first?" · milestone recorded":""));
 };
 return {
  start(id){
   const a=ACTIVITIES.find(x=>x.id===id);
   if(!a)return false;
   if(active){notify("End your current activity before starting another.");return false;}
   const stops=a.stops.map(s=>{
    const mode=a.type==="clean"?"vehicle":"foot", room=mode==="vehicle"?24:15;
    for(const delta of [[0,0],[0,24],[24,0],[0,-24],[-24,0],[0,55],[55,0],[0,-55],[-55,0]]) {
     const [x,y]=[s.x+delta[0],s.y+delta[1]];
     if(canTraverse(x,y,{mode,radius:room})&&!pointInAnyBuilding(x,y,state.world?.buildings||[],room))return {...s,x,y};
    }
    return null;
   });
   if(stops.some(s=>!s)){notify("This route is unavailable on the current map.");return false;}
   active={a,stops,index:0,remaining:null,carId:null,lastSpeed:0,lastHp:0,lastAngle:0};
   mark(target());notify("Head to "+target().label);return true;
  },
  cancel(){return reset("Activity ended.");},
  collision(vehicle){if(active?.a.type==="clean"&&active.index>0&&active.carId===vehicle?.id)reset("Clean drive ended: collision.");},
  capture(){
   if(active?.a.type!=="photo"||!near()||Math.abs(car()?.speed||0)>10)return false;
   step();return true;
  },
  update(dt){
   if(!active||!Number.isFinite(dt)||dt<=0)return;
   if(state.gameOver||state.player.hp<=0){reset("Activity ended when you went down.");return;}
   const run=active, v=car();
   if(run.index>0&&run.a.type==="clean"){
    if(!v||v.id!==run.carId){reset("Clean drive ended: stay in your starting car.");return;}
    const contact=run.lastSpeed>28&&v.speed<-.9&&Math.abs(v.speed)<=run.lastSpeed*.45
                  && Math.cos((v.angle||0)-run.lastAngle)>.9;
    if(v.wrecked||v.hp<run.lastHp||contact){reset("Clean drive ended: collision or vehicle damage.");return;}
    run.lastSpeed=v.speed;run.lastHp=v.hp;run.lastAngle=v.angle||0;
   }
   if(run.remaining!==null){
    run.remaining-=dt;
    if(run.remaining<=0){reset("Time ran out. Retry from Activities.");return;}
   }
   if(!near()||run.a.type==="photo")return;
   if(run.index===0){
    if(run.a.type==="clean"){
     if(!v||v.wrecked)return;
     run.carId=v.id;run.lastHp=v.hp;run.lastSpeed=v.speed;run.lastAngle=v.angle||0;
    }
    run.remaining=run.a.seconds||null;
   }
   step();
  },
  snapshot(){return active?{id:active.a.id,type:active.a.type,name:active.a.name,target:{...target()},index:active.index,total:active.stops.length,remaining:active.remaining,canCapture:active.a.type==="photo"&&near()&&Math.abs(car()?.speed||0)<=10}:null;}
 };
}
