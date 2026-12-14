import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {planRealismGround} from "../js/render3d/environment/streets.js";
import {generateWorld} from "../js/map/map.js";
import {planStreets} from "../js/render3d/environment/streets.js";
test("PBR comparison is opt-in and only on existing sidewalk geometry and one bounded continuous road finish",()=>{
 const state={world:{}};generateWorld(state);
 const world=state.world,plan=planStreets(world);
 assert.deepEqual(planRealismGround(world,plan),[]);
 world.realismAssets=true;
 const real=planRealismGround(world,plan);
 const concrete=real.filter(a=>a.realism==="concrete_pavement");
 const asphalt=real.filter(a=>a.realism==="worn_asphalt");
 assert.equal(concrete.length,2);assert.equal(asphalt.length,1);
 for(const a of concrete){
  assert(a.y1>1248&&a.y2<1664);
  assert(a.height>.09&&a.height<.097);
  assert(a.x1>3744||a.x2<3744);
 }
 const road=asphalt[0];
 assert(road.x1<3744&&road.x2>3744);
 assert(road.y1>=1248&&road.y2<=1664);
 assert(road.height>.013&&road.height<.017);
 for(const name of ["concrete_pavement","worn_asphalt"])
  for(const map of ["albedo","normal","roughness"]) {
   const file=readFileSync(new URL("../assets/realism/ground/"+name+"-"+map+".jpg",import.meta.url));
   assert.equal(file.readUInt16BE(0),0xffd8);assert(file.length<175000);
  }
});
