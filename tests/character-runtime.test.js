import test from "node:test";import assert from "node:assert/strict";
import {characterFactory} from "../js/render3d/characters/runtime.js";
test("runtime factory allocates and replaces skin, updates pose, and disposes resources",()=>{
 class V{constructor(...a){this.set(...a);}set(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;return this;}}
 class C extends V{static FromHexString(){return new C(1,1,1);}}
 class Q{constructor(...a){this.values=a;}}
 class Node{constructor(name){this.name=name;this.position=new V();this.rotation=new V();this.scaling=new V(1,1,1);this.enabled=true;this.disposed=false;}setEnabled(v){this.enabled=v;}getChildMeshes(){return [];}dispose(){this.disposed=true;}}
 class Material{dispose(){this.disposed=true;}}
 class Skeleton{constructor(){this.bones=[];}prepare(){}dispose(){this.disposed=true;}}
 class Bone{constructor(n,s){s.bones.push(this);}setRotationQuaternion(q){this.q=q;}setPosition(v){this.p=v;}}
 class VD{applyToMesh(m){m.data=this;}}
 const B={StandardMaterial:Material,Color3:C,Vector3:V,Quaternion:Q,Mesh:Node,TransformNode:Node,VertexData:VD,Skeleton,Bone,Matrix:{Translation:()=>({clone(){return this;}})},Space:{LOCAL:0},MeshBuilder:{CreateDisc:n=>new Node(n),CreateCapsule:n=>new Node(n)}};
 const factory=characterFactory(B,{}),e={x:0,y:0,angle:0,hp:100,appearance:{},fireTimer:0},a=factory.create(e,{player:true});assert.equal(a.skin.meshes.length,3);assert.equal(a.skin.bones.length,25);const old=a.skin;a.setLod(1);assert.ok(old.skeleton.disposed&&old.meshes.every(m=>m.disposed));
 a.animate({...e,x:4,angle:.1},.016,{armed:true,aiming:true,locked:true,elevation:.4,shot:true,weapon:{id:"pistol",role:"SIDEARM"}});assert.ok(a.item.enabled);assert.ok(a.skin.bones.every(b=>b.q.values.every(Number.isFinite)));assert.ok(a.motion.recoil>0);a.dispose();assert.ok(a.root.disposed&&a.skin.skeleton.disposed);factory.dispose();
});
