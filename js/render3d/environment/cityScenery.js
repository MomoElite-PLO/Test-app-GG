import {groundedMeshColliders,setEnvironmentColliders,canActivateEnvironment} from "../../physics/collision.js";
import {CELL_SIZE,ROAD_WIDTH} from "../../core/config.js";
import { WORLD_SCALE as S,buildingHeight } from "../coordinates.js";
import { ensureGLTF } from "../characters/assetLoader.js";

const records = [
  { id:"tevy-storefront", x:3690, y:1456, yaw:Math.PI/2, scale:[.54,.53,.46], offset:[-6,0,-.64], range:525, zone:"ocean-drive" },
  { id:"deco_hotel_3f", x:3671, y:1883, yaw:Math.PI/2, scale:[.85,.82,.53], range:550, zone:"ocean-drive", frontageOf:60 },
  { id:"deco_apartments_4f", x:3679, y:1117, yaw:Math.PI/2, scale:[.49,.70,1.10], replaceBase:true, range:570, zone:"ocean-drive", frontageOf:37 },
  { id:"corner_bodega_2f", x:3679, y:964, yaw:Math.PI/2, scale:[.47,1.15,1.10], replaceBase:true, range:570, zone:"ocean-drive", frontageOf:36 },
  { id:"cafe_cuban_2f", x:3459, y:1314, yaw:Math.PI, scale:[.48,1.12,1.10], replaceBase:true, range:510, zone:"ocean-drive", frontageOf:48 },
  { id:"modern_condo_8f", x:3513, y:1740, yaw:Math.PI, scale:[.61,.67,.52], range:560, zone:"ocean-drive", frontageOf:60 },
  { id:"marked-road", x:3744, y:1452, yaw:Math.PI/2, scale:[1.52,.28,.60], lift:.024, range:560, laneOnly:true, zone:"ocean-drive" },
  { id:"four-way", x:3744, y:1664, yaw:0, scale:[.53,.28,.53], lift:.024, range:540, laneOnly:true, zone:"ocean-drive" },
  // Imported entire scene, placed visually beyond the regular shoreline. The
  // entertainment pier is the closest existing dry route; this never expands
  // traversable terrain or claims collision navigation through source models.
  { id:"beach-full", x:4488, y:1051, wakeX:3814, wakeY:1040, yaw:-Math.PI/2, scale:[.24,.24,.24], lift:.03, range:515, zone:"shoreline-collection" }
];
const angles=[
  {id:"district-tevy",x:3757,y:1487,yaw:-2.71,label:"Tevy storefront frontage"},
  {id:"district-deco",x:3763,y:1174,yaw:-2.43,label:"Miami Deco frontages"},
  {id:"district-road",x:3701,y:1585,yaw:1.11,label:"Marked road and four-way intersection"},
  {id:"district-beach",x:3890,y:1040,yaw:0,label:"Full Miami Beach scene, viewed from the pier"}
];
export const DISTRICT_ASSETS=Object.freeze(records.map(x=>Object.freeze(x)));
export const DISTRICT_REVIEW_ANCHORS=Object.freeze(angles.map(x=>Object.freeze(x)));

// Fit already transformed model bounds to the existing map, not vice versa.
export function fitBoundsTransform(bounds,target,{minScale=.25,maxScale=4,minYScale=.05,maxYScale=4}={}){
 const scale={},offset={};
 for(const a of ["x","y","z"]){
  const from=bounds.max[a]-bounds.min[a],to=target.max[a]-target.min[a];
  if(!Number.isFinite(from)||!Number.isFinite(to)||from<1e-5||to<=0)return null;
  const k=to/from;
  if(k<(a==="y"?minYScale:minScale)||k>(a==="y"?maxYScale:maxScale))return null;
  scale[a]=k;offset[a]=target.min[a]-bounds.min[a]*k;
 }
 return {scale,offset};
}
export function roadAlignmentTarget(spec){
 const x=Math.round(spec.x/CELL_SIZE)*CELL_SIZE;
 if(spec.id==="four-way"){
  const y=Math.round(spec.y/CELL_SIZE)*CELL_SIZE;
  return {min:{x:(x-ROAD_WIDTH/2)*S,y:.020,z:(y-ROAD_WIDTH/2)*S},max:{x:(x+ROAD_WIDTH/2)*S,y:.052,z:(y+ROAD_WIDTH/2)*S}};
 }
 const row=Math.floor(spec.y/CELL_SIZE);
 return {min:{x:(x-ROAD_WIDTH/2)*S,y:.020,z:(row*CELL_SIZE+ROAD_WIDTH/2)*S},max:{x:(x+ROAD_WIDTH/2)*S,y:.052,z:((row+1)*CELL_SIZE-ROAD_WIDTH/2)*S}};
}
export function buildingAlignmentTarget(b,index,currentHeight){
 const intended=buildingHeight(b,index),height=Math.max(intended*.72,Math.min(intended*1.42,currentHeight));
 return {min:{x:b.x*S,y:.015,z:b.y*S},max:{x:(b.x+b.w)*S,y:.015+height,z:(b.y+b.h)*S}};
}
function modelBounds(meshes){
 const min={x:Infinity,y:Infinity,z:Infinity},max={x:-Infinity,y:-Infinity,z:-Infinity};
 for(const m of meshes){
  m.computeWorldMatrix?.(true);const box=m.getBoundingInfo?.()?.boundingBox;
  if(!box)continue;
  for(const a of ["x","y","z"]){min[a]=Math.min(min[a],box.minimumWorld[a]);max[a]=Math.max(max[a],box.maximumWorld[a]);}
 }
 return {min,max};
}
export function createCityScenery(B,scene,state,{cityArt,streets}={}){
 const permitted=state?.realismAssets===true&&state.districtAssets!==false;
 const list=records.map(spec=>({spec,path:"assets/realism/district/"+spec.id+".glb",state:permitted?"pending":"disabled",error:null,container:null,root:null,meshes:0,near:false}));
 let disposed=false,activeLoads=0;
 function start(rec){
  if(disposed||rec.state!=="pending")return;
  rec.state="loading";activeLoads++;
  const s=rec.spec;
  const url=new URL("../../../"+rec.path,import.meta.url);
  ensureGLTF(B).then(()=>{
   if(disposed)return null;
   return B.SceneLoader.LoadAssetContainerAsync(new URL(".",url).href,url.pathname.split("/").at(-1),scene,undefined,".glb");
  }).then(asset=>{
   if(!asset)return;
   if(disposed||scene.isDisposed===true){asset.dispose();return;}
   rec.container=asset;
   const visible=asset.meshes.filter(m=>m.getTotalVertices?.()>0);
   rec.meshes=visible.length;
   if(!visible.length)throw new Error("No visible model geometry");
   const heading=new B.TransformNode("city-scenery-"+s.id,scene);
   rec.root=heading;
   heading.position.set(s.x*S,s.lift??.015,s.y*S);
   heading.rotation.y=s.yaw;
   heading.scaling.set(...s.scale);
   heading.setEnabled(false);
   const inner=new B.TransformNode("city-scenery-fit-"+s.id,scene);
   inner.parent=heading;
   if(s.offset)inner.position.set(...s.offset);
   for(const n of asset.rootNodes)n.parent=inner;
   for(const m of asset.meshes){
    m.isPickable=false;
    m.checkCollisions=false;
    m.receiveShadows=s.zone==="ocean-drive";
    if(s.zone==="ocean-drive"&&!s.laneOnly&&m.getTotalVertices?.()>0)m.metadata={...(m.metadata||{}),viceGraphicsCaster:true};
    // Keep the authored roadway and lines; our walkable sidewalk is already
    // there. Do not stack a second raised curb on top of the authored curb.
    if(s.laneOnly&&/Concrete curbs and sidewalks/i.test(m.name))m.setEnabled(false);
   }
   asset.addAllToScene();
   if(s.laneOnly||s.replaceBase){
    const parts=visible.filter(m=>m.isEnabled?.(false)!==false);
    const bounds=modelBounds(parts),height=bounds.max.y-bounds.min.y;
    const b=s.replaceBase?state.world.buildings[s.frontageOf]:null;
    // Never hide a base building if its replacement cannot be reliably fit.
    if(s.replaceBase&&(!cityArt?.showBaseBuilding||!b||Math.hypot(b.x+b.w/2-s.x,b.y+b.h/2-s.y)>240))throw Error("Replacement frontage mismatch");
    const target=s.laneOnly?roadAlignmentTarget(s):buildingAlignmentTarget(b,s.frontageOf,height);
    const transform=fitBoundsTransform(bounds,target,s.laneOnly?{minScale:.22,maxScale:4,minYScale:.012,maxYScale:8}:{minScale:.45,maxScale:2.5,minYScale:.4,maxYScale:2.5});
    if(!transform)throw Error("Imported model fit outside safe scale range");
    const fit=new B.TransformNode("district-alignment-"+s.id,scene);
    fit.setEnabled(false);heading.parent=fit;heading.setEnabled(true);rec.root=fit;
    const {scale,offset}=transform;fit.scaling.set(scale.x,scale.y,scale.z);fit.position.set(offset.x,offset.y,offset.z);
    fit.computeWorldMatrix?.(true);
    rec.alignment={scale,offset,target};
   }
   rec.boxes=s.laneOnly||s.zone==="shoreline-collection"?[]:groundedMeshColliders(visible,s.id,{maxSpan:260});
   rec.state="loaded";
  }).catch(err=>{
   if(disposed)return;
   rec.container?.dispose();rec.root?.dispose();
   rec.container=rec.root=null;rec.state="error";rec.error=(err?.message||String(err)).slice(0,240);
  }).finally(()=>activeLoads--);
 }
 return {
  update(dt,p){
   if(!permitted||disposed||!p)return;
   const candidate=[];
   for(const r of list){
    const d=Math.hypot((r.spec.wakeX??r.spec.x)-p.x,(r.spec.wakeY??r.spec.y)-p.y);
    const near=d<r.spec.range+(r.near?75:0);
    r.near=near;
    if(near&&r.state==="loaded"&&!r.active&&canActivateEnvironment(state,r.boxes||[])){setEnvironmentColliders(state.world,"district:"+r.spec.id,r.boxes||[]);r.active=true;}
    const visible=near&&r.active===true;
    if(r.spec.replaceBase&&r.state==="loaded"&&visible!==r.visible)cityArt?.showBaseBuilding?.(r.spec.frontageOf,!visible);
    r.visible=visible;r.root?.setEnabled(visible);
    if(r.near&&r.state==="pending")candidate.push({r,d});
   }
   // The coastline detail is concentrated near review points, avoiding all
   // nine high-resolution textures competing with first-frame city work.
   for(const {r} of candidate.sort((a,b)=>a.d-b.d)){
    if(activeLoads>=2)break;
    start(r);
   }
  },
  status:()=>list.map(r=>({id:r.spec.id,x:r.spec.x,y:r.spec.y,zone:r.spec.zone,path:r.path,state:r.state,error:r.error,meshes:r.meshes,visible:r.state==="loaded"&&r.near&&r.active===true,frontageOf:r.spec.frontageOf??null,alignment:r.alignment??null})),
  reviewAnchors:()=>permitted?angles.map(a=>({...a})):[],
  dispose(){
   if(disposed)return;
   disposed=true;
   for(const r of list){
    setEnvironmentColliders(state.world,"district:"+r.spec.id,[]);
    if(r.spec.replaceBase)cityArt?.showBaseBuilding?.(r.spec.frontageOf,true);
    r.container?.dispose();r.root?.dispose();r.container=r.root=null;
   }
  }
 };
}
