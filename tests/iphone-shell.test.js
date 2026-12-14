import test from "node:test";
import assert from "node:assert/strict";
import {captureCheckpoint,restoreCheckpoint} from "../js/ios/iphoneShell.js";

function state() {
  return {gameOver:false, player:{x:140,y:170,angle:0.4,radius:15,inVehicleId:null,wanted:0,wantedHeat:0,cash:1200},world:{buildings:[]},vehicles:[],camera:{}};
}
test("restores a validated safe point without mutating the profile",()=>{
  const s=state(), point=captureCheckpoint(s);
  assert.deepEqual(point,{v:1,x:140,y:170,angle:0.4});
  s.player.x=500;
  assert.equal(restoreCheckpoint(point,s),true);
  assert.equal(s.player.x,140);
  assert.equal(s.camera.y,170);
  assert.equal(s.player.cash,1200);
});
test("rejects driving, danger, malformed or occupied checkpoint",()=>{
  const s=state();
  s.player.inVehicleId=3;
  assert.equal(captureCheckpoint(s),null);
  s.player.inVehicleId=null; s.player.wantedHeat=1;
  assert.equal(captureCheckpoint(s),null);
  s.player.wantedHeat=0; s.vehicles=[{x:140,y:170}];
  assert.equal(captureCheckpoint(s),null);
  s.world.buildings=[{x:120,y:150,w:50,h:50}];
  assert.equal(restoreCheckpoint({v:1,x:140,y:170,angle:0},s),false);
  assert.equal(restoreCheckpoint({v:1,x:NaN,y:170,angle:0},s),false);
});
