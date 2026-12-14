import {strict as assert} from "node:assert";
import test from "node:test";
import {canTraverse,surfaceAt} from "../js/map/terrain.js";
import {dryCoastActor,dryCoastPlant,sunPierGround} from "../js/render3d/environment/shorelineDeck.js";
test("the raised pier matches the existing dry walking zone without planting in water",()=>{
 const p={x:3890,y:1040};
 assert.equal(surfaceAt(p.x,p.y),"footBridge");
 assert.equal(canTraverse(p.x,p.y,{radius:15}),true);
 assert.equal(sunPierGround(p.x,p.y),true);
 assert.equal(dryCoastActor(p.x,p.y),true);
 assert.equal(dryCoastPlant(p.x,p.y),false);
 assert.equal(dryCoastPlant(3790,1040),true);
 assert.equal(dryCoastPlant(3803,1040),false);
 assert.equal(dryCoastPlant(4020,1040),false);
 assert.equal(dryCoastActor(4020,1040),false);
 assert.equal(dryCoastActor(3874,1130),false);
});
test("the imported beach water cannot overlap the foreground pier",async()=>{
 const {DISTRICT_ASSETS}=await import("../js/render3d/environment/cityScenery.js");
 const {WORLD_SCALE}=await import("../js/render3d/coordinates.js");
 const beach=DISTRICT_ASSETS.find(row=>row.id==="beach-full");
 const nearestBeachX=beach.x-120.01*beach.scale[2]/WORLD_SCALE;
 assert.ok(nearestBeachX>3977+35,"keep open water between the two shorelines");
});
