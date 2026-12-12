import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState } from "../core/state.js";
import { audio } from "../audio/audio.js";
import { getActiveWeapon,selectWeapon,selectExperimentalWeapon } from "./selection.js";
import { weaponSession,ammoRemaining,consumeAmmo,refillAmmo } from "./sandboxSettings.js";
import { traceEnergy,findChainTarget } from "./energyGeometry.js";
import { updateWeapons } from "./weapons.js";
audio.muted=true;
test("legacy slots and saved index remain intact",()=>{
  const s=createInitialState();selectWeapon(s,4);assert.equal(s.weapons.length,10);
  assert.equal(selectExperimentalWeapon(s,"vortex"),true);assert.equal(getActiveWeapon(s).id,"vortex");assert.equal(s.player.weaponIndex,4);
  selectWeapon(s,9);assert.equal(getActiveWeapon(s).id,"flamethrower");
});
test("unlimited default, finite reserve, refill and isolated sessions",()=>{
  const s=createInitialState();assert.equal(ammoRemaining(s,"pistol"),Infinity);
  weaponSession(s).settings.unlimitedAmmo=false;
  for(let i=0;i<90;i++)assert.equal(consumeAmmo(s,"pistol"),true);
  assert.equal(consumeAmmo(s,"pistol"),false);refillAmmo(s);assert.equal(ammoRemaining(s,"pistol"),90);
  assert.equal(ammoRemaining(createInitialState(),"pistol"),Infinity);
});
test("energy ray and chain respect building occlusion",()=>{
  const s=createInitialState(),e={x:100,y:0,radius:10,alive:true};
  s.enemies=[e];s.world.buildings=[{x:40,y:-10,w:10,h:20}];
  assert.equal(traceEnergy(s,0,0,0,200).distance,40);
  assert.equal(findChainTarget(s,{x:0,y:0},new Set(),150),null);
  s.world.buildings=[];assert.equal(traceEnergy(s,0,0,0,200).hit,e);
});
test("laser fires on foot and does not fire while paused",()=>{
  const s=createInitialState();selectExperimentalWeapon(s,"vortex");weaponSession(s).settings.instantSpin=true;
  s.player.x=0;s.player.y=0;s.player.angle=0;
  const input={isFiring:()=>true};
  updateWeapons(s,input,.05);assert.ok(weaponSession(s).visuals.some(v=>v.kind==="energy"));
  s.paused=true;updateWeapons(s,input,.05);assert.ok(!weaponSession(s).visuals.some(v=>v.kind==="energy"));
});
