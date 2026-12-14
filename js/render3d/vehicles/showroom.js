import {loadBabylon} from "../loader.js";
import {vehicleFactory} from "./runtime.js";
import {VEHICLE_CATALOG} from "../../vehicles/vehicleCatalog.js";
export async function openMotorStudio(canvas,read,status){
 let engine,scene,factory,rig,observer,frame=0,closed=false,last=0,key="",yaw=.3,drag=null,radius=5.8;
 const alive=()=>canvas.isConnected&&!canvas.closest(".modal-backdrop")?.classList.contains("hidden");
 const dispose=()=>{if(closed)return;closed=true;cancelAnimationFrame(frame);observer?.disconnect();rig?.dispose();factory?.dispose();scene?.dispose();engine?.dispose();};
 try{
 const B=await loadBabylon();if(!alive())return null;engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false});engine.setHardwareScalingLevel(Math.max(1,(window.devicePixelRatio||1)/2));scene=new B.Scene(engine);scene.clearColor=new B.Color4(.10,.15,.20,1);scene.ambientColor=new B.Color3(.5,.55,.60);
 const camera=new B.ArcRotateCamera("motor-studio-camera",-Math.PI*.25,1.13,radius,new B.Vector3(0,.55,0),scene);camera.fov=.76;camera.lowerRadiusLimit=3.1;camera.upperRadiusLimit=8;
 const hemi=new B.HemisphericLight("motor-fill",new B.Vector3(.2,1,.3),scene);hemi.intensity=1.18;hemi.groundColor=new B.Color3(.39,.44,.49);
 const keylight=new B.DirectionalLight("motor-key",new B.Vector3(-.45,-.8,-.5),scene);keylight.intensity=2.05;keylight.diffuse=B.Color3.FromHexString("#FFF0D7");
 const rim=new B.DirectionalLight("motor-rim",new B.Vector3(.7,-.4,.45),scene);rim.intensity=1.2;rim.diffuse=B.Color3.FromHexString("#B7DDF5");
 const stage=B.MeshBuilder.CreateCylinder("turntable",{height:.12,diameter:5.0,tessellation:64},scene);stage.position.y=-.07;const sm=new B.StandardMaterial("studio-stage",scene);sm.diffuseColor=B.Color3.FromHexString("#536674");sm.specularColor=new B.Color3(.35,.35,.35);stage.material=sm;
 factory=vehicleFactory(B,scene);let e,door=0,hood=0,trunk=0,doorPart="doorL";
 function refresh(dt){const cfg=read(),spec=VEHICLE_CATALOG[cfg.index]||VEHICLE_CATALOG[0],k=spec.id+":"+cfg.damage;if(k!==key){rig?.dispose();e={...spec,modelId:spec.id,id:1,x:0,y:0,angle:0,speed:0,garageBuild:{...cfg.build},maxHp:spec.hp,hp:spec.hp*(1-cfg.damage/100),wrecked:cfg.damage===100};rig=factory.create(e,0);key=k;status.textContent=spec.name+" · "+spec.make+" · Drag to inspect";}
  const t=1-Math.exp(-dt*10);if(cfg.door!==doorPart){door=0;doorPart=cfg.door;}door+=( (cfg.door==="none"?0:1.14)-door)*t;hood+=((cfg.hood?1.05:0)-hood)*t;trunk+=((cfg.trunk?.95:0)-trunk)*t;
  e.garageBuild=cfg.build;
  const daylight=cfg.light==="daylight";hemi.intensity=daylight?1.6:1.18;keylight.intensity=daylight?2.45:2.05;rim.intensity=daylight?.55:1.2;
  rig.update(e,dt,{active:true,preview:true,door:{part:doorPart,angle:door},hood,trunk});rig.root.rotation.y=yaw;camera.radius=radius;}
 canvas.addEventListener("pointerdown",ev=>{drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};canvas.setPointerCapture(ev.pointerId);ev.preventDefault();});canvas.addEventListener("pointermove",ev=>{if(drag?.id===ev.pointerId){yaw+=(ev.clientX-drag.x)*.012;camera.beta=Math.max(.35,Math.min(1.45,camera.beta+(ev.clientY-drag.y)*.006));drag.x=ev.clientX;drag.y=ev.clientY;}});
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,()=>drag=null);
 canvas.addEventListener("wheel",ev=>{ev.preventDefault();radius=Math.max(3.1,Math.min(8,radius+ev.deltaY*.003));},{passive:false});
 observer=new MutationObserver(()=>{if(!alive())dispose();});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
 function tick(now){if(closed||!alive()){dispose();return;}const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;try{refresh(dt);try{scene.render();}catch(e){if(!factory.disablePBR())throw e;rig.refreshMaterials();scene.render();}frame=requestAnimationFrame(tick);}catch(e){status.textContent="Vehicle preview unavailable on this device.";console.warn(e);dispose();}}
 engine.resize();frame=requestAnimationFrame(tick);return {dispose,zoom(v){radius=v;}};
 }catch(e){status.textContent="Vehicle preview unavailable on this device.";console.warn(e);dispose();return null;}
}
