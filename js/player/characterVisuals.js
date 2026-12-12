// Procedural articulated sprites. Animation and corpse state are visual-only WeakMaps.
import {facing8,npcLook,playerLook,weaponArt} from "./characterArt.js";
const motions=new WeakMap(),corpses=new WeakMap();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const record=e=>{let m=motions.get(e);if(!m){m={phase:0,speed:0,heading:e.angle||0,hit:-Infinity,shot:-Infinity,entered:-Infinity,exited:-Infinity,look:null,deadAt:null};motions.set(e,m);}return m;};
export function initNPCArt(e,district){record(e).look=npcLook(e.type,e.id,district);}
export function animateMotion(e,previous,dt,time,flags={}){
 const m=record(e),dx=e.x-previous.x,dy=e.y-previous.y,d=Math.hypot(dx,dy);
 const speed=dt>0&&!flags.exit&&!flags.enter?d/dt:0;
 m.speed=speed>0.5?speed:0;if(speed>0.5&&d>.05)m.heading=Math.atan2(dy,dx);
 m.phase=(m.phase+(speed>0.5?d:0)*.18)%(Math.PI*2);m.panic=!!flags.panic;m.aiming=!!flags.aiming;
 if(flags.enter)m.entered=time;if(flags.exit)m.exited=time;
 return m;
}
export function markHit(e,time){record(e).hit=time;}
export function markShot(e,time){record(e).shot=time;}
export function deathPose(state,e){
 const m=record(e);if(m.deadAt!==null)return;m.deadAt=state.time;
 let list=corpses.get(state);if(!list){list=[];corpses.set(state,list);}
 list.push({x:e.x,y:e.y,angle:e.angle,radius:e.radius,type:e.type,look:m.look||npcLook(e.type,e.id),time:state.time});
 if(list.length>48)list.shift();
}
export function animationPose(e,time,m=record(e)){
 const speed=m.speed||0,ratio=speed/(e.speed||100),mode=m.panic?"panic":speed<2?"idle":ratio>1.12?"sprint":ratio>.78?"run":"walk";
 const amp=mode==="idle"?0:mode==="walk"?3.4:mode==="run"?5.2:7;
 const phase=m.phase||0,step=Math.sin(phase)*amp,breath=mode==="idle"?Math.sin(time*2.2+(e.id||0))*.38:Math.abs(Math.cos(phase))*.8;
 return {mode,step,bob:breath,heading:facing8(speed>2?m.heading:e.angle)*Math.PI/4,aim:facing8(e.angle)*Math.PI/4,hit:clamp(1-(time-m.hit)/.18,0,1),recoil:clamp(1-(time-m.shot)/.11,0,1),exit:clamp((time-m.exited)/.24,0,1)};
}
function ellipse(c,x,y,rx,ry,color,stroke=null,w=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}}
function poly(c,pts,color,stroke=null,w=1){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}}
function line(c,x,y,xx,yy,color,w){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=w;c.strokeStyle=color;c.lineCap="round";c.stroke();}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function feet(c,a,pose){c.save();c.rotate(pose.heading);for(const side of [-1,1]){const stride=side*pose.step;const y=side*4.2;line(c,-5,y,-9+stride,y,a.pants,5.4);ellipse(c,-10+stride,y,3.4,2.7,"#131925","#080e18",.7);line(c,-11+stride,y+1.5,-8+stride,y+1.5,"#8492a1",.8);}c.restore();}
function torso(c,a,pose){
 const armored=a.style==="armor",coat=["coat","hoodie","jacket","suit"].includes(a.style),wide=armored?10:8.2;
 poly(c,[[-9,-wide+1],[-3,-wide],[5,-wide+1],[8,-5],[8,5],[5,wide-1],[-3,wide],[-9,wide-1],[-11,3],[-11,-3]],a.shirt,"#101521",1.2);
 poly(c,[[-9,-wide+2],[-3,-wide+1],[5,-wide+2],[4,-wide+4],[-8,-wide+4]],"#ffffff24");
 rect(c,-8,-6,2,12,a.pants);rect(c,-8,-1,2,2,a.accent);
 if(coat){line(c,-5,-.4,5,-.4,a.accent,1.1);poly(c,[[6,-5],[1,-3],[4,0],[7,-1]],a.accent);poly(c,[[6,5],[1,3],[4,0],[7,1]],a.accent);}
 if(a.style==="suit"){poly(c,[[5,-2],[5,2],[-5,.6],[-5,-.6]],"#f3ecdf");line(c,4,0,-4,0,a.accent,1.3);}
 if(a.style==="dress"){poly(c,[[-4,-6],[-14,-8],[-14,8],[-4,6]],a.shirt,"#16202a",.8);line(c,-5,-5,-5,5,a.accent,1);}
 if(a.style==="vest"){rect(c,-6,-7,10,2,a.accent);rect(c,-6,5,10,2,a.accent);}
 if(a.style==="uniform"||armored){rect(c,-5,-7,9,14,armored?"#202b39":"#2b3c54");rect(c,-3,-6,4,4,a.accent);rect(c,-3,2,4,4,"#52677a");if(armored){for(let i=0;i<3;i++)rect(c,-7+i*3,-5,1.7,10,"#435062");}line(c,-7,-8,-7,8,"#131b26",2);rect(c,3,-9,3,2,a.accent);rect(c,3,7,3,2,a.accent);}
 if(a.accessory==="pack"){ellipse(c,-9,0,5,6,a.pants,"#111827");line(c,-11,-4,-11,4,a.accent,1.1);}
 if(a.accessory==="sling")line(c,-7,-6,5,6,a.accent,1.6);
 if(a.accessory==="chain")ellipse(c,3,0,4,4,"#ffffff00",a.accent,1.2);
}
function arms(c,a,pose,gun){
 const kind=gun?(weaponArt[gun.id]?.[2]||"compact"):null,armed=!!gun;
 const sleeve=a.style==="tank"?a.skin:a.shirt;
 for(const side of [-1,1]){const y=side*8.4, swing=armed?0:side*pose.step*.65;
  const reach=kind==="sidearm"?(side<0?9:6):kind==="heavy"||kind==="energy"?(side<0?7:12):kind==="launcher"?(side<0?5:12):side<0?8:13;
  const endX=armed?reach-pose.recoil*2:-1+swing,endY=armed?side*(kind==="heavy"||kind==="energy"?4.1:2.7):y;
  line(c,1,y,endX*.45,y*.85,"#141b26",6.4);line(c,1,y,endX*.45,y*.85,sleeve,4.8);
  line(c,endX*.45,y*.85,endX,endY,a.skin,3.6);ellipse(c,endX,endY,2.1,1.9,a.skin,"#432e28",.45);
 }
 if(a.accessory==="case"||a.accessory==="bag"){rect(c,-4,10,8,5,a.pants);line(c,-2,10,2,10,a.accent,1.3);}
}
function head(c,a,pose){
 ellipse(c,3,-5.5,2.2,1.5,a.skin);ellipse(c,3,5.5,2.2,1.5,a.skin);
 ellipse(c,4.3,0,6.8,5.7,a.skin,"#35252a",.9);
 ellipse(c,2.5,0,5.5,5.3,a.hair);
 poly(c,[[5.8,-5],[8.8,-3.2],[9.6,0],[8.8,3.2],[5.8,5],[7.1,0]],a.skin);
 line(c,8,-2.4,8,-1.3,"#382c2b",.9);line(c,8,1.3,8,2.4,"#382c2b",.9);
 if(a.hat==="hood"){ellipse(c,2,0,6.8,6.6,a.shirt,"#172030",.8);ellipse(c,6,0,3.8,4.2,a.skin);}
 else if(a.hat==="cap"||a.hat==="helmet"){ellipse(c,3.4,0,6.8,6.5,a.hat==="helmet"?a.pants:a.shirt,"#15202d",1);rect(c,7,-4.4,4.5,8.8,a.hat==="helmet"?"#172630":a.shirt);line(c,8,-3,8,3,a.accent,1.1);}
 else if(a.hat==="sunhat"){ellipse(c,3.6,0,9.6,8.6,"#d6be87","#8e7756",1);ellipse(c,3.6,0,6.3,5.6,"#eddaae","#ba9c65",.7);}
 else if(a.hat==="bandana"){line(c,5,-5,5,5,a.accent,2.6);poly(c,[[0,4],[-5,7],[-1,2]],a.accent);}
 else if(a.hat==="crown"){poly(c,[[0,-5],[4,-2],[7,-6],[8,0],[7,6],[4,2],[0,5]],"#ffcf33","#a46c1d",.8);}
}
function weapon(c,w,recoil){const [length,width,kind]=weaponArt[w?.id]||[22,5,"compact"],x=7-recoil*2.5;
 rect(c,x,-width/2,length-8,width,"#202b3b");rect(c,x+2,-width/2+.5,length-12,1.1,"#9aabbc");
 rect(c,x-2,-width/2+1,5,width+1,"#344353");rect(c,x+length-9,-1.1,4,2.2,"#c4d5e2");
 if(kind==="sidearm")rect(c,x+2,1.5,3,4,"#131b27");
 if(kind==="scope")rect(c,x+6,-width/2-2,7,2.5,"#92a0b0");
 if(kind==="heavy"){for(const y of [-2,0,2])line(c,x+9,y,x+length-6,y,"#8093a7",.8);}
 if(kind==="launcher")poly(c,[[x+length-9,-5],[x+length-3,0],[x+length-9,5]],"#7d9270");
 if(kind==="energy"){rect(c,x+4,-2,length-14,4,w.color||"#69e4ef");rect(c,x+length-8,-3,3,6,"#d0f9ff");}
}
export function drawHumanoid(c,e,time,{player=false,weapon:gun=null,appearance=null,pose:override=null,alpha=1,fallen=0}={}){
 const m=record(e),a=appearance||(player?playerLook(e.appearance):m.look||npcLook(e.type,e.id)),pose=override||animationPose(e,time,m);
 c.save();c.globalAlpha*=alpha;c.translate(e.x,e.y);
 // Body dimensions stay tied to the original collision radius.
 const s=(e.radius||15)/15;c.scale(s,s);
 ellipse(c,2.2,3.1,fallen?15:12.6,fallen?7.2:9,"#05070b70");ellipse(c,0,4,8.5,5,"#080b1350");
 if(player&&!fallen){c.beginPath();c.ellipse(0,2,15,12,0,0,Math.PI*2);c.strokeStyle=a.accent;c.globalAlpha*=.55;c.lineWidth=1.1;c.stroke();c.globalAlpha/=.55;}
 if(fallen){c.rotate(e.angle+.65*fallen);c.scale(1+.3*fallen,1-.28*fallen);}
 else c.scale(.8+.2*pose.exit,.8+.2*pose.exit);
 c.translate(-pose.hit*1.8,-pose.bob*.4);
 feet(c,a,pose);
 c.save();c.rotate(pose.aim);torso(c,a,pose);c.restore();
 c.save();c.rotate(gun&&!fallen?e.angle:pose.aim);arms(c,a,pose,fallen?null:gun);c.restore();
 c.save();c.rotate(pose.aim);head(c,a,pose);c.restore();
 // Weapon follows exact game aim, not quantized cosmetic body direction.
 if(gun&&!fallen){c.save();c.rotate(e.angle);weapon(c,gun,pose.recoil);c.restore();}
 if(pose.hit>0&&!fallen){c.globalAlpha*=pose.hit*.55;ellipse(c,0,0,10.8,8.5,"#ffe6e6");}
 c.restore();
}
export function drawCorpses(c,state,view){
 const list=corpses.get(state);if(!list)return;
 for(let i=list.length-1;i>=0;i--){const e=list[i],age=state.time-e.time;if(age>3.6){list.splice(i,1);continue;}if(e.x<view.minX-36||e.x>view.maxX+36||e.y<view.minY-36||e.y>view.maxY+36)continue;
  drawHumanoid(c,e,state.time,{appearance:e.look,alpha:clamp((3.6-age)/.85,0,1),fallen:clamp(age/.24,.03,1),pose:{heading:e.angle,aim:e.angle,step:0,bob:0,hit:0,recoil:0,exit:1}});
 }
}
export function renderPlayerArt(c,state,gun){const p=state.player,m=record(p);if(p.inVehicleId!==null)return;
 if(state.gameOver){if(m.deadAt===null)m.deadAt=state.time;drawHumanoid(c,p,state.time,{player:true,fallen:clamp((state.time-m.deadAt)/.3,.03,1),pose:{heading:p.angle,aim:p.angle,step:0,bob:0,hit:0,recoil:0,exit:1}});return;}
 m.deadAt=null;
 // The original flame path does not emit player:shoot; use its existing timer for visual recoil only.
 if(gun?.isFlame&&p.fireTimer>0&&state.flames?.some(f=>f.life>.40))m.shot=state.time;
 drawHumanoid(c,p,state.time,{player:true,weapon:gun});}
