import test from "node:test";
import assert from "node:assert/strict";
import {environmentBox,setEnvironmentColliders,clearEnvironmentColliders,environmentColliders,isEnvironmentClear,isEnvironmentSegmentClear,isMovementClear,resolveFootTerrain,groundedMeshColliders,canActivateEnvironment,findVehicleExit,pointInAnyBuilding} from "../js/physics/collision.js";
import {updateVehicles} from "../js/vehicles/vehicles.js";
import {canBoardVehicle} from "../js/vehicles/interaction.js";
import {VEHICLE_CATALOG} from "../js/vehicles/vehicleCatalog.js";
const world=()=>({buildings:[],terrainEnabled:true,pads:[],barrels:[]});
const box=environmentBox(1050,1000,10,20,"bench");
const withProp=()=>{const w=world();setEnvironmentColliders(w,"street",[box]);return w;};
const make=(over={})=>({...VEHICLE_CATALOG[0],id:1,x:1000,y:1000,angle:0,speed:0,...over});
const state=(w,v)=>({world:w,vehicles:[v],player:{inVehicleId:v.id},camera:{shake:0},enemies:[],time:1});
const gas={mobileDriving:true,throttle:true,steer:0,moveX:0,moveY:0};
test("solid furniture blocks both modes but not canonical building queries",()=>{
 const w=withProp();assert.equal(isMovementClear(w,1050,1000,"foot",15),false);assert.equal(isMovementClear(w,1050,1000,"vehicle",18),false);assert.equal(pointInAnyBuilding(1050,1000,w.buildings),false);assert.ok(isMovementClear(w,1050,1040,"foot",15));
});
test("sweep prevents tunneling with clear endpoints",()=>{
 const w=withProp();assert.ok(isEnvironmentClear(w,1000,1000));assert.ok(isEnvironmentClear(w,1100,1000));assert.equal(isEnvironmentSegmentClear(w,{x:1000,y:1000},{x:1100,y:1000},15),false);assert.ok(isEnvironmentSegmentClear(w,{x:1000,y:1040},{x:1100,y:1040},15));
});
test("foot motion stops at prop and permits adjacent travel",()=>{
 const w=withProp(),p={x:1100,y:1000,radius:15};resolveFootTerrain(p,w,{x:1000,y:1000});assert.ok(p.x>1000&&p.x<1030.01);assert.ok(isEnvironmentClear(w,p.x,p.y,15));
 const q={x:1100,y:1040,radius:15};resolveFootTerrain(q,w,{x:1000,y:1040});assert.equal(q.x,1100);
});
test("embedded actor recovers when prop streams into old pose",()=>{
 const w=withProp(),p={x:1050,y:1000,radius:15};resolveFootTerrain(p,w,{x:1050,y:1000});assert.ok(isEnvironmentClear(w,p.x,p.y,15));assert.ok(Math.hypot(p.x-1050,p.y-1000)<60);
});
test("vehicle stops before bench at high speed",()=>{
 const w=withProp(),v=make({speed:460}),s=state(w,v);for(let n=0;n<40;n++)updateVehicles(s,gas,.05);assert.ok(v.x<1020);assert.ok(v.speed>=0);
});
test("new static obstacle recovers embedded parked car safely",()=>{
 const w=withProp(),v=make({x:1050}),s=state(w,v);updateVehicles(s,{...gas,throttle:false},.05);assert.ok(Math.hypot(v.x-1050,v.y-1000)>20);assert.equal(v.speed,0);
});
test("boarding and safe exits respect furniture",()=>{
 const w=withProp();assert.equal(canBoardVehicle(w,{x:1015,y:1000,radius:10},make({x:1070})),false);const exit=findVehicleExit(w,make({x:1050,y:1045}),15);assert.ok(exit&&isEnvironmentClear(w,exit.x,exit.y,15));
});
test("destructible barrel ceases to block after destruction",()=>{
 const w=world(),b={x:1050,y:1000,alive:true};w.barrels.push(b);assert.equal(isEnvironmentClear(w,1050,1000),false);b.alive=false;assert.equal(isEnvironmentClear(w,1050,1000),true);
});
test("registry groups replace independently and disappear on disposal",()=>{
 const w=withProp();setEnvironmentColliders(w,"second",[environmentBox(1150,1000,10,10)]);assert.equal(environmentColliders(w).length,2);setEnvironmentColliders(w,"street",[]);assert.ok(isEnvironmentClear(w,1050,1000));assert.equal(isEnvironmentClear(w,1150,1000),false);clearEnvironmentColliders(w);assert.ok(isEnvironmentClear(w,1150,1000));assert.equal(environmentColliders(w).length,0);
});
test("transformed mesh bounds exclude overhead and flat ground",()=>{
 const mesh=(a,b)=>({getTotalVertices:()=>8,computeWorldMatrix(){},getBoundingInfo:()=>({boundingBox:{minimumWorld:a,maximumWorld:b}})});
 const body=mesh({x:62.5,y:0,z:62.5},{x:64.5,y:1.5,z:63.5}),roof=mesh({x:60,y:3,z:60},{x:70,y:4,z:70}),ground=mesh({x:60,y:0,z:60},{x:70,y:.02,z:70});
 const b=groundedMeshColliders([body,roof,ground],"display",{union:true});assert.equal(b.length,1);assert.equal(b[0].x,1000);assert.equal(b[0].w,32);assert.equal(b[0].h,16);
});
test("streamed model waits for car to clear footprint",()=>{
 const v=make({x:1050}),s=state(world(),v);assert.equal(canActivateEnvironment(s,[box]),false);v.x=1200;assert.equal(canActivateEnvironment(s,[box]),true);
});
test("water boundary remains intact while pier is walkable",()=>{
 const w=world();assert.ok(isMovementClear(w,3890,1040,"foot",15));assert.equal(isMovementClear(w,4020,1040,"foot",15),false);assert.equal(isMovementClear(w,3890,1040,"vehicle",18),false);
});
