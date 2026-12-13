import test from "node:test";import assert from "node:assert/strict";
import {vehicleFactory} from "../js/render3d/vehicles/runtime.js";
import {VEHICLE_CATALOG} from "../js/vehicles/vehicleCatalog.js";
test("simulated renderer creates parts, updates LOD, animates doors and wheels, damages and disposes",()=>{
 const resources=[],ctx={fillRect(){},strokeRect(){},fillText(){}};
 class V{constructor(...a){this.set(...a);}set(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}setAll(s){this.set(s,s,s);}scale(s){return new V(this.x*s,this.y*s,this.z*s);}static FromHexString(){return new V(.5,.5,.5);}}
 class Resource{constructor(name){this.name=name;resources.push(this);}dispose(){this.disposed=true;}isDisposed(){return !!this.disposed;}}
 class Node extends Resource{constructor(n){super(n);this.position=new V();this.rotation=new V();this.scaling=new V(1,1,1);}setEnabled(v){this.enabled=v;}dispose(){for(const a of resources)if(a.parent===this&&!a.disposed)a.dispose();super.dispose();}}
 class Texture extends Resource{getContext(){return ctx;}update(){}}
 class Data{applyToMesh(m){m.data=this;}}
 const B={Color3:V,Vector3:V,TransformNode:Node,Mesh:Node,StandardMaterial:Resource,DynamicTexture:Texture,VertexData:Data,MeshBuilder:{CreateDisc:n=>new Node(n),CreateSphere:n=>new Node(n),CreateLines:n=>new Node(n)}};
 const f=vehicleFactory(B,{}),m=VEHICLE_CATALOG[0],e={...m,modelId:m.id,id:1,x:0,y:0,angle:0,speed:0,maxHp:m.hp};const a=f.create(e,2);assert.equal(a.lod,2);const old=a.rig.holder;a.update({...e,x:10,speed:100},.05,{active:true,door:{part:"doorL",angle:1}});assert.equal(a.lod,0);assert.ok(old.disposed);assert.equal(a.rig.nodes.doorL.rotation.y,1);assert.ok(a.rig.nodes.wheelLFSpin.rotation.x!==0);a.update({...e,hp:20},.05,{active:true});assert.equal(a.stage,3);assert.equal(a.rig.smoke.length,3);a.update({...e,hp:0,wrecked:true},.05,{active:true});assert.equal(a.stage,4);a.dispose();f.dispose();assert.ok(resources.every(x=>x.disposed));
});
