import {environmentBox,setEnvironmentColliders,clearEnvironmentColliders} from "../physics/collision.js";
import {createShorelineDeck,dryCoastActor,dryCoastPlant,ENTERTAINMENT_DECK} from "./environment/shorelineDeck.js";
import {WORLD_SIZE,CELL_SIZE} from "../core/config.js";
import {renderWorld} from "../map/map.js";
import {getDistrictAt} from "../map/districts.js";
import {canTraverse} from "../map/terrain.js";
import {weaponSession} from "../weapons/sandboxSettings.js";
import {getActiveWeapon} from "../weapons/selection.js";
import {createCityScenery} from "./environment/cityScenery.js";
import {createCityCameos} from "./environment/cityCameos.js";
import {createRealismProps} from "./environment/realismProps.js";
import {createStreets} from "./environment/streets.js";
import {premiumLighting} from "./environment/premiumLighting.js";
import {createWalkingLife} from "./environment/walkingLife.js";
import {createCityArt} from "./environment/cityArt.js";
import {vehicleFactory} from "./vehicles/runtime.js";
import {transitionPose,selectVehicleLOD} from "./vehicles/motion.js";
import {safeDriverPresentation,renderWithRecovery} from "./vehicles/entryPresentation.js";
import {characterFactory} from "./characters/runtime.js";
import {events} from "../core/events.js";
import {npcLook,playerLook} from "../player/characterArt.js";
import {WORLD_SCALE as S,worldTo3D,buildingHeight,modelYaw,cameraVolumes,cameraBoomClearance,cameraShoulderClearance,clipCameraSegment,visualGroundHeight,setVisualGround,clearVisualGround,groundActor,followAngle,lockedCameraPose,localStride} from "./coordinates.js";

export function build3DScene(B,canvas,state,{compatibility=false}={}){
 clearEnvironmentColliders(state.world);clearVisualGround(state.world);
 const engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,disableWebGL2Support:false});
 let scene;
 try{
 scene=new B.Scene(engine);
 scene.clearColor=new B.Color4(.41,.62,.78,1);
 scene.fogMode=B.Scene.FOGMODE_LINEAR;scene.fogColor=new B.Color3(.47,.64,.75);scene.fogStart=65;scene.fogEnd=145;
 scene.ambientColor=new B.Color3(.42,.47,.55);
 const camera=new B.FreeCamera("third-person",new B.Vector3(0,5,-8),scene);camera.minZ=.12;camera.maxZ=170;camera.fov=1.06;camera.inputs.clear();
 const hemi=new B.HemisphericLight("sky",new B.Vector3(.1,1,.1),scene);hemi.intensity=.9;hemi.groundColor=new B.Color3(.24,.27,.35);
 const sun=new B.DirectionalLight("sun",new B.Vector3(-.55,-1,.38),scene);sun.intensity=1.35;sun.diffuse=new B.Color3(1,.89,.76);
 engine.setHardwareScalingLevel(1.3);
 const mats=new Map(),staticMeshes=new Map();
 const rgb=c=>B.Color3.FromHexString(/^#[0-9a-f]{6}$/i.test(c||"")?c:"#778899");
 function material(color,glow=false){const key=color+":"+glow;if(mats.has(key))return mats.get(key);const m=new B.StandardMaterial(key,scene);m.diffuseColor=rgb(color);m.specularColor=new B.Color3(.13,.13,.15);if(glow)m.emissiveColor=rgb(color).scale(.62);mats.set(key,m);return m;}
 function box(name,w,h,d,color,x,y,z,parent=null,glow=false){const m=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.material=material(color,glow);if(parent)m.parent=parent;return m;}
 function sphere(name,diameter,color,x,y,z,parent){const m=B.MeshBuilder.CreateSphere(name,{diameter,segments:8},scene);m.position.set(x,y,z);m.material=material(color);m.parent=parent;return m;}
 function cylinder(name,height,top,bottom,color,x,y,z,parent=null){const m=B.MeshBuilder.CreateCylinder(name,{height,diameterTop:top,diameterBottom:bottom,tessellation:8},scene);m.position.set(x,y,z);m.material=material(color);if(parent)m.parent=parent;return m;}
 function batch(m,worldX,worldY){const key=Math.floor(worldX/(2*CELL_SIZE))+","+Math.floor(worldY/(2*CELL_SIZE))+":"+m.material.name;if(!staticMeshes.has(key))staticMeshes.set(key,[]);staticMeshes.get(key).push(m);}
 // Reuse the authored city art as a ground albedo atlas, retaining its road and water layout.
 const texSize=2048,groundTex=new B.DynamicTexture("city-ground",{width:texSize,height:texSize},scene,false);
 const c=groundTex.getContext(),k=texSize/WORLD_SIZE;
 c.save();c.translate(0,texSize);c.scale(k,-k);
 // Exclude raised objects from the baked atlas where the original renderer supports empty arrays.
 const groundState={...state,world:{...state.world,buildings:[],palms:[],barrels:[]}};
 renderWorld(c,groundState,{minX:0,minY:0,maxX:WORLD_SIZE,maxY:WORLD_SIZE});c.restore();groundTex.update(true);
 const groundMat=new B.StandardMaterial("city-surface",scene);groundMat.diffuseTexture=groundTex;groundMat.specularColor=B.Color3.Black();groundMat.emissiveColor=new B.Color3(.14,.14,.14);
 const ground=B.MeshBuilder.CreateGround("city", {width:WORLD_SIZE*S,height:WORLD_SIZE*S},scene);ground.position.set(WORLD_SIZE*S/2,0,WORLD_SIZE*S/2);ground.material=groundMat;ground.freezeWorldMatrix();
 // Visual-only HD city art; compatibility fallback.
 const districtEnabled=state.realismAssets===true && state.districtAssets!==false && !compatibility;
 const shorelineDeck=createShorelineDeck(B,scene,districtEnabled,state.world,{enhanced:!compatibility});
 let cityArt=null;try{cityArt=createCityArt(B,scene,state.world,{isolatedBuildings:districtEnabled?[36,37,48]:[],enhanced:!compatibility});}catch(error){console.warn("HD city renderer fallback",error);}
 if(!cityArt){
 // Procedural buildings on exact existing footprints; facade windows use a few shared materials.
  state.world.buildings.forEach((b,i)=>{
  const x=(b.x+b.w/2)*S,z=(b.y+b.h/2)*S,w=b.w*S,d=b.h*S,h=buildingHeight(b,i);
  const facade=b.districtId==="downtown"?"#5e7896":b.districtId==="docks"?"#7e8389":b.color||"#b8a09a";
  batch(box("facade",w,h,d,facade,x,h/2,z),b.x,b.y);
  batch(box("roof",w+.09,.17,d+.09,b.color||"#9c9896",x,h+.09,z),b.x,b.y);
  const accent=b.neon||"#9bd5e5";batch(box("cornice",w+.12,.09,d+.12,accent,x,h-.2,z,null,true),b.x,b.y);
  const floors=Math.min(9,Math.max(1,Math.floor(h/2.35))),windowColor=b.districtId==="downtown"?"#384d6a":"#39485c";
  for(let floor=0;floor<floors;floor++){
   const y=1.25+floor*(h-.9)/floors;if(y+.65>h)break;
   for(const side of [-1,1]){
    batch(box("windows",w*.76,.65,.035,windowColor,x,y,z+side*(d/2+.025)),b.x,b.y);
    batch(box("windows",.035,.65,d*.76,windowColor,x+side*(w/2+.025),y,z),b.x,b.y);
   }
  }
  if(h>7)batch(box("roof-mechanical",Math.min(2,w*.22),.72,Math.min(2,d*.22),"#71808b",x-w*.22,h+.52,z),b.x,b.y);
 });

 }
 const palmBoxes=[];
 for(const p of state.world.palms){if(districtEnabled&&!dryCoastPlant(p.x,p.y))continue;if(cityArt&&p.y>=3*CELL_SIZE&&p.y<=5*CELL_SIZE&&p.x>9*CELL_SIZE-90)continue;if(!canTraverse(p.x,p.y,{radius:5}))continue;const x=p.x*S,z=p.y*S,h=2.7+(p.r||18)*.06;
  batch(cylinder("palm-trunk",h,.23,.34,"#99734b",x,h/2,z),p.x,p.y);palmBoxes.push(environmentBox(p.x,p.y,.34/S,.34/S,"palm-trunk"));
  for(let j=0;j<6;j++){const a=j*Math.PI/3,leaf=box("palm-leaf",.43,.12,1.8,j%2?"#3b8664":"#56a66c",x+Math.sin(a)*.72,h+.05,z+Math.cos(a)*.72);leaf.rotation.y=a;leaf.rotation.x=.28;batch(leaf,p.x,p.y);}
 }
 for(const pad of state.world.pads){const m=cylinder("location-marker",.10,pad.r*S*2,pad.r*S*2,pad.color,pad.x*S,.065,pad.y*S);m.material=material(pad.color,true);batch(m,pad.x,pad.y);}
 for(const group of staticMeshes.values()){const mesh=group.length>1?B.Mesh.MergeMeshes(group,true,true,undefined,false,false):group[0];if(mesh){mesh.isPickable=false;mesh.freezeWorldMatrix();}}
 staticMeshes.clear();setEnvironmentColliders(state.world,"base-palms",palmBoxes);
 let streets=null;try{streets=createStreets(B,scene,state.world,{enhanced:!compatibility});}catch(e){console.warn("Street art fallback",e);}
 const walkablePatches=(streets?.plan?.patches||[]).filter(p=>["road","walk","golden-slab","golden-passage","golden-lookout","golden-ramp","golden-asphalt-patch"].includes(p.kind));
 setVisualGround(state.world,[...walkablePatches,...(cityArt?.groundPatches||[]),...(districtEnabled?[{...ENTERTAINMENT_DECK,height:.025}]:[])]);
 const walkingLife=createWalkingLife(B,scene,state);
 const realismProps=createRealismProps(B,scene,state);
 const pilotStarted=performance.now();
 let districtScenery=null,districtCameos=null;
 const districtErrors=[];
 if(districtEnabled){
  try{districtScenery=createCityScenery(B,scene,state,{cityArt,streets});}
  catch(error){districtErrors.push({layer:"scenery",message:String(error?.message||error)});}
  try{districtCameos=createCityCameos(B,scene,state);}
  catch(error){districtErrors.push({layer:"cameos",message:String(error?.message||error)});}
 }
 function updateDistrict(layer,handle,dt,p){
  try{handle?.update?.(dt,p);return handle;}
  catch(error){
   districtErrors.push({layer,message:String(error?.message||error)});
   try{handle?.dispose?.();}catch{}
   return null;
  }
 }
 function districtReport(){
  if(!districtEnabled)return {status:"disabled"};
  return {status:districtErrors.length?"degraded":"enabled",scenery:districtScenery?.status?.()??null,
   cameos:districtCameos?.status?.()??null,errors:districtErrors.slice()};
 }
 const lighting=premiumLighting(B,scene,engine,{state,canvas,sun,hemi,ground,cityArt,streets,camera,compatibility});
 // Keep the previous rig as a renderer-only compatibility fallback.
 const hd=characterFactory(B,scene,{realismAssets:()=>{
  const a=state.world.walkingSpeed?.anchors.cafe;
  return state.realismAssets===true&&!!a&&Math.hypot(a.x-state.player.x,a.y-state.player.y)<460;
 }});let hdUnavailable=false,shotQueued=false;
 const npcLooks=new WeakMap();function stableLook(e){let look=npcLooks.get(e);if(!look){look=npcLook(e.type,e.id,getDistrictAt(e.x,e.y).id);npcLooks.set(e,look);}return look;}
 let readyUntil=-1;
 const offShot=events.on("player:shoot",()=>{shotQueued=true;readyUntil=state.time+1.05;});
 function actor(e,isPlayer=false,lod=0){
  if(!hdUnavailable)try{return hd.create(e,{player:isPlayer,npcLook:isPlayer?null:stableLook(e),lod});}catch(err){hdUnavailable=true;console.warn("HD rig unavailable; using compatible character",err);}
  return legacyActor(e,isPlayer);
 }
 function legacyActor(e,isPlayer=false){
  const look=isPlayer?playerLook(e.appearance):stableLook(e),root=new B.TransformNode("actor",scene);
  const body=box("jacket",.76,.91,.43,look.shirt,0,1.42,0,root);
  const chest=box("accent",.65,.09,.055,look.accent,0,1.68,.24,root);
  const hips=box("hips",.66,.26,.38,look.pants,0,.87,0,root);
  const head=sphere("head",.46,look.skin,0,2.13,0,root),hair=sphere("hair",.47,look.hair,0,2.22,-.045,root);hair.scaling.y=.52;
  const legs=[],arms=[];
  for(const side of [-1,1]){
   const leg=new B.TransformNode("leg-pivot",scene);leg.parent=root;leg.position.set(side*.19,.85,0);
   box("trousers",.27,.64,.30,look.pants,0,-.32,0,leg);box("shoe",.32,.16,.46,"#1e2532",0,-.72,.07,leg);legs.push(leg);
   const arm=new B.TransformNode("arm-pivot",scene);arm.parent=root;arm.position.set(side*.49,1.82,0);
   box("sleeve",.25,.42,.27,look.shirt,0,-.21,0,arm);box("hand",.20,.23,.22,look.skin,0,-.50,0,arm);arms.push(arm);
  }
  if(look.hat!=="none"){const hat=cylinder("headwear",.17,.49,.54,look.shirt,0,2.35,0,root);if(look.hat==="helmet")hat.material=material("#354556");}
  if(e.type==="swat"){body.scaling.x=1.25;box("armor",.84,.62,.13,"#283645",0,1.43,.28,root);}
  const gun=box("held-item",.12,.14,.63,"#303b4d",.30,1.32,.48,root);gun.setEnabled(isPlayer||e.hostile);
  const shadow=B.MeshBuilder.CreateDisc("contact-shadow",{radius:.63,tessellation:14},scene);shadow.rotation.x=Math.PI/2;shadow.position.y=.018;const shadowMat=new B.StandardMaterial("actor-shadow",scene);shadowMat.backFaceCulling=false;shadowMat.diffuseColor=new B.Color3(.035,.043,.06);shadowMat.alpha=.30;shadowMat.disableLighting=true;shadow.material=shadowMat;shadow.parent=root;
  return {root,legs,arms,body,chest,head,hair,gun,shadowMat,x:e.x,y:e.y,phase:0,visualYaw:modelYaw(e.angle||0),stride:0,localForward:1,localSide:0,appearance:isPlayer?JSON.stringify(e.appearance):""};
 }
 const automotive=vehicleFactory(B,scene);let vehicleFallback=false,transition=null,driverDisabled=compatibility,vehicleLimited=compatibility;const recovery=[];
 function recordRecovery(stage,error){const entry={stage,message:String(error?.message||error),time:state.time};recovery.push(entry);if(recovery.length>12)recovery.shift();console.warn("3D compatibility recovery",stage,error);}
 if(compatibility){automotive.disablePBR();lighting.disableDynamicShadows();}
 const offVehicle=events.on("vehicle:toggle",e=>{if(!e.vehicle||e.vehicle.wrecked){transition=null;return;}const v=e.vehicle,from=e.inVehicle?e.from:e.exit,side=from?((from.x-v.x)*Math.sin(v.angle)-(from.y-v.y)*Math.cos(v.angle)<0?"L":"R"):"L";transition={v,kind:e.inVehicle?"enter":"exit",from:from||{x:v.x,y:v.y},side,start:state.time};});
 function vehicle(v){if(!vehicleFallback)try{return automotive.create(v,Math.max(vehicleLimited?1:0,selectVehicleLOD(Math.hypot(v.x-state.player.x,v.y-state.player.y)*S,lighting.quality,2,v.id===state.player.inVehicleId)));}catch(e){console.warn("Vehicle art fallback",e);vehicleFallback=true;}return legacyVehicle(v);}
 function legacyVehicle(v){
  const root=new B.TransformNode("car",scene),w=v.h*S,d=v.w*S;
  box("chassis",w,.45,d,v.color,0,.43,0,root);box("hood",w*.91,.24,d*.30,v.color,0,.74,d*.26,root);
  box("cabin",w*.79,.48,d*.45,"#344d64",0,.91,-d*.04,root);box("roof",w*.75,.13,d*.36,v.color,0,1.18,-d*.04,root);
  for(const side of [-1,1]){
   for(const z of [-d*.31,d*.31]){const wheel=cylinder("wheel",.24,.52,.52,"#151b25",side*w*.49,.30,z,root);wheel.rotation.z=Math.PI/2;}
   box("headlight",.25,.13,.05,"#e3f4ff",side*w*.31,.57,d*.51,root,true);
   box("taillight",.24,.12,.05,"#ff5068",side*w*.32,.55,-d*.51,root,true);
  }
  if(v.police){box("lightbar",w*.72,.12,.23,"#26374d",0,1.29,0,root);box("blue",w*.31,.13,.22,"#38a6ff",-w*.17,1.30,0,root,true);box("red",w*.31,.13,.22,"#ff416a",w*.17,1.30,0,root,true);}
  return {root};
 }
 const actors=new Map(),cars=new Map(),objects=new Map(),energyMeshes=new Map();let playerModel=actor(state.player,true);
 function disposeRig(a){if(a.vehicleHD){a.dispose();return;}if(a.hd){a.dispose();return;}a.root.dispose(false,false);a.shadowMat?.dispose();}
 function place(root,e){const p=worldTo3D(e.x,e.y);root.position.set(p.x,p.y,p.z);root.rotation.y=modelYaw(e.angle||0);}
 function animate(a,e,dt,armed,locked=false){const dx=e.x-a.x,dy=e.y-a.y,d=Math.hypot(dx,dy);a.x=e.x;a.y=e.y;
  a.phase=(a.phase+Math.min(d,20)*.14)%(2*Math.PI);const speed=dt>0?d/dt:0,amp=Math.min(.72,speed/310*.72);a.stride+=(amp-a.stride)*(1-Math.exp(-dt*15));const step=Math.sin(a.phase)*a.stride;
  const gait=locked?localStride(dx,dy,e.angle||0):{forward:1,side:0},mix=1-Math.exp(-dt*18);a.localForward+=(gait.forward-a.localForward)*mix;a.localSide+=(gait.side-a.localSide)*mix;
  a.legs[0].rotation.x=step*a.localForward;a.legs[1].rotation.x=-step*a.localForward;a.legs[0].rotation.z=step*a.localSide*.62;a.legs[1].rotation.z=-step*a.localSide*.62;const arm0=armed?-1.12:-step*.7,arm1=armed?-1.12:step*.7;for(const [i,target] of [[0,arm0],[1,arm1]])a.arms[i].rotation.x+=(target-a.arms[i].rotation.x)*(1-Math.exp(-dt*18));
  const pos=worldTo3D(e.x,e.y);a.root.position.set(pos.x,pos.y,pos.z);a.visualYaw=(armed||locked)?modelYaw(e.angle||0):followAngle(a.visualYaw,modelYaw(e.angle||0),dt,17);a.root.rotation.y=a.visualYaw;
 }
 function sync(map,list,create,update){const active=new Set(list);for(const [key,m] of map)if(!active.has(key)){disposeRig(m);map.delete(key);}for(const e of list){let m=map.get(e);if(!m){m=create(e);map.set(e,m);}update(m,e);}}
 function object(e,kind){const root=new B.TransformNode(kind,scene);if(kind==="barrel")cylinder(kind,.85,.65,.65,"#c5414d",0,.43,0,root);else if(kind==="pickup")box(kind,.37,.32,.37,e.type==="cash"?"#79efac":e.type==="hp"?"#fd6580":"#73c8ff",0,.23,0,root,true);else{const m=sphere(kind,kind==="flame"?.25:.12,e.color||"#ffb057",0,1.27,0,root);m.material=material(e.color||"#ffb057",true);}return {root};}
 function drawFrame(){const car=state.vehicles.find(v=>v.id===state.player.inVehicleId&&!v.wrecked);return renderWithRecovery(()=>scene.render(),[
  ()=>{const changed=lighting.dropCinematic();automotive.updateEnvironment?.();return changed;},
  ()=>lighting.dropShadows(),
  ()=>{if(driverDisabled||!car&&!transition)return false;driverDisabled=true;transition=null;playerModel.root.scaling.set(1,1,1);playerModel.root.setEnabled(!car&&!state.gameOver);return true;},
  ()=>{if(!automotive.disablePBR())return false;for(const m of cars.values())m.refreshMaterials?.();return true;},
  ()=>{if(vehicleLimited)return false;vehicleLimited=true;for(const [v,m] of cars)if(m.vehicleHD)m.update(v,0,{active:v===car,quality:0,distance:Math.hypot(v.x-state.player.x,v.y-state.player.y)*S,minimumLOD:1});return true;},
  ()=>{if(!car||!cars.get(car)?.vehicleHD)return false;const old=cars.get(car);disposeRig(old);const fallback=legacyVehicle(car);cars.set(car,fallback);place(fallback.root,car);return true;}
 ],e=>recordRecovery("frame",e));}
 let environmentPrepared=false;
 function prepareEnvironment(dt){const p=state.player;districtScenery=updateDistrict("scenery",districtScenery,dt,p);districtCameos=updateDistrict("cameos",districtCameos,dt,p);realismProps.update(p);environmentPrepared=true;}
 function render(dt,yaw,quality,{pitch=.28,zoom=1,shake=0,precision=false,playerAiming=false,locked=false,lockedPose=null,aim3d=null}={}){
  const p=state.player;if(!environmentPrepared)prepareEnvironment(dt);environmentPrepared=false;walkingLife.update(dt,p);streets?.updateAmbient?.(dt,p);quality=lighting.update(dt,quality,worldTo3D(p.x,p.y),null);automotive.updateEnvironment?.();const app=JSON.stringify(p.appearance);if(playerModel.appearance!==app){disposeRig(playerModel);playerModel=actor(p,true);}
  const car=state.vehicles.find(v=>v.id===p.inVehicleId&&!v.wrecked);
  if(transition&&(state.gameOver||transition.v.wrecked||(transition.kind==="enter"&&car!==transition.v)||(transition.kind==="exit"&&(car||Math.hypot(p.x-transition.from.x,p.y-transition.from.y)>14))))transition=null;
  const tp=transition?transitionPose(transition.kind,state.time-transition.start):null;if(tp?.done)transition=null;
  const gun=getActiveWeapon(state),dir=aim3d?.direction,elevation=dir?Math.atan2(dir.z,Math.hypot(dir.x,dir.y)):0;
  const readyPose=!car&&!transition&&(playerAiming||precision||state.time<readyUntil);
  playerModel.root.scaling.set(1,1,1);if(playerModel.hd)playerModel.shadow.setEnabled(!car&&!transition);
  playerModel.root.setEnabled((!car||playerModel.hd&&!driverDisabled)&&(playerModel.hd||!state.gameOver));
  if(playerModel.hd&&!(car&&driverDisabled)){try{playerModel.animate(p,dt,{armed:readyPose,aiming:!car&&!transition&&(playerAiming||precision),locked,elevation,direction:dir,shot:shotQueued,dead:state.gameOver,driving:!!car,weapon:gun,quality});}catch(err){console.warn("HD pose fallback",err);disposeRig(playerModel);hdUnavailable=true;playerModel=legacyActor(p,true);playerModel.root.setEnabled(!car&&!state.gameOver);}}
  if(!playerModel.hd){animate(playerModel,p,dt,playerAiming||precision,locked);playerModel.gun.setEnabled(readyPose);playerModel.gun.scaling.z=gun?.role==="SIDEARM"?.6:gun?.energy?1.35:1;playerModel.gun.rotation.x=-elevation;playerModel.gun.rotation.y=dir?modelYaw(Math.atan2(dir.y,dir.x))-modelYaw(p.angle):0;if(dir&&(playerAiming||precision))for(const arm of playerModel.arms)arm.rotation.x=-1.12-elevation*.7;}
  shotQueued=false;
  const maxDist=[790,1050,1350][quality],near=e=>Math.hypot(e.x-p.x,e.y-p.y)<maxDist;
  // Existing NPC AI owns movement and life state; renderer owns short collapse poses.
  const living=state.enemies.filter(e=>e.alive&&near(e)&&dryCoastActor(e.x,e.y,districtEnabled)),visible=new Set(living);
  for(const [e,m] of actors)if(!visible.has(e)){
   if(m.hd&&!e.alive&&near(e)){m.deadSince??=state.time;if(state.time-m.deadSince<1.0){m.animate(e,dt,{dead:true,quality,distance:Math.hypot(e.x-p.x,e.y-p.y)*S});groundActor(m,state.world,e,dt);continue;}}
   disposeRig(m);actors.delete(e);
  }
  for(const e of living){const distance=Math.hypot(e.x-p.x,e.y-p.y)*S;let m=actors.get(e);if(!m){m=actor(e,false,distance<(quality===0?12:20)?0:distance<(quality===0?28:quality===1?36:44)?1:2);actors.set(e,m);}if(m.hd){try{m.animate(e,dt,{armed:e.hostile,aiming:e.hostile&&e.aggro,quality,distance});}catch(err){console.warn("NPC HD pose fallback",err);disposeRig(m);m=legacyActor(e);actors.set(e,m);}}if(!m.hd)animate(m,e,dt,e.hostile);groundActor(m,state.world,e,dt);}
  
  const visibleCars=state.vehicles.filter(near); // Solid wrecks must remain visible.
  sync(cars,visibleCars,vehicle,(m,e)=>{if(m.vehicleHD){try{m.update(e,dt,{active:e===car||e===transition?.v,quality,minimumLOD:vehicleLimited?1:0,distance:Math.hypot(e.x-p.x,e.y-p.y)*S,door:e===transition?.v?{part:"door"+transition.side,angle:tp?.door||0}:null});}catch(err){recordRecovery("vehicle-rig",err);disposeRig(m);const fallback=legacyVehicle(e);cars.set(e,fallback);place(fallback.root,e);}}else place(m.root,e);});
  safeDriverPresentation({playerModel,car,transition,tp,cars,state,allowDriver:!driverDisabled},err=>{driverDisabled=true;transition=null;recordRecovery("driver-pose",err);});
  if(!car&&!transition)groundActor(playerModel,state.world,p,dt);else playerModel.groundHeight=undefined;
  // Shadow lists are rebuilt after rig replacement/disposal, not before.
  lighting.syncCasters(worldTo3D(p.x,p.y),[...(!car&&!transition?[playerModel.root]:[]),...[...actors.values()].map(m=>m.root),...[...cars.values()].map(m=>m.root)]);
  const live=[...state.world.barrels.filter(e=>e.alive&&near(e)).map(e=>[e,"barrel"]),...state.pickups.filter(near).map(e=>[e,"pickup"]),...state.bullets.filter(near).slice(-100).map(e=>[e,"bullet"]),...state.flames.filter(near).slice(-45).map(e=>[e,"flame"])];
  const byKind=new Map(live);sync(objects,[...byKind.keys()],e=>object(e,byKind.get(e)),(m,e)=>{const q=worldTo3D(e.x,e.y);const kind=byKind.get(e);m.root.position.set(q.x,Number.isFinite(e.z)&&(kind==="bullet"||kind==="flame")?e.z*S-1.27:0,q.z);m.root.rotation.y=kind==="pickup"?state.time*2:0;});
  const energy=weaponSession(state).visuals.filter(e=>e.kind==="energy"&&e.points.length>1),activeEnergy=new Set(energy);
  for(const [e,mesh] of energyMeshes)if(!activeEnergy.has(e)){mesh.dispose();energyMeshes.delete(e);}
  for(const e of energy)if(!energyMeshes.has(e)){const mesh=B.MeshBuilder.CreateLines("energy-ray",{points:e.points.map(p=>new B.Vector3(p.x*S,Number.isFinite(p.z)?p.z*S:1.27,p.y*S))},scene);mesh.color=rgb(e.type==="beam"?"#58f7ff":"#cb9aff");mesh.isPickable=false;energyMeshes.set(e,mesh);}
  const focus=worldTo3D(car?car.x:p.x,car?car.y:p.y),desiredDistance=(car?10:locked?(precision?4.2:6.1):precision?4.8:7.5)/Math.max(.75,Math.min(1.3,zoom));
  const focusActor=car||p,volumes=cameraVolumes(state,car,focusActor),groundLift=car?0:visualGroundHeight(state.world,p.x,p.y),baseHeight=(car?1.2:locked?3.08:precision?1.55:1.7)+groundLift;
  const clearance=Math.max(.25,cameraBoomClearance(focusActor,yaw,desiredDistance,baseHeight,locked&&!car?baseHeight:Math.max(.35,baseHeight+Math.tan(pitch)*desiredDistance),volumes));
  // Snap inward on obstruction, ease outward when clear. Avoid interpolating the
  // camera across buildings during large turns: angle smoothing is done by the controller.
  const dist=render.distance===undefined?clearance:Math.min(clearance,render.distance+(clearance-render.distance)*(1-Math.exp(-dt*6)));
  render.distance=dist;
  if(locked&&!car){
   const maxShoulder=cameraShoulderClearance(p,yaw,dist,Math.min(precision?1.35:1.65,dist*.35),baseHeight,volumes);
   render.shoulder=render.shoulder===undefined?maxShoulder:Math.min(maxShoulder,render.shoulder+(maxShoulder-render.shoulder)*(1-Math.exp(-dt*12)));
   const pose=lockedPose||lockedCameraPose(focus.x,focus.z,yaw,dist,pitch,render.shoulder,9,baseHeight);
   camera.fov+=((precision?.78:1.04)-camera.fov)*(1-Math.exp(-dt*15));
   camera.position.set(pose.position.x,pose.position.y,pose.position.z);camera.setTarget(new B.Vector3(pose.target.x,pose.target.y,pose.target.z));drawFrame();return;
  }
  render.shoulder=undefined;
  const targetHeight=baseHeight,height=Math.max(.35,targetHeight+Math.tan(pitch)*dist);
  const wobble=shake*.003*Math.sin(state.time*39);
  const desired=new B.Vector3(focus.x-Math.cos(yaw)*dist+Math.sin(yaw)*wobble,height+wobble,focus.z-Math.sin(yaw)*dist-Math.cos(yaw)*wobble);
  const lookAt=new B.Vector3(focus.x+Math.cos(yaw)*1.35,targetHeight,focus.z+Math.sin(yaw)*1.35);
  const shoulder=precision&&dist>2?.72:0;desired.x+=Math.sin(yaw)*shoulder;desired.z-=Math.cos(yaw)*shoulder;lookAt.x+=Math.sin(yaw)*shoulder;lookAt.z-=Math.cos(yaw)*shoulder;
  camera.fov+=( (precision?.86:1.06)-camera.fov)*(1-Math.exp(-dt*13));
  const t=clipCameraSegment({x:focusActor.x,y:focusActor.y,z:targetHeight},{x:desired.x/S,y:desired.z/S,z:desired.y},volumes);
  if(t<1){desired.x=focus.x+(desired.x-focus.x)*t;desired.z=focus.z+(desired.z-focus.z)*t;desired.y=targetHeight+(desired.y-targetHeight)*t;}
  camera.position.copyFrom(desired);
  camera.setTarget(lookAt);drawFrame();
 }
 function pick(x,y,rect){const sx=x-rect.left,sy=y-rect.top;const ray=scene.createPickingRay(sx,sy,B.Matrix.Identity(),camera);if(Math.abs(ray.direction.y)<1e-5)return null;const t=-ray.origin.y/ray.direction.y;if(t<=0)return null;return {x:(ray.origin.x+ray.direction.x*t)/S,y:(ray.origin.z+ray.direction.z*t)/S};}
 function aimPoint(p,rect){const q=worldTo3D(p.x+Math.cos(p.angle)*160,p.y+Math.sin(p.angle)*160,1.27);const point=B.Vector3.Project(new B.Vector3(q.x,q.y,q.z),B.Matrix.Identity(),scene.getTransformMatrix(),camera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight()));const x=rect.left+point.x/engine.getRenderWidth()*rect.width,y=rect.top+point.y/engine.getRenderHeight()*rect.height;return {x,y,visible:point.z>=0&&point.z<=1&&x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom};}
 function realismReport(){
  if(state.realismAssets!==true)return {status:"disabled",graphics:lighting.graphicsReport(),architecture:cityArt?.architectureReport?.()??null};
  const ground=["concrete_pavement","worn_asphalt"].map(key=>{
   const m=scene.getMaterialByName("realism-ground-"+key);
   return {key,ready:!!m&&[m.albedoTexture,m.bumpTexture,m.metallicTexture].every(t=>!!t?.isReady?.())};
  });
  const cafe=scene.metadata?.cafeRealism||null,props=realismProps.status();
  const ready=ground.every(g=>g.ready)&&cafe?.plaster===true&&cafe?.patio===1&&props.every(x=>x.state==="loaded");
  const failed=props.some(x=>x.state==="error")||performance.now()-pilotStarted>23500;
  return {status:ready?"ready":failed?"degraded":"loading",ground,cafe,props,graphics:lighting.graphicsReport(),architecture:cityArt?.architectureReport?.()??null,playerHead:playerModel?.realismHead?.()===true};
 }
 return {render,pick,aimPoint,realismReport,districtReport,graphicsReport:lighting.graphicsReport,
  districtAnchors:()=>[...(districtScenery?.reviewAnchors?.()??[]),...(districtCameos?.reviewAnchors?.()??[])],
  prepareEnvironment,districtFlyby:()=>districtCameos?.reviewFlyby?.()===true,diagnostics:()=>recovery.slice(),resize:()=>engine.resize(),setQuality:q=>lighting.setQuality(q),dispose(){clearEnvironmentColliders(state.world);clearVisualGround(state.world);shorelineDeck.dispose();districtScenery?.dispose?.();districtCameos?.dispose?.();lighting.dispose();realismProps.dispose();walkingLife.dispose();streets?.dispose();offShot();offVehicle();disposeRig(playerModel);for(const m of cars.values())disposeRig(m);automotive.dispose();for(const m of actors.values())disposeRig(m);hd.dispose();cityArt?.dispose();scene.dispose();engine.dispose();}};
 }catch(e){clearEnvironmentColliders(state.world);clearVisualGround(state.world);scene?.dispose();engine.dispose();throw e;}
}
