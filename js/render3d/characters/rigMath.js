// Shared rig contract: rest coordinates, local quaternions and analytic two-bone IK.
export const RIG=[
 ["pelvis",-1,[0,1.08,0]],["spine",0,[0,1.30,0]],["chest",1,[0,1.62,0]],["neck",2,[0,1.92,0]],["head",3,[0,2.07,0]],
 ["clavicleL",2,[-.17,1.76,0]],["upperArmL",5,[-.34,1.75,0]],["forearmL",6,[-.34,1.42,0]],["handL",7,[-.34,1.10,0]],
 ["clavicleR",2,[.17,1.76,0]],["upperArmR",9,[.34,1.75,0]],["forearmR",10,[.34,1.42,0]],["handR",11,[.34,1.10,0]],
 ["thighL",0,[-.17,1.08,0]],["shinL",13,[-.17,.59,0]],["footL",14,[-.17,.12,0]],["toeL",15,[-.17,.07,.15]],
 ["thighR",0,[.17,1.08,0]],["shinR",17,[.17,.59,0]],["footR",18,[.17,.12,0]],["toeR",19,[.17,.07,.15]],
 ["eyeL",4,[-.066,2.18,.135]],["eyeR",4,[.066,2.18,.135]],["jaw",4,[0,2.075,.075]],["grip",12,[.34,1.04,.02]]
];
export const JOINT=Object.fromEntries(RIG.map((b,i)=>[b[0],i]));
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a);
export const norm=a=>mul(a,1/(len(a)||1));
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const QID=[0,0,0,1],qinv=q=>[-q[0],-q[1],-q[2],q[3]];
export function qmul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
export function rotate(q,v){const t=mul(cross(q.slice(0,3),v),2);return add(v,add(mul(t,q[3]),cross(q.slice(0,3),t)));}
export function axis(a,t){return [...mul(a,Math.sin(t/2)),Math.cos(t/2)];}
export function euler(x=0,y=0,z=0){return qmul(axis([0,1,0],y),qmul(axis([1,0,0],x),axis([0,0,1],z)));}
export function fromTo(a,b){a=norm(a);b=norm(b);const d=dot(a,b);if(d<-.99999)return axis(norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),Math.PI);return norm([...cross(a,b),1+d]);}
export const localRest=i=>RIG[i][1]<0?RIG[i][2]:sub(RIG[i][2],RIG[RIG[i][1]][2]);
// Explicit iterative FK avoids recursive allocations and global state.
export function worldJoints(pose){const out=[];for(let i=0;i<RIG.length;i++){const p=RIG[i][1];out.push(p<0?{p:add(localRest(i),pose.offset||[0,0,0]),q:pose.q[i]}:{p:add(out[p].p,rotate(out[p].q,localRest(i))),q:qmul(out[p].q,pose.q[i])});}return out;}
export function solveLimb(pose,upper,lower,end,target,pole,endRotation=QID){
 const w=worldJoints(pose),start=w[upper].p,parent=w[RIG[upper][1]].q,l1=len(localRest(lower)),l2=len(localRest(end)),v=sub(target,start),dist=clamp(len(v),Math.abs(l1-l2)+.002,l1+l2-.002),dir=norm(v);
 let bend=sub(pole,mul(dir,dot(pole,dir)));if(len(bend)<.001)bend=cross(dir,[1,0,0]);bend=norm(bend);
 const along=(l1*l1-l2*l2+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,l1*l1-along*along)),elbow=add(start,add(mul(dir,along),mul(bend,height))),finish=add(start,mul(dir,dist));
 const uq=fromTo(localRest(lower),sub(elbow,start)),lq=fromTo(localRest(end),sub(finish,elbow));
 pose.q[upper]=qmul(qinv(parent),uq);pose.q[lower]=qmul(qinv(uq),lq);pose.q[end]=qmul(qinv(lq),endRotation);
}
