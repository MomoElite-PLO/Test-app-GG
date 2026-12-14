import test from "node:test";
import assert from "node:assert/strict";
import {architecturePlan,buildCityGeometry,cityMaterialProfile,createCityArt} from "../js/render3d/environment/cityArt.js";
import {generateWorld} from "../js/map/map.js";
import {buildingHeight,WORLD_SCALE as S} from "../js/render3d/coordinates.js";
const districts=["ocean_beach","downtown","little_havana","docks","suburbs"];
const building=(districtId,index=0)=>({x:500+index*416,y:500,w:80,h:80,districtId});
const world=buildings=>({buildings,terrainEnabled:true,pads:[],palms:[],barrels:[]});
test("fifteen deterministic architectural families and district roof profiles",()=>{
 const families=new Set();
 for(const district of districts){const group=new Set();for(let i=0;i<120;i++){const b=building(district),a=architecturePlan(b,i);group.add(a.family);families.add(a.family);assert.equal(a.h,buildingHeight(b,i));assert.ok(a.wallTop>0&&a.wallTop<a.h&&a.baseH<=a.wallTop);}
 assert.equal(group.size,3);}
 assert.equal(families.size,15);
});
test("roof choices preserve canonical height and use flat roofs on small commercial homes",()=>{
 const b=building("suburbs");const roofs=new Set(Array.from({length:30},(_,i)=>architecturePlan(b,i).roof));assert.ok(roofs.has("hip")&&roofs.has("gable")&&roofs.has("flat"));
 for(let i=0;i<30;i++)assert.equal(architecturePlan(b,i,{commercial:true}).roof,"flat");
});
test("new geometry remains inside original building bounds and maximum height",()=>{
 for(const district of districts){
  for(let i=0;i<4;i++){
   const b=building(district),buildings=[...Array.from({length:i},(_,j)=>({x:1500+j*120,y:1500,w:48,h:48,districtId:"suburbs"})),b],w=world(buildings);
   const geo=buildCityGeometry(w,{isolatedBuildings:[i]});
   const parts=geo.chunks.filter(c=>c.buildingOwner===i);assert.ok(parts.length>0);
   for(const p of parts)for(let k=0;k<p.positions.length;k+=3){
    const [x,y,z]=p.positions.slice(k,k+3);assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z));
    assert.ok(x>=b.x*S-1e-6&&x<=(b.x+b.w)*S+1e-6&&z>=b.y*S-1e-6&&z<=(b.y+b.h)*S+1e-6,"footprint "+district);
    assert.ok(y>=-1e-6&&y<=buildingHeight(b,i)+1e-6,"height "+district+" "+y);
   }
  }
 }
});
test("architecture changes do not mutate source map or alter published prop collisions",()=>{
 const w=world(districts.map((d,i)=>building(d,i))),before=JSON.stringify(w);
 const old=buildCityGeometry(w,{architecture:false}),next=buildCityGeometry(w);
 assert.equal(JSON.stringify(w),before);assert.deepEqual(next.colliders,old.colliders);assert.deepEqual(next.groundPatches,old.groundPatches);assert.equal(next.plan.shops.length,old.plan.shops.length);assert.equal(next.architectureBuildings.length,5);
});
test("batch topology, normals and UVs are finite and index-safe",()=>{
 const w=world(districts.map((d,i)=>building(d,i)));const g=buildCityGeometry(w);
 for(const c of g.chunks){const n=c.positions.length/3;assert.equal(c.normals.length,3*n);assert.equal(c.colors.length,4*n);assert.equal(c.uvs.length,2*n);assert.ok(c.indices.every(i=>i>=0&&i<n));assert.ok([...c.positions,...c.normals,...c.colors,...c.uvs].every(Number.isFinite));}
});
test("enhanced mode adds roof/metal finishes and compatibility mode keeps legacy building geometry",()=>{
 const w=world([building("suburbs"),building("downtown",1)]),g=buildCityGeometry(w),legacy=buildCityGeometry(w,{enhanced:false});
 assert.equal(legacy.architectureBuildings.length,0);assert.equal(g.architectureBuildings.length,2);assert.ok(g.chunks.some(c=>c.kind==="roof"));assert.ok(cityMaterialProfile("metal").metallic>0);assert.equal(cityMaterialProfile("roof").metallic,0);
});
test("architecture batching remains bounded compared to original for synthetic districts",()=>{
 const w=world(districts.flatMap((d,j)=>Array.from({length:6},(_,i)=>({x:500+i*416,y:500+j*416,w:80,h:80,districtId:d}))));
 const old=buildCityGeometry(w,{architecture:false}),next=buildCityGeometry(w);
 const triangles=g=>g.chunks.reduce((n,c)=>n+c.indices.length/3,0);
 assert.ok(triangles(next)<triangles(old)*2.2);assert.ok(next.chunks.length<old.chunks.length*3.2);
});

test("seeded city preserves all shop assignments and geometry contracts",()=>{
 const state={world:{}};generateWorld(state);const w=state.world;w.realismAssets=true;
 const snapshot=JSON.stringify(w),legacy=buildCityGeometry(w,{architecture:false}),g=buildCityGeometry(w,{isolatedBuildings:[36,37,48]});
 assert.equal(JSON.stringify(w),snapshot);assert.deepEqual(g.colliders,legacy.colliders);assert.deepEqual(g.groundPatches,legacy.groundPatches);
 assert.equal(g.plan.shops.length,12);assert.equal(g.plan.shops.length,legacy.plan.shops.length);
 assert.ok(g.architectureBuildings.length>=w.buildings.length-2);
 assert.equal(new Set(g.architectureBuildings.map(a=>a.family)).size,15);
 for(const i of [36,37,48])assert.ok(g.chunks.some(c=>c.buildingOwner===i));
 const tris=x=>x.chunks.reduce((n,c)=>n+c.indices.length/3,0);assert.ok(tris(g)<tris(legacy)*1.8);
});
test("seeded noncommercial structures preserve envelope, including roofs and recessed facade detail",()=>{
 const state={world:{}};generateWorld(state);const w=state.world;w.realismAssets=true;
 const all=w.buildings.map((b,i)=>i),g=buildCityGeometry(w,{isolatedBuildings:all});
 const selected=new Set(g.architectureBuildings.map(a=>a.index));
 for(const c of g.chunks){const i=c.buildingOwner;if(i===null||!selected.has(i)||g.plan.byBuilding.has(i))continue;
  const b=w.buildings[i],max=buildingHeight(b,i);
  for(let j=0;j<c.positions.length;j+=3){
   const [x,y,z]=c.positions.slice(j,j+3);
   assert.ok(x>=b.x*S-1e-6&&x<=(b.x+b.w)*S+1e-6&&z>=b.y*S-1e-6&&z<=(b.y+b.h)*S+1e-6,"footprint "+i);
   assert.ok(y>=-1e-6&&y<=max+1e-6,"height "+i+" "+y);
  }
 }
});

test("new roof texture, materials and architecture mesh resources dispose cleanly",()=>{
 const resources=[],ctx={fillRect(){},strokeRect(){},fillText(){},measureText(s){return {width:s.length*12};}};
 class Resource{constructor(name){this.name=name;resources.push(this);}dispose(){this.disposed=true;}}
 class Texture extends Resource{getContext(){return ctx;}update(){this.updated=true;}}
 class Mesh extends Resource{freezeWorldMatrix(){}setEnabled(v){this.enabled=v;}}
 class Material extends Resource{}
 class VertexData{applyToMesh(m){m.data=this;}}
 class Color{constructor(...v){this.v=v;}}
 const B={DynamicTexture:Texture,StandardMaterial:Material,Mesh,VertexData,Color3:Color},w=world([building("suburbs"),building("downtown",1)]);
 const art=createCityArt(B,{},w,{isolatedBuildings:[0]});const report=art.architectureReport();
 assert.equal(report.buildings,2);assert.ok(report.triangles>0&&report.families.length===2);
 const roof=resources.find(r=>r.name==="vice-original-roof-grain");assert.ok(roof?.updated);
 art.showBaseBuilding(0,false);assert.ok(art.meshes.some(m=>m.enabled===false));art.showBaseBuilding(0,true);
 art.updateMaterials(.5,1);art.dispose();assert.ok(resources.every(x=>x.disposed));
});
