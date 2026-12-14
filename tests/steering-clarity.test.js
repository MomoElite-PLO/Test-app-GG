import test from "node:test";
import assert from "node:assert/strict";
import {drivingCommand,stepDriving} from "../js/vehicles/vehicles.js";
import {screenVector} from "../js/render3d/coordinates.js";
import {normalizeHud,defaultHud,loadHud,saveHud} from "../js/ui/hudLayout.js";
import {renderScale} from "../js/render3d/environment/premiumLighting.js";
test("3D chase right/left steering matches screen right for any heading",()=>{
 for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5,.7]){
  for(const raw of [-1,1]){
   const v={angle,speed:80,maxSpeed:400,accel:350,w:52,steerAngle:0};
   const c=drivingCommand({thirdPerson:true,mobileDriving:true,throttle:true,steer:raw},v);
   stepDriving(v,c,.05,1);const right=screenVector(1,0,angle);
   const dot=(Math.cos(v.angle)-Math.cos(angle))*right.x+(Math.sin(v.angle)-Math.sin(angle))*right.y;
   assert.ok(dot*raw>0);
  }
 }
});
test("inversion flips mobile and keyboard commands once, neutral remains zero",()=>{
 for(const inverted of [false,true]){
  const input={thirdPerson:true,touchSettings:{invertSteering:inverted}},v={angle:0},sign=inverted?1:-1;
  assert.equal(drivingCommand({...input,mobileDriving:true,steer:1},v).steer,sign);
  assert.equal(drivingCommand({...input,keys:new Set(["d"])},v).steer,sign);
  assert.equal(drivingCommand({...input,mobileDriving:true,steer:0},v).steer,0);
 }
 assert.equal(drivingCommand({mobileDriving:true,steer:1},{}).steer,1);
});
test("saved steering preference is opt-in, bounded and survives reload",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 assert.equal(defaultHud().invertSteering,false);assert.equal(normalizeHud({invertSteering:"true"}).invertSteering,false);
 saveHud(storage,{...defaultHud(),invertSteering:true,drivingSteerSensitivity:1.4,drivingLookSensitivity:99});
 const p=loadHud(storage);assert.equal(p.invertSteering,true);assert.equal(p.drivingSteerSensitivity,1.4);assert.equal(p.drivingLookSensitivity,2);
});
test("explicit Showcase sharper on Retina; auto and compatibility budgets preserved",()=>{
 assert.equal(renderScale(2,0,"high",1),1);assert.equal(renderScale(2,0,"high",3),1/1.5);
 assert.equal(renderScale(2,0,"auto",3),1);assert.equal(renderScale(2,0,"high",3,true),1);
 assert.equal(renderScale(0,0,"low",3),1.85);assert.equal(renderScale(1,0,"medium",3),1.35);
});
