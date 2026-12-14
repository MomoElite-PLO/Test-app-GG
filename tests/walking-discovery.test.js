import test from "node:test";
import assert from "node:assert/strict";
import {applyDiscovery,discoveryAction,walkingProgress} from "../js/environment/walkingProgress.js";
import {routinePhase,routineRoute} from "../js/render3d/environment/walkingLife.js";
const fixture=()=>({player:{x:100,y:100,hp:100,inVehicleId:null},world:{walkingSpeed:{available:true,anchors:{cafe:{x:100,y:100},overlook:{x:150,y:150}}}}});
test("order, postcard and return award Coastal Amber once",()=>{
 const s=fixture();let saves=0;const save=()=>saves++;
 assert.equal(applyDiscovery(s,"order",18,save),true);
 assert.equal(applyDiscovery(s,"deliver",18,save),false);
 Object.assign(s.player,{x:150,y:150});
 assert.equal(applyDiscovery(s,"postcard",18,save),true);
 Object.assign(s.player,{x:100,y:100});
 assert.equal(applyDiscovery(s,"deliver",21,save),true);
 assert.equal(applyDiscovery(s,"deliver",21,save),false);
 assert.equal(saves,3);assert.equal(walkingProgress(s.walkingDiscovery).errandDone,true);
});
test("closed cafe note is independent, localized and never triggers from a vehicle",()=>{
 const s=fixture();
 s.player.inVehicleId="car";assert.equal(discoveryAction(s,22),null);
 s.player.inVehicleId=null;assert.equal(applyDiscovery(s,"note",22),true);
 assert.equal(discoveryAction(s,22),null);assert.equal(discoveryAction(s,18),"order");
 s.player.x=700;assert.equal(discoveryAction(s,18),null);
});
test("crossing routines have travel/pause, and reject routes inside walls",()=>{
 assert.deepEqual(routinePhase(5,10),{k:1,direction:1,walk:false});
 assert.equal(routinePhase(8,10).direction,-1);
 const b={offset:[0,0],span:[32,0]};
 assert.ok(routineRoute({buildings:[]},{x:100,y:100},b));
 assert.equal(routineRoute({buildings:[{x:50,y:50,w:160,h:160}]},{x:100,y:100},b),null);
});
