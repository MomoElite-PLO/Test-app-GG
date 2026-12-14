import assert from "node:assert/strict";
import {test} from "node:test";
import {createInitialState} from "../js/core/state.js";
import {generateWorld} from "../js/map/map.js";
import {canTraverse,canTraverseSegment} from "../js/map/terrain.js";
import {pointInAnyBuilding} from "../js/physics/collision.js";
import {planStreets} from "../js/render3d/environment/streets.js";
const make=()=>{const s=createInitialState();generateWorld(s);return s.world;};
test("reference walk follows a complete feasible loop on the original seeded city",()=>{
 const world=make(),p=world.walkingSpeed;
 assert(p.available);
 assert.deepEqual(Object.keys(p.anchors),["crosswalk","cafe","passage","overlook","return"]);
 assert.deepEqual(p.route.at(0),p.route.at(-1));
 assert(p.anchors.overlook.x>3744&&p.anchors.cafe.x<3744);
 for(let i=1;i<p.route.length;i++){
  const a=p.route[i-1],b=p.route[i];
  assert(canTraverseSegment(a,b,{radius:15}));
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4);
  for(let j=0;j<=n;j++){
   const f=j/n,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
   assert(canTraverse(x,y,{radius:15}));
   assert(!pointInAnyBuilding(x,y,world.buildings,15));
  }
 }
 assert(world.buildings.some(b=>b.x+b.w===3674&&b.y===1318));
});
test("surface kit includes ramps, drainage, rail and two adjacent blocks",()=>{
 const world=make(),walk=world.walkingSpeed,street=planStreets(world);
 for(const kind of ["golden-slab","golden-ramp","golden-tactile-dot","golden-gutter","golden-drain","golden-crossing"])assert(walk.patches.some(x=>x.kind===kind));
 assert(walk.patches.some(x=>x.y1<3*416)&&walk.patches.some(x=>x.y1>4*416));
 assert(street.props.some(p=>p.kind==="golden-rail-run"));
 assert(street.patches.includes(walk.patches[0]));
});
