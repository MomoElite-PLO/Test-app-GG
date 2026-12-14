import {vehicleSpec} from "../../vehicles/vehicleCatalog.js";
import {WORLD_SCALE as S} from "../coordinates.js";
// Indexed smooth coachwork with real wheel arch cutouts. Each independently
// articulated component is emitted in its own local pivot space.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
export function buildVehicleGeometry(v,lod=0){
 const m=vehicleSpec(v),L=(v.w||m.w)*S,W=(v.h||m.h)*S,X=W/2,R=m.wheel,ax=m.axles.map(z=>z*L),c0=m.cabin[0]*L,c1=m.cabin[1]*L,groups=new Map(),pivots={};
 const p=(part,mat)=>{const key=part+":"+mat;if(!groups.has(key))groups.set(key,{part,mat,positions:[],normals:[],uvs:[],indices:[]});return groups.get(key);};
 function surface(part,mat,rows,cols,fn,flip=false){
  const g=p(part,mat),base=g.positions.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const a=fn(i/cols,j/rows);g.positions.push(...a);g.normals.push(0,0,0);g.uvs.push(i/cols,j/rows);}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=base+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;g.indices.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
  // Compute normals only for this connected surface, preserving crisp seams.
  for(let k=g.indices.length-rows*cols*6;k<g.indices.length;k+=3){const a=g.indices[k]*3,b=g.indices[k+1]*3,c=g.indices[k+2]*3,P=g.positions,u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const x of [a,b,c])for(let j=0;j<3;j++)g.normals[x+j]+=n[j];}
  for(let i=base*3;i<g.normals.length;i+=3){const n=norm(g.normals.slice(i,i+3));if(Math.hypot(...n)<.1)n[1]=1;g.normals.splice(i,3,...n);}
 }
 function box(part,mat,x,y,z,w,h,d){
  if(Math.min(w,h,d)<=0)return;const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
  const quads=[[[a,c,g],[b,c,g],[a,e,g],[b,e,g]],[[b,c,f],[a,c,f],[b,e,f],[a,e,f]],[[b,c,g],[b,c,f],[b,e,g],[b,e,f]],[[a,c,f],[a,c,g],[a,e,f],[a,e,g]],[[a,e,g],[b,e,g],[a,e,f],[b,e,f]],[[a,c,f],[b,c,f],[a,c,g],[b,c,g]]];
  for(const q of quads)surface(part,mat,1,1,(u,t)=>q[(t?2:0)+(u?1:0)]);
 }
 function ell(part,mat,x,y,z,rx,ry,rz,n=12,k=6){surface(part,mat,k,n,(u,t)=>{const a=u*Math.PI*2,b=t*Math.PI;return [x+rx*Math.sin(b)*Math.cos(a),y+ry*Math.cos(b),z+rz*Math.sin(b)*Math.sin(a)];},false);}
 const detail=lod===0,mid=lod<2,steps=detail?36:lod===1?17:8,cross=detail?16:lod===1?8:4;
 const endShape=z=>{const t=Math.abs(z/L)*2,round=({exotic:.25,hyper:.22,gt:.18,convertible:.23,compact:.20,muscle:.09,suv:.08,tactical:.055,pickup:.07,sedan:.15}[m.kind]||.15),waist=["hyper","exotic","gt","tuner"].includes(m.kind)?.075:0;return 1-round*Math.pow(t,8)-waist*Math.exp(-Math.pow(z/L*5,2));};
 const width=z=>X*endShape(z);
 const belt=z=>{const t=clamp((z-c1)/(L*.5-c1),0,1),b=clamp((c0-z)/(L*.5+c0),0,1);return Math.max(m.belt+(m.hood-m.belt)*t+(m.tail-m.belt)*b-.065*Math.pow(Math.abs(z/L)*2,12),arch(z)+.065);};
 const arch=z=>{const dz=Math.min(...ax.map(a=>Math.abs(z-a))),r=R*1.10;if(dz>=r+.025)return .16;const y=R+Math.sqrt(Math.max(0,r*r-dz*dz))*.95;return mix(y,.16,clamp((dz-r+.025)/.05,0,1));};
 function top(u,z){return [u*width(z)*.95,belt(z)+.045*(1-u*u),z];}
 // Side body panels, subdivided at the door seams. Arches use analytic
 // semicircle cuts instead of tires embedded in a rectangular shell.
 for(const side of [-1,1]){
  const split=m.doors===4?[c0,(c0+c1)*.5,c1]:[c0,c1],bounds=[-L*.5,...split,L*.5];
  for(let j=0;j<bounds.length-1;j++){const a=bounds[j],b=bounds[j+1],door=j>0&&j<bounds.length-2,part=door?"door"+(side<0?"L":"R")+(m.doors===4&&j===1?"Rear":""):"body",gap=door?.009:0;
   if(door)pivots[part]=[side*X*.94,belt(b),b];
   surface(part,"paint",Math.max(3,Math.ceil(steps*(b-a)/L)),mid?8:4,(u,t)=>{const z=mix(a+gap,b-gap,t),lo=Math.min(belt(z)-.09,arch(z)),y=mix(lo,belt(z),u);return [side*width(z)*( .94+.06*Math.sin(u*Math.PI)) ,y,z];},side<0);
   if(mid){surface(part,"trim",Math.max(2,Math.ceil(steps*(b-a)/L)),1,(u,t)=>{const z=mix(a+gap,b-gap,t);return [side*(width(z)*.962+.006),belt(z)-.045-u*.022,z];},side>0);}
   if(door&&mid){box(part,"chrome",side*(width((a+b)/2)+.01),belt((a+b)/2)-.095,a+(b-a)*.25,.032,.034,.19);box(part,"leather",side*X*.87,(m.belt+.29)/2,(a+b)/2,.065,m.belt-.29,b-a-.04);}
  }
  // Rounded shoulder strips; separate moving doors carry their upper trim.
  for(let j=0;j<bounds.length-1;j++){const a=bounds[j],b=bounds[j+1],door=j>0&&j<bounds.length-2,part=door?"door"+(side<0?"L":"R")+(m.doors===4&&j===1?"Rear":""):"body";
   surface(part,"paint",Math.max(3,Math.ceil(steps*(b-a)/L)),4,(u,t)=>{const z=mix(a+.003,b-.003,t);return [side*width(z)*mix(.94,.79,u),belt(z)+Math.sin(u*Math.PI*.5)*.04,z];},side<0);}
 }
 // Raised wheel-arch edging and dark inset wells.
 if(mid)for(const side of [-1,1])for(const z0 of ax){surface("body","trim",detail?28:14,3,(u,t)=>{const a=Math.PI*t,z=z0+Math.cos(a)*R*1.10,y=R+Math.sin(a)*R*1.05;return [side*(width(z)*.965+.012+Math.sin(u*Math.PI)*.012),y+u*.035,z];},side<0);}
 // Hood and rear deck, curved transverse and longitudinal profiles. Cabin
 // opening stays clear so a seated player and moving doors can be visible.
 for(const [part,a,b] of [["hood",c1,L*.5],["trunk",-L*.5,c0]]){
  if(part==="trunk"&&m.bed){box("body","bed",0,.49,(a+b)/2,W*.77,.06,b-a);for(let j=0;j<6&&mid;j++)box("body","trim",(j-2.5)*W*.112,.53,(a+b)/2,.018,.035,b-a-.08);continue;}
  pivots[part]=[0,belt(part==="hood"?a:b),part==="hood"?a:b];
  surface(part,"paint",Math.max(5,Math.ceil(steps*(b-a)/L)),cross,(u,t)=>top(u*2-1,mix(a+.005,b-.005,t)),true);
 }
 // Front and rear curved fascias with separate recessed grille and lamps.
 for(const sign of [-1,1]){
  const z=sign*L*.5;
  surface("body","paint",8,cross,(u,t)=>{const x=(u*2-1)*width(z)*.95,y=mix(.19,belt(z),t),round=.065*Math.pow(Math.abs(u*2-1),3)+.035*Math.pow(Math.abs(t-.55)*2,2);return [x,y,z-sign*round];},sign<0);
  box("body","trim",0,.27,z-sign*.045,W*.81,.12,.10);
  const grilleW=sign===1?W*({suv:.62,tactical:.65,pickup:.61,muscle:.64,sedan:.48,compact:.39,exotic:.43,hyper:.52}[m.kind]||.46):W*.31;box("body","grille",0,.41,z+sign*.003,grilleW,.13,.035);
  if(mid)for(let k=0;k<(detail?9:5);k++)box("body","chrome",0,.35+k*.013,z+sign*.027,grilleW*.90,.005,.012);
  for(const side of [-1,1]){
   const x=side*W*.34,y=belt(z)-.13,mat=sign===1?"head":"tail";
   if(m.lights==="round"){ell("body","trim",x,y,z+sign*.008,.145,.13,.035,mid?16:8,mid?8:4);ell("body",mat,x,y,z+sign*.033,.111,.10,.027,mid?16:8,mid?8:4);}
   else{const h=m.lights==="blade"?.065:m.lights==="slim"?.082:.13;surface("body",mat,3,detail?12:6,(u,t)=>[x+(u-.5)*W*.24,y+(t-.5)*h+Math.sin(u*Math.PI)*.026,z+sign*(.025-.042*Math.abs(u-.5))],sign<0);if(mid){box("body","chrome",x,y-h*.65,z+sign*.009,W*.245,.018,.028);if(detail)for(let k=0;k<4;k++)box("body",sign===1?"head":"tail",x+(k-1.5)*W*.049,y+.015,z+sign*.042,.032,h*.42,.012);}}
   if(sign===-1&&mid){ell("body","chrome",side*W*.29,.22,z+.01,.08,.062,.105,12,6);ell("body","grille",side*W*.29,.22,z-.082,.056,.042,.018,12,6);}
  }
  surface("body","plate",1,1,(u,t)=>[(u-.5)*.36*(sign===1?1:-1),.31+(t-.5)*.115,z+sign*.065]);if(mid)surface("body","badge",1,1,(u,t)=>[(u-.5)*.22*(sign===1?1:-1),belt(z)-.04+(t-.5)*.055,z+sign*.009]);
 }
 box("body","under",0,.18,0,W*.72,.13,L*.86);
 // Cabin: true sloped windshield and rear glass, independent side glass
 // attached to doors. Opaque roof is omitted for Coastal Spyder.
 const front=c1,back=c0,roofF=mix(c1,c0,.23),roofB=mix(c0,c1,.22),roofW=X*(m.kind==="hyper"?.59:.73),baseW=X*.80;
 function glassEnd(part,z0,z1,y0,y1,flip){surface(part,"glass",detail?8:4,cross,(u,t)=>{const x=(u*2-1)*mix(baseW,roofW,t);return [x,mix(y0,y1,t)+.035*Math.sin(Math.PI*u)*Math.sin(Math.PI*t),mix(z0,z1,t)];},flip);}
 glassEnd("body",front,roofF,m.belt+.035,m.roof-.035,false);
 if(!m.open){glassEnd("body",back,roofB,m.belt+.035,m.roof-.035,true);surface("body","paint",detail?12:6,cross,(u,t)=>{const x=(u*2-1)*roofW,z=mix(roofB,roofF,t);return [x,m.roof+.035*(1-(x/roofW)**2),z];},true);}
 for(const side of [-1,1]){
  const s=side<0?"L":"R";
  // A-pillars and roof rails are actual geometry, independent of glass.
  const pillar=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];surface("body","trim",6,4,(u,t)=>{const k=u*Math.PI*2;return [a[0]+dx*t+.035*Math.cos(k),a[1]+dy*t+.022*Math.sin(k),a[2]+dz*t];},side<0);};
  pillar([side*baseW,m.belt,front],[side*roofW,m.roof,roofF]);
  if(!m.open){pillar([side*baseW,m.belt,back],[side*roofW,m.roof,roofB]);box("body","trim",side*roofW,m.roof-.025,(roofB+roofF)/2,.055,.055,roofF-roofB);
   const split=m.doors===4?(back+front)/2:back;
   for(const [a,b,part] of [[split,front,"door"+s],...(m.doors===4?[[back,split,"door"+s+"Rear"]]:[])]){
    surface(part,"glass",detail?8:4,detail?10:5,(u,t)=>{const z=mix(a+.018,b-.018,u),rz=clamp(z,roofB,roofF);return [side*mix(baseW,roofW,t),mix(m.belt+.048,m.roof-.06,t),mix(z,rz,t)];},side>0);
   }
  }
  if(mid){ell("door"+s,"paint",side*(X+.09),m.belt+.09,front-.10,.13,.065,.105,detail?16:8,6);box("door"+s,"mirror",side*(X+.16),m.belt+.09,front-.16,.018,.080,.11);}
 }
 // Interior visible through glass; separate dashboard, seats and steering.
 box("body","leather",0,.27,(back+front)/2,W*.78,.075,front-back);box("body","trim",0,(m.belt+.27)/2,back+.02,W*.78,m.belt-.27,.07);box("body","trim",0,(m.belt+.27)/2,front-.02,W*.78,m.belt-.27,.07);
 box("body","trim",0,m.belt-.055,front-.09,W*.78,.18,.26);
 box("body","console",0,.47,(back+front)/2,.19,.26,(front-back)*.69);
 for(const side of [-1,1]){
  const x=side*W*.22,z=Math.max(back+.18,front-.64);
  ell("body","leather",x,.39,z,.23,.10,.27,mid?12:8,mid?8:4);ell("body","leather",x,.62,z-.22,.22,.29,.105,mid?12:8,mid?8:4);ell("body","leather",x,.92,z-.25,.13,.12,.075,mid?12:8,6);
  if(m.doors===4){ell("body","leather",x,.40,back+.12,.23,.11,.19,10,5);ell("body","leather",x,.61,back+.02,.23,.25,.08,10,5);}
 }
 pivots.steering=[-W*.22,m.belt+.025,front-.25];
 function torus(part,mat,x,y,z,r,t,axis="x",segments=24,sides=8,wide=t){surface(part,mat,segments,sides,(u,v)=>{const a=v*Math.PI*2,b=u*Math.PI*2,rr=r+t*Math.cos(b);return axis==="x"?[x+wide*Math.sin(b),y+rr*Math.cos(a),z+rr*Math.sin(a)]:[x+rr*Math.cos(a),y+rr*Math.sin(a),z+t*Math.sin(b)];},true);}
 torus("steering","trim",...pivots.steering,.125,.018,"z",mid?20:10,6);box("steering","chrome",...pivots.steering,.20,.025,.025);box("steering","console",...pivots.steering,.08,.07,.05);
 if(detail){for(const side of [-1,1]){const x=side*W*.22,z=mix(back,front,.42);for(let i=0;i<3;i++)box("body","stitch",x+(i-1)*.08,.489,z,.009,.006,.30);for(let i=0;i<3;i++)box("body","stitch",x+(i-1)*.075,.64,z-.113,.009,.33,.006);}for(let j=0;j<3;j++)box("body","dash",-.40+j*.10,m.belt+.051,front-.15,.069,.016,.073);box("body","chrome",0,.62,(back+front)/2,.035,.15,.035);}
 // Tires, sidewalls, visible brake rotors/calipers and class-specific spokes.
 for(const side of [-1,1])for(let j=0;j<2;j++){
  const part="wheel"+(side<0?"L":"R")+(j?"F":"B"),x=side*(X-.065),z=ax[j],tw=m.kind==="suv"||m.kind==="pickup"||m.kind==="tactical"?.25:.21;
  pivots[part]=[x,R,z];const n=detail?40:lod===1?20:10,k=detail?12:lod===1?6:4;
  torus(part,"rubber",x,R,z,R*.79,R*.21,"x",n,k,tw*.51);
  for(const s of [-1,1]){const xx=x+s*tw*.46;surface(part,"rubber",n,3,(u,t)=>{const a=t*Math.PI*2,rr=mix(R*.60,R*.91,u);return [xx,y0(R,rr,a),z+rr*Math.sin(a)];},s<0);}
  const out=x+side*tw*.53;
  torus(part,"chrome",out,R,z,R*.64,.018,"x",n,6);
  if(detail){surface(part,"rotor",n,2,(u,t)=>{const a=t*Math.PI*2,rr=mix(.025,R*.55,u);return [out-side*.025,R+rr*Math.cos(a),z+rr*Math.sin(a)];},side<0);box(part,"caliper",out-side*.014,R+R*.35,z+.07,.028,.10,.085);}
  const style=v.garageBuild?.wheel||m.rim;
  const count=({turbine:9,split:10,classic:5,steel:6,luxury:12,utility:8})[style]||6;
  for(let i=0;i<(mid?count:5);i++){const a=i*Math.PI*2/(mid?count:5),b=a+(style==="turbine"?.24:.05);surface(part,"chrome",2,2,(u,t)=>{const rr=mix(R*.17,R*.61,t),angle=mix(a,b,t)+(u-.5)*(.12+(1-t)*.20);return [out+side*.006,R+rr*Math.cos(angle),z+rr*Math.sin(angle)];},side<0);}
  if(mid)ell(part,"chrome",out,R,z,.034,R*.17,R*.17,mid?12:8,6);
  if(detail){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ell(part,"trim",out+side*.027,R+R*.11*Math.cos(a),z+R*.11*Math.sin(a),.013,.015,.015,6,4);}for(let i=0;i<32;i++){const a=i*Math.PI/16;surface(part,"tread",1,1,(u,t)=>[x+(u-.5)*tw*.86,R+(R+.001)*Math.cos(a+t*.025),z+(R+.001)*Math.sin(a+t*.025)]);}}
 }
 function y0(y,r,a){return y+r*Math.cos(a);}
 // Distinct model signatures, not recolors.
 if(m.kind==="hyper"||m.kind==="tuner"){for(const side of [-1,1])box("body","trim",side*X*.58,m.tail+.14,-L*.40,.075,.28,.10);surface("body","trim",4,10,(u,t)=>[(u-.5)*W*.95,m.tail+.30+.018*Math.sin(u*Math.PI),-L*.43+t*.21],true);}
 if(m.kind==="exotic"||m.kind==="hyper"){for(const side of [-1,1]){box("hood","grille",side*X*.38,m.hood+.025,L*.30,.19,.018,.28);box("body","grille",side*X*.97,m.belt-.18,-L*.23,.024,.15,.36);}}
 if(m.kind==="gt"||m.kind==="sedan"){for(const side of [-1,1])box("body","chrome",side*X*.965,m.belt-.24,0,.025,.026,L*.70);}
 if(m.kind==="compact"){box("body","trim",0,m.tail-.03,-L*.49,W*.76,.07,.10);}
 if(m.kind==="muscle"){box("hood","trim",0,m.hood+.075,L*.30,W*.34,.13,.34);for(const side of [-1,1])box("hood","accent",side*.11,m.hood+.055,L*.34,.15,.016,.65);}
 if(m.kind==="suv"||m.kind==="tactical"){for(const side of [-1,1])box("body","chrome",side*roofW*.89,m.roof+.055,(roofB+roofF)/2,.065,.09,(roofF-roofB)*.86);}
 if(m.bed){for(const side of [-1,1])box("body","trim",side*X*.86,m.tail+.015,(back-L*.5)/2,.10,.07,back+L*.5);box("body","paint",0,.68,-L*.48,W*.81,.35,.08);}
 if(m.police){if(mid)for(const side of [-1,1]){const part="door"+(side<0?"L":"R"),z=m.doors===4?mix(c0,c1,.72):mix(c0,c1,.5);surface(part,"police",1,1,(u,t)=>[side*(width(z)+.009),m.belt-.20+(t-.5)*.22,z+(u-.5)*.46*(side<0?1:-1)],side<0);}box("body","trim",0,m.roof+.055,0,W*.70,.08,.18);box("body","blue",-.24,m.roof+.11,0,W*.29,.09,.17);box("body","red",.24,m.roof+.11,0,W*.29,.09,.17);box("body","trim",0,.37,L*.50+.075,W*.78,.11,.15);for(const side of [-1,1])box("body","trim",side*W*.28,.48,L*.50+.08,.07,.35,.12);}
 if(m.kind==="tactical"){for(const side of [-1,1])box("body","trim",side*X*.96,.47,0,.08,.38,L*.58);box("body","trim",0,.50,L*.50+.10,W*.72,.23,.12);}
 // Far cars retain wheels but collapse fixed body panels into shared draw groups.
 if(lod===2){for(const [key,g] of [...groups])if(!g.part.startsWith("wheel")&&g.part!=="body"){const target=p("body",g.mat),n=target.positions.length/3;target.positions.push(...g.positions);target.normals.push(...g.normals);target.uvs.push(...g.uvs);target.indices.push(...g.indices.map(i=>i+n));groups.delete(key);}for(const key of Object.keys(pivots))if(!key.startsWith("wheel"))delete pivots[key];}
 // Convert each group into pivot-local space. Damage deformation is applied
 // separately at runtime, not baked into model or collision geometry.
 for(const g of groups.values()){const pivot=pivots[g.part];if(pivot)for(let i=0;i<g.positions.length;i++)g.positions[i]-=pivot[i%3];}
 return {groups:[...groups.values()],pivots,dimensions:{length:L,width:W,height:m.height,wheel:R,seat:[-W*.22,.39,Math.max(back+.18,front-.64)]}};
}
export function geometryStats(g){return {vertices:g.groups.reduce((n,x)=>n+x.positions.length/3,0),triangles:g.groups.reduce((n,x)=>n+x.indices.length/3,0),groups:g.groups.length};}

// Fixed damage shapes, computed only when crossing a health band. Rest pose
// arrays stay immutable and are reused by other cars of the same model.
export function damagedPanel(group,pivot,dimensions,stage){
 const pos=group.positions.slice();if(!stage)return {positions:pos,normals:group.normals.slice()};
 const [px,py,pz]=pivot||[0,0,0],L=dimensions.length,W=dimensions.width;
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i]+px,y=pos[i+1]+py,z=pos[i+2]+pz,side=Math.sign(x),strength=[0,.018,.052,.095,.16][stage]||.16;
  const dent=Math.exp(-(((z-L*.32)/(.22*L))**2+((y-.43)/.25)**2))*Math.min(1,Math.abs(x)/(W*.42));
  const rear=Math.exp(-(((z+L*.44)/(.14*L))**2+((y-.45)/.28)**2));
  pos[i]-=side*strength*dent;pos[i+1]-=strength*.50*rear;pos[i+2]-=strength*.55*Math.sign(z)*Math.max(0,(Math.abs(z)/L-.34)/.16);
 }
 const normals=new Array(pos.length).fill(0);for(let j=0;j<group.indices.length;j+=3){const a=group.indices[j]*3,b=group.indices[j+1]*3,c=group.indices[j+2]*3,u=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],v=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const k of [a,b,c])for(let t=0;t<3;t++)normals[k+t]+=n[t];}
 for(let i=0;i<normals.length;i+=3){const n=norm(normals.slice(i,i+3));normals.splice(i,3,...(Math.hypot(...n)<.1?group.normals.slice(i,i+3):n));}return {positions:pos,normals};
}
