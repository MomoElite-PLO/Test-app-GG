import test from "node:test";import assert from "node:assert/strict";
import {generateWorld} from "../js/map/map.js";
import {createCityArt} from "../js/render3d/environment/cityArt.js";
test("city atlas and batched renderer build and dispose using simulated Babylon API",()=>{
 const context={fillRect(){},strokeRect(){},fillText(){},measureText(s){return {width:s.length*12};}};
 class Texture{getContext(){return context;}update(){this.updated=true;}dispose(){this.disposed=true;}}
 class Material{dispose(){this.disposed=true;}}
 class Mesh{constructor(name){this.name=name;}freezeWorldMatrix(){this.frozen=true;}dispose(){this.disposed=true;}}
 class VertexData{applyToMesh(m){m.data=this;}}
 const B={DynamicTexture:Texture,StandardMaterial:Material,Mesh,VertexData,Color3:class{constructor(...a){this.values=a;}}},s={world:{}};generateWorld(s);
 const art=createCityArt(B,{},s.world);assert.ok(art.meshes.length>20&&art.meshes.every(m=>m.frozen&&m.data.positions.length));assert.equal(art.plan.shops.length,12);const atlas=art.meshes.find(m=>m.material.diffuseTexture).material.diffuseTexture;assert.ok(atlas.updated);art.dispose();assert.ok(atlas.disposed&&art.meshes.every(m=>m.disposed&&m.material.disposed));
});
