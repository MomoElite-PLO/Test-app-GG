import test from "node:test";
import assert from "node:assert/strict";
import {tryToggleVehicle} from "../js/vehicles/vehicles.js";
import {contextAction} from "../js/core/touchMath.js";
const car=(id,x,y)=>({id,x,y,angle:0,w:52,h:24,name:"Test "+id});
const state=(...vehicles)=>({world:{buildings:[],pads:[]},player:{x:100,y:100,radius:10,inVehicleId:null},vehicles,pickups:[],time:0});
test("context excludes a car across a wall, and actual boarding agrees",()=>{
 const blocked=car(1,129,100), usable=car(2,100,143);
 const s=state(blocked,usable);s.world.buildings.push({x:113,y:80,w:5,h:43});
 assert.equal(contextAction(s).target,usable);
 tryToggleVehicle(s);
 assert.equal(s.player.inVehicleId,usable.id);
});
test("exit tries the other door when the preferred side has a parked car",()=>{
 const active=car(1,200,200); const parked=car(2,200,234);const s=state(active,parked);
 s.player.inVehicleId=active.id;
 tryToggleVehicle(s);
 assert.equal(s.player.inVehicleId,null);
 assert.ok(s.player.y < active.y);
});
test("a completely blocked exit keeps the player in the car",()=>{
 const active=car(1,200,200);const s=state(active);
 s.player.inVehicleId=active.id;
 s.world.buildings.push({x:150,y:150,w:100,h:100});
 tryToggleVehicle(s);
 assert.equal(s.player.inVehicleId,active.id);
});
