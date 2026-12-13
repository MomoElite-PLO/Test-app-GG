import test from "node:test";import assert from "node:assert/strict";
import {generateWorld} from "../js/map/map.js";
import {blockedRects,CROSSINGS} from "../js/map/terrain.js";
import {planStreets,createStreets,STREET_PALETTES} from "../js/render3d/environment/streets.js";
const makeWorld=()=>{const s={world:{}};generateWorld(s);return s.world;};
const overlaps=(a,b)=>a.x1<b.x2&&a.x2>b.x1&&a.y1<b.y2&&a.y2>b.y1;
test("citywide street surfaces are deterministic and leave world geometry intact",()=>{const w=makeWorld(),before=JSON.stringify(w),p=planStreets(w);assert.equal(JSON.stringify(w),before);assert.deepEqual(p,planStreets(w));assert.ok(p.patches.length>3000);assert.ok(p.props.length>60);assert.equal(Object.keys(STREET_PALETTES).length,5);assert.ok(p.customRoads.length>=6);});
test("road patches never overlap blocked water, bridge decks, buildings or Ocean Drive showcase",()=>{const w=makeWorld(),p=planStreets(w),water=[...blockedRects("vehicle"),...CROSSINGS],foot=blockedRects("foot"),walls=w.buildings.map(b=>({x1:b.x,y1:b.y,x2:b.x+b.w,y2:b.y+b.h}));for(const a of p.patches){assert.ok(a.x1>=0&&a.y1>=0&&a.x2<=4160&&a.y2<=4160);assert.ok(!walls.some(b=>overlaps(a,b)));assert.ok(!foot.some(b=>overlaps(a,b)));if(a.kind==="road"){assert.ok(!water.some(b=>overlaps(a,b)));const x=(a.x1+a.x2)/2,y=(a.y1+a.y2)/2;assert.ok(!(x>=3672&&x<=3834&&y>=1200&&y<=2128));}}});
test("street renderer creates indexed chunks, texture and reusable lamp positions",()=>{const objects=[],ctx={fillRect(){}};
 class V{constructor(...a){this.set(...a);}set(...a){this.values=a;}}
 class Resource{constructor(name){this.name=name;objects.push(this);}dispose(){this.disposed=true;}isDisposed(){return !!this.disposed;}}
 class Mesh extends Resource{constructor(n){super(n);this.position=new V();}freezeWorldMatrix(){this.frozen=true;}static MergeMeshes(list){for(const m of list)m.dispose();return new Mesh("merged");}}
 class Texture extends Resource{getContext(){return ctx;}update(){this.updated=true;}}
 class Material extends Resource{}class Data{applyToMesh(m){m.data=this;}}
 const B={DynamicTexture:Texture,StandardMaterial:Material,Color3:class extends V{static FromHexString(){return new V(1,1,1);}},Mesh,VertexData:Data,MeshBuilder:{CreateCylinder:n=>new Mesh(n),CreateBox:n=>new Mesh(n)}};
 const s=createStreets(B,{},makeWorld());assert.ok(s.meshes.length>20&&s.meshes.length<180);assert.ok(s.lamps.length>30);for(const m of s.meshes.filter(m=>m.data)){const d=m.data,n=d.positions.length/3;assert.ok(n<65536&&d.positions.every(Number.isFinite)&&d.indices.every(i=>i>=0&&i<n));assert.equal(d.normals.length,n*3);assert.equal(d.uvs.length,n*2);}s.dispose();assert.ok(objects.every(x=>x.disposed));});
