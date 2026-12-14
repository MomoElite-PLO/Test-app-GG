import test from "node:test";
import assert from "node:assert/strict";
import {drivingCommand,drivingGrip,stepDriving,updateVehicles,sweptVehicleContact} from "../js/vehicles/vehicles.js";
import {VEHICLE_CATALOG} from "../js/vehicles/vehicleCatalog.js";
import {configureEnvironment} from "../js/environment/climate.js";
import {createVehicleMotion,updateVehicleMotion} from "../js/render3d/vehicles/motion.js";
const pedal={gas:false,brake:false,hand:false,steer:0};
const touch={mobileDriving:true,throttle:false,serviceBrake:false,handbrake:false,steer:0};
const make=(spec=VEHICLE_CATALOG[0],over={})=>({...spec,id:1,x:1000,y:1000,angle:0,speed:0,wrecked:false,...over});
const state=(v,...others)=>({world:{buildings:[],terrainEnabled:true,pads:[]},vehicles:[v,...others],player:{inVehicleId:v.id},camera:{shake:0},enemies:[],time:1});
const repeat=(v,command,count,dt=.05,grip=1)=>{for(let i=0;i<count;i++)stepDriving(v,{...pedal,...command},dt,grip);};
test("stationary steering turns wheels but not chassis",()=>{
 const v=make(),s=state(v);for(let i=0;i<60;i++)updateVehicles(s,{...touch,steer:1},.05);
 assert.equal(v.angle,0);assert.equal(v.x,1000);assert.equal(v.y,1000);assert.ok(v.steerAngle>.5);
 const m=createVehicleMotion(v);updateVehicleMotion(m,v,.05,.3,true);assert.ok(m.steer<0);assert.equal(m.spin,0);
});
test("brake reaches zero before engaging reverse",()=>{
 const v=make(undefined,{speed:180}),s=state(v);let zero=false,reverse=false;
 for(let i=0;i<100;i++){updateVehicles(s,{...touch,serviceBrake:true},.05);if(v.speed===0)zero=true;if(v.speed<0){assert.ok(zero);reverse=true;}}
 assert.ok(reverse);assert.ok(v.speed>=-112);assert.ok(v.x<1000);
});
test("brief brake does not engage reverse",()=>{
 const v=make();repeat(v,{brake:true},2);assert.equal(v.speed,0);repeat(v,{},1);repeat(v,{brake:true},2);assert.equal(v.speed,0);repeat(v,{brake:true},5);assert.ok(v.speed<0);
});
test("gas stops reverse before moving forward",()=>{
 const v=make(undefined,{speed:-80});let stopped=false;
 for(let i=0;i<50;i++){stepDriving(v,{...pedal,gas:true},.05);if(v.speed===0)stopped=true;if(v.speed>0)assert.ok(stopped);}assert.ok(v.speed>0);
});
test("all twelve models obey speed ceilings",()=>{
 for(const spec of VEHICLE_CATALOG){const v=make(spec);repeat(v,{gas:true},1000);assert.ok(Math.abs(v.speed-spec.maxSpeed)<.1);repeat(v,{brake:true},1000);assert.ok(Math.abs(v.speed+Math.min(112,spec.maxSpeed*.24))<.1);}
});
test("acceleration tapers with speed",()=>{
 const a=make(),b=make(undefined,{speed:350});repeat(a,{gas:true},1);repeat(b,{gas:true},1);assert.ok(a.speed>b.speed-350);
});
test("handbrake and simultaneous pedals stop without reverse",()=>{
 for(const c of [{hand:true,brake:true},{gas:true,brake:true}]){const v=make(undefined,{speed:200});repeat(v,c,100);assert.equal(v.speed,0);assert.equal(v.reverseHold,0);}
});
test("neutral coast decelerates to zero in either direction",()=>{
 for(const speed of [200,-100]){const v=make(undefined,{speed});repeat(v,{},1);assert.ok(Math.abs(v.speed)<Math.abs(speed)&&Math.sign(v.speed)===Math.sign(speed));repeat(v,{},1000);assert.equal(v.speed,0);}
});
test("reverse steering gives opposite yaw with same wheel angle",()=>{
 const a=make(undefined,{speed:80,steerAngle:.56}),b=make(undefined,{speed:-80,steerAngle:.56});repeat(a,{steer:1},1);repeat(b,{steer:1},1);assert.ok(a.angle>0&&b.angle<0);assert.equal(a.steerAngle,b.steerAngle);
});
test("high speed turns widen and obey lateral acceleration cap",()=>{
 const slow=make(undefined,{speed:80,steerAngle:.56}),fast=make(undefined,{speed:400,steerAngle:.56});repeat(slow,{gas:true,steer:1},1);repeat(fast,{gas:true,steer:1},1);assert.ok(Math.abs(fast.angle)<Math.abs(slow.angle));assert.ok(Math.abs(fast.angle/.05*fast.speed)<=390.001);
});
test("storm reduces grip, braking and cornering",()=>{
 const dry=make(undefined,{speed:300,steerAngle:.56}),wet=make(undefined,{speed:300,steerAngle:.56}),s=state(dry);
 const a=drivingGrip(s,dry);configureEnvironment(s,{weather:"storm"});const b=drivingGrip(s,wet);assert.ok(b<a);
 repeat(dry,{brake:true,steer:1},1,.05,a);repeat(wet,{brake:true,steer:1},1,.05,b);assert.ok(wet.speed>dry.speed);assert.ok(Math.abs(wet.angle)<Math.abs(dry.angle));
});
test("desktop pedals and steering are car-relative",()=>{
 const v=make(undefined,{angle:1.2});const c=drivingCommand({keys:new Set(["w","a"]),moveX:1,moveY:0},v);assert.equal(c.gas,true);assert.equal(c.steer,-1);
 const r=drivingCommand({keys:new Set(["arrowdown","arrowright"]),moveX:0,moveY:-1},v);assert.equal(r.brake,true);assert.equal(r.gas,false);assert.equal(r.steer,1);
 const s=state(v);for(let i=0;i<30;i++)updateVehicles(s,{keys:new Set(["w"]),moveX:-1,moveY:0},.05);assert.equal(v.angle,1.2);assert.ok(v.speed>0&&v.x>1000&&v.y>1000);
});
test("wall impact cannot generate unsolicited reverse",()=>{
 const v=make(undefined,{speed:250}),s=state(v);s.world.buildings=[{x:1040,y:940,w:80,h:120}];
 for(let i=0;i<30;i++){updateVehicles(s,{...touch,throttle:true},.05);assert.ok(v.speed>=0);assert.ok(v.x<1015);}
});
test("reversing into parked car remains collision safe",()=>{
 const v=make(),b=make(undefined,{id:2,x:936}),s=state(v,b);
 for(let i=0;i<120;i++){updateVehicles(s,{...touch,serviceBrake:true},.05);assert.equal(sweptVehicleContact(v,b,v,v,v.angle),null);}assert.ok(v.x>987&&v.x<1000);
});
test("paused and entry-locked vehicles do not move",()=>{
 const v=make(),s=state(v);s.paused=true;updateVehicles(s,{...touch,throttle:true,steer:1},.05);assert.equal(v.speed,0);assert.equal(v.angle,0);
 s.paused=false;v.entryUntil=2;updateVehicles(s,{...touch,throttle:true,steer:1},.05);assert.equal(v.speed,0);assert.equal(v.angle,0);
});
test("reverse wheel spin and lamps; braking lights in both directions",()=>{
 const v=make(),m=createVehicleMotion(v);updateVehicleMotion(m,{...v,x:995,speed:-80},.05,.3,true);assert.ok(m.spin<0);assert.equal(m.reverse,true);
 updateVehicleMotion(m,{...v,x:994,speed:-20,braking:true},.05,.3,true);assert.ok(m.brake>0);
 updateVehicleMotion(m,{...v,x:994,speed:0,braking:true},.05,.3,true);assert.equal(m.reverse,false);assert.ok(m.brake>0);
});
test("30 and 60 Hz control integration is consistent",()=>{
 const a=make(),b=make();repeat(a,{gas:true,steer:.5},60,1/30);repeat(b,{gas:true,steer:.5},120,1/60);assert.ok(Math.abs(a.speed-b.speed)<7);assert.ok(Math.abs(a.angle-b.angle)<.12);
});
