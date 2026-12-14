import test from "node:test";
import assert from "node:assert/strict";
import {createInput} from "../js/core/input.js";
import {create3DView} from "../js/render3d/view.js";
import {angleDelta} from "../js/render3d/coordinates.js";

test("locked touch controller keeps aim, movement and fire coherent through gestures",async()=>{
 const rect={left:0,top:0,width:844,height:390,right:844,bottom:390};
 const mk=(r=rect)=>{const cl=new Set(),cap=new Set();return {style:{setProperty(){},removeProperty(){}},children:[],handlers:{},classList:{add:k=>cl.add(k),remove:k=>cl.delete(k),contains:k=>cl.has(k),toggle:(k,b)=>b?cl.add(k):cl.delete(k)},append(...a){this.children.push(...a);},after(){},remove(){},setAttribute(){},addEventListener(n,f){(this.handlers[n]??=[]).push(f);},getBoundingClientRect(){return r;},setPointerCapture(i){cap.add(i);},hasPointerCapture(i){return cap.has(i);},releasePointerCapture(i){cap.delete(i);},dispatch(n,id,x,y){for(const cb of this.handlers[n]||[])cb({pointerId:id,pointerType:"touch",currentTarget:this,clientX:x,clientY:y,type:n,preventDefault(){}});}}};
 const shell=mk(),root=mk(),move=mk({left:10,top:220,width:130,height:130}),aim=mk({left:700,top:220,width:130,height:130}),action=mk(),canvas=mk(),win=mk();win.innerWidth=844;win.innerHeight=390;
 for(const s of [move,aim]){const base=mk({width:130,height:130}),knob=mk();s.querySelector=k=>k===".stick-base"?base:knob;s.knob=knob;}
 const ids={"game-shell":shell,"mobile-controls":root,"stick-move":move,"stick-aim":aim,"btn-mobile-car":action};
 let blocked=false,frames=[];
 const doc={getElementById:k=>ids[k],createElement:()=>mk(),querySelectorAll:()=>blocked?[{classList:{contains:()=>false}}]:[],addEventListener(){}};
 const originals=Object.fromEntries(["window","document","navigator"].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,value] of Object.entries({window:win,document:doc,navigator:{maxTouchPoints:2}}))Object.defineProperty(globalThis,k,{configurable:true,value});
 try{
 const state={player:{x:100,y:100,angle:0,inVehicleId:null,speed:235,radius:15},vehicles:[],enemies:[],pickups:[],world:{buildings:[],pads:[]},camera:{shake:0},paused:false,gameOver:false};
 const input=createInput(canvas,{}),hud={registerHudAction(){return mk();}},events={emit(){}};
 const view=create3DView({state,input,hud,canvas,events},{loadEngine:async()=>({Engine:{isSupported:()=>true}}),makeScene:()=>({setQuality(){},render(dt,yaw,q,opts){frames.push({yaw,opts});},aimPoint(){throw Error("locked mode must not project reticle");},pick(){return {x:100,y:100}},resize(){},dispose(){}})});
 await Promise.resolve();await Promise.resolve();
 assert.ok(view.ready());
 const step=(n=1)=>{for(let i=0;i<n;i++){input.sample(state,.016);view.prepareInput(.016);state.player.x+=input.moveX*3;state.player.y+=input.moveY*3;if(Math.hypot(input.aimX,input.aimY)>.14)state.player.angle=Math.atan2(input.aimY,input.aimX);view.prepareShot(.016);view.render(.016);}};
 const close=(x,y)=>assert.ok(Math.abs(x-y)<.001);
 step();assert.equal(frames.at(-1).opts.locked,true);assert.equal(input.reticlePoint,null);
 canvas.dispatch("pointerdown",1,70,280);canvas.dispatch("pointermove",1,119,280);step(30);
 assert.ok(state.player.y<20);close(state.player.angle,0);close(frames.at(-1).yaw,0);
 canvas.dispatch("pointerdown",2,700,170);canvas.dispatch("pointermove",2,800,170);step();
 close(frames.at(-1).yaw,-.58);close(angleDelta(state.player.angle,frames.at(-1).yaw),0);assert.equal(input.stickMove.id,1);
 const oldPose=frames.at(-1).opts.lockedPose;canvas.dispatch("pointermove",2,800,20);step();assert.ok(input.aim3d.direction.z>0);assert.ok(frames.at(-1).opts.lockedPose.target.y>oldPose.target.y);close(frames.at(-1).opts.lockedPose.position.y,oldPose.position.y);canvas.dispatch("pointermove",2,800,170);step();
 const fire=root.children.find(b=>b.textContent==="FIRE");
 fire.dispatch("pointerdown",3,800,340);step();assert.ok(input.isFiring());assert.ok(frames.at(-1).opts.playerAiming);
 canvas.dispatch("pointerup",2,800,170);fire.dispatch("pointermove",3,830,340);step();
 close(frames.at(-1).yaw,-.754);close(angleDelta(state.player.angle,frames.at(-1).yaw),0);
 fire.dispatch("pointercancel",3,830,340);step();assert.equal(input.isFiring(),false);assert.equal(input.stickMove.id,1);
 canvas.dispatch("pointerup",1,119,280);step(30);close(frames.at(-1).yaw,-.754);assert.ok(Math.hypot(input.moveX,input.moveY)<.012);
 fire.dispatch("pointerdown",4,800,340);fire.dispatch("pointerup",4,800,340);step();assert.equal(input.isFiring(),true);step();assert.equal(input.isFiring(),false);
 canvas.dispatch("pointerdown",5,60,280);canvas.dispatch("pointermove",5,60,230);step(8);blocked=true;state.paused=true;step();
 assert.equal(input.stickMove.id,null);assert.equal(input.isFiring(),false);
 blocked=false;state.paused=false;
 state.vehicles=[{id:77,x:100,y:100,angle:0,name:"Test"}];state.player.inVehicleId=77;step();
 const gas=root.children.find(b=>b.textContent==="GAS"), brake=root.children.find(b=>b.textContent==="BRAKE");
 canvas.dispatch("pointerdown",6,70,280);canvas.dispatch("pointermove",6,111,280);
 gas.dispatch("pointerdown",7,800,325);step();
 assert.ok(input.throttle);assert.ok(input.steer>0);
 const yawBefore=frames.at(-1).yaw;
 gas.dispatch("pointermove",7,780,325);gas.dispatch("pointermove",7,760,325);step();
 assert.notEqual(frames.at(-1).yaw,yawBefore);
 brake.dispatch("pointerdown",8,725,325);step();assert.ok(input.serviceBrake);
 gas.dispatch("lostpointercapture",7,760,325);assert.equal(input.throttle,false);assert.ok(input.serviceBrake);
 input.mobileReset();assert.equal(input.serviceBrake,false);assert.equal(input.steer,0);assert.equal(input.stickMove.id,null);

 }finally{for(const [k,d] of Object.entries(originals))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
});
