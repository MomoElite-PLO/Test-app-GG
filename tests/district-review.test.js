import {strict as assert} from "node:assert";
import test from "node:test";
import {createWalkReview, moveToWalkAnchor} from "../js/core/walkReview.js";

const camera={x:0,y:0,shake:1};
function makeState(){return {camera:{...camera},player:{inVehicleId:null},world:{walkingSpeed:{available:true,anchors:{cafe:{id:"cafe",x:22,y:60,yaw:1.2}}}}};}
const external={id:"boardwalk",x:17,y:81,yaw:0.5};

test("only opt-in review can place the player at a district landmark",()=>{
  const s=makeState();
  assert.equal(moveToWalkAnchor(s,"boardwalk"),null);
  assert.equal(moveToWalkAnchor(s,"boardwalk",[external]),external);
  assert.deepEqual([s.player.x,s.player.y,s.player.angle,s.camera.shake],[17,81,0.5,0]);
  s.player.inVehicleId=17;
  assert.equal(moveToWalkAnchor(s,"boardwalk",[external]),null);
});
test("district landmark review does not override existing route or accept invalid positions",()=>{
  const s=makeState();
  assert.equal(moveToWalkAnchor(s,"cafe",[{...external,id:"cafe"}]).x,22);
  assert.equal(moveToWalkAnchor(s,"constructor"),null);
  assert.equal(moveToWalkAnchor(s,"boardwalk",[{...external,y:Infinity}]),null);
});
test("review calls landmark camera and flyby hooks without touching normal input",()=>{
  const s=makeState(), calls=[];
  const input={keys:new Set(["w"]),mobileReset(){calls.push("reset");}};
  const view={districtAnchors:()=>[external],districtFlyby:()=>true,setReviewPose:(...p)=>calls.push(p)};
  const r=createWalkReview(s,input,view);
  assert.equal(r.api.flyby(),true);
  assert.equal(r.api.anchors().length,2);
  assert.equal(r.api.pose("boardwalk",-2),true);
  assert.equal(input.keys.size,0);
  assert.deepEqual(calls,["reset",[.5,.06]]);
});
