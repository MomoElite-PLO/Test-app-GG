import test from "node:test";
import assert from "node:assert/strict";
import {summarizeFrames,moveToWalkAnchor} from "../js/core/walkReview.js";
test("walk review reports frame-time tail and excludes malformed samples",()=>{
 const r=summarizeFrames([16,18,17,16,70,Infinity,0,NaN]);
 assert.equal(r.frames,5);assert.equal(r.medianMs,17);assert.equal(r.p95Ms,70);
 assert.equal(r.hitchesOver50ms,1);assert.equal(summarizeFrames([]).medianFps,null);
});
test("opt-in review can position only a pedestrian at a real anchor",()=>{
 const state={player:{inVehicleId:1,x:1},camera:{},world:{walkingSpeed:{available:true,anchors:{cafe:{id:"cafe",x:10,y:30,yaw:1.4}}}}};
 assert.equal(moveToWalkAnchor(state,"cafe"),null);
 state.player.inVehicleId=null;
 assert.equal(moveToWalkAnchor(state,"missing"),null);
 assert.equal(moveToWalkAnchor(state,"cafe").id,"cafe");
 assert.equal(state.camera.y,30);assert.equal(state.player.angle,1.4);
});
