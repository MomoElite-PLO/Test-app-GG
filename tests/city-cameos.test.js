import test from "node:test";
import assert from "node:assert/strict";
import {readdirSync,readFileSync} from "node:fs";
import {CITY_CAMEOS,createCityCameos,chooseCameoSite} from "../js/render3d/environment/cityCameos.js";
import {createInitialState} from "../js/core/state.js";
import {generateWorld} from "../js/map/map.js";
test("city cameos use resolvable walkable positions in the unchanged world",()=>{
 const s=createInitialState();generateWorld(s);
 const sites=CITY_CAMEOS.map(asset=>chooseCameoSite(s.world,asset));
 assert.equal(sites.filter(Boolean).length,7);
 for(const row of sites)assert.ok(Number.isFinite(row.review.yaw));
});
test("combined realism A/B off does not create or load city cameos",()=>{
 const decor=createCityCameos(null,null,{realismAssets:true,districtAssets:false});
 decor.update(.016,{x:3800,y:1200});
 assert.equal(decor.reviewFlyby(),false);
 assert.equal(decor.reviewAnchors().length,0);
 assert.equal(decor.status().filter(s=>s.state==="disabled").length,8);
});
test("cameos are local self-contained GLBs and branded Porsche file is absent",()=>{
 const dir=new URL("../assets/realism/cameos/",import.meta.url);
 const files=readdirSync(dir).filter(s=>s.endsWith(".glb"));
 assert.equal(files.length,8);assert.ok(!files.some(s=>s.includes("porsche")));
 let total=0;
 for(const name of files){
  const b=readFileSync(new URL(name,dir));total+=b.length;
  assert.equal(b.toString("ascii",0,4),"glTF");assert.equal(b.readUInt32LE(8),b.length);
  const j=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
  assert.ok([...(j.buffers||[]),...(j.images||[])].every(i=>!i.uri));
  assert.ok(!j.extensionsRequired?.some(s=>/draco|meshopt/i.test(s)));
 }
 assert.ok(total<3_600_000);
});
