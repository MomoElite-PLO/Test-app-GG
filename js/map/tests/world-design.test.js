// Run separately with: node --test js/map/tests/world-design.test.js
// Kept in the map lane to respect parallel module ownership.
import test from "node:test";
import assert from "node:assert/strict";
import { generateWorld, renderWorld } from "../map.js";
import { OPEN_SITES, LUXURY_SITES, siteKey, curateBuildings } from "../layout.js";
import { selectLandmarks } from "../visuals.js";
import { WORLD_SIZE, CELL_SIZE } from "../../core/config.js";
const fresh=()=>{const state={world:{},time:0};generateWorld(state);return state;};
test("curated map remains deterministic, bounded and retains baseline pads",()=>{
  const a=fresh(),b=fresh();assert.deepEqual(a,b);assert.equal(WORLD_SIZE,4160);assert.equal(CELL_SIZE,416);
  assert.equal(a.world.oceanX,3832);
  assert.deepEqual(a.world.pads.map(p=>p.id),["safehouse","ammunation"]);
  for(const q of a.world.buildings){assert.ok(q.w>0&&q.h>0&&q.x>=0&&q.y>=0&&q.x+q.w<=WORLD_SIZE&&q.y+q.h<=WORLD_SIZE);assert.ok(!OPEN_SITES[siteKey(q.x,q.y)]);}
  assert.equal(selectLandmarks(a.world.buildings).size,12);
});
test("curation removes open-site buildings and only insets luxury rectangles",()=>{
  const mk=(key)=>{const [x,y]=key.split(",").map(Number);return {x:x*CELL_SIZE+70,y:y*CELL_SIZE+70,w:120,h:150};};
  const a=[...Object.keys(OPEN_SITES).map(mk),...LUXURY_SITES.map(mk),mk("4,3")];
  const b=curateBuildings(a);assert.equal(b.length,4);
  for(const r of b){const o=a.find(q=>siteKey(q.x,q.y)===siteKey(r.x,r.y));assert.ok(r.x>=o.x&&r.y>=o.y&&r.x+r.w<=o.x+o.w&&r.y+r.h<=o.y+o.h);}
  assert.equal(b.at(-1),a.at(-1));
});
test("renderer culls and draws all sites without mutating the world",()=>{
  const state=fresh();let depth=0;
  const c=new Proxy({}, {get(o,k){if(k in o)return o[k];return (...args)=>{for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n));if(k==="save")depth++;if(k==="restore")depth--;assert.ok(depth>=0);if(k==="ellipse")assert.ok(args[2]>=0&&args[3]>=0);if(k==="arc")assert.ok(args[2]>=0);};},set(o,k,v){o[k]=v;return true;}});
  const points=[...Object.keys(OPEN_SITES),...LUXURY_SITES].map(k=>k.split(",").map(n=>Number(n)*CELL_SIZE+CELL_SIZE/2));
  points.push([3950,1040],[3950,3120],[3820,3760],[1872,1872]);
  for(const [w,h] of [[1280,720],[390,844],[844,390]])for(const [x,y] of points){state.time=2.8;const before=JSON.stringify(state);renderWorld(c,state,{minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2});assert.equal(depth,0);assert.equal(JSON.stringify(state),before);}
});
