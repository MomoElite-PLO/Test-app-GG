import test from "node:test";
import assert from "node:assert/strict";
import {compactStatus,menuSections} from "../js/ui/startMenu.js";
import {nextManeuver} from "../js/ui/minimap.js";
test("compact vitals stay quiet at full health, show briefly on change, and stay visible below 55%",()=>{
 const player={hp:100,maxHp:100,wanted:0};
 assert.deepEqual(compactStatus(player,-Infinity,0),{vitals:false,pursuit:false});
 assert.equal(compactStatus(player,4,7).vitals,true);
 assert.equal(compactStatus(player,4,8).vitals,false);
 assert.deepEqual(compactStatus({...player,hp:55,wanted:2},4,12),{vitals:true,pursuit:true});
});
test("GPS recognizes left, right and straight in canvas coordinates",()=>{
 const origin={x:0,y:0}, forward={x:60,y:0};
 assert.deepEqual(nextManeuver(origin,[origin,forward,{x:60,y:80}]),{turn:"right",distance:60,remaining:140});
 assert.equal(nextManeuver(origin,[forward,{x:60,y:-50}]).turn,"left");
 assert.deepEqual(nextManeuver(origin,[forward,{x:100,y:0}]),{turn:"straight",distance:100,remaining:100});
 assert.equal(nextManeuver(origin,[]),null);
});
test("registered activity and unrecognized plugin actions remain discoverable",()=>{
 const sections=menuSections([{id:"plugin-btn-missions-activities"},{id:"plugin-btn-demo",label:"Demo"},{id:"btn-map"}]);
 assert.deepEqual(sections[0].entries.map(e=>e.id),["btn-map","plugin-btn-missions-activities"]);
 assert.equal(sections[1].entries[0].title,"Demo");
});
