import {buildVehicleGeometry,damagedPanel} from "./geometry.js";
import {createAutomotiveMaterials} from "./materials.js";
import {createVehicleMotion,updateVehicleMotion,selectVehicleLOD,damageStage} from "./motion.js";
import {buildSignature} from "../../vehicles/garage.js";
import {vehicleSpec} from "../../vehicles/vehicleCatalog.js";
import {worldTo3D,modelYaw} from "../coordinates.js";
export function vehicleFactory(B,scene){
 const mats=createAutomotiveMaterials(B,scene),cache=new Map();let serial=0;
 const shadowMat=new B.StandardMaterial("vehicle-contact-shadow",scene);shadowMat.diffuseColor=new B.Color3(.025,.035,.045);shadowMat.alpha=.27;shadowMat.disableLighting=true;shadowMat.backFaceCulling=false;
 function data(v,l){const m=vehicleSpec(v),key=[m.id,v.w,v.h,l,v.garageBuild?.wheel||""].join(":");if(!cache.has(key))cache.set(key,buildVehicleGeometry(v,l));return cache.get(key);}
 function create(v,lod=0){
  const spec=vehicleSpec(v),root=new B.TransformNode("hd-car-"+(++serial),scene),body=new B.TransformNode("coachwork",scene);body.parent=root;let rig=null,lastBuild=buildSignature(v.garageBuild),lastWheel=v.garageBuild?.wheel||"";
  const motion=createVehicleMotion(v),a={root,body,vehicleHD:true,lod,motion,spec,stage:-1,rig:null,dimensions:null};
  function makeRig(level){
   const d=data(v,level),nodes={},meshes=[],holder=new B.TransformNode("car-lod-"+level,scene);holder.parent=body;
   try{
    for(const [part,p] of Object.entries(d.pivots)){const n=new B.TransformNode(part,scene);n.position.set(...p);n.parent=holder;nodes[part]=n;if(part.startsWith("wheel")){const spin=new B.TransformNode("axle-spin",scene);spin.parent=n;nodes[part+"Spin"]=spin;}}
    for(const g of d.groups){const m=new B.Mesh("car-"+g.part+"-"+g.mat,scene);meshes.push({m,g});m.parent=(g.mat==="caliper"?nodes[g.part]:nodes[g.part+"Spin"])||nodes[g.part]||holder;const vd=new B.VertexData();vd.positions=g.positions;vd.normals=g.normals;vd.uvs=g.uvs;vd.indices=g.indices;vd.applyToMesh(m,g.mat==="paint"&&level<2);m.material=mats.get(g.mat,v,spec,damageStage(v),level);m.isPickable=false;m.receiveShadows=true;}
    const shadow=B.MeshBuilder.CreateDisc("car-contact-shadow",{radius:1,tessellation:20},scene);shadow.parent=holder;shadow.rotation.x=Math.PI/2;shadow.position.y=.015;shadow.scaling.set(d.dimensions.width*.58,d.dimensions.length*.53,1);shadow.material=shadowMat;shadow.isPickable=false;
    return {holder,nodes,meshes,d,dispose(){holder.dispose(false,false);}};
   }catch(e){holder.dispose(false,false);throw e;}
  }
  function setLod(level){const next=makeRig(level),old=rig;rig=next;a.rig=rig;a.dimensions=rig.d.dimensions;a.lod=level;a.stage=-1;old?.dispose();}
  function setDamage(stage){
   if(a.stage===stage)return;a.stage=stage;
   for(const {m,g} of rig.meshes){m.material=mats.get(g.mat,v,spec,stage,a.lod);if(g.mat==="paint"&&a.lod<2&&m.updateVerticesData&&B.VertexBuffer){const shape=damagedPanel(g,rig.d.pivots[g.part],rig.d.dimensions,stage);m.updateVerticesData(B.VertexBuffer.PositionKind,shape.positions,true);m.updateVerticesData(B.VertexBuffer.NormalKind,shape.normals);}}
   // Panel displacement and scratches/cracks are state-based, never change collision.
   if(rig.nodes.hood){rig.nodes.hood.rotation.x=stage>=3?-.15:stage>=2?-.055:0;rig.nodes.hood.rotation.z=stage>=2?.025:0;}
   if(rig.nodes.trunk)rig.nodes.trunk.rotation.x=stage>=3?.12:0;
   for(const part of ["doorL","doorR","doorLRear","doorRRear"])if(rig.nodes[part])rig.nodes[part].rotation.z=stage>=2?(part.includes("L")?.018:-.018):0;
   if(rig.damageArt)rig.damageArt.dispose(false,false);rig.smoke=[];
   if(stage>=1&&a.lod<2){
    const d=a.dimensions,node=new B.TransformNode("damage-art",scene);node.parent=rig.holder;rig.damageArt=node;
    const line=(name,points,c)=>{const l=B.MeshBuilder.CreateLines(name,{points:points.map(p=>new B.Vector3(...p))},scene);l.color=B.Color3.FromHexString(c);l.parent=node;l.isPickable=false;};
    for(const side of [-1,1]){const x=side*d.width*.505;for(let k=0;k<stage+1;k++){const z=-d.length*.22+k*.115;line("scratch",[[x,spec.belt-.08-k*.027,z],[x,spec.belt-.11-k*.027,z+.13],[x,spec.belt-.10-k*.027,z+.26]],"#B4B6B4");}}
    if(stage>=2){const z=spec.cabin[1]*d.length-.05,y=spec.belt+.10;for(let i=0;i<6;i++)line("glass-crack",[[0,y,z],[Math.cos(i*1.05)*.10,y+.07,z-.04],[Math.cos(i*1.05)*.26,y+.17,z-.09]],"#C8D6D9");}
    rig.smoke=[];if(stage>=3){for(let i=0;i<3;i++){const smoke=B.MeshBuilder.CreateSphere("engine-smoke",{diameter:.23,segments:8},scene);smoke.parent=node;smoke.position.set(0,spec.hood+.16,d.length*.31);smoke.material=mats.get("smoke",v,spec,stage);smoke.isPickable=false;rig.smoke.push(smoke);}if(stage===4){const ember=B.MeshBuilder.CreateSphere("wreck-ember",{diameter:.15,segments:6},scene);ember.parent=node;ember.position.set(.08,spec.hood+.06,d.length*.28);ember.material=mats.get("ember",v,spec,stage);ember.isPickable=false;}}
   }
  }
  a.update=(e,dt,{active=false,quality=1,distance=0,door=null,hood=0,trunk=0,preview=false,minimumLOD=0}={})=>{
   const level=preview?0:Math.max(minimumLOD,selectVehicleLOD(distance,quality,a.lod,active));const build=buildSignature(e.garageBuild),wheel=e.garageBuild?.wheel||"";
   v.garageBuild=e.garageBuild;
   if(level!==a.lod||wheel!==lastWheel)setLod(level);
   if(build!==lastBuild)a.stage=-1;
   lastBuild=build;lastWheel=wheel;
   updateVehicleMotion(motion,e,dt,a.dimensions.wheel,active);setDamage(motion.stage);
   const pos=worldTo3D(e.x,e.y);root.position.set(pos.x,pos.y,pos.z);root.rotation.y=modelYaw(e.angle||0);body.rotation.x=motion.pitch;body.rotation.z=motion.roll;body.position.y=motion.bob;
   for(const [k,n] of Object.entries(rig.nodes))if(k.startsWith("wheel")&&!k.endsWith("Spin")){n.rotation.y=k.endsWith("F")?motion.steer:0;n.position.y=rig.d.pivots[k][1]-motion.bob;n.rotation.z=-motion.roll;rig.nodes[k+"Spin"].rotation.x=motion.spin;}
   if(rig.nodes.steering)rig.nodes.steering.rotation.z=-motion.steer*2.4;
   for(const k of ["doorL","doorR","doorLRear","doorRRear"])if(rig.nodes[k])rig.nodes[k].rotation.y=door?.part===k?(k.includes("L")?1:-1)*door.angle:0;
   if(preview){if(rig.nodes.hood)rig.nodes.hood.rotation.x=-hood;if(rig.nodes.trunk)rig.nodes.trunk.rotation.x=trunk;}
   for(const [i,smoke] of (rig.smoke||[]).entries()){const t=(motion.clock*.7+i/3)%1;smoke.position.set(Math.sin(t*4+i)*.10*t,spec.hood+.11+t*.7,a.dimensions.length*.31-t*.20);smoke.scaling.setAll(.55+t*1.45);}
   // Emissive material variants are shared: no per-car real-time lights.
   if(spec.police)for(const {m,g} of rig.meshes)if(g.mat==="red"||g.mat==="blue"){const flash=Math.floor(motion.clock*7)%2===0;m.setEnabled(motion.stage>=3||!active|| (g.mat==="red"?flash:!flash));}
  };
  a.refreshMaterials=()=>{a.stage=-1;setDamage(motion.stage);};a.dispose=()=>{root.dispose(false,false);};try{setLod(lod);setDamage(motion.stage);return a;}catch(e){root.dispose(false,false);throw e;}
 }
 return {create,updateEnvironment:()=>mats.updateEnvironment(),disablePBR:()=>mats.disablePBR(),dispose(){cache.clear();shadowMat.dispose();mats.dispose();}};
}
