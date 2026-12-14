import {setSceneryObstacles} from "../../physics/collision.js";
import { WORLD_SCALE as S } from "../coordinates.js";
import { ensureGLTF } from "../characters/assetLoader.js";

export function fitBuildingDimensions(bounds,lot,floors){
 const w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z,h=bounds.max.y-bounds.min.y;if(![w,d,h].every(v=>Number.isFinite(v)&&v>.01))return null;
 const sx=lot.w*S/w,sz=lot.h*S/d,sy=(floors*2.8+.35)/h;
 if(Math.max(sx,sz)/Math.min(sx,sz)>2.5)return null;
 return {sx,sy,sz,height:floors*2.8+.35};
}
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

export function createCityScenery(B,scene,state,{cityArt,streets}={}){
 const permitted=state?.realismAssets===true&&state.districtAssets!==false;
 const list=records.map(spec=>({spec,path:"assets/realism/district/"+spec.id+".glb",state:permitted?(spec.laneOnly?"unified-road":"pending"):"disabled",error:null,container:null,root:null,meshes:0,near:false}));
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
   if(disposed){asset.dispose();return;}
   rec.container=asset;
   const visible=asset.meshes.filter(m=>m.getTotalVertices?.()>0);
   rec.meshes=visible.length;
   if(!visible.length)throw new Error("No visible model geometry");
   const heading=new B.TransformNode("city-scenery-"+s.id,scene);
   rec.root=heading;
   heading.position.set(s.x*S,s.lift??.015,s.y*S);
   heading.rotation.y=s.yaw;
   heading.scaling.set(...s.scale);
   heading.setEnabled(rec.near);
   const inner=new B.TransformNode("city-scenery-fit-"+s.id,scene);
   inner.parent=heading;
   if(s.offset)inner.position.set(...s.offset);
   for(const n of asset.rootNodes)n.parent=inner;
   for(const m of asset.meshes){
    m.isPickable=false;
    m.checkCollisions=false;
    m.receiveShadows=s.zone==="ocean-drive";
    // Keep the authored roadway and lines; our walkable sidewalk is already
    // there. Do not stack a second raised curb on top of the authored curb.
    if(s.laneOnly&&/Concrete curbs and sidewalks/i.test(m.name))m.setEnabled(false);
   }
   asset.addAllToScene();
   if(s.frontageOf!=null&&s.replaceBase){
    // Compute source dimensions after its rotation, then fit the complete
    // structure to the same world rectangle used by movement and camera.
    heading.scaling.set(1,1,1);heading.position.set(0,0,0);heading.setEnabled(true);
    for(const m of visible)m.computeWorldMatrix(true);
    const bounds=heading.getHierarchyBoundingVectors(),lot=state.world.buildings[s.frontageOf],floors=Number(s.id.match(/_(\d)f/)?.[1]||2);
    const fit=lot&&fitBuildingDimensions(bounds,lot,floors);if(!fit)throw Error("Imported proportions incompatible with collision lot");
    // Existing replacements have quarter-turn orientation. Scale along local
    // axes so world-axis bounds match without distorting storey height.
    const quarter=Math.abs(Math.sin(s.yaw))>.7;
    heading.scaling.set(quarter?fit.sz:fit.sx,fit.sy,quarter?fit.sx:fit.sz);
    heading.computeWorldMatrix(true);for(const m of visible)m.computeWorldMatrix(true);
    const fitted=heading.getHierarchyBoundingVectors();heading.position.set((lot.x+lot.w/2)*S-(fitted.min.x+fitted.max.x)/2,.015-fitted.min.y,(lot.y+lot.h/2)*S-(fitted.min.z+fitted.max.z)/2);
    heading.setEnabled(rec.near);
   }
   if(s.zone==="ocean-drive"&&!s.replaceBase){
    heading.setEnabled(true);for(const m of visible)m.computeWorldMatrix(true);
    const b=heading.getHierarchyBoundingVectors(),box={x:b.min.x/S,y:b.min.z/S,w:(b.max.x-b.min.x)/S,h:(b.max.z-b.min.z)/S,camera:true};
    // Facade overlays must not spill into the road; trim their ground-level
    // depth or keep the existing facade if the whole source is unsuitable.
    if(![box.x,box.y,box.w,box.h].every(Number.isFinite)||box.w<=0||box.h<=0||box.x+box.w>3744-48+4)throw Error("Facade extends into carriageway");
    rec.solid=box;heading.setEnabled(rec.near);
   }
   rec.state="loaded";
   if(s.replaceBase&&rec.near)cityArt?.showBaseBuilding?.(s.frontageOf,false);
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
    if(r.near!==near&&r.state==="loaded"&&r.spec.replaceBase)cityArt?.showBaseBuilding?.(r.spec.frontageOf,!near);
    r.near=near;
    r.root?.setEnabled(r.near);setSceneryObstacles(state.world,"district:"+r.spec.id,r.near&&r.state==="loaded"&&r.solid?[r.solid]:[]);
    if(r.near&&r.state==="pending")candidate.push({r,d});
   }
   // The coastline detail is concentrated near review points, avoiding all
   // nine high-resolution textures competing with first-frame city work.
   for(const {r} of candidate.sort((a,b)=>a.d-b.d)){
    if(activeLoads>=2)break;
    start(r);
   }
  },
  status:()=>list.map(r=>({id:r.spec.id,x:r.spec.x,y:r.spec.y,zone:r.spec.zone,path:r.path,state:r.state,error:r.error,meshes:r.meshes,visible:r.state==="loaded"&&r.near,frontageOf:r.spec.frontageOf??null})),
  reviewAnchors:()=>permitted?angles.map(a=>({...a})):[],
  dispose(){
   if(disposed)return;
   disposed=true;
   for(const r of list){
    if(r.spec.replaceBase)cityArt?.showBaseBuilding?.(r.spec.frontageOf,true);
    setSceneryObstacles(state.world,"district:"+r.spec.id,[]);r.container?.dispose();r.root?.dispose();r.container=r.root=null;
   }
  }
 };
}
