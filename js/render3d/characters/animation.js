import {RIG,JOINT,QID,clamp,euler,solveLimb,worldJoints,sub,len} from "./rigMath.js";
export const CLIPS=Object.freeze({idle:4,walk:1.08,run:.76,sprint:.60,backward:1.06,strafeLeft:.94,strafeRight:.94,turn:.42,start:.18,stop:.22,aim:1.0,recoil:.13,hit:.28,collapse:.65,seated:1,enter:.38,exit:.38,inspect:3,jump:.9,crouch:1,land:.28,vault:.8});
export function newMotion(){return {phase:0,speed:0,forward:0,side:0,aim:0,pitch:0,turn:0,recoil:0,hit:0,death:0,entry:0,exit:0,time:0,state:"idle"};}
const footContacts=new WeakMap();
export function recordFootContact(actor,contact){if(contact)footContacts.set(actor,contact);}
export function consumeFootContact(actor){const c=footContacts.get(actor);footContacts.delete(actor);return c;}
export function crossedFootContact(from,to){
 const a=from/Math.PI,b=(to<from?to+Math.PI*2:to)/Math.PI;
 return Math.floor(b)>Math.floor(a)?(Math.floor(b)%2===0?"left":"right"):null;
}
const approach=(a,b,dt,rate)=>a+(b-a)*(1-Math.exp(-Math.max(0,dt)*rate));
export function updateMotion(m,{dx=0,dy=0,yaw=0,dt=0,aiming=false,elevation=0,shot=false,hit=false,dead=false,turn=0,enter=false,exit=false,seated=false,gait=1}={}){
 const d=Math.hypot(dx,dy),actual=dt>0?d/dt:0,teleport=d>5,velocity=teleport?0:actual;
 const oldPhase=m.phase;
 m.time+=dt;m.speed=approach(m.speed,velocity,dt,velocity<m.speed?25:14);
 if(velocity<.015&&m.speed<.13)m.speed=0;
 const forward=d>.0001?(dx*Math.cos(yaw)+dy*Math.sin(yaw))/d:0,side=d>.0001?(dx*Math.sin(yaw)-dy*Math.cos(yaw))/d:0;
 m.forward=approach(m.forward,forward,dt,18);m.side=approach(m.side,side,dt,18);m.aim=approach(m.aim,aiming?1:0,dt,17);m.pitch=approach(m.pitch,clamp(elevation,-.95,.95),dt,20);m.turn=approach(m.turn,clamp(turn,-1,1),dt,12);
 // Game displacement is intentionally fast; cap cadence to a believable human gait.
 if(!teleport&&!seated&&!dead){
  const cadence=m.speed<.12?Math.abs(m.turn)*.72:clamp(.38+m.speed*.076,.48,1.78);
  const blend=m.speed<.12?1:clamp(velocity/.7,0,1);
  m.phase=(m.phase+dt*cadence*blend*2*Math.PI*Math.max(.82,Math.min(1.15,gait)))%(2*Math.PI);
 }
 m.footContact=!teleport&&!seated&&!dead&&!enter&&!exit&&velocity>.45?crossedFootContact(oldPhase,m.phase):null;
 m.recoil=shot?1:Math.max(0,m.recoil-dt/CLIPS.recoil);m.hit=hit?1:Math.max(0,m.hit-dt/CLIPS.hit);
 m.death=dead?Math.min(1,m.death+dt/CLIPS.collapse):0;m.entry=enter?1:Math.max(0,m.entry-dt/CLIPS.enter);m.exit=exit?1:Math.max(0,m.exit-dt/CLIPS.exit);
 m.state=dead?"collapse":seated?"seated":m.entry>0?"enter":m.exit>0?"exit":m.speed<.12?Math.abs(m.turn)>.25?"turn":"idle":Math.abs(m.side)>.7?m.side>0?"strafeRight":"strafeLeft":m.forward<-.55?"backward":m.speed>16?"sprint":m.speed>8?"run":"walk";
 return m;
}
export function footCycle(phase,reach,lift){
 const p=((phase/(2*Math.PI))%1+1)%1;
 // Stance occupies 62%: foot travels steadily against locomotion; swing lifts.
 if(p<.62)return {travel:reach*(1-2*p/.62),lift:0};
 const t=(p-.62)/.38;return {travel:reach*(-1+2*(t*t*(3-2*t))),lift:lift*Math.sin(Math.PI*t)};
}
export function samplePose(m,{armed=false,weapon="long",preview=null,gripTargets=null,personality=0,driverGrip=null}={}){
 const q=RIG.map(()=>QID.slice()),speed=m.speed,amount=clamp(speed/2,0,1),stride=clamp(speed*.033,.03,.43)*amount,phase=m.phase,aim=m.aim;
 const breathing=Math.sin(m.time*Math.PI*.65)*.009,lean=clamp(speed/23,0,1)*.13*m.forward;
 const pose={q,offset:[0,breathing-(.025+stride*.30)*amount+.014*Math.cos(phase*2)*amount,0],rootTilt:0};
 q[JOINT.spine]=euler(lean*.45,Math.sin(phase)*.06*amount*(1-aim),-m.side*.08*amount);
 q[JOINT.chest]=euler(lean*.35-m.recoil*.08,m.turn*.13,-m.side*.035);
 q[JOINT.head]=euler(-m.pitch*aim*.28,-m.turn*.11,Math.sin(m.time*1.3)*.025*(1-aim));
 for(const [i,s] of ["L","R"].entries()){
  const sign=i?1:-1,f=footCycle(phase+i*Math.PI,stride,.075+stride*.27),turnStep=Math.abs(m.turn)*(1-amount),x=sign*.17+m.side*f.travel*.72+turnStep*.035*Math.sin(phase+i*Math.PI),z=m.forward*f.travel;
  solveLimb(pose,JOINT["thigh"+s],JOINT["shin"+s],JOINT["foot"+s],[x,.12+f.lift*amount+turnStep*.04*Math.max(0,Math.sin(phase+i*Math.PI)),z],[0,0,1],euler(-.19*f.lift,0,m.side*.04));
  const swing=Math.sin(phase+i*Math.PI)*(.22+stride*.5)*amount*(1-aim),ax=sign*.34+sign*.075;
  let target=[ax,1.08+.06*amount, -swing];let pole=[sign*.7,-.2,-.8];
  if(armed){const held=gripTargets?.[i]||(weapon==="sidearm"?[.29+sign*.065,1.33+Math.sin(m.pitch)*.37,.54*Math.cos(m.pitch)]:[i?.30:.12,1.32+Math.sin(m.pitch)*(i?.26:.49),Math.cos(m.pitch)*(i?.43:.65)]);const a=gripTargets?1:Math.max(.24,aim);target=target.map((v,j)=>v*(1-a)+held[j]*a);target[2]-=m.recoil*.045;pole=[sign*.8,-.8,-.15];}
  solveLimb(pose,JOINT["upperArm"+s],JOINT["forearm"+s],JOINT["hand"+s],target,pole,euler(armed?-Math.PI/2-m.pitch*aim:0,0,sign*.1));
 }
 if(!armed&&speed<.2&&personality){const wave=Math.max(0,Math.sin(m.time*.71+personality*1.9))**8;q[JOINT.head]=euler(.07*wave,Math.sin(m.time*.4+personality)*.16*wave);if(personality===2)q[JOINT.chest]=euler(0,.08*wave,.045*wave);}
 if(m.hit>0){q[JOINT.chest]=euler(-m.hit*.23,0,m.hit*.12);q[JOINT.head]=euler(-m.hit*.15);}
 if(m.death){pose.rootTilt=m.death*Math.PI*.48;pose.offset[1]-=m.death*.79;q[JOINT.spine]=euler(.15*m.death);}
 if(m.state==="seated"||preview==="seated"){pose.offset[1]=-.52;for(const s of ["L","R"]){q[JOINT["thigh"+s]]=euler(-1.25);q[JOINT["shin"+s]]=euler(1.6);q[JOINT["foot"+s]]=euler(-.35);}}
 if(driverGrip&&m.state==="seated"){for(const [i,s] of ["L","R"].entries())solveLimb(pose,JOINT["upperArm"+s],JOINT["forearm"+s],JOINT["hand"+s],driverGrip[i],[i?.6:-.6,-.4,-.2],euler(-.8));}
 if(m.entry||m.exit){const k=Math.max(m.entry,m.exit);pose.offset[1]-=.12*k;q[JOINT.spine]=euler(.22*k, .35*k);}
 if(preview==="crouch"){pose.offset[1]=-.29;q[JOINT.spine]=euler(.25);for(const s of ["L","R"])solveLimb(pose,JOINT["thigh"+s],JOINT["shin"+s],JOINT["foot"+s],[s==="L"?-.2:.2,.12,.08],[0,0,1]);}
 if(preview==="jump"||preview==="land"||preview==="vault"){const t=clamp(m.time/CLIPS[preview],0,1);pose.offset[1]+=(preview==="land"?0:.42)*Math.sin(t*Math.PI);for(const s of ["L","R"]){q[JOINT["thigh"+s]]=euler(-.4*Math.sin(t*Math.PI));q[JOINT["shin"+s]]=euler(.7*Math.sin(t*Math.PI));}}
 return pose;
}
export function previewMotion(name,t){const m=newMotion();m.time=t;const cycle=CLIPS[name]||1;m.phase=t/cycle*2*Math.PI;m.speed=({walk:4,run:11,sprint:19,backward:5,strafeLeft:5,strafeRight:5,start:4,stop:3})[name]||0;m.forward=name==="backward"?-1:name.startsWith("strafe")?0:1;m.side=name==="strafeLeft"?-1:name==="strafeRight"?1:0;m.aim=["aim","recoil"].includes(name)?1:0;m.pitch=name==="aim"?Math.sin(t*2)*.55:0;m.recoil=name==="recoil"?1-clamp(t/cycle,0,1):0;m.hit=name==="hit"?1-clamp(t/cycle,0,1):0;m.death=name==="collapse"?clamp(t/cycle,0,1):0;m.turn=name==="turn"?Math.sin(t/cycle*Math.PI):0;if(name==="start")m.speed=5*clamp(t/cycle,0,1);if(name==="stop")m.speed=5*(1-clamp(t/cycle,0,1));if(name==="enter")m.entry=1-clamp(t/cycle,0,1);if(name==="exit")m.exit=1-clamp(t/cycle,0,1);if(name==="inspect"){m.turn=Math.sin(t*2)*.5;m.aim=.25;m.pitch=Math.sin(t*1.5)*.24;}m.state=name;return m;}
