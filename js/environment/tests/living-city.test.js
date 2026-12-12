// Run with: node --test js/environment/tests/*.test.js (Node 22+).
import test from "node:test";
import assert from "node:assert/strict";
import { generateWorld,renderWorld } from "../../map/map.js";
import { canTraverse,canTraverseSegment } from "../../map/terrain.js";
import { makeRouter } from "../../ui/routing.js";
import { configureEnvironment,advanceEnvironment,sampleClimate,disposeEnvironment,getSettings,DEFAULTS } from "../climate.js";
import { features } from "../features.js";
import { renderWeather } from "../weather.js";
const fresh=()=>{const s={world:{},time:0,player:{inVehicleId:1},vehicles:[{id:1,x:3744,y:2368,angle:Math.PI/2,w:52,h:26,speed:200}]};generateWorld(s);return s;};
const canvas=(width=1280,height=720)=>{
 let depth=0,count=0,gradients=0;
 const ctx=new Proxy({canvas:{width,height}},{
 get(o,k){if(k in o)return o[k];return (...args)=>{
 count++;for(const a of args)if(typeof a==="number")assert.ok(Number.isFinite(a),k);
 if(k==="save")depth++;if(k==="restore")depth--;assert.ok(depth>=0);
 if(k==="ellipse")assert.ok(args[2]>=0&&args[3]>=0);
 if(k==="createRadialGradient"||k==="createLinearGradient"){gradients++;return{addColorStop(a,color){assert.ok(a>=0&&a<=1&&typeof color==="string");}};}
 };},set(o,k,v){o[k]=v;return true;}});
 return{ctx,counts:()=>({depth,count,gradients})};
};
test("session-local cycle wraps, settings validate, and wind clock remains continuous",()=>{
 const s={time:0};configureEnvironment(s);for(let i=0;i<9600;i++)advanceEnvironment(s,.05);
 assert.ok(Math.abs(sampleClimate(s).hour-9)<1e-5);
 configureEnvironment(s,{time:"night",weather:"storm",quality:"low",reduceFlash:true});
 const before=sampleClimate(s);assert.equal(before.hour,0);assert.equal(before.lightning,0);assert.equal(before.quality,"low");assert.ok(before.rain>.9);
 configureEnvironment(s,{weather:"clear",quality:"bogus"});assert.equal(sampleClimate(s).vegetationTime,before.vegetationTime);assert.equal(getSettings(s).quality,"low");
 advanceEnvironment(s,.05);assert.ok(sampleClimate(s).vegetationTime>before.vegetationTime);
 disposeEnvironment(s);assert.deepEqual(getSettings(s),DEFAULTS);
});
test("harbor is connected to land for walking, cars and open water remain blocked",()=>{
 const s=fresh();assert.ok(canTraverse(3874,3410));assert.ok(!canTraverse(3874,3410,{mode:"vehicle"}));assert.ok(!canTraverse(4030,3410));assert.ok(canTraverseSegment({x:3800,y:3410},{x:3940,y:3410}));
 const path=makeRouter(s.world,4160,416,26,"foot").route({x:3750,y:3410},{x:3890,y:3410});assert.ok(path.length&&path.at(-1).x>=3832);
});
test("all visual combinations render with balanced canvas and no simulation mutation",()=>{
 const s=fresh(),{ctx,counts}=canvas(390,844),hook=features[0].init({state:s,canvas:ctx.canvas});
 for(const quality of ["low","medium","high"])for(const time of ["sunrise","day","sunset","night"])for(const weather of ["clear","rain","storm","fog"]){
 configureEnvironment(s,{quality,time,weather});hook.update(.05);
 for(const [x,y] of [[1872,1872],[3744,2368],[3874,3410]]){const v={minX:x-195,maxX:x+195,minY:y-422,maxY:y+422},before=JSON.stringify(s);renderWorld(ctx,s,v);hook.render(ctx,v);assert.equal(counts().depth,0);assert.equal(JSON.stringify(s),before);}
 }
 hook.dispose();
});
test("storm weather particles scale by quality and auto chooses mobile medium",()=>{
 const s={};const v={minX:0,maxX:390,minY:0,maxY:844};configureEnvironment(s,{weather:"storm",quality:"auto"});assert.equal(sampleClimate(s,{width:390,height:844}).quality,"medium");
 const counts=[];for(const quality of ["low","medium","high"]){configureEnvironment(s,{quality});const c=canvas();renderWeather(c.ctx,v,sampleClimate(s));counts.push(c.counts().count);}assert.ok(counts[0]<counts[1]&&counts[1]<counts[2]);
});
