import test from 'node:test';
import assert from 'node:assert/strict';
import {configureEnvironment,sampleClimate} from '../js/environment/climate.js';
import {newAdaptive,adaptiveStep,lightingProfile} from '../js/render3d/environment/premiumLighting.js';
test('held mid-range pressure reduces resolution without changing lighting tier',()=>{
 const a=newAdaptive();
 for(let i=0;i<160;i++)adaptiveStep(a,25,.025);
 assert.equal(a.quality,1);assert.ok(a.scaleStep>0);
 for(let i=0;i<90;i++)adaptiveStep(a,16,.016);
 assert.ok(a.scaleStep>0);
 assert.equal(adaptiveStep(a,25,.025,'high'),2);assert.equal(a.scaleStep,0);
});
test('lighting moods are distinct and disabling wet FX keeps simulation climate unchanged',()=>{
 const s={};
 const read=time=>{configureEnvironment(s,{time,weather:'rain'});return lightingProfile(sampleClimate(s),1)};
 const sunset=read('afternoon'),blue=read('blue'),night=read('night');
 assert.ok(sunset.sun>blue.sun && blue.sun>night.sun);
 assert.ok(night.lamp>blue.lamp && blue.lamp>sunset.lamp);
 assert.ok(blue.sky[2]>night.sky[2]);
 assert.equal(configureEnvironment(s,{wetEffects:false,quality:'smooth'}).quality,'low');
 const c=sampleClimate(s);assert.ok(c.rain>0);assert.equal(lightingProfile(c,1).wet,0);
});
test('golden block drizzle is lighter than rain and bright night preserves dark sky',()=>{
 const state={};
 const pick=(weather,brightNight)=>{configureEnvironment(state,{time:'night',weather,brightNight});const c=sampleClimate(state);return {c,p:lightingProfile(c,1)}};
 const dry=pick('clear',false),drizzle=pick('drizzle',false),rain=pick('rain',false),lift=pick('clear',true);
 assert.ok(dry.p.wet<drizzle.p.wet&&drizzle.p.wet<rain.p.wet);
 assert.ok(lift.p.hemi>dry.p.hemi&&lift.p.sky[2]<.2);
});
