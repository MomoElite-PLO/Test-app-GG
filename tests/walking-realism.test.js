import test from "node:test";
import assert from "node:assert/strict";
import {newMotion,updateMotion,crossedFootContact,recordFootContact,consumeFootContact} from "../js/render3d/characters/animation.js";
import {lockedShoulder} from "../js/render3d/coordinates.js";
import {walkingSurface,walkingAmbience} from "../js/audio/features.js";
test("footfall contacts alternate on the IK plant boundary and stop when seated",()=>{
 const m=newMotion(),feet=[];
 for(let i=0;i<400;i++){updateMotion(m,{dx:.07,dt:1/60});if(m.footContact)feet.push(m.footContact);}
 assert.ok(feet.length>5);assert.ok(feet.every((x,i)=>i===0||x!==feet[i-1]));
 updateMotion(m,{dx:.1,dt:1/60,seated:true});assert.equal(m.footContact,null);
 updateMotion(m,{dx:9,dt:1/60});assert.equal(m.footContact,null);
 assert.equal(crossedFootContact(6.28,.01),"left");
 const p={};recordFootContact(p,"right");assert.equal(consumeFootContact(p),"right");assert.equal(consumeFootContact(p),undefined);
});
test("shoulder clipping works in both directions without reversing sign",()=>{
 const p={x:100,y:100};
 assert.equal(lockedShoulder(p,0,2,1,[]),1);
 assert.equal(lockedShoulder(p,0,2,-1,[]),-1);
 assert.ok(Math.abs(lockedShoulder(p,0,2,-1,[{x:70,y:109,w:30,h:50}]))<1);
});
test("soundscape is localized and overlooks use distinct foot surfaces",()=>{
 const a={cafe:{x:3693,y:1365},passage:{x:3693,y:1291},overlook:{x:3809,y:1272}};
 assert.ok(walkingAmbience(a.cafe,a).cafe>walkingAmbience(a.overlook,a).cafe);
 assert.ok(walkingAmbience(a.overlook,a).ocean>walkingAmbience(a.cafe,a).ocean);
 assert.deepEqual(walkingAmbience({x:0,y:0},a),{ocean:0,cafe:0,passage:0});
 assert.equal(walkingSurface(a.overlook,a),"wood");
 assert.equal(walkingSurface({x:417,y:700},a),"asphalt");
});
