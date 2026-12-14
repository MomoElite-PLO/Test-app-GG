import test from "node:test";
import assert from "node:assert/strict";
import {planGraphicsGround,planRealismGround,surfaceMaterialKind,wetSurfaceProfile} from "../js/render3d/environment/streets.js";
import {cityMaterialProfile} from "../js/render3d/environment/cityArt.js";
test("scanned materials apply to existing pavement but not paint or rails",()=>{
 const plan={patches:[{kind:"road",x1:1,x2:5,y1:1,y2:4,height:.013},{kind:"walk",x1:5,x2:7,y1:1,y2:4,height:.073},{kind:"paint",height:.019},{kind:"detail",height:.08}]};
 const p=planGraphicsGround({realismAssets:true},plan);
 assert.equal(p.patches[0].realism,"worn_asphalt");assert.equal(p.patches[1].realism,"concrete_pavement");assert.equal(p.patches[2].realism,undefined);assert.equal(p.patches[3].realism,undefined);
 assert.equal(p.patches[0].height,.013);assert.equal(plan.patches[0].realism,undefined);
 assert.equal(surfaceMaterialKind("golden-rail-run"),null);
});
test("showcase expansion includes two blocks and promenade with original pilot unchanged",()=>{
 const w={realismAssets:true},plan={patches:[]};const old=planRealismGround(w,plan),next=planGraphicsGround(w,plan).overlays;
 assert.equal(old.length,3);assert.equal(next.length,8);
 assert.equal(next.filter(a=>a.realism==="worn_asphalt").length,2);assert.ok(next.every(a=>a.y1>=1248&&a.y2<=2080));
});
test("disabled mode adds no material patches or overlays",()=>{
 const plan={patches:[{kind:"road"}]};assert.equal(planGraphicsGround({realismAssets:false},plan).patches,plan.patches);assert.equal(planGraphicsGround({realismAssets:true},plan,false).overlays.length,0);
});
test("rain darkens and lowers roughness without turning asphalt into metal",()=>{
 const dry=wetSurfaceProfile("worn_asphalt",0),wet=wetSurfaceProfile("worn_asphalt",1),concrete=wetSurfaceProfile("concrete_pavement",1);
 assert.ok(wet.roughness<dry.roughness&&wet.tint<dry.tint&&wet.specular>dry.specular);assert.ok(wet.roughness<concrete.roughness);assert.equal(wetSurfaceProfile("worn_asphalt",3).roughness,wet.roughness);
});
test("architectural PBR profiles distinguish glass, plaster, cloth and tile",()=>{
 const glass=cityMaterialProfile("glass"),wall=cityMaterialProfile("scanned-plaster"),cloth=cityMaterialProfile("cloth"),tile=cityMaterialProfile("tile");
 assert.ok(glass.roughness<tile.roughness&&tile.roughness<wall.roughness&&cloth.roughness>wall.roughness);assert.equal(wall.metallic,0);assert.equal(cityMaterialProfile("sign"),null);
});
