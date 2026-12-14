import test from "node:test";import assert from "node:assert/strict";
import {appearanceHD,OUTFITS,SKINS,HAIRSTYLES,HATS,lodFor} from "../js/render3d/characters/design.js";
import {buildCharacterMesh,meshStats} from "../js/render3d/characters/mesh.js";
import {RIG,JOINT,worldJoints,localRest,QID,len,sub,solveLimb} from "../js/render3d/characters/rigMath.js";
import {newMotion,updateMotion,samplePose,previewMotion,CLIPS,footCycle} from "../js/render3d/characters/animation.js";
import {buildMasterGLB} from "../tools/character-glb.mjs";
const close=(x,y,t=1e-6)=>assert.ok(Math.abs(x-y)<t);
test("master appearance retains custom colors and validates malformed saves",()=>{
 const a=appearanceHD({bodyColor:"#00f0ff",trimColor:"#ff4fd8"});assert.equal(a.shirt,OUTFITS[0].shirt);assert.equal(a.accent,OUTFITS[0].accent);
 assert.equal(appearanceHD({bodyColor:"#A12345",skin:7,hat:"beanie"}).shirt,"#A12345");
 assert.equal(appearanceHD({bodyColor:"#A12345",skin:7,hat:"beanie"}).skin,SKINS[7]);
 assert.equal(appearanceHD({outfit:-1,skin:99,hat:"bad",bodyColor:"bad"}).name,"Vice Original");
 assert.equal(appearanceHD(null).name,"Vice Original");
});
function validateMesh(groups){for(const g of Object.values(groups)){
 const n=g.positions.length/3;assert.ok(n>0&&n<65536);assert.equal(g.normals.length,n*3);assert.equal(g.colors.length,n*4);assert.equal(g.uvs.length,n*2);assert.equal(g.joints.length,n*4);assert.equal(g.weights.length,n*4);
 assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite)&&g.colors.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 assert.ok(g.indices.length%3===0&&g.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
 for(let i=0;i<n;i++){const w=g.weights.slice(i*4,i*4+4),j=g.joints.slice(i*4,i*4+4);close(w.reduce((a,b)=>a+b,0),1);assert.ok(w.every(v=>v>=0&&v<=1)&&j.every(v=>Number.isInteger(v)&&v>=0&&v<RIG.length));}
}}
test("all six outfits at all three LODs have finite indexed weighted geometry",()=>{
 for(let outfit=0;outfit<OUTFITS.length;outfit++){const stats=[];for(let l=0;l<3;l++){const g=buildCharacterMesh(appearanceHD({outfit}),l);validateMesh(g);stats.push(meshStats(g).triangles);}assert.ok(stats[0]>stats[1]&&stats[1]>stats[2]);assert.ok(stats[0]<30000);}
});
test("hair, body, face, accessory combinations preserve geometry and weight contract",()=>{
 for(let i=0;i<12;i++){const look=appearanceHD({hairStyle:i,body:i%4,face:i%8,skin:i%8,beard:i%6,glasses:i%5,hat:HATS[i%HATS.length],footwear:i%8});validateMesh(buildCharacterMesh(look,0));}
});
test("25-joint hierarchy has valid parents and rest-pose foot coordinates",()=>{
 assert.equal(RIG.length,25);for(let i=0;i<RIG.length;i++)assert.ok(RIG[i][1]<i);
 const pose={q:RIG.map(()=>QID.slice()),offset:[0,0,0]},w=worldJoints(pose);
 for(let i=0;i<RIG.length;i++)for(let j=0;j<3;j++)close(w[i].p[j],RIG[i][2][j]);
});
test("analytic two-bone IK reaches a feasible foot target",()=>{
 const pose={q:RIG.map(()=>QID.slice()),offset:[0,-.13,0]},target=[-.17,.12,.30];
 solveLimb(pose,JOINT.thighL,JOINT.shinL,JOINT.footL,target,[0,0,1]);assert.ok(len(sub(worldJoints(pose)[JOINT.footL].p,target))<1e-5);
});
test("every animation clip produces finite normalized joint poses",()=>{
 for(const [name,duration] of Object.entries(CLIPS))for(let i=0;i<=20;i++){const t=i*duration/20,p=samplePose(previewMotion(name,t),{armed:name==="aim"||name==="recoil",preview:name});assert.ok(p.offset.every(Number.isFinite));for(const q of p.q){assert.ok(q.every(Number.isFinite));close(Math.hypot(...q),1,1e-5);}assert.ok(worldJoints(p).every(j=>j.p.every(Number.isFinite)));}
});
test("actual motion selects correct gait and caps running cadence",()=>{
 const m=newMotion();for(let i=0;i<90;i++)updateMotion(m,{dx:.30,dt:1/60,yaw:0});assert.equal(m.state,"sprint");assert.ok(m.speed>16);
 for(let i=0;i<90;i++)updateMotion(m,{dy:-.1,dt:1/60,yaw:0});assert.equal(m.state,"strafeRight");
 for(let i=0;i<90;i++)updateMotion(m,{dx:-.1,dt:1/60,yaw:0});assert.equal(m.state,"backward");
 for(let i=0;i<90;i++)updateMotion(m,{dt:1/60});assert.equal(m.state,"idle");assert.ok(m.speed<.12);
});
test("stance and swing have continuous travel and nonnegative lift",()=>{
 const a=footCycle(0,.4,.12),b=footCycle(2*Math.PI*.62,.4,.12),c=footCycle(2*Math.PI,.4,.12);close(a.travel,c.travel);close(b.travel,-.4);close(b.lift,0);assert.ok(footCycle(Math.PI*1.6,.4,.12).lift>0);
});
test("LOD hysteresis prevents boundary thrash",()=>{
 assert.equal(lodFor(22,1,0),0);assert.equal(lodFor(25,1,0),1);assert.equal(lodFor(21,1,1),1);assert.equal(lodFor(19,1,1),0);assert.equal(lodFor(60,1,0),2);
});
test("GLB header, buffer ranges, skin and animation references are valid",()=>{
 const {bytes,json,stats}=buildMasterGLB(),v=new DataView(bytes.buffer);assert.equal(v.getUint32(0,true),0x46546c67);assert.equal(v.getUint32(4,true),2);assert.equal(v.getUint32(8,true),bytes.length);const j=v.getUint32(12,true);assert.equal(v.getUint32(16,true),0x4e4f534a);assert.equal(v.getUint32(24+j,true),0x004e4942);assert.equal(v.getUint32(20+j,true),json.buffers[0].byteLength);assert.equal(28+j+json.buffers[0].byteLength,bytes.length);
 for(const b of json.bufferViews){assert.equal(b.byteOffset%4,0);assert.ok(b.byteOffset+b.byteLength<=json.buffers[0].byteLength);}
 assert.equal(json.skins[0].joints.length,RIG.length);assert.equal(stats.clips,Object.keys(CLIPS).length);assert.equal(json.meshes[0].primitives.length,3);
 for(const a of json.animations)for(const ch of a.channels){assert.ok(ch.target.node<json.nodes.length);const s=a.samplers[ch.sampler];assert.equal(json.accessors[s.input].count,json.accessors[s.output].count);}
 assert.ok(bytes.length<1000000);
});

test("anatomical pilot keeps skin weights bounded and preserves original clothing",()=>{
 for(const outfit of [0,2,6]){
  const look=appearanceHD({outfit,body:1,skin:2,face:3,hat:"none"});
  const base=buildCharacterMesh(look),pilot=buildCharacterMesh(look,0,{realistic:true});
  validateMesh(pilot);
  assert.deepEqual(pilot.cloth,base.cloth);
  assert.notDeepEqual(pilot.skin.positions,base.skin.positions);
  assert.ok(meshStats(pilot).triangles<30000);
 }
});
