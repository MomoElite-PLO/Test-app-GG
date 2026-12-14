import {environmentBox,setEnvironmentColliders,groundedMeshColliders} from "../../physics/collision.js";
import {dryCoastPlant} from "./shorelineDeck.js";
import {ensureGLTF} from "../characters/assetLoader.js";
import {replacesPilotPalm} from "./realismProps.js";
import {CELL_SIZE,ROAD_WIDTH} from "../../core/config.js";
import {canTraverse} from "../../map/terrain.js";
import {WORLD_SCALE as S,buildingHeight} from "../coordinates.js";
import {SHOPS,PALETTES,OCEAN_DRIVE,hash,faceOf,planShowcase,propPlan} from "./showcase.js";
// Indexed vertex-color geometry, accumulated by world chunk and material.
// Grounded scenery proxies are published separately from canonical buildings.
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const tint=(h,k)=>"#"+rgb(h).map(v=>Math.round(Math.max(0,Math.min(1,v*k))*255).toString(16).padStart(2,"0")).join("");
const vsub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
export function buildCityGeometry(world,{isolatedBuildings=[],enhanced=true}={}){
 const isolate=new Set(isolatedBuildings);let buildingOwner=null;
 const goldenLights=[],sheltered=[],colliders=[],groundPatches=[],chunks=new Map(),plan=planShowcase(world),props=propPlan(world);
 const useReal=world.realismAssets===true,allPlaster=useReal&&enhanced,hero=plan.shops.find(s=>s.showcase&&s.shopIndex===0);
 const heroPatio=useReal&&hero?props.filter(p=>p.kind==="cafe"&&p.y>=OCEAN_DRIVE.start&&p.y<OCEAN_DRIVE.start+CELL_SIZE).sort((a,b)=>Math.abs(a.y*S-(hero.face.z+hero.u))-Math.abs(b.y*S-(hero.face.z+hero.u)))[0]:null;
 let chunk="0,0",batchOverride=null;
 const select=(x,y)=>chunk=Math.floor(x/(CELL_SIZE*2))+","+Math.floor(y/(CELL_SIZE*2));
 function group(kind){const key=chunk+":"+kind+(buildingOwner===null?"":":"+buildingOwner);if(!chunks.has(key))chunks.set(key,{kind,buildingOwner,positions:[],normals:[],colors:[],uvs:[],indices:[]});return chunks.get(key);}
 function polygon(points,color,kind="solid",uv=null){
  const g=group(batchOverride||kind),i=g.positions.length/3,n=unit(cross(vsub(points[1],points[0]),vsub(points[2],points[0]))),col=rgb(color);if(Math.hypot(...n)<.1){if(points.length===4){polygon([points[0],points[2],points[3]],color,kind,uv?[uv[0],uv[2],uv[3]]:null);}return;}
  points.forEach((p,j)=>{g.positions.push(...p);g.normals.push(...n);g.colors.push(...col,1);g.uvs.push(...(uv?.[j]||[0,0]));});
  for(let j=1;j<points.length-1;j++)g.indices.push(i,i+j,i+j+1);
 }
 function box(x,y,z,w,h,d,color,kind="solid"){
  if(Math.min(w,h,d)<=0)return;
  const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
  polygon([[a,c,g],[b,c,g],[b,e,g],[a,e,g]],color,kind);
  polygon([[b,c,f],[a,c,f],[a,e,f],[b,e,f]],tint(color,.92),kind);
  polygon([[b,c,g],[b,c,f],[b,e,f],[b,e,g]],tint(color,.95),kind);
  polygon([[a,c,f],[a,c,g],[a,e,g],[a,e,f]],tint(color,.88),kind);
  polygon([[a,e,g],[b,e,g],[b,e,f],[a,e,f]],tint(color,1.08),kind);
  polygon([[a,c,f],[b,c,f],[b,c,g],[a,c,g]],tint(color,.82),kind);
 }
 function cylinder(x,y,z,height,top,bottom,color,n=10){
  for(let j=0;j<n;j++){const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n,pt=(t,r,h)=>[x+Math.cos(t)*r,y+h,z+Math.sin(t)*r];polygon([pt(a,bottom,-height/2),pt(a,top,height/2),pt(b,top,height/2),pt(b,bottom,-height/2)],color);polygon([[x,y+height/2,z],pt(b,top,height/2),pt(a,top,height/2)],tint(color,1.06));}
 }
 function shell(x,z,w,d,h,color,rounded=false){
  const b=Math.min(.12,w*.04,d*.04);let p=[[-w/2+b,-d/2],[w/2-b,-d/2],[w/2,-d/2+b],[w/2,d/2-b],[w/2-b,d/2],[-w/2+b,d/2],[-w/2,d/2-b],[-w/2,-d/2+b]];
  if(rounded){
   const r=Math.min(.62,w*.15,d*.15);p=[];
   for(let q=0;q<4;q++){
    const cx=(q<2?1:-1)*(w/2-r),cz=(q===1||q===2?1:-1)*(d/2-r);
    for(let k=0;k<=6;k++){const a=(-1+q)*Math.PI/2+k*Math.PI/12;p.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}
   }
  }
  let wallU=0;
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],pt=(v,y)=>[x+v[0],y,z+v[1]],len=Math.hypot(b[0]-a[0],b[1]-a[1])*.5;
   const finish=allPlaster?"scanned-plaster":rounded?(useReal?"scanned-plaster":"stucco"):"solid";
   const uv=allPlaster?[[wallU+len,0],[wallU,0],[wallU,h*.5],[wallU+len,h*.5]]:rounded?[[0,0],[1,0],[1,h*.45],[0,h*.45]]:null;
   polygon([pt(b,0),pt(a,0),pt(a,h),pt(b,h)],!rounded&&i%2?tint(color,.96):color,finish,uv);wallU+=len;
  }
  polygon(p.slice().reverse().map(v=>[x+v[0],h,z+v[1]]),tint(color,.86));
 }
 const fp=(f,u,y,d)=>[f.x+u*f.ux+d*f.nx,y,f.z+u*f.uz+d*f.nz];
 function panel(f,u,y,w,h,d,color,kind="solid",uv=null){polygon([fp(f,u+w/2,y-h/2,d),fp(f,u-w/2,y-h/2,d),fp(f,u-w/2,y+h/2,d),fp(f,u+w/2,y+h/2,d)],color,kind,uv?[uv[1],uv[0],uv[3],uv[2]]:null);}
 function trim(f,u,y,w,h,depth,color,offset=0){const p=fp(f,u,y,depth/2+offset);box(...p,Math.abs(f.ux)*w+Math.abs(f.nx)*depth,h,Math.abs(f.uz)*w+Math.abs(f.nz)*depth,color);}
 function window(f,u,y,w,h,frame,glass="#52788E",detail=true){
  if(!detail){panel(f,u,y,w+.16,h+.16,.025,frame);panel(f,u,y,w,h,.031,glass,"glass");panel(f,u,y-h/2-.075,w+.22,.055,.035,frame);return;}
  trim(f,u,y,w+.14,h+.14,.08,tint(frame,.83));panel(f,u,y,w,h,.089,glass,"glass");
  if(detail){trim(f,u,y,.055,h,.10,frame,.01);trim(f,u,y+h*.13,w,.047,.10,frame,.01);panel(f,u-w*.24,y+h*.14,w*.12,h*.57,.092,"#A1BFC9","glass");}
  trim(f,u,y-h/2-.08,w+.20,.095,.15,frame);
 }
 function sign(f,u,y,w,h,index,depth=.22){
  const col=index%4,row=Math.floor(index/4),a=(col+.015)/4,b=(col+.985)/4,c=1-(row+.985)/4,d=1-(row+.015)/4;
  panel(f,u,y,w,h,depth,"#FFFFFF","sign",[[b,c],[a,c],[a,d],[b,d]]);
 }
 function awning(f,u,y,w,trimColor,accent,kind){
  const depth=kind==="club"?.40:.65,n=kind==="club"?1:Math.max(4,Math.ceil(w/.48));
  for(let j=0;j<n;j++){const a=u-w/2+j*w/n,b=u-w/2+(j+1)*w/n,c=j%2?trimColor:accent;
   polygon([fp(f,a,y+.22,.07),fp(f,b,y+.22,.07),fp(f,b,y-.06,depth),fp(f,a,y-.06,depth)],c);
   polygon([fp(f,a,y-.06,depth),fp(f,b,y-.06,depth),fp(f,b,y-.22,depth),fp(f,a,y-.22,depth)],tint(c,.92));}
  for(const side of [-1,1])trim(f,u+side*(w/2-.10),y-.16,.055,.11,depth-.03,trimColor);
 }
 // The hero frontage is built out from the existing collision volume. Its
 // apparent recesses are real shallow display bays, never walkable interiors.
 function heroBay(s,h){
  const {face:f,u,width:w,shopIndex}=s;
  const t=(a,y,b,c,d,col,o=0)=>trim(f,u+a,y,b,c,d,col,o);
  const v=(a,y,b,c,d,col,k)=>panel(f,u+a,y,b,c,d,col,k);
  const plaster="#D9B69D",cream="#E0CAB2",jade="#234B41",grout="#A09173",bronze="#564D35";
  const isCafe=shopIndex===0,isRepair=shopIndex===1,upper=Math.min(3.23,h-.11);
  panel(f,u,upper/2,w,upper,.035,isCafe?plaster:isRepair?"#A39A89":"#B5A08C",isCafe&&useReal?"scanned-plaster":"stucco",[[0,0],[w*(isCafe&&useReal?.50:.32),0],[w*(isCafe&&useReal?.50:.32),upper*(isCafe&&useReal?.50:.32)],[0,upper*(isCafe&&useReal?.50:.32)]]);
  for(const [y,col] of [[upper-.12,cream],[upper-.24,"#698779"],[upper-.31,"#9CA18A"]])t(0,y,w,.055,.15,col,.03);
  // Patch discoloration follows the drip line and never crosses the opening.
  for(let k=0;k<25;k++){
   const n=hash(k*247+shopIndex*67),p=((n%100)/100-.5)*(w-.15),y=upper-.63+(n>>>11)%13*.019;
   v(p,y,.064+(n%18)*.011,.014+(n%7)*.009,.039,["#D2AA90","#CDA88E","#C8A48F","#CFAD93"][n%4]);
  }
  const cols=Math.ceil(w/.21),tileW=w/cols;
  t(0,.338,w,.67,.07,grout,.01);
  for(let k=0;k<cols;k++)for(let j=0;j<3;j++){
   const n=hash(k*29+j*107+shopIndex*167),p=(k+.5)*tileW-w/2,y=.13+j*.20;
   panel(f,u+p,y,tileW-.013,.186,.087,["#315747","#34594B","#3F5B4E","#38544B","#294D41","#4B6252"][n%6],"tile",[[0,0],[1,0],[1,1],[0,1]]);
   if(n%9===3)v(p+tileW*.2,y-.068,.033,.025,.090,"#AE8A65");
  }
  t(0,.69,w,.035,.095,jade,.025);
  if(isRepair){
   // Closed corrugated repair front; amber edge suggests a back workbench.
   const ww=w-.56;
   t(0,1.53,ww,2,.07,"#333C3B",.05);
   for(let j=0;j<26;j++){t(0,.61+j*.073,ww-.08,.025,.035,j%4===0?"#596261":"#4F5552",.12);}
   t(-ww*.42,1.5,.045,1.96,.09,"#675B43",.12);
   v(ww*.31,2.43,.16,.04,.172,"#E6B67A","lobby");
   t(0,2.73,ww*.94,.25,.08,"#414745",.075);sign(f,u,2.73,Math.min(ww*.68,2.65),.18,11,.158);
   return;
  }
  const doorW=isCafe?Math.min(1.09,w*.25):Math.min(.88,w*.27);
  const door=-w/2+doorW/2+.25,jamb="#322E25";
  const left=door+doorW/2+.18,right=w/2-.19,c=(left+right)/2,winW=right-left;
  t(door,1.23,doorW+.14,2.36,.075,jamb,.073);
  v(door,1.26,doorW-.09,2.17,.153,isCafe?"#46392D":"#51422F","glass");
  v(door,1.69,doorW-.2,.9,.159,isCafe?"#8C7455":"#DBA46B",isCafe?"glass":"lobby");
  for(const y of [.72,1.12,2.24])t(door,y,doorW,.045,.11,bronze,.115);
  t(door+doorW*.34,1.04,.027,.16,.07,"#D5A76F",.26);
  t(door,.045,doorW+.25,.09,.35,"#AB9479",.025);
  if(winW>.5){
   const depth=.080,glass=.34,low=.70,high=2.57;
   t(c,1.61,winW+.13,1.96,.071,"#584936",.005);
   v(c,1.63,winW-.03,1.82,depth,isCafe?"#61513E":"#584132","glass");
   // Three-dimensional bay; lit ceiling, shallow rear furnishings, sill.
   t(c,high-.06,winW,.055,.29,"#BD9B6B",.041);
   t(c,low+.03,winW,.06,.30,"#90735A",.035);
   for(const edge of [left,right])t(edge,1.64,.09,1.92,.34,bronze,.022);
   const windowFrame="#39382D";
   for(let j=0;j<4;j++)t(left+j*winW/3,1.65,.048,1.85,.043,windowFrame,glass);
   for(const y of [low+.01,high-.025,2.23])t(c,y,winW,.038,.043,windowFrame,glass);
   for(let j=0;j<3;j++){
    const p=left+winW*(j+.5)/3,down=j===1?.04:0;
    if(isCafe){
     t(p,.84,.24,.055,.13,"#86734E",.105);t(p,1.015,.23,.31,.027,"#67573A",.12);
     for(const leg of [-1,1])t(p+leg*.081,.76,.026,.154,.027,"#4A4832",.135);
     t(p+.12,1.06,.32,.043,.14,"#C6A571",.155);
     t(p+.16,1.11,.045,.070,.052,"#EFE3CB",.18);
    }else{
     t(p,.89,.37,.24,.15,"#6C5841",.13);t(p,1.03,.37,.035,.16,"#AD8361",.12);
    }
    t(p,2.40-down,.021,.26,.033,bronze,.12);
    t(p,2.25-down,.19,.075,.11,"#C39A58",.104);
    v(p,2.22-down,.19,.025,.221,"#FADE9F","lobby");
    if(isCafe&&j===1){const [x,y,z]=fp(f,u+p,2.10,.48);goldenLights.push({x,y,z,range:5.4,kind:"cafe"});}
   }
   // Narrow edge glints leave the furniture readable without full transparency.
   for(let j=0;j<3;j++)v(left+j*winW/3+.036,1.73,.021,1.32,.367,"#9D9C7B","glass");
   t(c,.67,winW+.21,.058,.21,jade,.185);
  }
  if(isCafe){
   const awningY=2.76,outer=.67;
   const [x0,,z0]=fp(f,u-w/2,0,.06),[x1,,z1]=fp(f,u+w/2,0,outer);
   sheltered.push({x1:Math.min(x0,x1),z1:Math.min(z0,z1),x2:Math.max(x0,x1),z2:Math.max(z0,z1)});
   const clothUV=[[0,0],[1,0],[1,1],[0,1]],band=w/Math.ceil(w/.18),n=Math.ceil(w/.18);
   for(let j=0;j<n;j++){
    const a=u-w/2+j*band,b=a+band,base=j%5===0?"#CAA98C":"#A15D4E",shade=j%5===0?"#E1BBA1":"#AF6253";
    polygon([fp(f,a,awningY+.17,.07),fp(f,b,awningY+.17,.07),fp(f,b,awningY-.025,.36),fp(f,a,awningY-.025,.36)],shade,"cloth",clothUV);
    polygon([fp(f,a,awningY-.025,.36),fp(f,b,awningY-.025,.36),fp(f,b,awningY-.155,outer),fp(f,a,awningY-.155,outer)],base,"cloth",clothUV);
    const skirt=.096+(j%3===1?.008:0);
    polygon([fp(f,a,awningY-.155,outer),fp(f,b,awningY-.155,outer),fp(f,b,awningY-.155-skirt,outer+.008),fp(f,a,awningY-.155-skirt,outer+.008)],tint(base,.91),"cloth",clothUV);
   }
   sign(f,u,upper-.54,Math.min(1.55,w*.44),.21,0,.153);
  }else{
   sign(f,u,upper-.51,Math.min(1.35,w*.56),.22,3,.151);
   for(const a of [-w*.29,w*.29]){t(a,2.16,.093,.19,.12,bronze,.068);v(a,2.14,.063,.138,.197,"#F5C58B","lobby");}
  }
 }
 function heroService(b,h){
  const f=faceOf(b,3),w=f.width,u=w/2-Math.min(w*.2,1.8),t=(a,y,bw,bh,d,col,o=0)=>trim(f,u+a,y,bw,bh,d,col,o);
  t(0,.98,1.04,1.88,.072,"#62594F",.024);
  t(0,.98,.88,1.79,.053,"#496269",.096);
  t(.27,1.03,.038,.11,.07,"#BA9880",.14);
  for(let n=0;n<6;n++)t(0,.36+n*.044,.34,.013,.025,"#344E55",.16);
  for(let i=0;i<3;i++){
    t(-.68+i*.063,1.57,.034,2.8,.028,"#5D5B4F",.098);
    t(-.12,Math.min(h-.15,2.63+i*.055),1.13,.029,.032,"#61584C",.11);
  }
  t(-.51,1.35,.18,.25,.073,"#8D8370",.12);
  t(.64,2.17,.12,.17,.075,"#593C2F",.07);
  panel(f,u+.64,2.17,.088,.115,.153,"#E9B879","lobby");
  const [x,y,z]=fp(f,u+.64,2.12,.22);goldenLights.push({x,y,z,range:3.1,kind:"sconce"});
 }
 function storefront(s,h){
  if(s.showcase && s.shopIndex<=2){heroBay(s,h);return;}
  const f=s.face,shop=SHOPS[s.shopIndex],u=s.u,w=s.width,top=Math.min(3.05,h-.24),signY=top-.34,doorH=Math.min(2.06,top-.85),winH=doorH-.34,doorW=Math.min(1.10,w*.20),winW=(w-doorW-.78)/2;
  trim(f,u,top/2,w,top,.045,shop.wall);trim(f,u,top-.08,w,.13,.15,shop.trim);
  trim(f,u,.14,w,.28,.12,tint(shop.trim,.76));trim(f,u-w/2+.09,top/2,.18,top,.13,shop.trim);trim(f,u+w/2-.09,top/2,.18,top,.13,shop.trim);
  trim(f,u,signY,w-.35,.54,.20,shop.sign);sign(f,u,signY,w-.43,.49,s.shopIndex,.211);
  if(shop.kind==="garage"){
   trim(f,u,doorH/2,w-.6,doorH,.075,"#455561");for(let j=0;j<11;j++)trim(f,u,.14+j*doorH/11,w-.72,.025,.10,"#A8B4B6");
  }else{
   trim(f,u,doorH/2,doorW+.14,doorH+.12,.085,shop.trim);panel(f,u,doorH/2,doorW,doorH,.091,"#354D60","glass");trim(f,u,doorH*.57,doorW,.055,.11,shop.trim);trim(f,u+doorW*.34,.98,.045,.23,.15,"#D6B77D");
   for(const side of [-1,1]){
    const v=u+side*(doorW/2+.17+winW/2);
    window(f,v,.32+winH/2,winW,winH,shop.trim,shop.kind==="club"?"#5F527D":"#567D8F");
    if(s.showcase){
     // Layer a warm ceiling and floor in shallow perspective behind the
     // existing frame. All geometry is visual, inside the facade envelope.
     const warm=shop.kind==="club"?"#9270AF":shop.kind==="fashion"?"#F1CC9D":"#EDAD65";
     panel(f,v,.31+winH/2,winW*.93,winH*.93,.091,shop.kind==="club"?"#463655":"#5C493D","glass");
     const low=.36,high=.29+winH,outer=winW*.44,inner=winW*.28;
     polygon([fp(f,v-outer,high,.093),fp(f,v+outer,high,.093),fp(f,v+inner,high-.19,.094),fp(f,v-inner,high-.19,.094)],warm,"lobby");
     polygon([fp(f,v-outer,low,.093),fp(f,v+outer,low,.093),fp(f,v+inner,low+.26,.094),fp(f,v-inner,low+.26,.094)],tint(warm,.66),"lobby");
     for(let k=-1;k<=1;k++){const q=v+k*winW*.27;
      panel(f,q,high-.135,Math.min(.2,winW*.12),.045,.095,"#FFF2CC","lobby");
      panel(f,q,high-.28,.021,.19,.096,"#42342D","glass");
      panel(f,q,high-.39,Math.min(.29,winW*.15),.085,.097,k===0?warm:"#E3C9A0","lobby");
     }
     if(shop.kind==="cafe"||shop.kind==="diner"){
      panel(f,v,.86,winW*.86,.12,.099,"#896257","glass");
      for(const j of [-1,1]){panel(f,v+j*winW*.26,.68,winW*.20,.20,.100,shop.trim,"glass");panel(f,v+j*winW*.26,.88,winW*.27,.055,.102,"#F4DABC","lobby");}
     }else if(shop.kind==="motel"){
      panel(f,v,.87,winW*.77,.21,.099,"#799195","glass");
      panel(f,v,.99,winW*.80,.045,.101,"#FFE4AA","lobby");
     }
     panel(f,v+winW*.31,.37+winH*.49,winW*.052,winH*.81,.104,"#8DA1A8","glass");
     trim(f,v,.32+winH/2,.038,winH,.107,shop.trim,.01);
    }
    // Graphic displays behind glass: product silhouettes, menu cards, shelves.
    for(let k=0;k<4;k++){const q=v+(k-1.5)*winW*.20,colors=[shop.accent,"#E5D5B5",shop.trim,"#A8C7C7"];panel(f,q,.54+(k%2)*.14,winW*.14,.32+(k%2)*.17,.095,colors[k],"glass");}
    panel(f,v,.43,winW*.92,.055,.098,"#E7D9C1","glass");
    if(shop.kind==="fashion")for(let k=0;k<3;k++){const q=v+(k-1)*winW*.26;panel(f,q,1.22,.16,.42,.099,["#D4B2A7","#E4D8B8","#7EA8AA"][k],"glass");}
    if(shop.kind==="diner"||shop.kind==="cafe")panel(f,v,1.38,winW*.55,.25,.100,"#D2D6B6","glass");
    if(shop.kind==="market")for(let k=0;k<5;k++)panel(f,v+(k-2)*winW*.14,.84,.105,.16,.100,["#C76F4B","#D9BB56","#80A87B"][k%3],"glass");
   }
   if(["cafe","diner","market","barber","motel"].includes(shop.kind))awning(f,u,doorH+.11,w-.28,shop.trim,shop.wall,shop.kind);
   if(shop.kind==="club"){awning(f,u,doorH+.12,w-.25,shop.trim,shop.accent,"club");trim(f,u,doorH+.06,w-.32,.045,.08,shop.accent,.39);}
   if(shop.kind==="pharmacy"){trim(f,u+w*.36,top-.7,.15,.48,.12,"#E9F1DB",.10);trim(f,u+w*.36,top-.7,.43,.14,.12,"#E9F1DB",.10);}
   if(shop.kind==="barber"){for(let j=0;j<9;j++)trim(f,u-w*.41,.93+j*.11,.12,.075,.15,["#BD555E","#F3E8D6","#365C79"][j%3],.13);}
  }
  // Small wall lamps and door threshold stay on facade edge.
  for(const side of [-1,1]){trim(f,u+side*(doorW/2+.08),doorH-.15,.09,.17,.13,"#E0BB7E",.08);}
 }
 world.buildings.forEach((b,i)=>{
  buildingOwner=isolate.has(i)?i:null;
  select(b.x,b.y);const x=(b.x+b.w/2)*S,z=(b.y+b.h/2)*S,w=b.w*S,d=b.h*S,h=buildingHeight(b,i),district=b.districtId,palette=PALETTES[district]||PALETTES.suburbs,base=palette[hash(i+71)%palette.length],edge=tint(base,1.12),dark=tint(base,.72),featured=plan.featured.has(i),commercial=plan.byBuilding.get(i)||[];
  const hero=commercial.some(s=>s.showcase&&s.shopIndex===0);
  shell(x,z,w,d,h,hero?"#D4B9A2":base,hero);
  box(x,h+.06,z,w+.06,.12,d+.06,edge);box(x,h+.135,z,w*.84,.08,d*.84,tint(base,.79));
  // Upper architecture. Distinct city families, spaced windows, sills and trim.
  const floorH=district==="downtown"?2.65:2.35;
  for(let side=0;side<4;side++){
   const f=faceOf(b,side),isShop=commercial.some(s=>s.side===side),count=Math.max(1,Math.min(featured?8:4,Math.floor(f.width/2.4))),gap=f.width/(count+1),frame=district==="downtown"?"#B4C5CD":edge;
   trim(f,0,.19,f.width,.38,.08,dark);
   const low=isShop?3.6:1.38;
   for(let y=low;y+ .55<h-.20;y+=floorH){
    trim(f,0,y+.76,f.width,.085,.10,edge);
    for(let j=0;j<count;j++){const u=(j-(count-1)/2)*gap;window(f,u,y,Math.min(1.24,gap*.64),district==="downtown"?1.25:.99,frame,district==="downtown"?"#52748B":"#66899A",featured||isShop);}
   }
   if(district==="ocean_beach"||district==="little_havana"){
    for(const u of [-f.width/2+.20,f.width/2-.20])trim(f,u,h*.53,.23,h*.88,.13,edge);
    if(featured&&side===0)for(let j=0;j<3;j++){const u=(j-1)*f.width/3;trim(f,u,h-.26,Math.min(2.2,f.width/4),.18,.25,edge);}
   }else if(district==="docks"){for(let j=0;j<count;j++)trim(f,(j-(count-1)/2)*gap,h*.55,.12,h*.78,.10,dark);}
   else if(district==="suburbs"){trim(f,0,h-.22,f.width,.17,.15,edge);}
   if(featured&&side===0&&h>6){for(let j=0;j<3;j++){const u=(j-1)*f.width/3;trim(f,u,4.1,1.8,.12,.30,edge);for(let k=0;k<5;k++)trim(f,u+(k-2)*.36,4.45,.035,.56,.075,"#6B7D84",.25);trim(f,u,4.76,1.83,.065,.075,"#6B7D84",.25);}}
  }
  for(const s of commercial)storefront(s,h);
  if(hero)heroService(b,h);
  if(h>5){box(x-w*.20,h+.12,z-d*.20,Math.min(w*.19,1.4),.12,Math.min(d*.19,1.4),"#82929B");}
 });
 buildingOwner=null;
 // Showcase-only raised curb and pavers, crossing markings and promenade.
 // Render at a few centimetres above the baked atlas; no physics change.
 const road=OCEAN_DRIVE.roadX,edge=ROAD_WIDTH/2;
 for(let row=3;row<=4;row++){
  const y0=row*CELL_SIZE,center=y0+CELL_SIZE/2;select(road,center);
  box(road*S,.007,center*S,ROAD_WIDTH*S,.012,CELL_SIZE*S,"#505660");
  groundPatches.push({x1:road-edge,x2:road+edge,y1:y0,y2:y0+CELL_SIZE,height:.013});
  for(const side of [-1,1]){
   const px=road+side*(edge+8),width=16*S;
   box(px*S,.045,center*S,width,.09,(CELL_SIZE-ROAD_WIDTH)*S,"#D5C7AF");
   groundPatches.push({x1:px-8,x2:px+8,y1:y0+edge,y2:y0+CELL_SIZE-edge,height:.09});
   box((road+side*(edge+1))*S,.065,center*S,.13,.13,(CELL_SIZE-ROAD_WIDTH)*S,"#B1ADA0");
   for(let j=0;j<16;j++){const y=y0+edge+10+j*20;box(px*S,.093,y*S,width-.03,.009,.012,"#A99E8B");}
   box((road+side*(edge-3))*S,.017,center*S,.035,.009,(CELL_SIZE-ROAD_WIDTH)*S,"#C5C3B6");
  }
  for(let j=0;j<10;j++){const y=y0+edge+14+j*32;box(road*S,.018,y*S,.055,.01,.85,"#E6C77D");}
  for(const y of [y0+edge+7,y0+CELL_SIZE-edge-7]){
   for(let j=0;j<8;j++)box((road-38+j*10.8)*S,.024,y*S,.36,.012,.68,"#E8E4D7");
   box(road*S,.024,(y+(y<center?12:-12))*S,5.2,.012,.07,"#E8E4D7");
  }
  // Subtle original asphalt patches, gutter grates and tactile paving.
  for(let j=0;j<14;j++){const t=hash(row*137+j*31),x=road-35+t%70,y=y0+56+((t>>>8)%292);box(x*S,.014,y*S,.18+(t%5)*.065,.003,.29+((t>>>4)%6)*.065,j%2?"#545B64":"#4B515B");}
  for(const side of [-1,1]){for(let j=0;j<2;j++){const y=y0+102+j*210;box((road+side*45)*S,.024,y*S,.23,.012,.43,"#383F45");for(let k=0;k<5;k++)box((road+side*45)*S,.032,(y-3+k*1.4)*S,.19,.006,.018,"#78817E");}for(const y of [y0+54,y0+CELL_SIZE-54]){box((road+side*55)*S,.097,y*S,.66,.009,.48,"#D4AF67");for(let a=0;a<3;a++)for(let b=0;b<4;b++)box((road+side*55+(a-1)*2.6)*S,.103,(y+(b-1.5)*1.5)*S,.045,.007,.045,"#AA894D");}}
  // Seafront tiled promenade between coastal road and shoreline.
  box((road+74)*S,.039,center*S,1.16,.07,(CELL_SIZE-ROAD_WIDTH)*S,"#E4D5BD");
  groundPatches.push({x1:road+74-.58/S,x2:road+74+.58/S,y1:y0+edge,y2:y0+CELL_SIZE-edge,height:.074});
  for(let j=0;j<18;j++){const y=y0+edge+8+j*17;box((road+74)*S,.079,y*S,1.13,.007,.025,"#B4A68E");}
 }
 function palm(x,z,scale=1){
  const show=x>9*CELL_SIZE*S-4&&z>=3*CELL_SIZE*S&&z<4*CELL_SIZE*S;
  const seed=hash(Math.round(x*81+z*43)),sign=seed%2?1:-1;
  const h=(show?4.35:3.45)*scale,steps=show?17:9,lean=(show?.48:.16)*scale*sign;
  for(let j=0;j<steps;j++){
   const t=(j+.5)/steps,r=(.155-t*.062)*scale;
   cylinder(x+lean*t*t,(j+.5)*h/steps,z+(show?.17*t:0),h/steps+.012,r*.94,r,j%3===0?"#8D795E":"#A38665",show?12:8);
  }
  const cx=x+lean,cz=z+(show?.17:0);
  for(let j=0;j<(show?12:9);j++){
   const a=(j*.79+(seed%17)*.073),dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx;
   const len=(show?1.68+(j%4)*.15:1.64)*scale, droop=(show?.72:.52)*(j%3===0?.6:1)*scale;
   const pt=(t,side,y=0)=>[cx+dx*t*len+sx*side,h+(.45*Math.sin(Math.PI*t)*scale)-droop*t*t+y,cz+dz*t*len+sz*side];
   for(let k=0;k<7;k++){
    const t=k/7,u=(k+1)/7,thickness=(show?.036:.24)*scale;
    polygon([pt(t,-thickness*Math.sin(Math.PI*t)),pt(u,-thickness*Math.sin(Math.PI*u)),pt(u,thickness*Math.sin(Math.PI*u)),pt(t,thickness*Math.sin(Math.PI*t))],j%2?"#365B42":"#567445");
   }
   if(show)for(let k=1;k<=13;k++){
    const t=k/14, spread=.40*scale*Math.pow(Math.sin(Math.PI*t),.65);
    for(const side of [-1,1]){
     const ti=Math.min(1,t+.13-t*.02),mid=pt((t+ti)*.52,spread*side*.72,-.05*scale);
     polygon([pt(t,0),pt(t+.03,.014*side),pt(ti,spread*side,-.15*scale),mid],(j+k)%3===0?"#668054":(j+k)%2?"#4A6848":"#365842");
    }
   }
  }
 }
 for(const p of world.palms||[]){if(!dryCoastPlant(p.x,p.y))continue;if(replacesPilotPalm(p,world))continue;if(p.y>=OCEAN_DRIVE.start&&p.y<=OCEAN_DRIVE.end&&p.x>OCEAN_DRIVE.roadX-90&&canTraverse(p.x,p.y,{radius:5})){select(p.x,p.y);palm(p.x*S,p.y*S,.98);colliders.push(environmentBox(p.x,p.y,.31*.98/S,.31*.98/S,"palm-trunk"));}}
 for(const p of props){select(p.x,p.y);const x=p.x*S,z=p.y*S;
  const dims={palm:[.68,.68],planter:[.56,.56],lamp:[.28,.28],bench:[.31,.92],bin:[.34,.34],cafe:[.60,.60],menu:[.075,.33],hydrant:[.34,.30],signal:[.13,.13]}[p.kind];
  if(dims&&(p.kind!=="palm"||dryCoastPlant(p.x,p.y))){colliders.push(environmentBox(p.x,p.y,dims[0]/S,dims[1]/S,p.kind));if(p.kind==="cafe")for(const off of [-.47,.47])colliders.push(environmentBox(p.x,p.y+off/S,.29/S,.26/S,"cafe-chair"));}
  if(p.kind==="palm"&&dryCoastPlant(p.x,p.y)){palm(x,z,.91);cylinder(x,.12,z,.24,.29,.34,"#BFA88D");}
  else if(p.kind==="planter"){cylinder(x,.22,z,.44,.28,.22,"#B98669");for(let j=0;j<5;j++){const a=j*1.256;polygon([[x,.40,z],[x+Math.cos(a)*.28,.66,z+Math.sin(a)*.28],[x+Math.cos(a+.6)*.20,.82,z+Math.sin(a+.6)*.20]],j%2?"#6A9A65":"#3F825E");}}
  else if(p.kind==="lamp"){cylinder(x,1.85,z,3.7,.045,.075,"#526472");cylinder(x,.12,z,.24,.11,.14,"#71838B");box(x,3.66,z,.42,.11,.13,"#526472");box(x+.20,3.59,z,.22,.075,.17,"#F4D9A1");}
  else if(p.kind==="bench"){for(let j=0;j<4;j++)box(x-.10+j*.065,.44,z,.052,.055,.92,"#AF855F");for(let j=0;j<3;j++)box(x-.14,.65+j*.10,z,.055,.075,.92,"#AF855F");for(const t of [-1,1])box(x,.23,z+t*.34,.31,.43,.06,"#50626A");}
  else if(p.kind==="bin"){cylinder(x,.31,z,.62,.15,.17,"#6C8382");cylinder(x,.63,z,.08,.17,.17,"#354F55");}
  else if(p.kind==="cafe"){if(p===heroPatio)batchOverride="patio-fallback";cylinder(x,.39,z,.70,.045,.065,"#65747A");cylinder(x,.76,z,.075,.30,.30,"#C7A780");cylinder(x,1.05,z,2.1,.025,.025,"#6A7A80");for(let j=0;j<8;j++){const a=j*Math.PI/4,b=(j+1)*Math.PI/4;polygon([[x,2.25,z],[x+Math.cos(b)*.49,2.02,z+Math.sin(b)*.49],[x+Math.cos(a)*.49,2.02,z+Math.sin(a)*.49]],j%2?"#3F9998":"#F1E1C7");}for(const s of [-1,1]){box(x,.35,z+s*.47,.29,.055,.26,"#BD9B76");box(x,.18,z+s*.47,.045,.36,.045,"#61737B");}batchOverride=null;}
  else if(p.kind==="menu"){box(x,.45,z,.075,.70,.33,"#4A6667");box(x+.043,.45,z,.012,.51,.27,"#EEE2C8");for(let j=0;j<5;j++)box(x+.051,.29+j*.075,z,.012,.02,.19,"#6B7776");}
  else if(p.kind==="hydrant"){cylinder(x,.29,z,.58,.11,.13,"#C05D54");cylinder(x,.58,z,.13,.13,.15,"#E1BD7C");box(x,.35,z,.34,.11,.11,"#B34E47");}
  else if(p.kind==="signal"){cylinder(x,1.46,z,2.92,.045,.065,"#657780");box(x,2.83,z,.16,.43,.18,"#344550");for(let j=0;j<3;j++)box(x+.087,2.69+j*.14,z,.025,.085,.085,["#61AB77","#E4BC61","#B9524E"][j]);}
 }
 // Two distinctive gateway signs, inside the promenade rather than the road.
 for(const row of [3,5]){const x=(road+69)*S,z=(row*CELL_SIZE+(row===3?62:-62))*S;select(road,row*CELL_SIZE);const f={x,z,ux:0,uz:1,nx:-1,nz:0};cylinder(x,1.15,z-.52,2.3,.055,.07,"#6A8B92");cylinder(x,1.15,z+.52,2.3,.055,.07,"#6A8B92");trim(f,0,2.18,1.24,.46,.10,"#2C7478");sign(f,0,2.18,1.19,.42,12,.106);}
 return {chunks:[...chunks.values()],plan,props,colliders,groundPatches,practicalLights:goldenLights,sheltered,heroPatio};
}
export function cityMaterialProfile(kind){
 return ({solid:{roughness:.82,metallic:0},glass:{roughness:.17,metallic:.12},stucco:{roughness:.91,metallic:0},"scanned-plaster":{roughness:.88,metallic:0},tile:{roughness:.57,metallic:0},cloth:{roughness:.96,metallic:0},"patio-fallback":{roughness:.80,metallic:0}})[kind]||null;
}
export function createCityArt(B,scene,world,options={}){
 const {chunks,plan,props,colliders,groundPatches,practicalLights,sheltered,heroPatio}=buildCityGeometry(world,options),materials={},meshes=[],finishTextures=[],isolatedMeshes=new Map();
 const patioFallback=[];let patioContainer=null,disposed=false;
 let atlas;try{
 atlas=new B.DynamicTexture("vice-original-sign-atlas",{width:2048,height:1024},scene,false);const c=atlas.getContext();
 c.fillStyle="#203944";c.fillRect(0,0,2048,1024);
 const labels=[...SHOPS,{name:"OCEAN DRIVE",subtitle:"VICE BEACH • PROMENADE",sign:"#28696F",accent:"#F4D3A1"}];
 for(let i=0;i<labels.length;i++){
  const s=labels[i],x=i%4*512,y=Math.floor(i/4)*256;c.fillStyle=s.sign;c.fillRect(x+3,y+3,506,250);c.strokeStyle=s.accent;c.lineWidth=5;c.strokeRect(x+14,y+14,484,228);c.strokeStyle="#EDE1CD";c.lineWidth=1.5;c.strokeRect(x+23,y+23,466,210);
  c.textAlign="center";c.textBaseline="middle";c.fillStyle="#FFF2DC";c.font="bold 48px sans-serif";let size=48;while(c.measureText(s.name.toUpperCase()).width>455&&size>22)c.font="bold "+(--size)+"px sans-serif";c.fillText(s.name.toUpperCase(),x+256,y+106);c.font="600 22px sans-serif";c.fillStyle=s.accent;c.fillText(s.subtitle,x+256,y+169);c.fillRect(x+188,y+199,136,3);
 }
 atlas.update(true);
 const pbrKinds=new Set(),usePBR=options.enhanced!==false&&world.realismAssets===true&&!!B.PBRMaterial;
 for(const kind of ["solid","glass","sign","lobby","stucco","tile","cloth","scanned-plaster","patio-fallback"]){
  const profile=cityMaterialProfile(kind);let m;
  if(usePBR&&profile)try{m=new B.PBRMaterial("vice-city-"+kind,scene);Object.assign(m,profile);m.albedoColor=new B.Color3(1,1,1);m.specularIntensity=kind==="glass"?.85:.4;m.environmentIntensity=kind==="glass"?.85:.65;pbrKinds.add(kind);}catch{m?.dispose();m=null;}
  if(!m){m=new B.StandardMaterial("vice-city-"+kind,scene);m.diffuseColor=new B.Color3(1,1,1);m.specularColor=new B.Color3(...(kind==="glass"?[.32,.34,.36]:[.06,.06,.06]));m.specularPower=kind==="glass"?44:18;}
  m.backFaceCulling=false;if(kind==="lobby"){m.emissiveColor=new B.Color3(.15,.095,.048);m.specularColor=new B.Color3(.08,.06,.04);}if(kind==="sign"){m.diffuseTexture=atlas;m.emissiveColor=new B.Color3(.24,.24,.24);}materials[kind]=m;
 }
 const baseTexture=(kind,t)=>{const m=materials[kind];if(pbrKinds.has(kind))m.albedoTexture=t;else m.diffuseTexture=t;};
 if(B.Texture)for(const finish of ["stucco","tile","cloth"]){
  const m=materials[finish];
  // Mipmapped local originals. Vertex color supplies the palette. On asset
  // failure, release the texture and keep the authored vertex-color finish.
  const path=new URL("../../../assets/textures/walking/"+finish+".jpg",import.meta.url).href;
  let t;
  t=new B.Texture(path,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,()=>{
   if(t){baseTexture(finish,null);t.dispose();}
  });
  finishTextures.push(t);baseTexture(finish,t);
  if(finish==="tile"&&!pbrKinds.has(finish)){m.specularColor=new B.Color3(.19,.19,.17);m.specularPower=37;}
 }
 const asset=name=>new URL("../../../assets/realism/cafe/"+name,import.meta.url).href;
 const realism={plaster:false,patio:0};
 let finishReady=Promise.resolve();
 if(world.realismAssets===true&&B.Texture){
  const m=materials["scanned-plaster"];
  finishReady=Promise.all(["painted-plaster-diffuse.jpg","painted-plaster-normal.jpg"].map((name,i)=>new Promise(resolve=>{
   let t;
   t=new B.Texture(asset(name),scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE,()=>resolve(true),()=>{if(!disposed){if(i)m.bumpTexture=null;else baseTexture("scanned-plaster",null);}resolve(false);});
   finishTextures.push(t);if(i){t.gammaSpace=false;t.level=.45;m.bumpTexture=t;m.invertNormalMapY=true;}else baseTexture("scanned-plaster",t);
  }))).then(ready=>{realism.plaster=ready.every(Boolean);});
 }
 for(let i=0;i<chunks.length;i++){
  const g=chunks[i];if(!g.indices.length)continue;
  const m=new B.Mesh("vice-city-chunk-"+i,scene),data=new B.VertexData();meshes.push(m);data.positions=g.positions;data.normals=g.normals;data.colors=pbrKinds.has(g.kind)?g.colors.map((v,i)=>i%4===3?v:v<=.04045?v/12.92:((v+.055)/1.055)**2.4):g.colors;data.uvs=g.uvs;data.indices=g.indices;data.applyToMesh(m,false);m.material=materials[g.kind];m.isPickable=false;m.useVertexColors=true;m.hasVertexAlpha=false;m.freezeWorldMatrix();if(g.kind==="patio-fallback")patioFallback.push(m);if(g.buildingOwner!==null){const bin=isolatedMeshes.get(g.buildingOwner)??[];bin.push(m);isolatedMeshes.set(g.buildingOwner,bin);}
 }
 setEnvironmentColliders(world,"city-art",colliders);
 const patioReady=heroPatio&&B.SceneLoader?.LoadAssetContainerAsync?(async()=>{
  try{
   await ensureGLTF(B);
   if(disposed)return;
   const href=asset("outdoor-table-chair-set-01.glb"),i=href.lastIndexOf("/");
   const container=await B.SceneLoader.LoadAssetContainerAsync(href.slice(0,i+1),href.slice(i+1),scene,undefined,".glb");
   if(disposed||scene.isDisposed===true){container.dispose();return;}
   patioContainer=container;
   for(const node of container.rootNodes){node.position.x+=heroPatio.x*S;node.position.z+=heroPatio.y*S;node.position.y+=.095;}
   container.addAllToScene();
   for(const m of container.meshes){m.isPickable=false;m.checkCollisions=false;}
   const fitted=groundedMeshColliders(container.meshes,"imported-patio",{maxSpan:64});
   if(fitted.length){setEnvironmentColliders(world,"city-art",colliders.filter(b=>!(["cafe","cafe-chair"].includes(b.kind)&&Math.hypot(b.x+b.w/2-heroPatio.x,b.y+b.h/2-heroPatio.y)<12)));setEnvironmentColliders(world,"imported-patio",fitted);}
   for(const m of patioFallback)m.setEnabled(false);
   realism.patio=1;
  }catch{patioContainer?.dispose();patioContainer=null;}
 })():Promise.resolve();
 const realismReady=Promise.all([finishReady,patioReady]).then(()=>{if(!disposed){scene.metadata??={};scene.metadata.cafeRealism={...realism};}return {...realism};});
 let lastLamp=-1,lastWet=-1;
 function updateMaterials(wet,lamp){
  if(Math.abs(lamp-lastLamp)>.025){lastLamp=lamp;materials.lobby.emissiveColor=new B.Color3(.15+.65*lamp,.095+.32*lamp,.048+.12*lamp);materials.sign.emissiveColor=new B.Color3(.24+.50*lamp,.24+.50*lamp,.24+.50*lamp);}
  if(Math.abs(wet-lastWet)>.025){lastWet=wet;for(const kind of ["solid","tile","glass","scanned-plaster"]){if(pbrKinds.has(kind)){const p=cityMaterialProfile(kind);materials[kind].roughness=Math.max(.10,p.roughness-wet*(kind==="tile"?.20:.10));}}}
 }
 return {meshes,plan,props,groundPatches,practicalLights,sheltered,realismReady,updateMaterials,showBaseBuilding(id,visible){for(const m of isolatedMeshes.get(id)??[])m.setEnabled(visible);},dispose(){disposed=true;setEnvironmentColliders(world,"city-art",[]);setEnvironmentColliders(world,"imported-patio",[]);patioContainer?.dispose();for(const m of meshes)m.dispose();for(const m of Object.values(materials))m.dispose();for(const t of finishTextures)t.dispose();atlas.dispose();}};
 }catch(error){setEnvironmentColliders(world,"city-art",[]);setEnvironmentColliders(world,"imported-patio",[]);for(const m of meshes)m.dispose();for(const m of Object.values(materials))m.dispose();for(const t of finishTextures)t.dispose();atlas?.dispose();throw error;}
}
