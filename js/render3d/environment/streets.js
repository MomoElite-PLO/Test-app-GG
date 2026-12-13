import {CELL_SIZE as C,ROAD_WIDTH as R,WORLD_SIZE as W,GRID_COLS,GRID_ROWS} from "../../core/config.js";
import {getDistrictForCell} from "../../map/districts.js";
import {blockedRects,canTraverse,PROPOSED_CLEAR_CELLS,CROSSINGS} from "../../map/terrain.js";
import {ROAD_SITES,roadCenterlines} from "../../map/roads-v3.js";
import {OPEN_SITES,LUXURY_SITES} from "../../map/layout.js";
import {WORLD_SCALE as S} from "../coordinates.js";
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
 return {patches,props,customRoads:roadCenterlines()};
}
// Original high-frequency asphalt/paving texture; no image asset dependencies.
function grain(B,scene){const t=new B.DynamicTexture("street-grain",{width:128,height:128},scene,true),ctx=t.getContext();ctx.fillStyle="#FFFFFF";ctx.fillRect(0,0,128,128);for(let i=0;i<1700;i++){const n=hash(i*53+7),v=220+n%36;ctx.fillStyle="rgb("+v+","+v+","+v+")";ctx.fillRect(n%128,(n>>>8)%128,1+(n%2),1);}t.update();return t;}
export function createStreets(B,scene,world){
 const plan=planStreets(world),groups=new Map(),meshes=[],materials=[],tex=[];
 let lampMaterial;const loose=[];
 const group=(x,y,kind)=>{const key=Math.floor(x/(2*C))+","+Math.floor(y/(2*C))+":"+kind;if(!groups.has(key))groups.set(key,{kind,p:[],n:[],c:[],uv:[],i:[]});return groups.get(key);};
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
 function face(g,p,n,color){const i=g.p.length/3;for(const a of p){g.p.push(...a);g.n.push(...n);g.c.push(...rgb(color),1);g.uv.push(a[0]*.85,a[2]*.85);}g.i.push(i,i+1,i+2,i,i+2,i+3);}
 function tile(a){const g=group((a.x1+a.x2)/2,(a.y1+a.y2)/2,a.kind==="road"||a.kind==="walk"?"surface":"detail"),x=a.x1*S,z=a.y1*S,X=a.x2*S,Z=a.y2*S,y=a.height;
  face(g,[[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]],[0,1,0],a.color);
  if(a.raised){face(g,[[x,0,z],[x,0,Z],[x,y,Z],[x,y,z]],[-1,0,0],a.color);face(g,[[X,0,Z],[X,0,z],[X,y,z],[X,y,Z]],[1,0,0],a.color);face(g,[[x,0,Z],[X,0,Z],[X,y,Z],[x,y,Z]],[0,0,1],a.color);face(g,[[X,0,z],[x,0,z],[x,y,z],[X,y,z]],[0,0,-1],a.color);}
 }
 // Accent the existing curved/circular connectors using their canonical
 // centerlines only; retain the atlas road surface, use dashed paint ribbons.
 for(const road of plan.customRoads)for(let i=0;i<road.points.length-1;i++){const a=road.points[i],b=road.points[i+1],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<1)continue;for(let t=2;t<d-2;t+=22){const l=Math.min(10,d-t),x=a.x+dx*t/d,y=a.y+dy*t/d;if(!canTraverse(x,y,{radius:2}))continue;const g=group(x,y,"detail"),nx=-dy/d*.7,nz=dx/d*.7,ex=x+dx*l/d,ez=y+dy*l/d;face(g,[[ (x+nx)*S,.022,(y+nz)*S],[(ex+nx)*S,.022,(ez+nz)*S],[(ex-nx)*S,.022,(ez-nz)*S],[(x-nx)*S,.022,(y-nz)*S]],[0,1,0],"#E5C782");}}
 try{
 for(const a of plan.patches)tile(a);
 const texture=grain(B,scene);tex.push(texture);
 const surface=new B.StandardMaterial("street-surface",scene),detail=new B.StandardMaterial("street-detail",scene);materials.push(surface,detail);
 for(const m of [surface,detail]){m.diffuseColor=new B.Color3(1,1,1);m.specularColor=new B.Color3(.04,.04,.04);m.backFaceCulling=false;}surface.diffuseTexture=texture;
 for(const [key,g] of groups){const m=new B.Mesh("street-"+key,scene);meshes.push(m);const vd=new B.VertexData();vd.positions=g.p;vd.normals=g.n;vd.colors=g.c;vd.uvs=g.uv;vd.indices=g.i;vd.applyToMesh(m,false);m.material=g.kind==="surface"?surface:detail;m.useVertexColors=true;m.hasVertexAlpha=false;m.isPickable=false;m.receiveShadows=true;m.freezeWorldMatrix();}
 // Furniture is batched by material/cell; nearby lamp points drive the light pool.
 const metal=new B.StandardMaterial("street-metal",scene);metal.diffuseColor=B.Color3.FromHexString("#53676D");materials.push(metal);
 lampMaterial=new B.StandardMaterial("street-lamp-glass",scene);lampMaterial.diffuseColor=B.Color3.FromHexString("#E9D4AD");materials.push(lampMaterial);
 const pieces=new Map();
 function part(p,mesh,mat,x,y,z){loose.push(mesh);mesh.position.set(x,y,z);mesh.material=mat;mesh.isPickable=false;const key=Math.floor(p.x/(2*C))+","+Math.floor(p.y/(2*C))+mat.name;if(!pieces.has(key))pieces.set(key,[]);pieces.get(key).push(mesh);}
 for(const p of plan.props){const x=p.x*S,z=p.y*S;if(p.kind==="lamp"){part(p,B.MeshBuilder.CreateCylinder("lamp-pole",{height:3.8,diameterTop:.075,diameterBottom:.14,tessellation:8},scene),metal,x,1.9,z);part(p,B.MeshBuilder.CreateBox("lamp-arm",{width:.52,height:.10,depth:.12},scene),metal,x+.18,3.74,z);part(p,B.MeshBuilder.CreateBox("lamp-lens",{width:.27,height:.075,depth:.18},scene),lampMaterial,x+.39,3.66,z);}
 else{const h=p.kind==="bin"?.65:.55;part(p,B.MeshBuilder.CreateCylinder(p.kind,{height:h,diameterTop:p.kind==="bin"?.30:.12,diameterBottom:p.kind==="bin"?.34:.15,tessellation:10},scene),metal,x,h/2,z);}}
 for(const list of pieces.values()){const mesh=list.length>1?B.Mesh.MergeMeshes(list,true,true):list[0];if(mesh){mesh.isPickable=false;mesh.freezeWorldMatrix();meshes.push(mesh);}else for(const m of list){m.freezeWorldMatrix();meshes.push(m);}}
 return {plan,meshes,surfaceMaterial:surface,lampMaterial,lamps:plan.props.filter(p=>p.kind==="lamp").map(p=>({x:p.x*S+.39,y:3.66,z:p.y*S})),dispose(){for(const m of meshes)m.dispose();for(const m of materials)m.dispose();for(const t of tex)t.dispose();}};
 }catch(e){for(const m of new Set([...meshes,...loose]))if(!m.isDisposed?.())m.dispose();for(const m of materials)m.dispose();for(const t of tex)t.dispose();throw e;}
}
