import {test} from "node:test";
import assert from "node:assert/strict";
import {createInitialState} from "../js/core/state.js";
import {generateWorld} from "../js/map/map.js";
import {buildVehicleGeometry} from "../js/render3d/vehicles/geometry.js";
import {VEHICLE_CATALOG} from "../js/vehicles/vehicleCatalog.js";
import {SAVE_KEY} from "../js/core/config.js";
import {saveProfile,loadSavedProfile} from "../js/persistence/profile.js";
import {createActivityBoard,ACTIVITIES} from "../js/missions/activities.js";
import {sanitizeBuild,garageState,unlockTier} from "../js/vehicles/garage.js";

function setup(){
 const state=createInitialState();generateWorld(state);
 const marks=[],messages=[];let saves=0,clears=0;
 const board=createActivityBoard({state,mark:p=>marks.push(p.label),notify:t=>messages.push(t),save:()=>saves++,clear:()=>clears++});
 const go=()=>{const {x,y}=board.snapshot().target;Object.assign(state.player,{x,y});};
 return {state,board,go,marks,messages,counts:()=>({saves,clears})};
}
test("courier starts its clock on pickup; rewards once and tracks first-clear milestones",()=>{
 const {state,board,go,marks,counts}=setup();const cash=state.player.cash;
 assert.equal(board.start("courier"),true);
 assert.equal(board.start("photo"),false);
 board.update(100);assert.equal(board.snapshot().remaining,null);
 for(let i=0;i<3;i++){go();board.update(.04);}
 assert.equal(board.snapshot(),null);board.update(.04);assert.equal(state.player.cash,cash+240);
 assert.deepEqual(state.activityProgress.completed,["courier"]);
 assert.deepEqual(counts(),{saves:1,clears:1});assert.equal(marks.length,3);
 assert.equal(board.start("courier"),true);
 for(let i=0;i<3;i++){go();board.update(.04);}
 assert.equal(state.player.cash,cash+240+60);assert.deepEqual(state.activityProgress.completed,["courier"]);
});
test("photo stops require deliberate stationary capture at the current point",()=>{
 const {state,board,go}=setup();
 assert.equal(board.start("photo"),true);assert.equal(board.capture(),false);
 go();state.player.inVehicleId=1;
 const car={id:1,speed:17};state.vehicles.push(car);
 assert.equal(board.capture(),false);car.speed=0;
 for(let i=0;i<3;i++){go();board.update(.04);assert.equal(board.snapshot().index,i);assert.equal(board.capture(),true);}
 assert.equal(board.capture(),false);assert.deepEqual(state.activityProgress.completed,["photo"]);
});
test("clean drive requires a car at start and fails on crash or transfer without paying",()=>{
 const {state,board,go}=setup();const cash=state.player.cash;
 board.start("clean");go();board.update(.04);assert.equal(board.snapshot().index,0);
 const car={id:6,speed:40,hp:70};state.vehicles.push(car);state.player.inVehicleId=6;
 board.update(.04);assert.equal(board.snapshot().index,1);
 board.collision({id:99});assert.equal(board.snapshot().index,1);
 board.collision(car);assert.equal(board.snapshot(),null);
 board.start("clean");go();board.update(.04);state.player.inVehicleId=null;board.update(.04);
 assert.equal(board.snapshot(),null);assert.equal(state.player.cash,cash);
 board.start("clean");state.player.inVehicleId=6;
 for(let i=0;i<4;i++){go();board.update(.04);}
 assert.deepEqual(state.activityProgress.completed,["clean"]);assert.equal(state.player.cash,cash+320);
});
test("all routes are present and reachable on the generated map",()=>{
 const {board}=setup();
 for(const a of ACTIVITIES){assert.ok(board.start(a.id),a.id);assert.ok(board.snapshot().target);board.cancel();}
});
test("cosmetic tiers and rim geometry retain exact model dimensions",()=>{
 const v=VEHICLE_CATALOG.find(m=>m.rim!=="luxury");
 const build=sanitizeBuild({modelId:v.id,paint:"#ffcb72",wheel:"luxury"});
 assert.equal(unlockTier(build),3);
 const original=buildVehicleGeometry({...v,modelId:v.id},1);
 const equipped=buildVehicleGeometry({...v,modelId:v.id,garageBuild:build},1);
 const firstRim=g=>g.groups.find(x=>x.part.startsWith("wheel")&&x.mat==="chrome");
 assert.notDeepEqual(firstRim(original).positions,firstRim(equipped).positions);
 assert.deepEqual(equipped.dimensions,original.dimensions);
 assert.equal(sanitizeBuild({modelId:"unknown"}),null);
 assert.equal(garageState({favorites:Array(30).fill(build)}).favorites.length,6);
});
test("old saves migrate; new profile preserves favorites, equipped paint, and unique clears",()=>{
 let raw=JSON.stringify({cash:900,kills:4,appearance:{hair:"black"},weaponIndex:0});
 const old=globalThis.localStorage;
 Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>k===SAVE_KEY?raw:null,setItem:(k,v)=>{assert.equal(k,SAVE_KEY);raw=v;}}});
 try{
  const state=createInitialState();assert.equal(state.player.cash,900);assert.deepEqual(state.garage,{favorites:[],equipped:{}});
  const modelId=VEHICLE_CATALOG[0].id,build=sanitizeBuild({modelId,paint:"#ed5e74",trim:"javascript:bad",wheel:"classic"});
  state.garage={favorites:[build,{modelId:"bogus"}],equipped:{[modelId]:build}};
  state.activityProgress={completed:["photo","photo","invalid"]};saveProfile(state);
  const loaded={player:{appearance:{}},weapons:[{}]};loadSavedProfile(loaded);
  assert.deepEqual(loaded.garage,{favorites:[build],equipped:{[modelId]:build}});
  assert.equal(loaded.garage.favorites[0].trim,"");assert.deepEqual(loaded.activityProgress.completed,["photo"]);
 }finally{Object.defineProperty(globalThis,"localStorage",{configurable:true,value:old});}
});
