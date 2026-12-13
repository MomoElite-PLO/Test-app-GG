import {vehicleSpec} from "../../vehicles/vehicleCatalog.js";
import {worldTo3D,modelYaw} from "../coordinates.js";
import {localToWorld} from "./motion.js";
import {samplePose,previewMotion} from "../characters/animation.js";
// Presentation only: a failed seat pose must never interrupt driving.
export function presentDriver({playerModel,car,transition,tp,cars,state,allowDriver=true}){
  // Actual gameplay position and collision stay authoritative. Only the
  // rendered body moves through the doorway and into the seat.
  const seatCar=car||transition?.v,rig=seatCar&&cars.get(seatCar);
  if(playerModel.hd&&seatCar&&rig?.vehicleHD&&!state.gameOver&&allowDriver){
   const spec=vehicleSpec(seatCar),d=rig.dimensions;if(!d?.seat?.every(Number.isFinite)||!Number.isFinite(d.length)||!Number.isFinite(d.width)||!rig.rig?.d?.pivots)throw new Error("Incomplete driver rig");
   const scale=Math.max(.37,Math.min(.74,(spec.roof-d.seat[1]-.035)/1.30)),seat=d.seat,side=transition?.side==="R"?1:-1;
   let blend=transition?tp.seatBlend:1,world=localToWorld(seatCar,seat[0],seat[2]),outside=transition?.from||world;
   // Pass via an exterior door anchor before crossing the sill.
   const anchor=localToWorld(seatCar,side*(d.width/2+.25),spec.cabin[1]*d.length-.26);
   const approach=!transition?0:transition.kind==="enter"?Math.min(1,tp.progress/.23):Math.max(0,(tp.progress-.70)/.30);
   const path=transition?.kind==="enter"?{x:outside.x+(anchor.x-outside.x)*approach,y:outside.y+(anchor.y-outside.y)*approach}:{x:anchor.x+(outside.x-anchor.x)*approach,y:anchor.y+(outside.y-anchor.y)*approach};
   const q=worldTo3D(transition?path.x+(world.x-path.x)*blend:world.x,transition?path.y+(world.y-path.y)*blend:world.y),s=1+(scale-1)*blend;
   const pMotion=previewMotion(blend>.5?"seated":transition?.kind==="exit"?"exit":"enter",transition?tp.progress*.38:0);
   const rootY=seat[1]-.56*scale,steer=rig.rig.d.pivots.steering,grips=steer?[-1,1].map(sign=>[sign*.10/scale,(steer[1]-rootY)/scale,(steer[2]-seat[2])/scale]):null,pose=samplePose(pMotion,{driverGrip:blend>.8?grips:null});pose.offset[1]=pose.offset[1]*blend-(transition?tp.crouch:0);
   if(![q.x,q.z,rootY,s,blend,seatCar.angle,...pose.offset,...pose.q.flat()].every(Number.isFinite))throw new Error("Invalid seated pose");
   playerModel.apply(pose);playerModel.root.position.set(q.x,rootY*blend,q.z);playerModel.root.scaling.set(s,s,s);playerModel.root.rotation.y=modelYaw(seatCar.angle)+(transition?side*(1-blend)*Math.PI*.5:0);playerModel.root.setEnabled(true);playerModel.item.setEnabled(false);playerModel.shadow.setEnabled(false);
   return true;
  }else if(car)playerModel.root.setEnabled(false);
  return false;

}
export function safeDriverPresentation(args,onFailure=()=>{}){
 try{return presentDriver(args);}catch(error){
  const p=args.playerModel;try{p.root.scaling.set(1,1,1);p.root.setEnabled(!args.car&&!args.state.gameOver);p.item?.setEnabled(false);p.shadow?.setEnabled(!args.car&&!args.state.gameOver);}catch{}
  onFailure(error);return false;
 }
}
// Bounded frame recovery, degrade only optional effects and never reset simulation.
export function renderWithRecovery(draw,steps,report=()=>{}){
 let error;try{draw();return true;}catch(e){error=e;}
 for(const step of steps){let changed=false;try{changed=step();}catch(e){report(e);continue;}if(!changed)continue;
  report(error);try{draw();return true;}catch(e){error=e;}
 }
 throw error;
}
