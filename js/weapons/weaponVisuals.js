import { weaponSession } from "./sandboxSettings.js";

const looks={pistol:[16,2.1,13],silenced:[12,1.4,6],smg:[23,1.8,10],pump:[19,2.2,23],sawedoff:[15,2.6,29],m4:[30,2.3,15],sniper:[45,3.2,22],minigun:[28,1.9,19],rpg:[24,3,22],flamethrower:[12,2,19],vortex:[24,3,20],arcstorm:[18,3,20]};
const look=id=>looks[id]||[13,2,10];
function add(state,e){
  const s=weaponSession(state);
  if(!s.settings.enhanced&&e.kind!=="energy")return;
  const cap=s.settings.reduced?32:96;
  if(s.visuals.length>=cap)s.visuals.splice(0,s.visuals.length-cap+1);
  s.visuals.push({...e,maxLife:e.life});
}
export function recordMuzzle(state,w,x,y,angle){add(state,{kind:"muzzle",x,y,angle,color:w.color,id:w.id,life:w.stealth?.075:.10});}
export function recordImpact(state,x,y,color,id){add(state,{kind:"impact",x,y,color,id,life:.22});}
export function recordEnergy(state,points,type,charge){
  const s=weaponSession(state);
  if(type==="beam")s.visuals=s.visuals.filter(v=>v.kind!=="energy"||v.type!=="beam");
  add(state,{kind:"energy",points,type,charge,life:type==="beam"?.115:.24});
}
export function updateWeaponVisuals(state,dt,wantsFire,w){
  const s=weaponSession(state);
  for(const f of s.visuals)f.life-=dt;
  s.visuals=s.visuals.filter(f=>f.life>0&&(!state.gameOver||f.kind!=="energy"));
  if(s.settings.reduced&&s.visuals.length>32)s.visuals.splice(0,s.visuals.length-32);
  if(!wantsFire||w.energy!=="beam"){s.charge=0;s.visuals=s.visuals.filter(f=>f.kind!=="energy"||f.type!=="beam");}
  else s.charge=Math.min(1,s.charge+dt*1.8);
}
function line(ctx,x1,y1,x2,y2,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function ring(ctx,x,y,r,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
}
export function renderProjectile(ctx,state,b){
  const s=weaponSession(state);
  if(!s.settings.enhanced||b.owner!=="player"||!b.weaponId)return false;
  const [length,width]=look(b.weaponId),tail=Math.min(length,Math.max(0,b.traveled||0));
  ctx.lineCap="round";
  if(b.explosive){
    if(!s.settings.reduced){ctx.globalAlpha=.18;line(ctx,-9,0,-9-tail,0,"#d9d9e8",10);ctx.globalAlpha=.5;line(ctx,-9,0,-9-tail*.65,0,"#ff9f43",5);}
    ctx.globalAlpha=1;ctx.fillStyle="#d9e4ff";ctx.fillRect(-9,-3,15,6);
    ctx.fillStyle="#ff5e3a";ctx.beginPath();ctx.moveTo(6,-4);ctx.lineTo(12,0);ctx.lineTo(6,4);ctx.fill();
    ctx.fillStyle="#fff4ad";ctx.beginPath();ctx.moveTo(-9,-3);ctx.lineTo(-18,0);ctx.lineTo(-9,3);ctx.fill();
  }else{
    if(!s.settings.reduced){ctx.globalAlpha=.15;line(ctx,-tail,0,5,0,b.color,width*4);}
    ctx.globalAlpha=.55;line(ctx,-tail,0,5,0,b.color,width*1.65);
    ctx.globalAlpha=1;line(ctx,-Math.min(5,tail),0,5,0,"#fff8e3",width*.8);
  }
  return true;
}
function drawEnergy(ctx,state,f,reduced,enhanced){
  const a=Math.max(0,f.life/f.maxLife),beam=f.type==="beam",color=beam?"#00f0ff":"#b77bff",width=beam?4+f.charge*3:3;
  for(let i=1;i<f.points.length;i++){
    const p=f.points[i-1],q=f.points[i],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),nodes=[p];
    if(!beam&&d>0){const n=Math.max(2,Math.min(12,Math.ceil(d/30)));
      for(let j=1;j<n;j++){const t=j/n,offset=Math.sin(j*7.3+i*2.1+state.time*43)*Math.min(12,d*.08);nodes.push({x:p.x+dx*t-dy/d*offset,y:p.y+dy*t+dx/d*offset});}}
    nodes.push(q);
    const stroke=(c,w,opacity)=>{ctx.globalAlpha=opacity;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(p.x,p.y);for(const n of nodes.slice(1))ctx.lineTo(n.x,n.y);ctx.stroke();};
    if(enhanced&&!reduced){stroke(color,width*5,a*.09);stroke(color,width*2.5,a*.28);}
    stroke(color,width,a*.92);stroke("#f4ffff",Math.max(1,width*.32),a);
    if(enhanced){ctx.globalAlpha=a*.55;ring(ctx,q.x,q.y,5+(1-a)*15,color,2);}
  }
}
export function renderWeaponVisuals(ctx,state){
  const s=weaponSession(state),p=state.player;
  ctx.save();
  for(const f of s.visuals){
    ctx.save();
    if(f.kind==="energy")drawEnergy(ctx,state,f,s.settings.reduced,s.settings.enhanced);
    else if(s.settings.enhanced){
      const a=Math.max(0,f.life/f.maxLife);ctx.globalAlpha=a;
      if(f.kind==="muzzle"){
        const r=look(f.id)[2],scale=.6+a*.4;ctx.translate(f.x,f.y);ctx.rotate(f.angle);
        if(!s.settings.reduced){ctx.globalAlpha=a*.17;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(0,0,r*scale,0,Math.PI*2);ctx.fill();}
        ctx.globalAlpha=a;ctx.fillStyle=f.color;ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(r*.55,-r*.32);ctx.lineTo(r*scale,0);ctx.lineTo(r*.55,r*.32);ctx.fill();
        ctx.fillStyle="#fff7d4";ctx.fillRect(0,-2,r*.5,4);
      }else{
        const r=(1-a)*(f.id==="sniper"?25:13)+3;ctx.globalAlpha=a*.7;ring(ctx,f.x,f.y,r,f.color,2);
        if(!s.settings.reduced)for(let i=0;i<5;i++){const t=i*1.256+f.x*.07;line(ctx,f.x+Math.cos(t)*r*.65,f.y+Math.sin(t)*r*.65,f.x+Math.cos(t)*r,f.y+Math.sin(t)*r,f.color,1.5);}
      }
    }
    ctx.restore();
  }
  const w=s.selected;
  if(w&&s.settings.experimental&&!state.gameOver&&p.inVehicleId===null){
    ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle="#22243b";ctx.fillRect(12,3,19,9);ctx.fillStyle=w.color;ctx.fillRect(15,4,12,3);ctx.fillRect(28,4,4,6);ctx.fillStyle="#e8ffff";ctx.fillRect(31,5,3,4);
  }else if(s.settings.enhanced&&!state.gameOver&&p.inVehicleId===null&&state.weapons[p.weaponIndex]?.id==="minigun"&&p.spinUp>0){
    ctx.translate(p.x,p.y);ctx.rotate(p.angle);for(let i=0;i<3;i++){const off=Math.sin(state.time*32+i*2.094)*3;line(ctx,16,7+off,30,7+off,"#00f0ff",1.5);}
  }
  ctx.restore();
}
