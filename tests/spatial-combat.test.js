import test from "node:test";
import assert from "node:assert/strict";
import {createInitialState} from "../js/core/state.js";
import {advanceSpatialBullet,updateWeapons} from "../js/weapons/weapons.js";
import {audio} from "../js/audio/audio.js";
import {lockedCameraPose} from "../js/render3d/coordinates.js";
import {shotFromPose} from "../js/physics/spatialAim.js";
const target=(x,y)=>({id:1,x,y,radius:14,hp:100,alive:true,type:"gang",color:"#ffffff"});
const bullet=(x,y,z,vz=0)=>({owner:"player",weaponId:"pistol",x,y,z,vx:2000,vy:0,vz,range:800,traveled:0,color:"#fff",damage:10});
test("height-aware combat damages an aligned target but misses above it",()=>{
 const s=createInitialState();s.enemies=[target(80,0)];
 assert.equal(advanceSpatialBullet(s,bullet(0,0,20),.05),true);assert.equal(s.enemies[0].hp,90);
 assert.equal(advanceSpatialBullet(s,bullet(0,0,90),.05),false);assert.equal(s.enemies[0].hp,90);
});
test("height-aware combat terminates at a wall or ground",()=>{
 const s=createInitialState();s.world.buildings=[{x:45,y:-8,w:3,h:16,districtId:"suburbs"}];s.enemies=[target(80,0)];
 const b=bullet(0,0,20);assert.equal(advanceSpatialBullet(s,b,.05),true);assert.equal(b.x,45);assert.equal(s.enemies[0].hp,100);
 const down={...bullet(0,40,10,-2000),vx:1000};assert.equal(advanceSpatialBullet(s,down,.05),true);assert.ok(Math.abs(down.z)<1e-8);
});
test("locked trigger produces actual upward projectiles; legacy fire remains planar",()=>{
 const s=createInitialState(),muted=audio.muted;audio.muted=true;
 try{
 const p=s.player,aim3d=shotFromPose(s,lockedCameraPose(p.x/16,p.y/16,p.angle,6,-.5,1.5),p.angle,800);
 updateWeapons(s,{aim3d,isFiring:()=>true},.016);
 assert.ok(s.bullets.length>0&&s.bullets.every(b=>b.vz>0&&b.z>aim3d.origin.z));
 s.bullets.length=0;p.fireTimer=0;
 updateWeapons(s,{isFiring:()=>true},.016);
 assert.ok(s.bullets.length>0&&s.bullets.every(b=>b.z===undefined&&b.vz===undefined));
 }finally{audio.muted=muted;}
});
