import test from "node:test";
import assert from "node:assert/strict";
import {resolveCircleBuildings,resolveFootTerrain,pointInAnyBuilding} from "../js/physics/collision.js";
import {updateVehicles,sweptVehicleContact} from "../js/vehicles/vehicles.js";
import {VEHICLE_CATALOG} from "../js/vehicles/vehicleCatalog.js";

const makeCar=(id,x,y,speed=0,angle=0)=>({...VEHICLE_CATALOG[0],id,x,y,speed,angle,wrecked:false});
const setup=(...vehicles)=>({world:{buildings:[],terrainEnabled:true,pads:[]},vehicles,
 player:{inVehicleId:vehicles[0].id},camera:{shake:0},enemies:[],time:1});
const input={mobileDriving:true,steer:0,throttle:false,serviceBrake:false,handbrake:false,moveX:0,moveY:0};
const overlap=(a,b)=>sweptVehicleContact(a,b,a,a,a.angle)!==null;
test("car stops at parked car, never overlaps during sustained throttle",()=>{
 const a=makeCar(1,1000,1000,180),b=makeCar(2,1060,1000),s=setup(a,b);
 for(let i=0;i<90;i++){updateVehicles(s,{...input,throttle:true},1/60);assert.equal(overlap(a,b),false);}
 assert.ok(a.x>1000&&a.x<1008.001);assert.equal(a.speed,0);assert.equal(b.x,1060);assert.ok(s.camera.shake>0);
});
test("swept chassis detects high-speed crossing even if endpoint is clear",()=>{
 const a=makeCar(1,1000,1000),b=makeCar(2,1100,1000,0,Math.PI/2);
 const hit=sweptVehicleContact(a,b,a,{x:1200,y:1000},0);
 assert.ok(hit>0&&hit<1);assert.equal(sweptVehicleContact(a,b,{x:1200,y:1000},{x:1200,y:1000},0),null);
});
test("moving car stops against perpendicular wreck",()=>{
 const a=makeCar(1,1000,1000,460),b=makeCar(2,1060,1000,0,Math.PI/2);b.wrecked=true;
 const s=setup(a,b);for(let i=0;i<30;i++){updateVehicles(s,{...input,throttle:true},.05);assert.equal(overlap(a,b),false);}
 assert.equal(a.speed,0);assert.equal(b.x,1060);
});
test("adjacent non-overlapping lanes allow travel",()=>{
 const a=makeCar(1,1000,1000,180),b=makeCar(2,1040,1032),s=setup(a,b);
 for(let i=0;i<20;i++)updateVehicles(s,{...input,throttle:true},.05);
 assert.ok(a.x>1100);assert.equal(overlap(a,b),false);
});
test("contact permits moving away and stops backward drift into another car",()=>{
 const a=makeCar(1,1000,1000),b=makeCar(2,1052,1000);
 assert.equal(sweptVehicleContact(a,b,a,{x:990,y:1000},0),null);
 assert.equal(sweptVehicleContact(a,b,a,{x:1010,y:1000},0),0);
 const c=makeCar(3,940,1000);a.speed=-200;const s=setup(a,c);
 updateVehicles(s,input,.05);assert.equal(overlap(a,c),false);assert.equal(a.speed,0);
});
test("steering cannot rotate chassis through adjacent car",()=>{
 const a=makeCar(1,1000,1000),b=makeCar(2,1000,1031),s=setup(a,b);
 for(let i=0;i<60;i++){updateVehicles(s,{...input,steer:1},.05);assert.equal(overlap(a,b),false);}
 assert.ok(a.angle<Math.PI/2);
});
test("two moving cars remain separated",()=>{
 const a=makeCar(1,1000,1000,200),b=makeCar(2,1070,1000,200,Math.PI),s=setup(a,b);
 for(let i=0;i<30;i++){updateVehicles(s,{...input,throttle:true},.05);assert.equal(overlap(a,b),false);}
 assert.ok(a.x<b.x);
});
const building={x:1000,y:1000,w:100,h:100};
test("center embedded inside building is ejected by at least actor radius",()=>{
 const p={x:1040,y:1040,radius:15};
 resolveCircleBuildings(p,[building]);assert.equal(pointInAnyBuilding(p.x,p.y,[building],15),false);
});
test("embedded actor chooses a different exit when nearest wall is blocked",()=>{
 const p={x:1010,y:1040,radius:15},wall={x:960,y:990,w:40,h:120};
 resolveCircleBuildings(p,[building,wall]);
 assert.equal(pointInAnyBuilding(p.x,p.y,[building,wall],15),false);
});
test("valid actor slides along wall without penetrating it",()=>{
 const p={x:990,y:1040,radius:15};
 resolveCircleBuildings(p,[building]);assert.ok(p.x<985);assert.equal(p.y,1040);
 const old={x:p.x,y:p.y};p.x+=8;p.y+=8;resolveCircleBuildings(p,[building]);
 resolveFootTerrain(p,{buildings:[building],terrainEnabled:true},old);
 assert.ok(p.x<985);assert.equal(p.y,1048);
});
test("water-side wall ejection recovers to dry ground instead of invalid old pose",()=>{
 const b={x:3780,y:1800,w:52,h:100},world={buildings:[b],terrainEnabled:true,pads:[]};
 const old={x:3828,y:1850},p={...old,radius:15};resolveCircleBuildings(p,[b]);
 resolveFootTerrain(p,world,old);
 assert.ok(p.x<3765);assert.equal(pointInAnyBuilding(p.x,p.y,[b],15),false);
});
test("legacy worlds without terrain also recover embedded actors",()=>{
 const p={x:1040,y:1040,radius:15},old={...p},world={buildings:[building],terrainEnabled:false,pads:[]};
 resolveFootTerrain(p,world,old);
 assert.equal(pointInAnyBuilding(p.x,p.y,[building],15),false);
});
test("open ocean remains blocked and pedestrian pier remains walkable",()=>{
 const world={buildings:[],terrainEnabled:true,pads:[]};
 const p={x:3840,y:1800,radius:15};resolveFootTerrain(p,world,{x:3810,y:1800});assert.equal(p.x,3810);
 const q={x:3890,y:1040,radius:15};resolveFootTerrain(q,world,{x:3880,y:1040});assert.equal(q.x,3890);
});
