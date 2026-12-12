import test from "node:test";
import assert from "node:assert/strict";
import { generateWorld, pointInAnyBuilding } from "../map.js";
import { roadCenterlines, ROAD_SITES } from "../roads-v3.js";
import { WATER_REGIONS, CROSSINGS, surfaceAt, canTraverse, canTraverseSegment } from "../terrain.js";
import { makeRouter } from "../../ui/routing.js";
test("V3 roads have vehicle-width clearance, valid spawns, and existing GPS connectivity",()=>{
 const s={world:{}};generateWorld(s);const router=makeRouter(s.world);
 for(const road of roadCenterlines()){
  for(let i=1;i<road.points.length;i++){
   const a=road.points[i-1],b=road.points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8);
   for(let j=0;j<=n;j++)assert.ok(!pointInAnyBuilding(a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n,s.world.buildings,18),road.name);
  }
  assert.ok(router.route(road.points[0],road.points.at(-1)).length>0,road.name);
 }
 for(let i=0;i<18;i++){const x=(1+i%8)*416,y=(1+Math.floor(i/2)%8)*416+(i%2===0?-18:18);assert.ok(!pointInAnyBuilding(x,y,s.world.buildings,18));}
 assert.equal(Object.keys(ROAD_SITES).length,3);
});
test("proposed terrain permits road crossings, rejects vehicles on footbridges and blocks water sweeps",()=>{
 assert.equal(surfaceAt(3120,1450),"water");
 assert.equal(canTraverse(3120,1450),false);
 assert.equal(canTraverse(3120,1450,{mode:"vehicle"}),false);
 for(const b of CROSSINGS){const x=(b.x1+b.x2)/2,y=(b.y1+b.y2)/2;
  assert.ok(canTraverse(x,y,{mode:"foot"}),b.id);
  assert.equal(canTraverse(x,y,{mode:"vehicle"}),b.kind==="road",b.id);
  const vertical=b.y2-b.y1>b.x2-b.x1;
  const a=vertical?{x,y:b.y1-20}:{x:b.x1-20,y},z=vertical?{x,y:b.y2+20}:{x:b.x2+20,y};
  assert.ok(canTraverseSegment(a,z,{mode:"foot"}),b.id);
 }
 assert.equal(canTraverseSegment({x:2980,y:1450},{x:3260,y:1450},{mode:"vehicle"}),false);
 assert.equal(canTraverse(NaN,10),false);
 assert.equal(canTraverse(5,5),false);
});
