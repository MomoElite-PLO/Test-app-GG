import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "./routing.js";
const make=()=>createRouter({buildings:[{x:140,y:80,w:160,h:200}],oceanX:780},832,416,26);
test("route takes collision-free four-direction detour",()=>{
  const route=make().route({x:52,y:156},{x:416,y:156});
  assert.ok(route.length>0);
  assert.ok(route.every(p=>!(p.x>122&&p.x<318&&p.y>62&&p.y<298)));
  for(let i=1;i<route.length;i++)assert.equal(Math.abs(route[i].x-route[i-1].x)+Math.abs(route[i].y-route[i-1].y),26);
});
test("ocean waypoint snaps onto land",()=>assert.ok(make().snap({x:810,y:416}).x<=756));
test("identical endpoints return one node",()=>assert.equal(make().route({x:52,y:52},{x:52,y:52}).length,1));
test("completely blocked grid has no route",()=>assert.deepEqual(createRouter({buildings:[{x:0,y:0,w:832,h:832}]},832,416,26).route({x:52,y:52},{x:416,y:416}),[]));
