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
// Oblique overhead projection: head, torso and legs occupy separate screen bands.
export const CHARACTER_ART_VERSION="2.0";
export function bodyProjection(angle){
 const a=facing8(angle)*Math.PI/4,side=Math.cos(a),front=Math.sin(a);
 return {side,front,halfWidth:Math.abs(side)*3+9,headX:side*2.6};
}
function feet(c,a,pose){
 const p=bodyProjection(pose.heading),swing=pose.step*.85;
 for(const side of [-1,1]){
  const x=side*(Math.abs(p.side)>.8?4.2:5.8),stride=side*swing,fx=x+Math.cos(pose.heading)*stride,fy=15+Math.sin(pose.heading)*stride*.7;
  line(c,x,2,x+Math.cos(pose.heading)*stride*.45,8,"#101522",8);
  line(c,x,2,x+Math.cos(pose.heading)*stride*.45,8,a.pants,5.8);
  line(c,x+Math.cos(pose.heading)*stride*.45,8,fx,fy,"#111725",7);
  line(c,x+Math.cos(pose.heading)*stride*.45,8,fx,fy,a.pants,4.8);
  ellipse(c,fx,fy+1.6,4.3,3.1,"#151e2a","#090e17",1);
  line(c,fx-2,fy+2.2,fx+2,fy+2.2,"#aab5bf",1.1);
 }
}
function torso(c,a,pose){
 const p=bodyProjection(pose.aim),armored=a.style==="armor",w=(Math.abs(p.side)*-2+10.6)+(armored?2.4:0),top=-12;
 poly(c,[[-w+3,top],[-w,top+3],[-w+1,-1],[-6,5],[6,5],[w-1,-1],[w,top+3],[w-3,top]],a.shirt,"#101725",1.5);
 poly(c,[[-w+3,top+1],[-w+1,top+4],[-w+2,-1],[-w+5,-2],[-w+5,top+2]],"#ffffff28");
 poly(c,[[w-1,top+4],[w-2,-1],[5,4],[2,3],[w-5,top+3]],"#07111f35");
 const back=p.front<-.4;
 if(a.style==="dress"){poly(c,[[-7,0],[-10,8],[10,8],[7,0]],a.shirt,"#152030",1);}
 else {rect(c,-6.5,2,13,2.4,"#1a2433");rect(c,-1,2,2.3,2.2,a.accent);}
 if(back){line(c,-w+3,-8,w-3,-8,a.accent,1.7);if(a.accessory==="pack"){poly(c,[[-6,-10],[6,-10],[7,-1],[-7,-1]],a.pants,"#111927",1);line(c,-4,-6,4,-6,a.accent,1);}}
 else{
  if(["coat","hoodie","jacket","suit"].includes(a.style)){poly(c,[[-7,-11],[-2,-4],[0,-8],[2,-4],[7,-11]],a.accent);line(c,0,-7,0,2,"#13283a",1.2);}
  if(a.style==="suit"){poly(c,[[-3,-11],[3,-11],[0,1]],"#f7efdf");line(c,0,-9,0,-2,a.accent,1.5);}
  if(a.style==="vest"){rect(c,-6.5,-10,2.8,11,a.accent);rect(c,3.7,-10,2.8,11,a.accent);}
  if(a.accessory==="sling")line(c,-6,-11,6,2,a.accent,2);
  if(a.accessory==="chain")line(c,-3,-10,3,-10,a.accent,2);
 }
 if(a.style==="uniform"||armored){poly(c,[[-w+2,-11],[w-2,-11],[w-3,1],[-w+3,1]],armored?"#263340":"#30415a","#172331",1);if(armored){for(let i=0;i<3;i++)rect(c,-6,-8+i*3,12,1.6,"#657786");rect(c,-w,-10,4,5,a.pants);rect(c,w-4,-10,4,5,a.pants);}else if(!back){rect(c,-6,-8,3.1,3.4,"#e6ca7a");rect(c,3,-7,3,2,a.accent);}line(c,-w+2,-1,w-2,-1,a.accent,1.2);}
}
function arms(c,a,pose,gun,angle){
 const p=bodyProjection(pose.aim),w=p.halfWidth+(a.style==="armor"?2:0),sleeve=a.style==="tank"?a.skin:a.shirt;
 const ax=Math.cos(angle),ay=Math.sin(angle),kind=weaponArt[gun?.id]?.[2],recoil=pose.recoil*2.5;
 for(const side of [-1,1]){
  const shoulderX=side*w*.85,shoulderY=-9;
  const reach=kind==="sidearm"?7:side<0?9:12;
  const gx=gun?ax*(reach-recoil)-ay*side*2.2:shoulderX+Math.cos(pose.heading)*side*pose.step*.65;
  const gy=gun?ay*(reach-recoil)+ax*side*2.2:4+Math.sin(pose.heading)*side*pose.step*.65;
  const ex=(shoulderX+gx)*.5,ey=(shoulderY+gy)*.5+1.5;
  line(c,shoulderX,shoulderY,ex,ey,"#101725",8);line(c,shoulderX,shoulderY,ex,ey,sleeve,5.8);
  line(c,ex,ey,gx,gy,"#251e21",5.5);line(c,ex,ey,gx,gy,a.skin,4);
  ellipse(c,gx,gy,2.4,2.3,a.skin,"#392c2a",.65);
 }
 if(a.accessory==="case"||a.accessory==="bag"){rect(c,w-1,4,8,9,a.pants);line(c,w+1,3,w+5,3,a.accent,1.5);}
}
function head(c,a,pose){
 const p=bodyProjection(pose.aim),x=p.headX,y=-18;
 ellipse(c,x,y+3,6.8,6.5,"#392b29");
 ellipse(c,x,y,7.8,8.3,a.skin,"#2c2328",1.2);
 ellipse(c,x-p.side*1.8,y-3.5,7.5,5.4,a.hair);
 if(p.front<-.4){ellipse(c,x,y,7.5,7.5,a.hair);line(c,x-3,y-4,x+2,y-5,"#ffffff30",1.2);}
 else{
  if(Math.abs(p.side)<.8){ellipse(c,x-3,y+1,.95,1.05,"#2c2831");ellipse(c,x+3,y+1,.95,1.05,"#2c2831");}
  else{ellipse(c,x+p.side*3.7,y+1,1,1.2,"#2c2831");ellipse(c,x+p.side*7,y+2,1.5,1.7,a.skin);}
  line(c,x-1.5,y+4,x+1.5,y+4,"#694337",.8);
 }
 if(a.hat==="hood"){ellipse(c,x,y-1,9.2,9.5,a.shirt,"#182232",1.1);ellipse(c,x+p.side*1.6,y+1,5.2,6.1,p.front<-.4?a.shirt:a.skin);}
 else if(a.hat==="cap"||a.hat==="helmet"){const h=a.hat==="helmet";ellipse(c,x,y-2,h?9:8,h?8.8:6.7,h?a.pants:a.shirt,"#17212d",1);rect(c,x-6+p.side*2,y+.4,12,3,h?"#111c2b":a.shirt);line(c,x-4+p.side*2,y+1.2,x+4+p.side*2,y+1.2,a.accent,1.5);}
 else if(a.hat==="sunhat"){ellipse(c,x,y-1,12,7.9,"#d2b77e","#836b44",1.2);ellipse(c,x,y-3,7.5,6.5,"#ead7a8","#ac8e59",.8);}
 else if(a.hat==="bandana"){line(c,x-6,y-1,x+6,y-1,a.accent,3);poly(c,[[x-6,y],[x-10,y+4],[x-3,y+1]],a.accent);}
 else if(a.hat==="crown")poly(c,[[x-7,y-5],[x-8,y-12],[x-3,y-8],[x,y-14],[x+3,y-8],[x+8,y-12],[x+7,y-5]],"#ffcf33","#a46c1d",.9);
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
 // A taller 3/4-overhead silhouette changes visual height, not collision or muzzle coordinates.
 const scale=(e.radius||15)/15;
 ellipse(c,2,12,14*scale,6*scale,"#05070b90");ellipse(c,0,14,9*scale,3.4*scale,"#080b1370");
 if(player&&!fallen){c.beginPath();c.ellipse(0,13,15,7,0,0,Math.PI*2);c.strokeStyle=a.accent;c.globalAlpha*=.8;c.lineWidth=1.4;c.stroke();c.globalAlpha/=.8;}
 c.save();c.scale(scale,scale);
 if(fallen){c.translate(0,5);c.rotate(e.angle+Math.PI/2);c.scale(1-.2*fallen,1-.38*fallen);}
 else c.scale(.8+.2*pose.exit,.8+.2*pose.exit);
 c.translate(0,-pose.bob*.75);
 feet(c,a,pose);torso(c,a,pose);arms(c,a,pose,fallen?null:gun,e.angle);head(c,a,pose);
 c.restore();
 // Keep weapon overlay centered on the original world anchor; true aim is unchanged.
 if(gun&&!fallen){c.save();c.rotate(e.angle);weapon(c,gun,pose.recoil);c.restore();}
 if(pose.hit>0&&!fallen){c.globalAlpha*=pose.hit*.55;ellipse(c,0,-8,10.8,13.5,"#ffe6e6");}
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
