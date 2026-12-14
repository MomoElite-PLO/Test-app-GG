import {environmentBox,setEnvironmentColliders,isMovementClear} from "../../physics/collision.js";
import {CELL_SIZE as C,ROAD_WIDTH as R,WORLD_SIZE as W,GRID_COLS,GRID_ROWS} from "../../core/config.js";
import {getDistrictForCell} from "../../map/districts.js";
import {blockedRects,canTraverse,PROPOSED_CLEAR_CELLS,CROSSINGS} from "../../map/terrain.js";
import {ROAD_SITES,roadCenterlines} from "../../map/roads-v3.js";
import {OPEN_SITES,LUXURY_SITES} from "../../map/layout.js";
import {planWalkingSpeed} from "../../map/walkingSpeed.js";
import {WORLD_SCALE as S,visualGroundHeight} from "../coordinates.js";
const H=R/2,overlap=(a,b)=>a.x1<b.x2&&a.x2>b.x1&&a.y1<b.y2&&a.y2>b.y1;
const rect=(x,y,w,h)=>({x1:x-w/2,y1:y-h/2,x2:x+w/2,y2:y+h/2});
const hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
export const STREET_PALETTES=Object.freeze({
 ocean_beach:{asphalt:"#62676A",walk:"#DED0B5",curb:"#C4BAA7",joint:"#B7AA95",metal:"#55727A"},
 downtown:{asphalt:"#515962",walk:"#BFC6C5",curb:"#A2AAAC",joint:"#929DA0",metal:"#435666"},
 little_havana:{asphalt:"#5A5C60",walk:"#D7B79A",curb:"#BDA38C",joint:"#AD917E",metal:"#496A65"},
 docks:{asphalt:"#51575B",walk:"#ADB2AD",curb:"#979B99",joint:"#818988",metal:"#596368"},
 suburbs:{asphalt:"#606766",walk:"#D0C6B3",curb:"#B7B2A3",joint:"#A49D8D",metal:"#526967"}
});
export function planStreets(world){
 const wet=blockedRects("foot"),vehicleWet=[...blockedRects("vehicle"),...CROSSINGS],buildings=world.buildings.map(b=>({x1:b.x,y1:b.y,x2:b.x+b.w,y2:b.y+b.h})),patches=[],props=[],used=[];
 const onShowcase=(x,y)=>x>=9*C-72&&x<=9*C+90&&y>=3*C-H&&y<=5*C+H;
 function clear(a,road=false){return a.x1>=0&&a.y1>=0&&a.x2<=W&&a.y2<=W&&!(road?vehicleWet:wet).some(b=>overlap(a,b))&&!buildings.some(b=>overlap(a,b));}
 function patch(kind,x,y,w,h,color,height=.012,road=false,raised=false){const a=rect(x,y,w,h);if(w<=0||h<=0||!clear(a,road))return false;patches.push({...a,kind,color,height,raised});return true;}
 function prop(kind,x,y,r,palette){if(onShowcase(x,y)||!canTraverse(x,y,{radius:r})||!clear(rect(x,y,r*2,r*2))||used.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+r+5)||[...(world.palms||[]),...(world.pads||[]),...(world.barrels||[])].some(q=>Math.hypot(q.x-x,q.y-y)<(q.r||10)+r+2))return;const p={kind,x,y,r,color:palette.metal};props.push(p);used.push(p);}
 // Straight grid roads only: tile in 32-pixel lengths so bridge approaches
 // and canal mouths retain the original ground art. Never cover the showcase.
 function segment(axis,fixed,start,end,palette,seed){
  const point=(u,v)=>axis==="v"?[fixed+v,u]:[u,fixed+v];
  const put=(kind,u,v,length,width,color,height,raised=false)=>{const [x,y]=point(u,v);return patch(kind,x,y,axis==="v"?width:length,axis==="v"?length:width,color,height,kind==="road",raised);};
  for(let a=start;a<end;a+=32){const len=Math.min(32,end-a),u=a+len/2;const [x,y]=point(u,0);if(onShowcase(x,y))continue;
   if(!put("road",u,0,len,R-1,palette.asphalt,.013))continue;
   if(Math.floor((a-start)/32)%2===0)put("paint",u,0,15,1.6,"#D6B66C",.019);
   for(const side of [-1,1]){put("paint",u,side*(H-4),len,1.2,"#D8D9CC",.019);if(hash(seed+Math.floor(a))%5===0)put("detail",u,side*35,8,4,"#454B50",.020);}
  }
  // Each marked approach stops before the intersection proper.
  for(const u of [start+8,end-8]){const [x,y]=point(u,0);if(onShowcase(x,y))continue;for(let i=0;i<8;i++)put("paint",u,-36+i*10.3,11,5.3,"#E8E4D8",.022);}
 }
 for(let row=0;row<GRID_ROWS;row++)for(let col=0;col<GRID_COLS;col++){
  const p=STREET_PALETTES[getDistrictForCell(col,row).id],x=col*C,y=row*C;
  if(col>0&&col<=9)segment("v",x,y+H,y+C-H,p,row*97+col*31);
  if(row>0&&col<9)segment("h",y,x+H,x+C-H,p,row*71+col*127);
  if(row>0&&col>0&&col<=9&&!onShowcase(x,y))patch("road",x,y,R-1,R-1,p.asphalt,.013,true);
  if(col===9||onShowcase(x+C/2,y+C/2)||ROAD_SITES[col+","+row]||OPEN_SITES[col+","+row]||LUXURY_SITES.includes(col+","+row)||PROPOSED_CLEAR_CELLS.includes(col+","+row)||col===4&&row===4)continue;
  // Four sidewalk ribbons; corner space and low tactile tiles stay inside
  // existing block edges, not on the road or inside building footprints.
  const edge=H,inside=C-H,lo=edge+8,hi=inside-8;
  for(const axis of ["v","h"])for(const side of [0,1]){
   const fixed=(axis==="v"?x:y)+(side?inside-7:edge+7),origin=axis==="v"?y:x;
   const point=(u,v=0)=>axis==="v"?[fixed+v,origin+u]:[origin+u,fixed+v];
   const put=(kind,u,v,length,width,color,height,raised=false)=>{const [px,py]=point(u,v);if(onShowcase(px,py))return false;return patch(kind,px,py,axis==="v"?width:length,axis==="v"?length:width,color,height,false,raised);};
   for(let a=lo;a<hi;a+=24){const len=Math.min(24,hi-a),u=a+len/2;if(!put("walk",u,0,len-.25,13.4,p.walk,.073,true))continue;put("curb",u,side?6:-6,len-.15,1.6,p.curb,.10,true);put("detail",u,0,.6,12.5,p.joint,.076);if(hash(row*101+col*61+a+side)%8===0)put("detail",u,side?3:-3,7,3,p.joint,.077);}
   for(const u of [lo+3,hi-3]){put("detail",u,0,6,10,"#D5B26B",.079);for(let j=0;j<3;j++)put("detail",u-2+j*2,0,.7,8,"#AD925F",.082);}
   // One pole per selected street edge, alternating district furniture.
   if((row+col+side+(axis==="h"?1:0))%3===0){const [px,py]=point(110,side?3:-3);prop("lamp",px,py,3,p);}
   if((row*3+col+side)%5===0){const [px,py]=point(270,side?3:-3);prop(col%2?"bin":"bollard",px,py,3,p);}
  }
 }
 const walk=world.walkingSpeed??planWalkingSpeed(world);
 return {patches:[...patches,...walk.patches],props:[...props,...walk.props],customRoads:roadCenterlines()};
}
// Original high-frequency asphalt/paving texture; no image asset dependencies.
// Ambient life is render-only: no additions to the save, traffic or actor pools.
const DISTRICT_SCENES=[
 ["cafe",9*C+71,3*C+101,9*C+71,3*C+153],
 ["cruiser",9*C-22,3*C+82,9*C-22,3*C+318],
 ["cafe",9*C+71,4*C+158,9*C+71,4*C+214],
 ["delivery",2*C-18,7*C+96,2*C-18,7*C+257],
 ["crew",2*C+61,7*C+102,2*C+61,7*C+147],
 ["delivery",3*C-19,8*C+86,3*C-19,8*C+290],
 ["crossing",4*C-57,4*C+51,4*C+57,4*C+51],
 ["crossing",5*C-57,5*C-51,5*C+57,5*C-51],
 ["crossing",6*C+51,5*C-57,6*C+51,5*C+57],
];
const van=k=>k==="delivery"||k==="cruiser";
export function planDistrictLife(world){
 return DISTRICT_SCENES.flatMap(([kind,x,y,X,Y],id)=>{
  const radius=van(kind)?16:5,len=Math.hypot(X-x,Y-y),segments=Math.ceil(len/4);
  for(let i=0;i<=segments;i++){
   const px=x+(X-x)*i/segments,py=y+(Y-y)*i/segments;
   if(!canTraverse(px,py,{mode:van(kind)?"vehicle":"foot",radius:radius+2})||
    world.buildings.some(b=>px>b.x-radius-2&&px<b.x+b.w+radius+2&&py>b.y-radius-2&&py<b.y+b.h+radius+2))return [];
  }
  return [{id,kind,x,y,X,Y,len}];
 });
}
export function ambientPosition(route,seconds){
 const move=route.len/({crossing:29,cafe:13,crew:17,delivery:34,cruiser:39}[route.kind]||22);
 const rest=({crossing:4,cafe:5,crew:3,delivery:4,cruiser:1}[route.kind]||2);
 const phase=(Math.max(seconds,0)+route.id*2.39)%(2*(move+rest));
 const leg=phase%(move+rest),out=phase<move+rest,progress=Math.max(0,(leg-rest)/move),p=out?progress:1-progress;
 return {x:route.x+(route.X-route.x)*p,y:route.y+(route.Y-route.y)*p,
 yaw:Math.atan2(route.X-route.x,route.Y-route.y)+(out?0:Math.PI),moving:leg>=rest};
}
function addDistrictLife(B,scene,world,materials){
 const routes=planDistrictLife(world),rigs=[];let elapsed=0,refresh=1,near=[];
 if(!routes.length||!B.TransformNode||!B.MeshBuilder.CreateSphere)return ()=>{};
 const palette={cafe:"#D48470",cruiser:"#72AAA1",crew:"#E7A74F",delivery:"#D6D4C3",crossing:"#586B91",rubber:"#283742",skin:"#BD916F",glass:"#68818D",lamp:"#FFE2AF",red:"#BD625D"};
 const mats={};
 for(const [key,hex] of Object.entries(palette)){
  const m=new B.StandardMaterial("ambient-"+key,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.08,.08,.08);materials.push(m);mats[key]=m;
 }
 for(const route of routes){
  const {kind}=route,root=new B.TransformNode("vice-district-"+kind+"-"+route.id,scene);
  const box=(key,x,y,z,w,h,d)=>{
   const mesh=B.MeshBuilder.CreateBox("ambient-"+key,{width:w,height:h,depth:d},scene);mesh.parent=root;mesh.position.set(x,y,z);mesh.material=mats[key];mesh.isPickable=false;return mesh;
  };
  const parts=[];
  if(van(kind)){
   const truck=kind==="delivery",d=truck?3.6:2.85;
   box(kind,0,.39,0,1.35,.42,d);
   box(kind,0,truck?1.02:.69,truck?-.40:0,1.24,truck?.90:.26,truck?2.45:1.64);
   if(truck)box("glass",0,.81,1.03,1.10,.39,.82);
   else box("glass",0,.84,0,1.06,.24,1.45);
   for(const x of [-.63,.63])for(const z of [-d*.31,d*.31])box("rubber",x,.23,z,.25,.44,.57);
   for(const x of [-.48,.48]){box("lamp",x,.41,d/2,.23,.13,.035);box("red",x,.43,-d/2,.21,.13,.035);}
  }else{
   box(kind,0,1.03,0,.40,.56,.25);box(kind,-.25,.96,0,.11,.48,.12);box(kind,.25,.96,0,.11,.48,.12);
   const head=B.MeshBuilder.CreateSphere("ambient-head",{diameter:.26,segments:6},scene);head.position.set(0,1.47,0);head.parent=root;head.material=mats.skin;head.isPickable=false;
   parts.push(box("rubber",-.12,.36,0,.16,.73,.16),box("rubber",.12,.36,0,.16,.73,.16));
  }
  // Rigs are pooled; only the nearest four routes are enabled.
  root.setEnabled(false);rigs.push({root,route,parts});
 }
 // Anchors update four times a second. Movement interpolates from a common clock;
 // reentering a district does not respawn or reset its routines.
 const update=(dt,p)=>{
  const delta=Number.isFinite(dt)?Math.min(.08,Math.max(0,dt)):0; elapsed+=delta;refresh+=delta;
  if(refresh>=.25){refresh=0;near=rigs.map(r=>({r,d:Math.hypot((r.route.x+r.route.X)/2-p.x,(r.route.y+r.route.Y)/2-p.y)}))
  .filter(z=>z.d<375).sort((a,b)=>a.d-b.d).slice(0,4).map(z=>z.r);}
  for(const r of rigs){
   if(!near.includes(r)){r.root.setEnabled(false);continue;}
   const pt=ambientPosition(r.route,elapsed),distance=Math.hypot(pt.x-p.x,pt.y-p.y);
   if(distance<52||distance>385||!isMovementClear(world,pt.x,pt.y,van(r.route.kind)?"vehicle":"foot",van(r.route.kind)?16:5)){r.root.setEnabled(false);continue;}
   const size=Math.min(1,(distance-52)/15,(385-distance)/22);
   r.root.scaling.setAll(Math.max(.01,size));r.root.setEnabled(true);r.root.position.set(pt.x*S,van(r.route.kind)?.025:visualGroundHeight(world,pt.x,pt.y),pt.y*S);r.root.rotation.y=pt.yaw;
   for(let i=0;i<r.parts.length;i++)r.parts[i].rotation.x=pt.moving?Math.sin(elapsed*7.8+i*Math.PI)*.34:0;
  }
 };
 update.dispose=()=>{for(const r of rigs)r.root.dispose();};
 return update;
}
function grain(B,scene){const t=new B.DynamicTexture("street-grain",{width:128,height:128},scene,true),ctx=t.getContext();ctx.fillStyle="#FFFFFF";ctx.fillRect(0,0,128,128);for(let i=0;i<1700;i++){const n=hash(i*53+7),v=220+n%36;ctx.fillStyle="rgb("+v+","+v+","+v+")";ctx.fillRect(n%128,(n>>>8)%128,1+(n%2),1);}t.update();return t;}
// Comparison scope is one foreground stretch; these are visual surfaces only.
export function planRealismGround(world, plan) {
 if(world.realismAssets!==true)return [];
 const X=9*C,N=3*C;
 // Put the finish on top of the existing showcase top surfaces, below
 // its painted stripes, tactile dots, high grout seams and curb edges.
 const concrete=[-1,1].map(side=>{
  const center=X+side*(H+8);
  return {kind:"comparison-sidewalk",x1:center-7.95,x2:center+7.95,
   y1:N+H+.4,y2:N+C-H-.4,color:"#ffffff",height:.0915,realism:"concrete_pavement"};
 });
 // One uninterrupted carriageway per reference block. The centre stripe
 // is already a raised painted mesh; cutting gaps generated visual lanes.
 const asphalt={kind:"comparison-road",x1:X-H+.75,x2:X+H-.75,y1:N+.5,y2:N+C-.5,
   color:"#ffffff",height:.014,realism:"worn_asphalt"};
 return [...concrete,asphalt];
}
// Reuse the canonical pavement patches, never add physical geometry.
export function surfaceMaterialKind(kind){
 if(["road","golden-asphalt-patch","comparison-road"].includes(kind))return "worn_asphalt";
 if(["walk","golden-slab","golden-passage","golden-lookout","golden-ramp","comparison-sidewalk","curb"].includes(kind))return "concrete_pavement";
 return null;
}
export function planGraphicsGround(world,plan,enabled=true){
 const real=planRealismGround(world,plan);
 if(!enabled||world.realismAssets!==true)return {patches:plan.patches,overlays:[]};
 const second=real.map(a=>({...a,y1:a.y1+C,y2:a.y2+C}));
 // Both Ocean Drive showcase blocks use the same maps, including promenade.
 const promenade=[3,4].map(row=>({kind:"comparison-sidewalk",x1:9*C+74-.58/S,x2:9*C+74+.58/S,y1:row*C+H+.4,y2:(row+1)*C-H-.4,color:"#ffffff",height:.075,realism:"concrete_pavement"}));
 return {patches:plan.patches.map(a=>{const realism=surfaceMaterialKind(a.kind);return realism?{...a,realism}:a;}),overlays:[...real,...second,...promenade]};
}
export function wetSurfaceProfile(kind,wet){
 const r=Math.max(0,Math.min(1,Number(wet)||0)),asphalt=kind==="worn_asphalt";
 return {roughness:asphalt?.92-.48*r:.92-.24*r,tint:1-(asphalt?.30:.13)*r,specular:asphalt?.30+.40*r:.30+.20*r};
}
function makeComparisonGroundMaterial(B,scene,kind,materials,textures){
 const m=new B.PBRMaterial("realism-ground-"+kind,scene);materials.push(m);
 const map=(suffix,linear,slot)=>{
  let t,failed=false;
  const onError=()=>{failed=true;if(m[slot]===t)m[slot]=null;if(slot==="albedoTexture")m.albedoColor=B.Color3.FromHexString(kind==="concrete_pavement"?"#c0b6a6":"#62676a");};
  t=new B.Texture(new URL("../../../assets/realism/ground/"+kind+"-"+suffix+".jpg",import.meta.url).href,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,onError);
  textures.push(t);t.gammaSpace=!linear;t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;return failed?null:t;
 };
 m.albedoTexture=map("albedo",false,"albedoTexture");
 m.bumpTexture=map("normal",true,"bumpTexture");if(m.bumpTexture)m.bumpTexture.level=kind==="concrete_pavement"?.56:.48;
 m.metallicTexture=map("roughness",true,"metallicTexture");
 m.useRoughnessFromMetallicTextureAlpha=false;
 m.useRoughnessFromMetallicTextureGreen=true;
 m.useMetallnessFromMetallicTextureBlue=false;
 m.metallic=0;m.roughness=.91;m.backFaceCulling=false;
 m.albedoColor=B.Color3.FromHexString(m.albedoTexture?(kind==="concrete_pavement"?"#f0e3d6":"#e8e7e5"):(kind==="concrete_pavement"?"#c0b6a6":"#62676a"));
 m.specularIntensity=.32;
 return m;
}
export function createStreets(B,scene,world,{enhanced=true}={}){
 const plan=planStreets(world),groups=new Map(),meshes=[],materials=[],tex=[];
 let lampMaterial,updateAmbient;const loose=[];
 const group=(x,y,kind)=>{const key=Math.floor(x/(2*C))+","+Math.floor(y/(2*C))+":"+kind;if(!groups.has(key))groups.set(key,{kind,p:[],n:[],c:[],uv:[],i:[]});return groups.get(key);};
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
 function face(g,p,n,color){const i=g.p.length/3;for(const a of p){g.p.push(...a);g.n.push(...n);g.c.push(...rgb(color),1);const uv=g.realism?(g.kind==="concrete_pavement"?.43:.28):.85;g.uv.push(a[0]*uv,a[2]*uv);}g.i.push(i,i+1,i+2,i,i+2,i+3);}
 function tile(a){const g=group((a.x1+a.x2)/2,(a.y1+a.y2)/2,a.realism??(["road","walk","golden-slab","golden-asphalt-patch","golden-passage","golden-lookout"].includes(a.kind)?"surface":"detail")),x=a.x1*S,z=a.y1*S,X=a.x2*S,Z=a.y2*S,y=a.height;
  if(a.realism)g.realism=true;
  const left=a.slope===1?.025:y,right=a.slope===-1?.025:y;
  face(g,[[x,left,Z],[X,right,Z],[X,right,z],[x,left,z]],[0,1,0],a.color);
  if(a.raised){face(g,[[x,0,z],[x,0,Z],[x,y,Z],[x,y,z]],[-1,0,0],a.color);face(g,[[X,0,Z],[X,0,z],[X,y,z],[X,y,Z]],[1,0,0],a.color);face(g,[[x,0,Z],[X,0,Z],[X,y,Z],[x,y,Z]],[0,0,1],a.color);face(g,[[X,0,z],[x,0,z],[x,y,z],[X,y,z]],[0,0,-1],a.color);}
 }
 // Accent the existing curved/circular connectors using their canonical
 // centerlines only; retain the atlas road surface, use dashed paint ribbons.
 for(const road of plan.customRoads)for(let i=0;i<road.points.length-1;i++){const a=road.points[i],b=road.points[i+1],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<1)continue;for(let t=2;t<d-2;t+=22){const l=Math.min(10,d-t),x=a.x+dx*t/d,y=a.y+dy*t/d;if(!canTraverse(x,y,{radius:2}))continue;const g=group(x,y,"detail"),nx=-dy/d*.7,nz=dx/d*.7,ex=x+dx*l/d,ez=y+dy*l/d;face(g,[[ (x+nx)*S,.022,(y+nz)*S],[(ex+nx)*S,.022,(ez+nz)*S],[(ex-nx)*S,.022,(ez-nz)*S],[(x-nx)*S,.022,(y-nz)*S]],[0,1,0],"#E5C782");}}
 try{
 const usePBR=enhanced&&!!B.PBRMaterial&&!!B.Texture&&world.realismAssets===true;
 const graphics=planGraphicsGround(world,plan,usePBR);
 for(const a of graphics.patches)tile(a);
 for(const a of graphics.overlays)tile(a);
 const realistic=new Map();
 for(const kind of new Set([...graphics.patches,...graphics.overlays].map(a=>a.realism).filter(Boolean))){
  try{realistic.set(kind,makeComparisonGroundMaterial(B,scene,kind,materials,tex));}
  catch(e){const m=new B.StandardMaterial("realism-ground-fallback-"+kind,scene);m.diffuseColor=B.Color3.FromHexString(kind==="concrete_pavement"?"#c0b6a6":"#62676a");materials.push(m);realistic.set(kind,m);}
 }
 const texture=grain(B,scene);tex.push(texture);
 const surface=new B.StandardMaterial("street-surface",scene),detail=new B.StandardMaterial("street-detail",scene);materials.push(surface,detail);
 for(const m of [surface,detail]){m.diffuseColor=new B.Color3(1,1,1);m.specularColor=new B.Color3(.04,.04,.04);m.backFaceCulling=false;}surface.diffuseTexture=texture;
 for(const [key,g] of groups){const m=new B.Mesh("street-"+key,scene);meshes.push(m);const vd=new B.VertexData();vd.positions=g.p;vd.normals=g.n;vd.colors=g.c;vd.uvs=g.uv;vd.indices=g.i;vd.applyToMesh(m,false);m.material=realistic.get(g.kind)??(g.kind==="surface"?surface:detail);m.useVertexColors=!g.realism;m.hasVertexAlpha=false;m.isPickable=false;m.receiveShadows=true;m.freezeWorldMatrix();}
 // Furniture is batched by material/cell; nearby lamp points drive the light pool.
 const metal=new B.StandardMaterial("street-metal",scene);metal.diffuseColor=B.Color3.FromHexString("#53676D");materials.push(metal);
 lampMaterial=new B.StandardMaterial("street-lamp-glass",scene);lampMaterial.diffuseColor=B.Color3.FromHexString("#E9D4AD");materials.push(lampMaterial);
 const pieces=new Map();
 function part(p,mesh,mat,x,y,z){loose.push(mesh);mesh.position.set(x,y,z);mesh.material=mat;mesh.isPickable=false;const key=Math.floor(p.x/(2*C))+","+Math.floor(p.y/(2*C))+mat.name;if(!pieces.has(key))pieces.set(key,[]);pieces.get(key).push(mesh);}
 for(const p of plan.props){const x=p.x*S,z=p.y*S;if(p.kind==="lamp"||p.kind==="golden-lane-lamp"||p.kind==="golden-lookout-lamp"){part(p,B.MeshBuilder.CreateCylinder("lamp-pole",{height:3.8,diameterTop:.075,diameterBottom:.14,tessellation:8},scene),metal,x,1.9,z);part(p,B.MeshBuilder.CreateBox("lamp-arm",{width:.52,height:.10,depth:.12},scene),metal,x+.18,3.74,z);part(p,B.MeshBuilder.CreateBox("lamp-lens",{width:.27,height:.075,depth:.18},scene),lampMaterial,x+.39,3.66,z);}
 else if(p.kind==="golden-rail-post"){part(p,B.MeshBuilder.CreateBox("overlook-post",{width:.095,height:1.03,depth:.095},scene),metal,x,.52,z);}
 else if(p.kind==="golden-rail-run"){for(const h of [.44,1.0])part(p,B.MeshBuilder.CreateBox("overlook-rail",{width:.075,height:.075,depth:3.07},scene),metal,x,h,z);}
 else if(p.kind==="golden-passage-cart"){
  part(p,B.MeshBuilder.CreateBox("delivery-cart-bed",{width:.52,height:.08,depth:.46},scene),metal,x,.24,z);
  part(p,B.MeshBuilder.CreateBox("delivery-cart-box",{width:.43,height:.28,depth:.38},scene),metal,x,.42,z);
  for(const off of [-.19,.19])part(p,B.MeshBuilder.CreateBox("delivery-cart-handle",{width:.035,height:.64,depth:.045},scene),metal,x+off,.5,z+.21);
 }
 else{const h=p.kind==="bin"?.65:.55;part(p,B.MeshBuilder.CreateCylinder(p.kind,{height:h,diameterTop:p.kind==="bin"?.30:.12,diameterBottom:p.kind==="bin"?.34:.15,tessellation:10},scene),metal,x,h/2,z);}}
 for(const list of pieces.values()){const mesh=list.length>1?B.Mesh.MergeMeshes(list,true,true):list[0];if(mesh){mesh.isPickable=false;mesh.freezeWorldMatrix();meshes.push(mesh);}else for(const m of list){m.freezeWorldMatrix();meshes.push(m);}}
 const colliders=plan.props.map(p=>{const dims=p.kind==="golden-rail-run"?[.075,3.07]:p.kind==="golden-passage-cart"?[.52,.50]:p.kind==="golden-rail-post"?[.095,.095]:p.kind==="bin"?[.34,.34]:[.15,.15];return environmentBox(p.x,p.y,dims[0]/S,dims[1]/S,p.kind);});
 setEnvironmentColliders(world,"street-furniture",colliders);
 updateAmbient=addDistrictLife(B,scene,world,materials);
 let lastWet=-1;
 function updateMaterials(wet){if(Math.abs(wet-lastWet)<.025)return;lastWet=wet;
  for(const [kind,m] of realistic){if(!("roughness" in m))continue;const p=wetSurfaceProfile(kind,wet);m.roughness=p.roughness;m.specularIntensity=p.specular;const c=B.Color3.FromHexString(m.albedoTexture?(kind==="concrete_pavement"?"#f0e3d6":"#e8e7e5"):(kind==="concrete_pavement"?"#c0b6a6":"#62676a"));m.albedoColor=c.scale?.(p.tint)||c;}
 }
 return {plan,meshes,updateAmbient,updateMaterials,surfaceMaterial:surface,lampMaterial,lamps:plan.props.filter(p=>["lamp","golden-lane-lamp","golden-lookout-lamp"].includes(p.kind)).map(p=>({x:p.x*S+.39,y:3.66,z:p.y*S})),dispose(){setEnvironmentColliders(world,"street-furniture",[]);updateAmbient?.dispose?.();for(const m of meshes)m.dispose();for(const m of materials)m.dispose();for(const t of tex)t.dispose();}};
 }catch(e){setEnvironmentColliders(world,"street-furniture",[]);for(const m of new Set([...meshes,...loose]))if(!m.isDisposed?.())m.dispose();for(const m of materials)m.dispose();for(const t of tex)t.dispose();throw e;}
}
