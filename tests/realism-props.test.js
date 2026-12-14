import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRealismProps,REALISM_PROPS,REALISM_PALM,replacesPilotPalm} from "../js/render3d/environment/realismProps.js";
test("pilot replacements affect exactly the selected palm when enabled",()=>{
 assert.equal(replacesPilotPalm(REALISM_PALM,{}),false);
 assert.equal(replacesPilotPalm(REALISM_PALM,{realismAssets:true}),true);
 assert.equal(replacesPilotPalm({x:REALISM_PALM.x+1,y:REALISM_PALM.y},{realismAssets:true}),false);
 const pilot=createRealismProps(null,null,{});
 pilot.update({x:3800,y:1300});assert.deepEqual(pilot.status().map(x=>x.state),["disabled","disabled","disabled","disabled"]);pilot.dispose();
});
test("publisher models are packed as local self-contained GLBs within budget",()=>{
 let total=0;
 for(const {id} of REALISM_PROPS){
  const b=readFileSync(new URL("../assets/realism/props/"+id+".glb",import.meta.url));
  assert.equal(b.toString("ascii",0,4),"glTF");assert.equal(b.readUInt32LE(8),b.length);total+=b.length;
  const j=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
  assert.ok(j.meshes.length>0);
  assert.ok([...(j.buffers||[]),...(j.images||[])].every(x=>!x.uri));
  assert.ok(!j.extensionsRequired?.some(x=>/draco|meshopt/i.test(x)));
 }
 assert.ok(total<900000);
});
