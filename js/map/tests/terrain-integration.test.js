// Run with node --test js/map/tests/*.test.js (Node 22+).
import test from "node:test";
import assert from "node:assert/strict";
import { generateWorld } from "../map.js";
import { CROSSINGS,WATER_REGIONS,canTraverse,canTraverseSegment } from "../terrain.js";
import { isMovementClear,findVehicleExit,resolveFootTerrain,pointInAnyBuilding } from "../../physics/collision.js";
import { updatePlayer } from "../../player/player.js";
import { spawnInitialVehicles,updateVehicles } from "../../vehicles/vehicles.js";
import { makeRouter } from "../../ui/routing.js";

const fresh=(x=1872,y=1872)=>{const s={world:{},time:0,player:{x,y,radius:15,speed:235,angle:0,hp:100,maxHp:100,armor:100,maxArmor:100,wanted:0,inVehicleId:null},camera:{x,y,zoom:1,shake:0},vehicles:[],enemies:[],bullets:[],pickups:[],gameOver:false,paused:false};generateWorld(s);return s;};
const input=(x,y)=>({moveX:x,moveY:y,aimX:x,aimY:y,isTouch:true,consumeCarPress:()=>false});
test("active terrain has clear bridges, no submerged buildings and no projectile wall proxies",()=>{
 const s=fresh();assert.equal(s.world.terrainEnabled,true);
 for(const q of s.world.buildings)for(const r of WATER_REGIONS)assert.ok(!(q.x<r.x2&&q.x+q.w>r.x1&&q.y<r.y2&&q.y+q.h>r.y1));
 for(const b of CROSSINGS){const x=(b.x1+b.x2)/2,y=(b.y1+b.y2)/2,vertical=b.y2-b.y1>b.x2-b.x1;
  const a=vertical?{x,y:b.y1-20}:{x:b.x1-20,y},z=vertical?{x,y:b.y2+20}:{x:b.x2+20,y};
  assert.ok(canTraverseSegment(a,z,{mode:"foot"}),b.id);
  assert.equal(canTraverseSegment(a,z,{mode:"vehicle"}),b.kind==="road",b.id);
  for(let i=0;i<=20;i++){const p={x:a.x+(z.x-a.x)*i/20,y:a.y+(z.y-a.y)*i/20};assert.ok(!pointInAnyBuilding(p.x,p.y,s.world.buildings,15),b.id);}
 }
 assert.equal(pointInAnyBuilding(3120,1450,s.world.buildings,2),false);
 assert.equal(canTraverse(3120,1450),false);assert.equal(canTraverse(3900,1800),false);
 assert.equal(canTraverse(3900,1050),true);assert.equal(canTraverse(3900,1050,{mode:"vehicle"}),false);
});
test("actual player controller blocks canals and crosses pedestrian bridges",()=>{
 const a=fresh(3038,1450);for(let i=0;i<30;i++)updatePlayer(a,input(1,0),.05,{width:800,height:600});
 assert.ok(a.player.x<3056&&canTraverse(a.player.x,a.player.y));
 const b=fresh(2988,1874);for(let i=0;i<25;i++)updatePlayer(b,input(1,0),.05,{width:800,height:600});
 assert.ok(b.player.x>3208&&canTraverse(b.player.x,b.player.y));
});
test("actual vehicle controller crosses road bridge but cannot enter footbridge",()=>{
 const s=fresh(2988,1664);spawnInitialVehicles(s);assert.equal(s.vehicles.length,18);
 assert.ok(s.vehicles.every(v=>isMovementClear(s.world,v.x,v.y,"vehicle",18)));
 const car=s.vehicles[0];Object.assign(car,{x:2988,y:1664,angle:0,speed:460});s.player.inVehicleId=car.id;
 for(let i=0;i<14;i++)updateVehicles(s,input(1,0),.05);assert.ok(car.x>3234);
 Object.assign(car,{x:2988,y:1874,angle:0,speed:460});
 for(let i=0;i<30;i++)updateVehicles(s,input(1,0),.05);assert.ok(car.x<3080&&canTraverse(car.x,car.y,{mode:"vehicle"}));
 const exit=findVehicleExit(s.world,{x:3120,y:1664,angle:0},15);assert.ok(exit&&isMovementClear(s.world,exit.x,exit.y,"foot",15));
});
test("GPS uses terrain-safe edges in walking and driving modes",()=>{
 const s=fresh();
 for(const mode of ["foot","vehicle"]){const router=makeRouter(s.world,4160,416,26,mode);
  for(const [a,b] of [[{x:2990,y:1872},{x:3260,y:1872}],[{x:2960,y:1450},{x:3260,y:1450}],[{x:2650,y:920},{x:2750,y:1100}],[{x:3650,y:2300},{x:3650,y:2450}],[{x:3744,y:2250},{x:3744,y:2470}]]){const path=router.route(a,b);assert.ok(path.length);for(let i=1;i<path.length;i++)assert.ok(canTraverseSegment(path[i-1],path[i],{mode,radius:mode==="vehicle"?18:15}));}
 }
});
test("terrain movement rejects tunneling and resolves a water-edge step",()=>{
 const s=fresh();assert.equal(canTraverseSegment({x:3020,y:1450},{x:3220,y:1450},{mode:"vehicle"}),false);
 const p={x:3060,y:1450,radius:15};resolveFootTerrain(p,s.world,{x:3038,y:1450});assert.ok(canTraverse(p.x,p.y));
});
