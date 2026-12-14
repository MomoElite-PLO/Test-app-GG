import test from "node:test";
import assert from "node:assert/strict";
import {graphicsProfile,createCinematicPipeline} from "../js/render3d/environment/premiumLighting.js";
test("render budgets distinguish low medium and high",()=>{
 const c={day:1,twilight:0,rain:0};const a=graphicsProfile(c,0),b=graphicsProfile(c,1),d=graphicsProfile(c,2);
 assert.equal(a.shadowSize,0);assert.equal(b.fxaa,true);assert.equal(b.bloom,false);assert.equal(d.bloom,true);assert.equal(d.ao,true);assert.ok(d.shadowSize>b.shadowSize);
});
test("night and rain reduce daylight IBL without losing readable exposure",()=>{
 const a=graphicsProfile({day:1,twilight:0,rain:0},2),b=graphicsProfile({day:0,twilight:0,rain:1},2);
 assert.ok(b.ibl<a.ibl&&b.exposure>=a.exposure&&b.bloomWeight>a.bloomWeight);
});
test("pipeline tier transition and compatibility recovery release resources",()=>{
 const all=[];class Pipeline{constructor(){all.push(this);}prepare(){}dispose(){this.disposed=true;}}
 const B={DefaultRenderingPipeline:Pipeline,ImageProcessingConfiguration:{TONEMAPPING_ACES:1}};
 const cfg={toneMappingEnabled:false,exposure:1,contrast:1},scene={imageProcessingConfiguration:cfg},engine={webGLVersion:2,getCaps:()=>({textureHalfFloatRender:true})};
 const p=createCinematicPipeline(B,scene,engine,{});const c={day:1,twilight:0,rain:0};
 p.update(1,c,"medium");assert.ok(p.report().fxaa&&!p.report().bloom&&cfg.toneMappingEnabled);
 p.update(2,c,"high");assert.ok(p.report().bloom&&all[0].disposed);
 p.update(0,c,"low");assert.equal(p.report().post,false);assert.equal(cfg.toneMappingEnabled,false);
 p.update(1,c,"medium");assert.ok(p.drop());assert.equal(p.report().post,false);assert.equal(p.report().enabled,false);assert.ok(all.every(x=>x.disposed));p.dispose();
});
test("safe graphics never initializes expensive optional passes",()=>{
 let allocations=0;const B={DefaultRenderingPipeline:class{constructor(){allocations++;}},HDRCubeTexture:class{constructor(){allocations++;}}};
 const p=createCinematicPipeline(B,{}, {webGLVersion:2,getCaps:()=>({textureFloatRender:true})},{},{compatibility:true});
 p.update(2,{day:1},"high");assert.equal(allocations,0);p.dispose();
});
test("WebGL1 has FXAA but no HDR bloom",()=>{
 class P{prepare(){}dispose(){}}
 const p=createCinematicPipeline({DefaultRenderingPipeline:P},{imageProcessingConfiguration:{}},{webGLVersion:1,getCaps:()=>({})},{});
 p.update(2,{day:.5},"high");assert.ok(p.report().fxaa);assert.equal(p.report().bloom,false);assert.equal(p.report().hdr,false);p.dispose();
});
