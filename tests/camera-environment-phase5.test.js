import test from "node:test";
import assert from "node:assert/strict";
import {cameraVolumes,cameraBoomClearance,cameraShoulderClearance,clipCameraSegment,lockedCameraPose,visualGroundHeight,setVisualGround,clearVisualGround,groundActor,WORLD_SCALE} from "../js/render3d/coordinates.js";
import {environmentBox,setEnvironmentColliders,groundedMeshColliders} from "../js/physics/collision.js";
import {fitBoundsTransform,roadAlignmentTarget,buildingAlignmentTarget} from "../js/render3d/environment/cityScenery.js";
import {shotFromPose} from "../js/physics/spatialAim.js";
const world=()=>({buildings:[],terrainEnabled:true,barrels:[],pads:[]});
const state=w=>({world:w,vehicles:[],enemies:[],player:{x:1000,y:1000}});
const p={x:1000,y:1000};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
test("camera boom remains full length above bench but retracts against tall storefront",()=>{
 const w=world(),s=state(w);setEnvironmentColliders(w,"bench",[environmentBox(950,1000,16,20,"bench")]);close(cameraBoomClearance(p,0,7,3,3,cameraVolumes(s)),7);
 setEnvironmentColliders(w,"shop",[{...environmentBox(950,1000,16,20),maxHeight:5}]);
 assert.ok(cameraBoomClearance(p,0,7,3,3,cameraVolumes(s))<3);
});
test("camera clips at actual building height, not above roof",()=>{
 const w=world();w.buildings=[{x:940,y:970,w:30,h:60,districtId:"suburbs"}];const v=cameraVolumes(state(w));
 assert.ok(cameraBoomClearance(p,0,7,2,2,v)<7);close(cameraBoomClearance(p,0,7,10,10,v),7);
});
test("shoulder clears side obstruction while central boom stays clear",()=>{
 const w=world();setEnvironmentColliders(w,"side",[{...environmentBox(950,980,20,10),maxHeight:6}]);const v=cameraVolumes(state(w));
 close(cameraBoomClearance(p,0,5,3,3,v),5);assert.ok(cameraShoulderClearance(p,0,5,2.2,3,v)<2.2);
});
test("camera respects diagonal sweep and vertical clearance",()=>{
 const v=[{x:945,y:945,w:20,h:20,minHeight:0,maxHeight:3}];
 assert.ok(clipCameraSegment({x:1000,y:1000,z:1.8},{x:900,y:900,z:2},v)<1);
 close(clipCameraSegment({x:1000,y:1000,z:5},{x:900,y:900,z:6},v),1);
});
test("own vehicle does not obstruct its chase camera",()=>{
 const w=world(),s=state(w),car={x:1000,y:1000,w:52,h:26,height:1.4};s.vehicles=[car];
 assert.equal(cameraVolumes(s,car).length,0);assert.equal(cameraVolumes(s).length,1);
});
test("mesh ground bounds retain actual camera height",()=>{
 const mesh={getTotalVertices:()=>8,computeWorldMatrix(){},getBoundingInfo:()=>({boundingBox:{minimumWorld:{x:60,y:.1,z:60},maximumWorld:{x:64,y:5,z:62}}})};
 const [b]=groundedMeshColliders([mesh],"shop");close(b.maxHeight,5);close(b.minHeight,.1);
});
test("raised sidewalk grounds actor while asphalt remains lower",()=>{
 const w=world();setVisualGround(w,[{x1:0,x2:40,y1:0,y2:80,height:.013},{x1:40,x2:60,y1:0,y2:80,height:.09}]);
 close(visualGroundHeight(w,50,20),.09);close(visualGroundHeight(w,20,20),.013);
 const rig={root:{position:{y:0}}};groundActor(rig,w,{x:50,y:20},.05);close(rig.root.position.y,.09);
 groundActor(rig,w,{x:20,y:20},.05);assert.ok(rig.root.position.y>.013&&rig.root.position.y<.09);
 clearVisualGround(w);close(visualGroundHeight(w,50,20),0);
});
test("ramp ground height interpolates and pier patch stays shallow",()=>{
 const w=world();setVisualGround(w,[{x1:0,x2:10,y1:0,y2:10,height:.085,slope:1},{x1:3797,x2:3977,y1:966,y2:1117,height:.025}]);close(visualGroundHeight(w,5,5),.055);close(visualGroundHeight(w,3890,1040),.025);close(visualGroundHeight(w,4020,1040),0);
});
test("road fit terminates exactly at intersection approach edges",()=>{
 const road=roadAlignmentTarget({id:"marked-road",x:3744,y:1452}),junction=roadAlignmentTarget({id:"four-way",x:3744,y:1664});
 close(road.max.z,junction.min.z);close(road.max.x-road.min.x,96*WORLD_SCALE);close(road.max.z-road.min.z,320*WORLD_SCALE);
});
test("replacement model fit maps transformed extents onto canonical building",()=>{
 const b={x:1000,y:1000,w:80,h:120,districtId:"suburbs"},target=buildingAlignmentTarget(b,1,4);
 const bounds={min:{x:60,y:0,z:60},max:{x:65,y:4,z:67}},t=fitBoundsTransform(bounds,target);
 assert.ok(t);for(const k of ["x","y","z"]){close(bounds.min[k]*t.scale[k]+t.offset[k],target.min[k]);close(bounds.max[k]*t.scale[k]+t.offset[k],target.max[k]);}
});
test("degenerate and excessive asset resizing fails safely",()=>{
 assert.equal(fitBoundsTransform({min:{x:0,y:0,z:0},max:{x:0,y:1,z:1}},{min:{x:0,y:0,z:0},max:{x:1,y:1,z:1}}),null);
 assert.equal(fitBoundsTransform({min:{x:0,y:0,z:0},max:{x:1,y:1,z:1}},{min:{x:0,y:0,z:0},max:{x:99,y:1,z:1}}),null);
});
test("locked camera muzzle accounts for sidewalk lift and preserves fixed pitch pivot",()=>{
 const w=world(),s=state(w),pose=lockedCameraPose(62.5,62.5,0,5,.12,1.3,9,3.17);pose.groundHeight=.09;
 close(shotFromPose(s,pose,0).origin.z,1.41/WORLD_SCALE);
 const up=lockedCameraPose(62.5,62.5,0,5,-.4,1.3,9,3.17);close(up.position.y,pose.position.y);close(up.position.x,pose.position.x);
});
test("camera broad phase discards distant geometry without missing nearby obstacle",()=>{
 const w=world(),s=state(w);w.buildings=[{x:940,y:980,w:30,h:40},{x:2000,y:2000,w:200,h:200}];
 setEnvironmentColliders(w,"far",[environmentBox(2500,2500,30,30)]);
 const v=cameraVolumes(s,null,p);assert.equal(v.length,1);assert.ok(cameraBoomClearance(p,0,7,2,2,v)<7);
});
