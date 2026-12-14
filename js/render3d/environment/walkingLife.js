import { WORLD_SCALE,visualGroundHeight } from "../coordinates.js";
import { isMovementClear } from "../../physics/collision.js";
import { sampleClimate } from "../../environment/climate.js";

const beats=Object.freeze([
 {id:"customer",anchor:"cafe",offset:[0,22],span:[0,21],phase:1,period:23,shirt:"#93987a",pants:"#585445",tint:"#ce946a"},
 {id:"staff",anchor:"cafe",offset:[0,-24],span:[0,18],phase:8,period:28,shirt:"#a36b53",pants:"#37413b",tint:"#ac7155"},
 {id:"walker",anchor:"crosswalk",offset:[12,0],span:[46,0],phase:3,period:27,shirt:"#677b83",pants:"#352f3c",tint:"#78604d"},
 {id:"delivery",anchor:"passage",offset:[8,0],span:[34,0],phase:12,period:32,shirt:"#897150",pants:"#464e4b",tint:"#deb08a"}
]);
export function routinePhase(t,period){
 const u=((t%period)+period)%period/period;
 // Travel, purposeful pause, then return. Pauses avoid a treadmill effect.
 if(u<.33)return {k:u/.33,direction:1,walk:true};
 if(u<.57)return {k:1,direction:1,walk:false};
 if(u<.90)return {k:1-(u-.57)/.33,direction:-1,walk:true};
 return {k:0,direction:-1,walk:false};
}
export function routineRoute(world,anchor,beat){
 if(!anchor)return null;
 const shifts=[[...beat.offset],[0,0],[14,14],[-14,-14]];
 for(const [ox,oy] of shifts)for(const scale of [1,.67,.4]){
  const dx=beat.span[0]*scale,dy=beat.span[1]*scale,x=anchor.x+ox,y=anchor.y+oy;
  if(Math.hypot(dx,dy)<8)continue;
  const route={x,y,dx,dy};
  if(Array.from({length:9},(_,i)=>i/8).every(k=>isMovementClear(world,x+k*dx,y+k*dy,"foot",11)))return route;
 }
 return null;
}
export function createWalkingLife(B,scene,state){
 const plan=state.world?.walkingSpeed;
 if(!plan?.available)return {update(){},dispose(){}};
 const materials=[],objects=[];
 const mat=(name,color)=>{
  const m=new B.StandardMaterial("ocean-walk-"+name,scene);
  m.diffuseColor=B.Color3.FromHexString(color);m.specularColor=new B.Color3(.06,.05,.04);materials.push(m);return m;
 };
 const common={shoe:mat("shoes","#292e2a"),cloth:mat("napkin","#d8b99c"),metal:mat("rail","#304542"),cart:mat("cart","#786e50")};
 const sphere=(root,name,x,y,z,sx,sy,sz,material)=>{
  const m=B.MeshBuilder.CreateSphere(name,{diameter:1,segments:7},scene);
  m.parent=root;m.position.set(x,y,z);m.scaling.set(sx,sy,sz);m.material=material;m.isPickable=false;return m;
 };
 const box=(root,name,x,y,z,w,h,d,material)=>{
  const m=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
  m.parent=root;m.position.set(x,y,z);m.material=material;m.isPickable=false;return m;
 };
 for(const b of beats){
  const route=routineRoute(state.world,plan.anchors[b.anchor],b);
  if(!route)continue;
  const r=new B.TransformNode("local-walk-"+b.id,scene);objects.push(r);
  const shirt=mat(b.id+"-shirt",b.shirt),pants=mat(b.id+"-trousers",b.pants),skin=mat(b.id+"-skin",b.tint);
  const head=sphere(r,b.id+"-head",0,1.49,.015,.19,.245,.185,skin);
  sphere(r,b.id+"-hair",0,1.58,-.027,.202,.143,.19,pants);
  const torso=sphere(r,b.id+"-torso",0,1.10,0,.414,.526,.23,shirt);
  const legs=[],arms=[];
  for(const s of [-1,1]){
   const thigh=new B.TransformNode(b.id+"-hip"+s,scene);thigh.parent=r;thigh.position.set(s*.095,.815,0);
   sphere(thigh,b.id+"-leg",0,-.335,0,.13,.7,.144,pants);box(thigh,b.id+"-boot",0,-.746,.035,.12,.1,.23,common.shoe);legs.push(thigh);
   const shoulder=new B.TransformNode(b.id+"-shoulder"+s,scene);shoulder.parent=r;shoulder.position.set(s*.23,1.255,0);
   sphere(shoulder,b.id+"-sleeve",0,-.11,0,.134,.28,.14,shirt);sphere(shoulder,b.id+"-forearm",0,-.29,.014,.094,.266,.1,skin);arms.push(shoulder);
  }
  const cart=b.id==="delivery"?box(r,b.id+"-handcart",.33,.42,.36,.47,.29,.35,common.cart):null;
  if(cart)for(const s of [-1,1])sphere(r,"cart-wheel",.33+s*.18,.17,.38,.09,.22,.22,common.shoe);
  objects[objects.length-1].setEnabled(false);
  r.metadata={b,route,head,torso,legs,arms};
 }
 const cafe=plan.anchors.cafe,look=plan.anchors.overlook;
 const fabric=[];
 // A cloth edge and a discreet boardwalk-cart shade move only within the hero block.
 for(const [key,a,offset,height] of [["cafe",cafe,[-17,-20],.78],["coast",look,[18,-18],1.31]]){
  if(!a)continue;
  const x=a.x+offset[0],z=a.y+offset[1];
  if(!isMovementClear(state.world,x,z,"foot",5))continue;
  const r=new B.TransformNode("walk-cloth-"+key,scene);r.position.set(x*WORLD_SCALE,visualGroundHeight(state.world,x,z),z*WORLD_SCALE);
  const cloth=box(r,key+"-cloth",0,height,0,.45,.018,.33,common.cloth);
  box(r,key+"-stand",0,height*.5,0,.055,height,.055,common.metal);
  r.setEnabled(false);fabric.push({r,cloth,key});
 }
 let hour=18, wind=.2,poll=1,t=0;
 return {update(dt,p){
  t+=Math.min(Math.max(Number(dt)||0,0),.1);poll+=dt;
  if(poll>.4){const climate=sampleClimate(state);hour=climate.hour;wind=climate.wind;poll=0;}
  const closed=hour>=20.5||hour<7;
  for(const r of objects){
   const {b,route,head,torso,legs,arms}=r.metadata;
   const f=routinePhase(t+b.phase,b.period),x=route.x+f.k*route.dx,z=route.y+f.k*route.dy;
   const d=Math.hypot(x-p.x,z-p.y),visible=d<200&&d>23&&isMovementClear(state.world,x,z,"foot",11)&&(!closed||!["staff","delivery"].includes(b.id));
   r.setEnabled(visible);
   if(!visible)continue;
   r.position.set(x*WORLD_SCALE,0,z*WORLD_SCALE);
   r.rotation.y=Math.atan2(route.dx*f.direction,route.dy*f.direction);
   const phase=(t+b.phase)*8,step=f.walk?.38*Math.sin(phase):0;
   torso.position.y=1.10+(f.walk?.017*Math.abs(Math.sin(phase)):0);
   head.rotation.y=f.walk?.13*Math.sin(phase*.35):b.id==="customer"?.29*Math.sin(t):0;
   legs[0].rotation.x=step;legs[1].rotation.x=-step;
   arms[0].rotation.x=-step*.65;arms[1].rotation.x=b.id==="delivery"?-.45:step*.65;
  }
  for(const {r,cloth,key} of fabric){
   const visible=Math.hypot(r.position.x/WORLD_SCALE-p.x,r.position.z/WORLD_SCALE-p.y)<130&&(key==="coast"?closed:!closed);
   r.setEnabled(visible);if(visible){cloth.rotation.x=.11*Math.sin(t*2+1)*(wind+.35);cloth.rotation.z=.08*Math.sin(t*1.4)*(wind+.35);}
  }
 },dispose(){for(const r of objects)r.dispose();for(const {r} of fabric)r.dispose();for(const material of materials)material.dispose();}};
}
