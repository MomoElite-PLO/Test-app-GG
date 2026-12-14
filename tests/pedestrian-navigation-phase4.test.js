import test from "node:test";
import assert from "node:assert/strict";
import {makeRouter,pedestrianCost,pedestrianSegmentCost} from "../js/ui/routing.js";
import {movePedestrian,choosePedestrianGoal} from "../js/npcs/enemies.js";
import {environmentBox,setEnvironmentColliders,isNavigationSegmentClear,isMovementClear,environmentRevision} from "../js/physics/collision.js";
const world=()=>({buildings:[],terrainEnabled:true,pads:[],barrels:[]});
const actor=(x=1000,y=1000)=>({id:1,x,y,angle:0,radius:14,alive:true});
const state=(w,e)=>({world:w,enemies:[e],vehicles:[],time:0});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test("A* detours around solid building with every edge clear",()=>{
 const w=world();w.buildings=[{x:1050,y:950,w:100,h:100}];const a={x:1000,y:1000},b={x:1200,y:1000};const path=makeRouter(w).route(a,b);
 assert.ok(path.length>3);assert.ok(path.every((p,i)=>i===0||isNavigationSegmentClear(w,path[i-1],p)));
});
test("existing router sees streamed scenery revisions",()=>{
 const w=world(),router=makeRouter(w),a={x:1000,y:1000},b={x:1200,y:1000};
 const old=environmentRevision(w);setEnvironmentColliders(w,"new",[environmentBox(1100,1000,40,100)]);assert.ok(environmentRevision(w)>old);
 const path=router.route(a,b);assert.ok(path.length>3);assert.ok(path.every((p,i)=>i===0||isNavigationSegmentClear(w,path[i-1],p)));
});
test("NPC walks around wall and reaches destination",()=>{
 const w=world(),e=actor(),s=state(w,e),goal={x:1200,y:1000};w.buildings=[{x:1050,y:950,w:100,h:100}];
 for(let i=0;i<350;i++){s.time+=.05;movePedestrian(s,e,goal,100,.05);assert.ok(isMovementClear(w,e.x,e.y,"foot",e.radius));}
 assert.ok(distance(e,goal)<8);
});
test("NPC responds to streamed prop on route",()=>{
 const w=world(),e=actor(),s=state(w,e),goal={x:1250,y:1000};
 for(let i=0;i<8;i++){s.time+=.05;movePedestrian(s,e,goal,100,.05);}
 setEnvironmentColliders(w,"new",[environmentBox(1130,1000,30,85)]);
 for(let i=0;i<350;i++){s.time+=.05;movePedestrian(s,e,goal,100,.05);assert.ok(isMovementClear(w,e.x,e.y,"foot",e.radius));}assert.ok(distance(e,goal)<8);
});
test("crowd yields rather than walking into stationary pedestrian",()=>{
 const w=world(),e=actor(),other={...actor(1040,1000),id:2},s=state(w,e);s.enemies.push(other);
 for(let i=0;i<50;i++){s.time+=.05;movePedestrian(s,e,{x:1200,y:1000},60,.05);assert.ok(distance(e,other)>=29-1e-6);}
});
test("NPC steers around parked car without entering chassis",()=>{
 const w=world(),e=actor(),s=state(w,e);s.vehicles.push({x:1060,y:1000,w:52,h:26,angle:0});
 for(let i=0;i<65;i++){s.time+=.05;movePedestrian(s,e,{x:1220,y:1000},75,.05);
 assert.ok(Math.hypot(Math.max(0,Math.abs(e.x-1060)-26),Math.max(0,Math.abs(e.y-1000)-13))>=16-1e-6);}
});
test("goal selection does not choose open water",()=>{
 const w=world(),e=actor(3800,1800),g=choosePedestrianGoal(w,e,0,200);assert.ok(isMovementClear(w,g.x,g.y,"foot",16));
});
test("foot bridge accessible while vehicle route cannot use same water crossing",()=>{
 const w=world(),a={x:3800,y:1040},b={x:3890,y:1040};
 assert.ok(isNavigationSegmentClear(w,a,b,"foot",14));assert.equal(isNavigationSegmentClear(w,a,b,"vehicle",18),false);
});
test("sidewalk preference and crosswalk penalty",()=>{assert.ok(pedestrianCost(60,200)<pedestrianCost(0,200));assert.ok(pedestrianCost(0,30)<pedestrianCost(0,200));});
test("unreachable path with limited budget returns no invalid route",()=>{
 const w=world();w.buildings=[{x:1020,y:900,w:100,h:300}];const r=makeRouter(w,4160,416,24,"foot",{budget:1});assert.equal(r.route({x:960,y:1000},{x:1200,y:1000}).length,0);
});
test("sidewalk leg scoring penalizes mid-block lane travel",()=>{
 const a={x:355,y:510},b={x:477,y:510},c={x:355,y:480},d={x:477,y:480};
 assert.ok(pedestrianSegmentCost(a,b)>pedestrianSegmentCost(c,d));
});
test("calm pedestrian prefers sidewalk destination over travel lane when possible",()=>{
 const w=world(),e=actor(350,510),g=choosePedestrianGoal(w,e,0,65,true);
 assert.ok(pedestrianCost(g.x,g.y)<=1.35);
 assert.ok(isMovementClear(w,g.x,g.y,"foot",16));
});
