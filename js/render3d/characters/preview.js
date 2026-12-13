import {loadBabylon} from "../loader.js";
import {characterFactory} from "./runtime.js";
import {CLIPS,previewMotion,samplePose} from "./animation.js";
import {loadMasterAsset} from "./assetLoader.js";
// Separate on-demand preview context, disposed as soon as the STYLE modal closes.
export async function openCharacterPreview(canvas,getAppearance,status){
 let engine,scene,factory,rig,frame=0,observer,disposed=false,drag=null,yaw=Math.PI*.12,zoom=4.65,clip="idle",time=0,last=0,lookKey="",imported=null,loadingAsset=false;
 const dispose=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();rig?.dispose();imported?.dispose();factory?.dispose();scene?.dispose();engine?.dispose();};
 try{
 const B=await loadBabylon();if(!canvas.isConnected||canvas.closest(".modal-backdrop")?.classList.contains("hidden"))return null;
 engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false});engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio/2));
 scene=new B.Scene(engine);scene.clearColor=new B.Color4(.115,.17,.23,1);scene.ambientColor=new B.Color3(.45,.43,.40);
 const camera=new B.ArcRotateCamera("wardrobe-camera",-Math.PI/2,1.48,zoom,new B.Vector3(0,1.18,0),scene);camera.fov=.72;camera.lowerRadiusLimit=3.3;camera.upperRadiusLimit=6.5;
 const hemi=new B.HemisphericLight("wardrobe-fill",new B.Vector3(.2,1,.3),scene);hemi.intensity=1.12;hemi.groundColor=new B.Color3(.32,.38,.48);
 const light=new B.DirectionalLight("wardrobe-key",new B.Vector3(-.5,-.7,-.6),scene);light.intensity=1.3;light.diffuse=B.Color3.FromHexString("#FFE5C9");
 const rim=new B.DirectionalLight("wardrobe-rim",new B.Vector3(.7,-.25,.6),scene);rim.intensity=.65;rim.diffuse=B.Color3.FromHexString("#AECDEB");
 const platform=B.MeshBuilder.CreateCylinder("wardrobe-pedestal",{height:.12,diameter:1.65,tessellation:48},scene);platform.position.y=-.065;const pm=new B.StandardMaterial("wardrobe-platform",scene);pm.diffuseColor=B.Color3.FromHexString("#526776");platform.material=pm;
 factory=characterFactory(B,scene);
 const refresh=()=>{const app=getAppearance(),k=JSON.stringify(app);if(k===lookKey&&rig)return;rig?.dispose();rig=factory.create({x:0,y:0,angle:0,appearance:app},{player:true,preview:true});lookKey=k;rig.root.rotation.y=yaw;};
 refresh();status.textContent="Drag to rotate · choose an animation";
 canvas.addEventListener("pointerdown",e=>{drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);e.preventDefault();});
 canvas.addEventListener("pointermove",e=>{if(drag?.id===e.pointerId){yaw+=(e.clientX-drag.x)*.012;drag.x=e.clientX;}});
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,()=>drag=null);
 canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(3.3,Math.min(6.5,zoom+e.deltaY*.003));},{passive:false});
 observer=new MutationObserver(()=>{if(!canvas.isConnected||canvas.closest(".modal-backdrop")?.classList.contains("hidden"))dispose();});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
 function tick(now){if(disposed||!canvas.isConnected||canvas.closest(".modal-backdrop")?.classList.contains("hidden")){dispose();return;}
  try{const dt=last?Math.min(.05,(now-last)/1000):0;last=now;time=(time+dt)%(CLIPS[clip]||4);
   refresh();rig.root.setEnabled(!imported);rig.root.rotation.y=yaw;const m=previewMotion(clip,time),armed=["aim","recoil"].includes(clip);rig.apply(samplePose(m,{armed,preview:clip}));rig.item.setEnabled(armed);rig.item.position.set(.30,1.32,.35);rig.item.rotation.x=-m.pitch;camera.radius=zoom;
   if(imported)imported.rootNodes.forEach(n=>{if(n.name==="__root__"){if(!n.metadata?.viceBase){n.metadata={...n.metadata,viceBase:n.rotationQuaternion?.clone()||B.Quaternion.Identity()};}n.rotationQuaternion=B.Quaternion.RotationAxis(B.Axis.Y,yaw).multiply(n.metadata.viceBase);}});
   scene.render();frame=requestAnimationFrame(tick);
  }catch(err){status.textContent="3D preview unavailable. Your customization remains saved.";console.warn(err);dispose();}
 }
 engine.resize();frame=requestAnimationFrame(tick);
 return {setClip(name){clip=CLIPS[name]?name:"idle";time=0;if(imported){for(const a of imported.animationGroups)a.stop();imported.animationGroups.find(a=>a.name===clip)?.start(true);}},refresh,dispose,async toggleAsset(){if(loadingAsset||disposed)return;if(imported){imported.removeAllFromScene();imported.dispose();imported=null;status.textContent="Live customized character";return;}loadingAsset=true;status.textContent="Loading exported master GLB…";try{const a=await loadMasterAsset(B,scene);if(disposed){a.dispose();return;}imported=a;imported.addAllToScene();imported.animationGroups.find(a=>a.name===clip)?.start(true);status.textContent="Exported original GLB · fixed master outfit";}catch(e){status.textContent="GLB preview unavailable; live rig retained.";}finally{loadingAsset=false;}}};
 }catch(e){dispose();status.textContent="3D preview unavailable. Your customization remains saved.";return null;}
}
