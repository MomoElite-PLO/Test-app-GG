import test from "node:test";
import assert from "node:assert/strict";
import {generateWorld} from "../js/map/map.js";
import {canTraverse} from "../js/map/terrain.js";
import {buildCityGeometry} from "../js/render3d/environment/cityArt.js";
import {ambientPosition, planDistrictLife} from "../js/render3d/environment/streets.js";

test("seeded World contains safe district routines without modifying gameplay geometry", () => {
 const state={world:{}}; generateWorld(state);
 const before=JSON.stringify(state.world),routes=planDistrictLife(state.world);
 assert.equal(routes.length,9);
 assert.deepEqual([...new Set(routes.map(r=>r.kind))].sort(),["cafe","crew","crossing","cruiser","delivery"]);
 for(const route of routes){
  for(let frame=0;frame<600;frame++){
   const {x,y}=ambientPosition(route,frame/15);
   const isCar=["cruiser","delivery"].includes(route.kind),radius=isCar?16:5;
   assert.ok(canTraverse(x,y,{radius,mode:isCar?"vehicle":"foot"}));
   assert.ok(!state.world.buildings.some(b=>x>b.x-radius&&x<b.x+b.w+radius&&y>b.y-radius&&y<b.y+b.h+radius));
  }
 }
 assert.equal(JSON.stringify(state.world),before);
});

test("ambient paths pause, return and reject blocked routes", () => {
 const world={buildings:[]},routes=planDistrictLife(world);
 const cafe=routes.find(r=>r.kind==="cafe");
 assert.equal(ambientPosition(cafe,0).moving,false);
 assert.equal(ambientPosition(cafe,6).moving,true);
 assert.equal(ambientPosition(cafe,10).moving,false);
 assert.deepEqual(ambientPosition(cafe,18),ambientPosition(cafe,0));
 world.buildings.push({x:cafe.x-8,y:cafe.y+16,w:16,h:16});
 assert.ok(!planDistrictLife(world).some(r=>r.id===cafe.id));
});

test("Ocean Drive features six named storefronts with batched warm interior geometry", () => {
 const state={world:{}}; generateWorld(state);
 const before=JSON.stringify(state.world),art=buildCityGeometry(state.world);
 assert.equal(art.plan.shops.filter(x=>x.showcase).length,6);
 assert.ok(art.chunks.some(g=>g.kind==="lobby"&&g.indices.length>100));
 assert.equal(JSON.stringify(state.world),before);
});
