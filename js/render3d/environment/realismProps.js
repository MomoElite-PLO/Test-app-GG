import {environmentBox,groundedMeshColliders,setEnvironmentColliders,canActivateEnvironment} from "../../physics/collision.js";
import {WORLD_SCALE} from "../coordinates.js";
import {ensureGLTF} from "../characters/assetLoader.js";

export const REALISM_PALM={x:3813.7010790109634,y:1409.5367148816586};
export function replacesPilotPalm(p,world){
 return world?.realismAssets===true&&Math.hypot(p.x-REALISM_PALM.x,p.y-REALISM_PALM.y)<.02;
}
export const REALISM_PROPS=Object.freeze([
 {id:"coconut-palm",...REALISM_PALM,scale:3.0,yaw:.28,lift:.02,radius:410},
 {id:"bench",x:3818,y:1301,scale:.90,yaw:Math.PI/2,lift:.051,radius:340},
 {id:"hydrant",x:3706,y:1395,scale:.91,yaw:-.17,lift:.048,radius:280},
 {id:"drain",x:3709,y:1632,scale:.78,yaw:Math.PI/2,lift:.054,radius:280},
]);
function palmBackup(B,scene,s){
 const n=new B.TransformNode("pilot-palm-backup",scene);n.position.set(s.x*WORLD_SCALE,s.lift,s.y*WORLD_SCALE);
 const trunk=new B.StandardMaterial("pilot-palm-backup-bark",scene),leaf=new B.StandardMaterial("pilot-palm-backup-leaf",scene);
 trunk.diffuseColor=B.Color3.FromHexString("#7f6952");leaf.diffuseColor=B.Color3.FromHexString("#465748");
 const t=B.MeshBuilder.CreateCylinder("pilot-palm-backup-trunk",{height:4.48,diameterTop:.14,diameterBottom:.28,tessellation:8},scene);t.position.y=2.24;t.material=trunk;t.parent=n;t.isPickable=false;
 for(let i=0;i<7;i++){const a=i*.898,iLeaf=B.MeshBuilder.CreateSphere("pilot-palm-backup-frond",{segments:5,diameter:1},scene);iLeaf.parent=n;iLeaf.position.set(Math.cos(a)*.81,4.43,Math.sin(a)*.81);iLeaf.scaling.set(1.8,.13,.27);iLeaf.rotation.y=-a;iLeaf.material=leaf;iLeaf.isPickable=false;}
 return {dispose(){n.dispose();trunk.dispose();leaf.dispose();}};
}
export function createRealismProps(B,scene,state){
 const enabled=state?.realismAssets===true&&state?.world?.walkingSpeed?.available===true;
 const records=REALISM_PROPS.map(s=>{const path="assets/realism/props/"+s.id+".glb";return {s,path,state:enabled?"pending":"disabled",error:null,root:null,container:null};});
 let killed=false,backup=null;
 function load(rec){
  if(rec.state!=="pending"||killed)return;
  rec.state="loading";
  const {s,path}=rec;
  const url=new URL("../../../"+path,import.meta.url);
  ensureGLTF(B).then(()=>{
   if(killed)return null;
   return B.SceneLoader.LoadAssetContainerAsync(url.href.slice(0,url.href.lastIndexOf("/")+1),url.href.slice(url.href.lastIndexOf("/")+1),scene,undefined,".glb");
  }).then(container=>{
   if(!container)return;
   if(killed||scene.isDisposed===true){container.dispose();return;}
   if(!container.meshes.some(m=>m.getTotalVertices?.()>0)){container.dispose();throw Error("No geometry");}
   rec.container=container;
   const root=new B.TransformNode("pilot-asset-"+s.id,scene);
   root.scaling.setAll(s.scale);root.rotation.y=s.yaw;root.position.set(s.x*WORLD_SCALE,s.lift,s.y*WORLD_SCALE);
   for(const n of container.rootNodes){n.parent=root;}
   for(const m of container.meshes){m.isPickable=false;if(s.id!=="drain"&&m.getTotalVertices?.()>0)m.metadata={...(m.metadata||{}),viceGraphicsCaster:true};}
   container.addAllToScene();root.setEnabled(false);rec.root=root;rec.boxes=s.id==="drain"?[]:s.id==="coconut-palm"?[environmentBox(s.x,s.y,.28/WORLD_SCALE,.28/WORLD_SCALE,"palm-trunk")]:groundedMeshColliders(container.meshes,s.id,{union:true,maxSpan:80});rec.state="loaded";
   
  }).catch(error=>{
   if(!killed){rec.root?.dispose();rec.container?.dispose();rec.root=null;rec.container=null;rec.state="error";rec.error=String(error?.message||error).slice(0,160);}
  });
 }
 return {update(p){
  if(!enabled||killed||!p)return;
  for(const rec of records){
   const near=Math.hypot(rec.s.x-p.x,rec.s.y-p.y)<rec.s.radius;
   if(near&&rec.state==="pending"){
    if(rec.s.id==="coconut-palm"&&!backup){const box=environmentBox(rec.s.x,rec.s.y,.28/WORLD_SCALE,.28/WORLD_SCALE,"palm-trunk");if(canActivateEnvironment(state,[box])){backup=palmBackup(B,scene,rec.s);setEnvironmentColliders(state.world,"realism:"+rec.s.id,[box]);}}
    load(rec);
   }
   if(near&&rec.state==="loaded"&&!rec.active&&canActivateEnvironment(state,rec.boxes||[])){setEnvironmentColliders(state.world,"realism:"+rec.s.id,rec.boxes||[]);rec.active=true;if(rec.s.id==="coconut-palm"){backup?.dispose();backup=null;}}
   rec.root?.setEnabled(near&&rec.active===true);
  }
 },status:()=>records.map(({s,path,state,error})=>({id:s.id,x:s.x,y:s.y,state,path,error})),dispose(){
  killed=true;backup?.dispose();backup=null;
  for(const r of records){setEnvironmentColliders(state.world,"realism:"+r.s.id,[]);r.root?.dispose();r.container?.dispose();r.root=null;r.container=null;}
 }};
}
