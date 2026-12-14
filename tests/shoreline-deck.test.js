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
