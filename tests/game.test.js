import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState } from "../js/core/state.js";
import { generateWorld } from "../js/map/map.js";
import { getDistrictAt } from "../js/map/districts.js";
import { pointInAnyBuilding } from "../js/physics/collision.js";
import { getActiveWeapon, selectWeapon } from "../js/weapons/selection.js";
import { spawnInitialVehicles, tryToggleVehicle, getActiveVehicle } from "../js/vehicles/vehicles.js";
import { damagePlayer, respawnPlayer } from "../js/player/health.js";
import { addWantedHeat, clearWanted, updateWanted } from "../js/police/wanted.js";
import { saveProfile, loadSavedProfile } from "../js/persistence/profile.js";
import { collectPickups } from "../js/economy/pickups.js";
import { createFeatureRuntime } from "../js/core/features.js";
import { events } from "../js/core/events.js";
import { audio } from "../js/audio/audio.js";
audio.muted = true;
const storage = new Map();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)} });
function fresh(){storage.clear(); const s=createInitialState(); generateWorld(s); return s;}
test("seeded city and baseline district",()=>{
 const a=fresh(), b=fresh(); assert.ok(a.world.buildings.length>0); assert.deepEqual(a.world,b.world); assert.ok(a.world.pads.some(p=>p.id==="safehouse")); assert.equal(getDistrictAt(4.5*416,4.5*416).id,"downtown");
 const x=a.world.buildings[0]; assert.ok(pointInAnyBuilding(x.x+1,x.y+1,a.world.buildings));
});
test("ten weapon slots and wraparound",()=>{const s=fresh();assert.equal(s.weapons.length,10);selectWeapon(s,-1);assert.equal(s.player.weaponIndex,9);assert.equal(getActiveWeapon(s),s.weapons[9]);selectWeapon(s,10);assert.equal(s.player.weaponIndex,0);});
test("18 vehicles, enter and exit",()=>{const s=fresh();spawnInitialVehicles(s);assert.equal(s.vehicles.length,18);const v=s.vehicles[0];s.player.x=v.x;s.player.y=v.y;tryToggleVehicle(s);assert.equal(getActiveVehicle(s),v);tryToggleVehicle(s);assert.equal(getActiveVehicle(s),null);});
test("wanted escalation, decay and clear event",()=>{const s=fresh();const values=[];const off=events.on("wanted:changed",v=>values.push(v.stars));try{addWantedHeat(s,100);assert.equal(s.player.wanted,2);updateWanted(s,20);assert.equal(s.player.wanted,0);addWantedHeat(s,40);clearWanted(s);assert.equal(s.player.wanted,0);assert.equal(values.at(-1),0);}finally{off();}});
test("damage, respawn, and persisted profile",()=>{const s=fresh();damagePlayer(s,1000);assert.equal(s.gameOver,true);assert.equal(s.player.cash,400);respawnPlayer(s);assert.equal(s.gameOver,false);assert.equal(s.player.hp,s.player.maxHp);s.player.cash=123;saveProfile(s);const next=createInitialState();assert.equal(next.player.cash,123);loadSavedProfile(next);assert.equal(next.player.cash,123);});
test("cash pickup remains collectible",()=>{const s=fresh();s.pickups.push({x:s.player.x,y:s.player.y,type:"cash",amount:20,life:5});collectPickups(s,0.01);assert.equal(s.player.cash,520);assert.equal(s.pickups.length,0);});
test("feature hooks and duplicate protection",()=>{const calls=[];const x=createFeatureRuntime({},[{id:"map:test",init:()=>({update:dt=>calls.push(dt),dispose:()=>calls.push("done")})}]);x.update(0.01);x.dispose();assert.deepEqual(calls,[0.01,"done"]);assert.throws(()=>createFeatureRuntime({},[{id:"a:b",init(){}},{id:"a:b",init(){}}]),/Duplicate/);});
