import test from "node:test";import assert from "node:assert/strict";
import {localStride,lockedCameraPose,lockedShoulder,lockedLookDelta,AIM_PLANE,swipeDelta,mobileFollowTarget,angleDelta,followAngle,movementIntent,followTarget,worldTo3D,screenVector,modelYaw,buildingHeight,cameraClearDistance,WORLD_SCALE} from "../js/render3d/coordinates.js";
import {BABYLON_URL} from "../js/render3d/loader.js";
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-9);
test("world axes preserve existing coordinates",()=>assert.deepEqual(worldTo3D(160,320,2),{x:10,y:2,z:20}));
test("camera-relative controls and magnitude",()=>{const f=screenVector(0,-1,Math.PI/2);close(f.x,0);close(f.y,1);const r=screenVector(1,0,Math.PI/2);close(r.x,1);close(r.y,0);const q=screenVector(.3,.8,1.12);close(Math.hypot(q.x,q.y),Math.hypot(.3,.8));});
test("model forward matches world angle",()=>{for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){close(Math.sin(modelYaw(a)),Math.cos(a));close(Math.cos(modelYaw(a)),Math.sin(a));}});
test("district height contrast is deterministic",()=>{assert.ok(buildingHeight({districtId:"downtown"},5)>buildingHeight({districtId:"suburbs"},5));assert.equal(buildingHeight({districtId:"docks"},3),buildingHeight({districtId:"docks"},3));});
test("camera obstruction reduces distance but not simulation position",()=>{const p={x:100,y:100};assert.equal(cameraClearDistance(p,0,7,[]),7);assert.ok(cameraClearDistance(p,0,7,[{x:52,y:80,w:15,h:40}])<7);assert.deepEqual(p,{x:100,y:100});});
test("engine is lazy and pinned",()=>assert.ok(BABYLON_URL.includes("babylonjs@9.39.0")));

test("shortest-path camera smoothing wraps across pi",()=>{close(angleDelta(-Math.PI+.1,Math.PI-.1),.2);assert.ok(followAngle(Math.PI-.1,-Math.PI+.1,.1)>Math.PI-.1);});
test("held lateral joystick keeps stable world movement during camera follow",()=>{let yaw=0,basis=null;for(let i=0;i<120;i++){const m=movementIntent(basis,1,0,yaw);basis=m.basis;close(m.x,0);close(m.y,-1);yaw=followAngle(yaw,Math.atan2(m.y,m.x),1/60,8);}assert.ok(Math.abs(angleDelta(-Math.PI/2,yaw))<.001);});
test("movement release and direction change rebase to current camera",()=>{let m=movementIntent(null,1,0,0);m=movementIntent(m.basis,0,-1,-Math.PI/2);close(m.x,0);close(m.y,-1);assert.equal(movementIntent(m.basis,0,0,0).basis,null);});
test("camera follows actual movement and vehicle heading; aim and look can hold",()=>{assert.equal(followTarget({dx:0,dy:5,target:0}),Math.PI/2);assert.equal(followTarget({dx:0,dy:5,aiming:true,target:0}),0);assert.equal(followTarget({vehicleAngle:2,aiming:true,target:0}),2);assert.equal(followTarget({vehicleAngle:2,manual:true,target:0}),0);assert.equal(followTarget({auto:false,dx:0,dy:5,target:0}),0);});

test("swipe delta is direct, scalable and optionally inverted",()=>{const a=swipeDelta(100,40,844,390);close(a.yaw,-.8);close(a.pitch,.16);close(swipeDelta(100,40,390,844,2,true).pitch,-.32);close(swipeDelta(50,20,844,390).yaw,a.yaw/2);});
test("smart camera holds while moving, recenters on release, respects aim and free look",()=>{const a={mode:"smart",moving:true,lastHeading:1,target:0};assert.equal(mobileFollowTarget(a),0);assert.equal(mobileFollowTarget({...a,moving:false,released:true}),1);assert.equal(mobileFollowTarget({...a,moving:false,released:true,manual:true}),0);assert.equal(mobileFollowTarget({...a,moving:false,released:true,aiming:true}),0);assert.equal(mobileFollowTarget({...a,mode:"free",vehicleAngle:2}),0);assert.equal(mobileFollowTarget({...a,vehicleAngle:2}),2);});

test("vertical aim rotates center ray while camera position stays fixed",()=>{for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,.78]){const level=lockedCameraPose(10,20,yaw,6,0,1.5),up=lockedCameraPose(10,20,yaw,6,-.5,1.5),down=lockedCameraPose(10,20,yaw,6,.5,1.5);assert.deepEqual(up.position,level.position);assert.deepEqual(down.position,level.position);close(level.target.y,level.position.y);assert.ok(up.target.y>level.target.y&&down.target.y<level.target.y);close(level.aim.x,Math.cos(yaw));close(level.aim.y,Math.sin(yaw));}});
test("locked camera shoulder clips before wall",()=>{assert.equal(lockedShoulder({x:100,y:100},0,4,1.5,[]),1.5);assert.ok(lockedShoulder({x:100,y:100},0,4,1.5,[{x:30,y:70,w:35,h:16}])<1.5);});
test("locked look precise aim is slower without axis reversal",()=>{const a=lockedLookDelta(100,20,844,390),b=lockedLookDelta(100,20,844,390,1,false,true);close(a.yaw,-.58);close(b.yaw,a.yaw*.62);close(lockedLookDelta(100,20,844,390,1,true).pitch,-a.pitch);});

test("locked gait distinguishes forward, lateral and reverse movement",()=>{close(localStride(5,0,0).forward,1);close(localStride(0,-5,0).side,1);close(localStride(-5,0,0).forward,-1);close(localStride(0,5,Math.PI/2).forward,1);});
