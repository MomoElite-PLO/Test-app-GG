import {buildCharacterMesh,meshStats} from "./mesh.js";
import {RIG,localRest,euler,rotate,add} from "./rigMath.js";
import {newMotion,updateMotion,samplePose,recordFootContact} from "./animation.js";
import {appearanceHD,lodFor} from "./design.js";
import {modelYaw,followAngle,angleDelta,worldTo3D,WORLD_SCALE} from "../coordinates.js";
// Shared scene-level materials, three skinned surfaces per actor. No per-vertex
// CPU skinning; Babylon uses the reusable joint hierarchy on the GPU.
export function characterFactory(B,scene,{realismAssets=()=>false}={}){
 const materials={};
 for(const [name,roughness,spec] of [["skin",.63,.10],["cloth",.87,.045],["trim",.48,.17]]){
  const m=new B.StandardMaterial("vice-hd-"+name,scene);m.diffuseColor=new B.Color3(1,1,1);m.ambientColor=new B.Color3(.24,.23,.22);m.specularColor=new B.Color3(spec,spec,spec);m.specularPower=8+Math.round((1-roughness)*48);m.backFaceCulling=false;materials[name]=m;
 }
 const shade=new B.StandardMaterial("vice-hd-contact",scene);shade.disableLighting=true;shade.emissiveColor=new B.Color3(.05,.06,.075);shade.alpha=.22;shade.backFaceCulling=false;
 const itemMat=new B.StandardMaterial("vice-hd-held",scene);itemMat.diffuseColor=B.Color3.FromHexString("#38434c");itemMat.specularColor=new B.Color3(.19,.19,.20);
 const meshCache=new Map();let serial=0;
 const V=a=>new B.Vector3(...a),Q=a=>new B.Quaternion(...a);
 function makeSkin(root,look,lod,id,realistic=false){
  const key=JSON.stringify([look,lod,realistic]);let data=meshCache.get(key);if(!data){data=buildCharacterMesh(look,lod,{realistic});if(meshCache.size>=36)meshCache.delete(meshCache.keys().next().value);meshCache.set(key,data);}
  const skeleton=new B.Skeleton("vice-rig-"+id,"vice-rig-"+id,scene),bones=[];
  try{
   for(let i=0;i<RIG.length;i++){const [name,parent]=RIG[i],bind=B.Matrix.Translation(...localRest(i));bones.push(new B.Bone(name,skeleton,parent<0?null:bones[parent],bind,bind.clone(),bind.clone(),i));}
   const meshes=[];
   for(const [name,g] of Object.entries(data)){
    if(!g.positions.length)continue;
    const m=new B.Mesh("vice-hd-"+name,scene);m.parent=root;m.material=materials[name];m.isPickable=false;m.useVertexColors=true;
    const vd=new B.VertexData();vd.positions=g.positions;vd.normals=g.normals;vd.colors=g.colors;vd.uvs=g.uvs;vd.indices=g.indices;vd.matricesIndices=g.joints;vd.matricesWeights=g.weights;vd.applyToMesh(m,false);
    m.skeleton=skeleton;m.numBoneInfluencers=2;m.alwaysSelectAsActiveMesh=true;m.hasVertexAlpha=false;meshes.push(m);
   }
   skeleton.prepare();return {skeleton,bones,meshes,stats:meshStats(data)};
  }catch(e){for(const child of root.getChildMeshes())if(child.name.startsWith("vice-hd-"))child.dispose();skeleton.dispose();throw e;}
 }
 function create(entity,{player=false,npcLook=null,lod=0,preview=false}={}){
  const look=appearanceHD(entity.appearance,npcLook),root=new B.TransformNode("vice-person-"+(++serial),scene),id=serial;
  if(!player&&!preview){const scale=Number.isFinite(look.heightScale)?look.heightScale:1;root.scaling.set(scale,scale,scale);}
  let realismFailed=false;
  const shouldRealize=()=>!realismFailed&&player&&!preview&&realismAssets()===true;
  let skin,realistic=shouldRealize();
  try{skin=makeSkin(root,look,lod,id,realistic);}catch(e){
   if(!realistic){root.dispose();throw e;}
   realismFailed=true;realistic=false;skin=makeSkin(root,look,lod,id,false);
  }
  try{
  const shadow=B.MeshBuilder.CreateDisc("vice-contact",{radius:.52,tessellation:24},scene);shadow.parent=root;shadow.rotation.x=Math.PI/2;shadow.position.y=.014;shadow.scaling.y=1.18;shadow.material=shade;shadow.isPickable=false;
  // Cosmetic held object only; the authoritative trajectory is unchanged.
  const item=new B.TransformNode("vice-held-anchor",scene);item.parent=root;
  const barrel=B.MeshBuilder.CreateCapsule("vice-held-shell",{height:.55,radius:.055,tessellation:12,subdivisions:3},scene);barrel.parent=item;barrel.rotation.x=Math.PI/2;barrel.material=itemMat;barrel.isPickable=false;
  const grip=B.MeshBuilder.CreateCapsule("vice-held-grip",{height:.19,radius:.053,tessellation:10,subdivisions:2},scene);grip.parent=item;grip.position.set(0,-.10,-.15);grip.rotation.x=-.20;grip.material=itemMat;grip.isPickable=false;
  item.setEnabled(false);
  const a={hd:true,id,root,look,lod,skin,item,barrel,grip,shadow,motion:newMotion(),x:entity.x,y:entity.y,visualYaw:modelYaw(entity.angle||0),lastAngle:entity.angle||0,hp:entity.hp,fireTimer:entity.fireTimer,player,preview,appearance:player?JSON.stringify(entity.appearance):"",deadSince:null,lastVehicle:false,weaponId:null,switchTime:0};
  function apply(pose){
   const b=a.skin.bones;for(let i=0;i<b.length;i++)b[i].setRotationQuaternion(Q(pose.q[i]),B.Space.LOCAL);
   b[0].setPosition(V(localRest(0).map((v,i)=>v+pose.offset[i])),B.Space.LOCAL);a.root.rotation.z=pose.rootTilt||0;
  }
  a.apply=apply;apply(samplePose(a.motion));
  a.realismHead=()=>realistic;
  a.setLod=level=>{
   const next=shouldRealize();
   if(level===a.lod&&next===realistic)return;
   const old=a.skin;let fresh;
   try{fresh=makeSkin(root,look,level,id+"-"+level+"-"+(++serial),next);}
   catch(error){if(!next)throw error;realismFailed=true;return;}
   a.skin=fresh;a.lod=level;realistic=next;
   for(const m of old.meshes)m.dispose();old.skeleton.dispose();
  };
  a.dispose=()=>{a.skin.skeleton.dispose();root.dispose(false,false);};
  a.animate=(e,dt,{armed=false,aiming=false,locked=false,elevation=0,direction=null,shot=false,dead=false,driving=false,weapon=null,quality=1,distance=0}={})=>{
   if(a.player&&shouldRealize()!==realistic)a.setLod(a.lod);
   if(!a.player&&!preview){const next=lodFor(distance,quality,a.lod);if(next!==a.lod)a.setLod(next);}
   const dx=(e.x-a.x)*WORLD_SCALE,dy=(e.y-a.y)*WORLD_SCALE;a.x=e.x;a.y=e.y;
   const angle=e.angle||0,turn=dt>0?angleDelta(angle,a.lastAngle)/Math.max(dt,1/60)*.22:0;a.lastAngle=angle;
   const hit=Number.isFinite(a.hp)&&e.hp<a.hp;a.hp=e.hp;shot=shot||(!a.player&&Number.isFinite(a.fireTimer)&&e.fireTimer>a.fireTimer+.08);a.fireTimer=e.fireTimer;
   const enter=driving&&!a.lastVehicle,exit=!driving&&a.lastVehicle;a.lastVehicle=driving;
   if(weapon?.id!==a.weaponId){a.weaponId=weapon?.id;a.switchTime=.22;}a.switchTime=Math.max(0,a.switchTime-dt);
   updateMotion(a.motion,{dx,dy,yaw:angle,dt,aiming:aiming||armed&&!a.player,elevation,shot,hit,dead,turn,enter,exit,seated:driving,gait:look.gait||1});
   if(a.player&&a.motion.footContact&&a.motion.entry<=0&&a.motion.exit<=0)recordFootContact(e,{foot:a.motion.footContact,speed:a.motion.speed,x:e.x,y:e.y});
   const kind=weapon?.role==="SIDEARM"||weapon?.id==="pistol"?"sidearm":"long";
   const ready=Math.max(.25,a.motion.aim),pitch=a.motion.pitch*ready,localYaw=direction?angleDelta(modelYaw(Math.atan2(direction.y,direction.x)),modelYaw(angle)):0,rotation=euler(-pitch,localYaw),scale=kind==="sidearm"?.55:weapon?.energy?1.3:1;
   const muzzle=[.30,1.32-.14*(1-ready)-a.switchTime*.28,.60-.12*(1-ready)-a.motion.recoil*.035],center=add(muzzle,rotate(rotation,[0,0,-.275*scale]));
   const gripTargets=armed?[add(center,rotate(rotation,[-.17,-.07,.06])),add(center,rotate(rotation,[0,-.10,-.15]))]:null;
   const pose=samplePose(a.motion,{armed,weapon:kind,gripTargets,personality:!a.player&&!armed?look.personality||0:0});apply(pose);
   const p=worldTo3D(e.x,e.y);root.position.set(p.x,p.y,p.z);a.visualYaw=(armed||locked)?modelYaw(angle):followAngle(a.visualYaw,modelYaw(angle),dt,17);root.rotation.y=a.visualYaw;
   item.setEnabled(armed&&!dead&&!driving);item.position.set(...center);
   item.rotationQuaternion=Q(rotation);barrel.scaling.z=1;barrel.scaling.y=scale;shadow.scaling.set(dead?1.45:1,1.18,1);
  };
  return a;
  }catch(e){skin.skeleton.dispose();root.dispose(false,false);throw e;}
 }
 return {create,dispose(){meshCache.clear();for(const m of [...Object.values(materials),shade,itemMat])m.dispose();}};
}
