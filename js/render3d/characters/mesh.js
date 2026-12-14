import {mhHeadPositions,mhHeadTriangles} from "../../../assets/realism/character/makehuman-head.js";
import {JOINT,RIG,clamp} from "./rigMath.js";
// Profiled surfaces, vertex-colored tailoring and smoothly weighted elbow/knee bands.
// Rest meshes use +Z forward. Normals are calculated from indexed triangles.
const tint=(hex,k)=>[1,3,5].map(i=>clamp(parseInt(hex.slice(i,i+2),16)/255*k,0,1));
const weights=(a,b,t=0)=>[JOINT[a],JOINT[b||a],0,0,1-t,t,0,0];
export function buildCharacterMesh(look,lod=0,{realistic=false}={}){
 const groups={skin:make(),cloth:make(),trim:make()},n=[24,14,8][lod],detail=lod===0,mid=lod<2;
 const width=[.90,1,1.07,1.15][look.body]||1,face=[1,1.08,.97,1.02,.94,1.06,.98,1.1][look.face]||1,jaw=[1,1.16,.92,1.12,.89,.98,1.07,1.19][look.face]||1;
 function make(){return {positions:[],normals:[],colors:[],uvs:[],joints:[],weights:[],indices:[]};}
 function vertex(g,x,y,z,col,w,u,v){const i=g.positions.length/3;g.positions.push(x,y,z);g.colors.push(...col,1);g.uvs.push(u,v);g.joints.push(...w.slice(0,4));g.weights.push(...w.slice(4));return i;}
 function rings(group,profile,color,bone,segments=n,shape=null){
  const g=groups[group],start=g.positions.length/3;
  for(let i=0;i<profile.length;i++){const [y,rx,rz,cx=0,cz=0,w=weights(bone)]=profile[i];
   for(let j=0;j<segments;j++){const a=j*2*Math.PI/segments,c=Math.cos(a),s=Math.sin(a),p=shape?shape(c,s,y,rx,rz):[rx*c,rz*s];vertex(g,cx+p[0],y,cz+p[1],tint(color,1+.025*Math.cos(a*3)+.025*Math.sin(i*1.7)),w,j/segments,i/(profile.length-1));}
  }
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<segments;j++){const a=start+i*segments+j,b=start+i*segments+(j+1)%segments,c=a+segments,d=b+segments;g.indices.push(a,c,b,b,c,d);}
  for(const i of [0,profile.length-1]){const [y,,,cx=0,cz=0,w=weights(bone)]=profile[i],center=vertex(g,cx,y,cz,tint(color,1),w,.5,.5);for(let j=0;j<segments;j++){const a=start+i*segments+j,b=start+i*segments+(j+1)%segments;g.indices.push(center,...(i===0?[a,b]:[b,a]));}}
 }
 function ell(group,x,y,z,rx,ry,rz,color,bone,segments=mid?16:8,steps=mid?9:5){
  if(lod===1){segments=Math.min(segments,10);steps=Math.min(steps,6);}else if(lod===2){segments=Math.min(segments,8);steps=Math.min(steps,4);}
  const p=[];for(let i=0;i<=steps;i++){const a=-Math.PI/2+.001+(Math.PI-.002)*i/steps;p.push([y+Math.sin(a)*ry,Math.cos(a)*rx,Math.cos(a)*rz,x,z]);}rings(group,p,color,bone,segments);
 }
 const shirt=look.shirt,pants=look.pants,skin=look.skin,accent=look.accent,hair=look.hair,shoe=look.shoe,skirt=["dress","skirt"].includes(look.style),short=look.style==="tropical"||skirt||look.style==="tank",sleeveless=look.style==="vest"||look.style==="tank"||look.style==="dress",long= !short&&!sleeveless;
 // Sculpted continuous pelvis, chest and shoulders; spine weight transitions.
 rings("cloth",[[.98,.245*width,.154,0,0,weights("pelvis")],[1.08,.29*width,.18,0,0,weights("pelvis")],[1.23,.245*width,.166,0,0,weights("pelvis","spine",.45)],[1.38,.254*width,.177,0,.015,weights("spine")],[1.54,.303*width,.19,0,.012,weights("spine","chest",.68)],[1.70,.344*width,.177,0,0,weights("chest")],[1.79,.318*width,.147,0,0,weights("chest")],[1.85,.18,.106,0,0,weights("chest")]],shirt,"chest");
 rings("cloth",[[.98,.259*width,.156],[1.035,.277*width,.173],[1.075,.27*width,.168]],look.style==="bomber"||look.style==="varsity"?accent:pants,"pelvis",n);
 rings("skin",[[1.79,.105,.092],[1.89,.093,.088],[2.04,.099,.096]],skin,"neck",n);
 // The opt-in player pilot uses anatomical MakeHuman topology, not a screen-space portrait.
 if(realistic){
  const g=groups.skin,start=g.positions.length/3,count=mhHeadPositions.length;
  for(let i=0;i<count;i+=3){
   const [ox,oy,oz]=[mhHeadPositions[i]/1000,mhHeadPositions[i+1]/1000,mhHeadPositions[i+2]/1000];
   const x=ox*.198*face,y=1.985+(oy-6.4)*.174,z=(oz-.57)*.174;
   const crease=1-.035*Math.max(0,1-Math.abs(oy-6.78)*11)-.024*Math.abs(ox);
   const neck=clamp((7.00-oy)/.55,0,1);
   vertex(g,x,y,z,tint(skin,crease),weights("head","neck",neck),0,0);
  }
  for(const ix of mhHeadTriangles)g.indices.push(start+ix);
 }
 // Classic fallback has its independent sculpted head for previews and NPCs.
 if(!realistic){
 rings("skin",[[1.99,.071*face*jaw,.067,0,.03],[2.025,.116*face*jaw,.107,0,.026],[2.075,.147*face,.138,0,.014],[2.145,.164*face,.152,0,.002],[2.215,.162*face,.149,0,-.006],[2.29,.138*face,.124,0,-.017],[2.337,.075,.067,0,-.023],[2.35,.012,.013,0,-.023]],skin,"head",n);
 for(const side of [-1,1]){
  ell("skin",side*.158*face,2.14,-.004,.038,.057,.031,skin,"head");
  if(mid){ell("skin",side*.177*face,2.14,.009,.014,.034,.017,tintHex(skin,.82),"head",10,5);
   ell("trim",side*.066*face,2.177,.139,.042,.023,.019,"#eee5d5","head",14,7);
   ell("trim",side*.066*face,2.177,.155,.017,.018,.009,"#687d79","head",12,6);
   ell("trim",side*.066*face,2.177,.163,.009,.012,.004,"#20242b","head",10,5);
   ell("trim",side*.066*face,2.21,.14,.046,.009,.012,hair,"head",12,5);}
 }
 ell("skin",0,2.136,.154,.028+(look.face%3)*.005,.057,.032+(look.face%4)*.003,skin,"head");ell("skin",0,2.102,.174,.037+(look.face%3)*.004,.024,.029,skin,"head");
 if(mid){ell("skin",0,2.062,.134,.050,.010,.016,tintHex(skin,.77),"jaw",14,5);ell("skin",0,2.05,.13,.043,.009,.014,tintHex(skin,.91),"jaw",14,5);}
 }else{
  for(const side of [-1,1]){ell("trim",side*.060*face,2.151,.088,.031,.018,.019,"#e6ded0","head",14,7);ell("trim",side*.061*face,2.152,.105,.011,.012,.007,"#3b4943","head",12,6);}
 }
 // Sculpted hair shell with swept, asymmetric silhouette and layered locks.
 const hs=look.hairStyle||0,close=hs===3||hs===6;
 rings("trim",[[2.176,.163*face,.148,0,-.027],[2.235,.17*face,.155,0,-.018],[2.29,.153*face,.145,0,-.022],[2.345,.112,.10,hs%2?.015:-.014,-.025],[close?2.356:2.385,.032,.045,0,-.03]],hair,"head",n,(c,s,y,rx,rz)=>[rx*c*(1+.04*Math.sin(c*7+hs)),rz*s]);
 if(mid&&!close){
  if([2,9].includes(hs)){const count=detail?12:6;for(let i=0;i<count;i++){const a=i*2.399,r=.105*Math.sqrt((i+.5)/count);ell("trim",Math.cos(a)*r,2.336+.02*Math.cos(i),Math.sin(a)*r-.015,.056,.052,.055,tintHex(hair,.94+(i%3)*.07),"head",detail?12:8,6);}}
  else for(let i=0;i<(detail?7:4);i++){const x=(i-(detail?3:1.5))*.039,crest=hs===4?.115:hs===8?.076:hs===10?.033:hs===7?.052:.061;ell("trim",x+(hs===0?.025:0),2.31+.026*Math.sin(i*.8+hs),hs===10?-.065:.024,.037,crest+(hs%3)*.009,hs===7?.145:.112,tintHex(hair,.94+(i%3)*.07),"head",detail?12:8,6);}
 }
 if(hs===11)ell("trim",0,2.33,-.15,.09,.08,.085,hair,"head");
 if(mid&&look.beard){ell("skin",0,2.045,.082,.105,look.beard===5?.08:.045,.075,tintHex(hair,.88),"jaw");if(look.beard!==3)ell("skin",0,2.085,.153,.056,.013,.018,hair,"head",12,5);}
 // Eyes and glasses remain subtle, not toy-like.
 if(mid&&look.glasses)for(const side of [-1,1]){ell("trim",side*.072,2.177,.164,.048,look.glasses===2?.035:.028,.012,"#25384a","head",14,6);ell("trim",side*.072,2.183,.174,.035,.010,.004,"#8aa6b2","head",10,4);}
 if(look.glasses&&mid)ell("trim",0,2.181,.174,.030,.008,.008,"#263342","head");
 for(const side of [-1,1]){
  const s=side<0?"L":"R",x=side*.17,armX=side*.34;
  // Connected trousers with blended knee weights, taper and cuff.
  const bottom=skirt?.87:short?.58:.145;
  rings("cloth",[[bottom,.089,.09,x,0,weights("shin"+s)],[short?.64:.22,.105,.104,x,0,weights("shin"+s)],[.49,.111,.112,x,0,weights("shin"+s)],[.59,.113,.118,x,0,weights("thigh"+s,"shin"+s,.5)],[.70,.124,.129,x,0,weights("thigh"+s)],[.91,.142*width,.139,x,-.008,weights("thigh"+s)],[1.095,.145*width,.15,x,0,weights("pelvis","thigh"+s,.5)]].sort((a,b)=>a[0]-b[0]).filter(q=>q[0]>=bottom),pants,"thigh"+s,n);
  if(short)rings("skin",[[.13,.072,.078,x,0,weights("shin"+s)],[.31,.089,.091,x,0,weights("shin"+s)],[.50,.102,.10,x,0,weights("shin"+s)],[.60,.104,.104,x,0,weights("thigh"+s,"shin"+s,.5)],...(skirt?[[.88,.127,.128,x,0,weights("thigh"+s)]]:[])],skin,"shin"+s,n);
  ell("trim",x,.075,.073,.119,.073,.212,shoe,"foot"+s,n,8);
  ell("trim",x,.033,.073,.123,.028,.218,look.footwear===5?"#33383d":"#e0e3d9","foot"+s,n,5);
  if(detail)for(let j=0;j<4;j++)ell("trim",x,.126-j*.006,.065+j*.037,.069,.008,.009,tintHex(shoe,.68),"foot"+s,10,4);
  if(look.footwear===2||look.footwear===5)rings("trim",[[.09,.109,.111,x,0],[.185,.10,.105,x,0],[.23,.087,.09,x,0]],shoe,"foot"+s,n);
  // One smoothly deformed arm shell across the elbow, separate sculpted hand.
  const armColor=long?(look.style==="varsity"?accent:shirt):skin;
  rings(long?"cloth":"skin",[[1.10,.062,.064,armX,0,weights("forearm"+s)],[1.18,.076,.080,armX,0,weights("forearm"+s)],[1.34,.088,.087,armX,0,weights("forearm"+s)],[1.42,.087,.088,armX,0,weights("upperArm"+s,"forearm"+s,.5)],[1.51,.098,.092,armX,0,weights("upperArm"+s)],[1.66,.112,.103,armX,0,weights("upperArm"+s)],[1.75,.115,.111,armX-side*.025,0,weights("upperArm"+s)],[1.82,.06,.068,armX-side*.04,0,weights("clavicle"+s,"upperArm"+s,.5)]],armColor,"upperArm"+s,n);
  if(!long&&!sleeveless)rings("cloth",[[1.60,.107,.102,armX],[1.69,.12,.112,armX],[1.79,.112,.1,armX-side*.03]],shirt,"upperArm"+s,n);
  if(long)rings("cloth",[[1.105,.068,.07,armX],[1.16,.075,.076,armX]],accent,"forearm"+s,n);
  ell("skin",armX,1.035,.012,.067,.092,.041,skin,"hand"+s,n,8);
  ell("skin",armX-side*.052,1.05,.034,.029,.052,.027,skin,"hand"+s,12,6);
  if(detail)for(let j=0;j<4;j++)ell("skin",armX+(j-1.5)*.025,.975,.017,.016,.038,.022,skin,"hand"+s,8,5);
  if(detail){ell("cloth",side*.202,.958,.145,.086,.049,.014,tintHex(pants,.81),"pelvis",12,5);ell("cloth",x,.79,-.133,.084,.075,.009,tintHex(pants,.86),"thigh"+s,12,5);}
 }
 // Skirt/dress silhouette: weighted skirt hem blends both hip joints.
 if(skirt){const color=look.style==="dress"?shirt:pants;const profile=[[.73,.31*width,.22,0,0,weights("thighL","thighR",.5)],[.85,.285*width,.195,0,0,weights("pelvis","thighL",.14)],[1.04,.259*width,.172,0,0,weights("pelvis")],[1.15,.245*width,.17,0,0,weights("pelvis","spine",.2)]];rings("cloth",profile,color,"pelvis",n,(c,s,y,rx,rz)=>[rx*c*(1+.035*Math.cos(8*Math.atan2(s,c))),rz*s]);}
 // Distinct occupation silhouettes and accessories attached to existing joints.
 if(look.style==="apron"){ell("cloth",0,1.52,.164,.225,.29,.048,accent,"chest",n,8);ell("cloth",0,1.08,.165,.255,.22,.034,accent,"pelvis",n,8);if(mid)ell("cloth",0,1.13,.194,.115,.07,.012,tintHex(accent,.8),"pelvis",12,5);}
 if(look.style==="coverall"||look.style==="uniform"||look.style==="armor"){rings("trim",[[1.04,.275,.181],[1.08,.282,.185],[1.12,.27,.176]],"#303943","pelvis",n);if(mid){ell("trim",0,1.08,.191,.052,.034,.014,"#A6AEB4","pelvis",12,5);for(const side of [-1,1])ell("cloth",side*.175,.93,.05,.115,.14,.115,tintHex(pants,.76),"thigh"+(side<0?"L":"R"),12,6);}}
 if(look.style==="vest"||look.style==="armor"){for(const side of [-1,1])ell("trim",side*.16,1.59,.181,.034,.225,.021,look.style==="vest"?"#EDE6BA":"#788591","chest",12,6);}
 if(look.style==="coat")rings("cloth",[[.91,.275*width,.18,0,0,weights("pelvis")],[1.04,.29*width,.19,0,0,weights("pelvis")],[1.21,.265*width,.18,0,0,weights("pelvis","spine",.5)]],shirt,"pelvis",n);
 const acc=look.accessory;
 if(acc==="pack"){ell("cloth",0,1.45,-.233,.235,.29,.14,tintHex(pants,.85),"chest",n,8);for(const side of [-1,1])ell("trim",side*.17,1.64,.155,.032,.19,.025,accent,"chest",10,5);}
 if(acc==="bag"||acc==="sling"){ell("cloth",.27,1.09,.075,.12,.18,.10,tintHex(accent,.78),"pelvis",n,7);if(mid)for(let i=0;i<6;i++)ell("trim",-.18+i*.065,1.76-i*.095,.184,.022,.06,.018,tintHex(pants,.65),"chest",8,4);}
 if(acc==="case")ell("trim",.34,.93,.015,.15,.15,.055,"#55493F","handR",n,7);
 if(acc==="camera")ell("trim",0,1.39,.216,.11,.07,.068,"#344454","chest",n,6);
 if(acc==="radio"||acc==="tools")ell("trim",.24,1.12,.095,.055,.105,.045,"#343B42","pelvis",12,6);
 if(acc==="chain"&&mid)for(let i=0;i<7;i++)ell("trim",(i-3)*.025,1.77-.07*Math.sin(i*Math.PI/6),.17,.017,.018,.009,"#D8B66F","chest",8,4);
 if(acc==="watch"&&mid)ell("trim",-.34,1.13,.04,.067,.025,.045,"#ABB8BC","forearmL",12,5);
 // Tailoring: collar, undershirt, zip, pocket piping, cuffs and back emblem.
 ell("cloth",0,1.74,.154,.145,.105,.027,accent,"chest",n,8);
 if(look.style==="hoodie"||look.hat==="hood")ell("cloth",0,1.87,-.111,.19,.15,.13,shirt,"chest",n,10);
 if(mid){
  if(["bomber","varsity","suit","uniform","armor"].includes(look.style)){
   for(const side of [-1,1]){ell("cloth",side*.091,1.752,.131,.069,.09,.035,look.style==="suit"?tintHex(shirt,.72):accent,"chest",12,7);ell("trim",side*.17,1.25,.166,.10,.013,.013,tintHex(shirt,.72),"spine",12,5);}
   for(let i=0;i<7;i++)ell("trim",0,1.14+i*.087,.188,.012,.042,.009,tintHex(accent,.85),i<3?"spine":"chest",8,4);
  }
  if(look.style==="tropical")for(let i=0;i<8;i++){const x=((i%4)-1.5)*.12,y=1.35+Math.floor(i/4)*.23,z=.177*Math.sqrt(Math.max(.18,1-(x/.32)**2));ell("cloth",x,y,z,.029,.035,.006,accent,i<4?"spine":"chest",10,5);}
  if(look.style==="armor"||look.style==="vest")ell("cloth",0,1.51,.157,.27,.29,.06,tintHex(shirt,.72),"chest",n,8);
  if(look.style==="uniform")ell("trim",-.13,1.65,.187,.034,.047,.014,"#c5b37c","chest",12,6);
  if(look.style==="bomber"||look.style==="varsity"){ell("cloth",0,1.59,-.168,.125,.105,.020,accent,"chest",n,8);ell("cloth",0,1.59,-.19,.077,.060,.008,shirt,"chest",16,6);if(detail)for(const side of [-1,1]){ell("cloth",side*.19,1.67,-.149,.10,.013,.007,tintHex(shirt,.70),"chest",12,5);ell("cloth",side*.17,1.13,-.135,.09,.015,.007,tintHex(shirt,.76),"pelvis",12,5);}}
 }
 if(look.hat==="cap"||look.hat==="sunhat"||look.hat==="helmet"||look.hat==="beanie"){
  ell("cloth",0,2.30,-.02,look.hat==="helmet"?.197:.182,.103,.176,look.hat==="helmet"?"#354556":shirt,"head",n,9);
  if(look.hat==="cap"||look.hat==="sunhat")ell("trim",0,2.263,.095,look.hat==="sunhat"?.27:.16,.018,look.hat==="sunhat"?.23:.18,accent,"head",n,5);
 }else if(look.hat==="bandana")rings("cloth",[[2.205,.167,.152],[2.245,.173,.157]],accent,"head",n);
 else if(look.hat==="crown"){rings("trim",[[2.30,.16,.145],[2.35,.17,.15],[2.38,.17,.15]],"#cba45e","head",n);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ell("trim",.147*Math.cos(a),2.405,.135*Math.sin(a),.026,.047,.026,"#e4be6e","head",10,5);}}
 // Compute outward normals in right-handed geometry; Babylon gets explicit normals.
 for(const g of Object.values(groups)){const p=g.positions,normals=new Float32Array(p.length);for(let i=0;i<g.indices.length;i+=3){const a=g.indices[i]*3,b=g.indices[i+1]*3,c=g.indices[i+2]*3,u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]],q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const j of [a,b,c])for(let k=0;k<3;k++)normals[j+k]+=q[k];}for(let i=0;i<p.length;i+=3){const d=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;g.normals.push(normals[i]/d,normals[i+1]/d,normals[i+2]/d);}}
 return groups;
}
function tintHex(hex,k){return "#"+tint(hex,k).map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");}
export function meshStats(groups){return Object.values(groups).reduce((s,g)=>({vertices:s.vertices+g.positions.length/3,triangles:s.triangles+g.indices.length/3}),{vertices:0,triangles:0});}
