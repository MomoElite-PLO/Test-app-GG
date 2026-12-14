import { CELL_SIZE, ROAD_WIDTH } from "../../core/config.js";
import {WORLD_SCALE} from "../coordinates.js";
import {ensureGLTF} from "../characters/assetLoader.js";
import {pointInAnyBuilding,setSceneryObstacles,circleBoxHit} from "../../physics/collision.js";
import {canTraverse,canTraverseSegment} from "../../map/terrain.js";

const own=(id,label,x,y,long,yaw=0)=>Object.freeze({id,label,x,y,long,yaw});
export const CITY_CAMEOS=Object.freeze([
 own("red-coupe","Red sport coupe",3386,904,4.4,1.57),
 own("dune-truck","Dune Works display truck",1115,3410,5.2,1.57),
 own("porsche-coupe","Neon Current EV fastback",2515,1453,4.45,1.57),
 own("wedding-palace","Wedding Palace",2840,760,12,.15),
 own("della-carshack","Neighborhood auto repair",1024,3400,10,1.57),
 own("grinwick","Grinwick’s Midnight Theatre",2930,2766,2.25,.4),
 own("ratchet-07","Ratchet 07",2468,1397,2.15,2.15),
]);
const AIR={id:"airplane",label:"Harbor overlook / airliner flyby",x:3811,y:1272,yaw:.02};
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function clear(world,x,y,r){return canTraverse(x,y,{radius:r})&&!pointInAnyBuilding(x,y,world.buildings||[],r);}
export function chooseCameoSite(world,item){
 const bound=Math.ceil(item.long*6);
 const onGrid=n=>Math.abs(n-Math.round(n/CELL_SIZE)*CELL_SIZE);
 const car=["red-coupe","porsche-coupe","dune-truck"].includes(item.id);
 function canStage(x,y){
  const rx=onGrid(x),ry=onGrid(y),margin=ROAD_WIDTH/2;
  if(car){
   // If this is curbside parking, keep clear of both the crossing and the
   // travel lane. Keep spaces in open lots when possible.
   return (rx>margin+8&&ry>margin+8)||
    (Math.min(rx,ry)>=margin-13&&Math.max(rx,ry)>margin+bound);
  }
  return rx>margin+Math.min(19,bound)&&ry>margin+Math.min(19,bound);
 }
 let spot=null;
 for(const distance of [0,12,24,36,48,64,80,96,112,132,156,184,216,248,286,332,384]){
  for(let i=0;i<(distance?16:1);i++){
   const a=i*Math.PI/8,x=item.x+Math.cos(a)*distance,y=item.y+Math.sin(a)*distance;
   if(canStage(x,y)&&clear(world,x,y,bound)){spot={...item,x,y};break;}
  }
  if(spot)break;
 }
 if(!spot)return null;
 const r=Math.max(item.id==="dune-truck"?83:56,bound+27);
 for(const angle of [...(item.id==="dune-truck"?[.53,.8]:[]),item.yaw+1.15,item.yaw-1.15,item.yaw,item.yaw+Math.PI,...Array.from({length:12},(_,n)=>n*Math.PI/6)]){
  const x=spot.x+Math.cos(angle)*r,y=spot.y+Math.sin(angle)*r;
  if(clear(world,x,y,14)&&canTraverseSegment({x,y},spot,{radius:0})&&[.18,.40,.62,.83].every(t=>!pointInAnyBuilding(x+(spot.x-x)*t,y+(spot.y-y)*t,world.buildings||[],2))){
   return {...spot,review:{id:item.id,label:item.label,x,y,yaw:Math.atan2(spot.y-y,spot.x-x)}};
  }
 }
 return null;
}
function materials(B,scene){
 const M={};
 const defs={ink:["#20262a"],chrome:["#9db0b7"],glass:["#39545b"],ivory:["#ded0ad"],arch:["#d2b18b"],shadow:["#4f3a37"],window:["#f4c478","#61401f"],tile:["#4b6559"],rose:["#ad6054"],wood:["#865839"],rust:["#995b41"],night:["#332c44"],velvet:["#674055"],green:["#6e8b51"],glow:["#dcad69","#825720"],eye:["#8ddcaa","#397548"],iron:["#5b5f58"],white:["#c9d9dc"],blue:["#45677f"],nav:["#e87055","#872d21"],wheel:["#2b3332"],teal:["#3f716b"],roof:["#6f6153"],sand:["#987556"],red:["#ad3c31"],gold:["#bd9652"]};
 for(const [key,[tint,emit]] of Object.entries(defs)){
  const mat=new B.StandardMaterial("cameo-"+key,scene);mat.diffuseColor=B.Color3.FromHexString(tint);mat.specularColor=B.Color3.FromHexString(["chrome","glass","tile","red"].includes(key)?"#646e6c":"#202020");
  if(emit)mat.emissiveColor=B.Color3.FromHexString(emit);
  M[key]=mat;
 }
 return M;
}
function art(B,scene,M,root,id){
 const position=(m,x,y,z,material)=>{m.parent=root;m.position.set(x,y,z);m.material=M[material];m.isPickable=false;return m;};
 const box=(k,x,y,z,w,h,d)=>position(B.MeshBuilder.CreateBox("cameo-"+id+"-"+k,{width:w,height:h,depth:d},scene),x,y,z,k);
 const sphere=(k,x,y,z,w,h,d)=>{
  const m=position(B.MeshBuilder.CreateSphere("cameo-"+id+"-"+k,{diameter:1,segments:9},scene),x,y,z,k);m.scaling.set(w,h,d);return m;
 };
 const taper=(k,x,y,z,height,d1,d2)=>{
  return position(B.MeshBuilder.CreateCylinder("cameo-"+id+"-"+k,{height,diameterTop:d1,diameterBottom:d2,tessellation:12},scene),x,y,z,k);
 };
 const texts=[];
 function sign(text,x,y,z,w,h,fill="#aec6bc",back="#262c2b",rotation=0){
  if(typeof document==="undefined"||!B.DynamicTexture)return;
  const key=id+"-caption-"+texts.length;
  const tx=new B.DynamicTexture(key,{width:512,height:136},scene,false);const ctx=tx.getContext();
  ctx.fillStyle=back;ctx.fillRect(0,0,512,136);ctx.strokeStyle=fill;ctx.lineWidth=2;ctx.strokeRect(9,9,494,118);
  ctx.fillStyle=fill;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=text.length>16?"bold 33px Georgia":"bold 47px Georgia";ctx.fillText(text,256,68,465);tx.update();
  const m=new B.StandardMaterial(key,scene);m.diffuseTexture=tx;m.emissiveColor=B.Color3.FromHexString("#34332c");m.specularColor=B.Color3.Black();texts.push(m,tx);
  const p=B.MeshBuilder.CreatePlane(key,{width:w,height:h,sideOrientation:B.Mesh.DOUBLESIDE},scene);
  p.parent=root;p.position.set(x,y,z);p.rotation.y=Math.PI+rotation;p.material=m;p.isPickable=false;return p;
 }
 if(id==="grinwick"){
  // Original haunted theatre proscenium: wine-red curtains, mint pupils and violet stone.
  box("night",0,1.35,-.38,4.48,2.70,.7);box("velvet",0,.16,.5,4.66,.32,1.72);
  box("shadow",0,1.34,.02,2.56,2.37,.09);
  for(const x of [-1.77,1.77]){taper("iron",x,1.27,.2,2.45,.24,.45);box("rust",x,.18,.21,.54,.2,.54);sphere("velvet",x,1.99,.26,.55,.57,.32);}
  box("gold",0,2.58,.23,4.38,.13,.25);
  sphere("green",0,1.60,.32,1.29,1.33,.50);
  for(const x of [-.29,.29]){sphere("ink",x,1.79,.565,.40,.22,.135);sphere("eye",x,1.79,.618,.14,.155,.065);}
  sphere("ink",0,1.35,.57,.73,.30,.113);
  for(const x of [-.23,-.08,.08,.23])taper("ivory",x,1.39,.634,.15,.11,.036);
  for(const x of [-.69,.69])sphere("green",x,1.13,.33,.46,.58,.27);
  sign("GRINWICK’S",0,2.92,.25,2.89,.56,"#dba677","#312739");
 }
 if(id==="ratchet-07"){
  // Original maintenance robot, not affiliated with other uses of the word Ratchet.
  taper("iron",0,.1,0,.18,1.06,1.16);taper("rust",0,.26,0,.14,.92,1.03);
  for(const s of [-1,1]){box("wheel",s*.25,.38,.02,.30,.25,.54);box("ink",s*.19,.64,-.025,.17,.34,.24);sphere("gold",s*.32,1.08,0,.225,.235,.21);box("iron",s*.41,.89,0,.12,.37,.145);sphere("rust",s*.47,.70,.04,.17,.19,.19);}
  box("iron",0,1.01,0,.59,.53,.42);box("rust",0,.98,.225,.42,.29,.04);
  for(const x of [-.11,0,.11])box("ink",x,.975,.254,.045,.19,.022);
  sphere("chrome",0,1.48,.024,.47,.365,.37);box("ink",0,1.50,.20,.39,.19,.07);
  for(const x of [-.105,.105])sphere("eye",x,1.51,.236,.105,.083,.05);
  taper("chrome",.10,1.72,0,.25,.024,.026);sphere("glow",.10,1.85,0,.075,.073,.075);
  sign("RATCHET 07",0,.27,.57,.75,.17,"#e1be91","#56504b");
 }
 if(id==="airplane"){
  sphere("white",0,0,0,2.15,2.03,21.6);
  box("blue",0,-.33,-.05,2.13,.16,16.4);
  sphere("glass",0,.29,9.34,1.42,.66,2.0);
  const wing=(k,points)=>{
   const m=new B.Mesh("cameo-jet-"+k,scene),v=new B.VertexData();
   v.positions=points.flat();v.indices=[0,1,2,0,2,3,2,1,0,3,2,0];v.normals=[];
   B.VertexData.ComputeNormals(v.positions,v.indices,v.normals);v.applyToMesh(m);position(m,0,0,0,k);
  };
  for(const s of [-1,1]){
   wing("white",[[s*.75,0,2.4],[s*11,.12,-3.2],[s*11,.11,-4.35],[s*.75,0,-1.84]]);
   wing("blue",[[s*.31,.26,-7.52],[s*4,.38,-9.57],[s*4,.37,-10.25],[s*.31,.26,-9.28]]);
   sphere("chrome",s*4.24,-.73,.30,1.15,1.16,3.14);sphere("ink",s*4.24,-.74,1.79,.90,.89,.21);
   sphere(s===1?"eye":"nav",s*11.09,.16,-3.93,.20,.16,.22);
   for(let i=0;i<16;i++)box("glass",s*1.03,.27,7.01-i*.9,.03,.22,.29);
  }
  wing("blue",[[0,.50,-6.2],[0,4,-9.13],[0,3.93,-10.2],[0,.5,-9.81]]);
 }
 if(id==="red-coupe"||id==="porsche-coupe"||id==="dune-truck"){
  const lift=id==="dune-truck",legacy=id==="porsche-coupe",shell=lift?"sand":legacy?"chrome":"red",w=lift?1.02:.96,L=lift?2.55:2.16,y=lift?.73:.42;
  function loft(k,rings){
   const m=new B.Mesh("cameo-auto-"+k,scene),q=new B.VertexData();
   q.positions=rings.flat(2);q.indices=[];
   for(let ri=0;ri<rings.length-1;ri++)for(let j=0;j<4;j++){
    const a=ri*4+j,b=ri*4+(j+1)%4,n=a+4,o=b+4;q.indices.push(a,b,o,a,o,n);
   }
   q.indices.push(0,2,1,0,3,2);
   const e=(rings.length-1)*4;q.indices.push(e,e+1,e+2,e,e+2,e+3);
   q.normals=[];B.VertexData.ComputeNormals(q.positions,q.indices,q.normals);q.applyToMesh(m);position(m,0,0,0,k);
  }
  const ring=(z,v,a,b)=>[[-v,a,z],[v,a,z],[v*.88,b,z],[-v*.88,b,z]];
  loft(shell,[ring(-L,w*.76,y,y+.27),ring(-L+.38,w,y-.05,y+.48),ring(-.6,w,y-.08,y+.42),ring(.85,w,y-.04,y+.44),ring(L-.32,w*.97,y-.06,y+.35),ring(L,w*.82,y-.01,y+.17)]);
  const roofY=lift?2.12:legacy?1.41:1.33;
  loft("glass",[ring(lift?-.89:-1.47,w*.66,y+.38,y+.50),ring(lift?-.67:-.95,w*.72,y+.42,roofY-.07),ring(lift?.59:.41,w*.73,y+.42,roofY),ring(lift?1.1:.98,w*.72,y+.40,y+.52)]);
  box(shell,0,roofY-.025,lift?-.02:-.26,w*1.21,.073,lift?1.18:1.14);
  for(const s of [-1,1]){
   for(const z of [-L*.61,L*.61]){
    const a=taper("wheel",s*(w-.01),lift?.53:.38,z,lift?.39:.28,lift?.86:.67,lift?.86:.67);a.rotation.z=Math.PI/2;
    const b=taper("chrome",s*(w+(lift?.16:.12)),lift?.53:.38,z,.065,lift?.52:.46,lift?.52:.46);b.rotation.z=Math.PI/2;
    const c=taper("iron",s*(w+(lift?.203:.164)),lift?.53:.38,z,.024,.19,.19);c.rotation.z=Math.PI/2;
    const caps=taper("gold",s*(w+(lift?.218:.176)),lift?.53:.38,z,.018,.10,.10);caps.rotation.z=Math.PI/2;
   }
   sphere("window",s*w*.65,y+.19,L+.021,.33,.115,.062);sphere("nav",s*w*.62,y+.26,-L-.02,.31,.096,.06);
   box(shell,s*w*.93,y+.52,.62,.14,.09,.24);box("chrome",s*w*.84,y+.26,-.37,.07,.053,.21);
  }
  box("ink",0,y+.09,L+.02,w*1.12,.13,.09);box("chrome",0,y+.035,-L-.026,w*1.24,.056,.10);
  if(lift){box("ink",0,y+.26,-1.52,w*1.4,.037,1.29);for(const s of [-1,1])box("iron",s*.83,y-.26,0,.17,.085,1.95);}
 }
 if(id==="wedding-palace"){
  box("arch",0,.16,0,10.8,.32,7.35);
  box("ivory",0,2.05,-.4,10.05,3.85,5.9);box("arch",0,4.00,-.4,10.30,.27,6.22);
  for(const s of [-1,1]){
   box("arch",s*3.55,2.58,1.67,1.72,4.99,2.83);box("ivory",s*3.55,5.12,1.67,1.94,.29,3.04);
   taper("rose",s*3.55,5.48,1.67,.62,.22,1.78);sphere("gold",s*3.55,5.875,1.67,.12,.38,.12);
   for(const x of [s*2.7,s*4.39]){taper("ivory",x,2.0,2.67,3.56,.17,.24);sphere("rose",x,.66,3.48,.40,.21,.44);}
  }
  box("arch",0,3.32,2.68,4.45,.20,1.78);
  for(const x of [-1.94,-1.25,1.25,1.94]){taper("ivory",x,1.69,3.45,2.95,.19,.28);box("arch",x,.31,3.45,.36,.13,.35);box("arch",x,3.12,3.45,.32,.13,.30);}
  box("window",0,1.60,2.62,1.58,2.45,.08);sphere("window",0,2.77,2.66,1.64,.77,.10);
  box("shadow",0,1.12,2.69,.045,2.42,.041);
  taper("ivory",0,4.31,-.17,.58,2.26,2.34);sphere("rose",0,4.65,-.17,2.30,1.25,2.30);
  for(const s of [-1,1]){box("window",s*2.71,1.82,2.665,.84,1.59,.13);box("ivory",s*2.71,1.84,2.757,.043,1.65,.055);}
  sign("WEDDING PALACE",0,3.47,3.57,3.86,.44,"#f1d5a6","#4e4137");
 }
 if(id==="della-carshack"){
  box("wood",0,1.17,-.26,7.77,2.33,4.26);box("roof",0,2.43,-.26,8.1,.26,4.55);
  for(let i=0;i<14;i++){const x=(i-6.5)*.56;box("rust",x,2.51,-.26,.12,.08,4.61);}
  box("shadow",-1.06,1.03,1.93,3.88,1.98,.06);
  for(let r=0;r<12;r++)box("iron",-1.06,1.89-r*.13,1.972,3.78,.073,.033);
  box("tile",2.65,.83,1.939,1.12,1.64,.078);box("window",2.65,1.38,1.98,.66,.38,.025);
  box("rose",-.72,2.18,2.47,5.0,.13,1.15);
  for(const x of [-3.1,1.7])taper("wood",x,1.12,2.93,2.16,.083,.10);
  for(const x of [-3.65,3.65]){taper("gold",x,.31,2.78,.55,.10,.11);box("ink",x,.07,2.78,.24,.14,.24);}
  sign("DELLA’S CAR SHACK",-.62,2.72,2.14,4.1,.57,"#f2d1a0","#55352f");
 }
 return ()=>{for(const i of texts)i.dispose();};
}

// Only files explicitly recorded here are claimed as publisher models.
const catalog=(file,id)=>({file:file+".glb",source:"https://willitblender.dev/assets/"+id});
const LICENSED=Object.freeze({
 "red-coupe":catalog("red-coupe","fdfb85f7-0b50-43f7-a1a4-4e38ffccedce"),
 "dune-truck":catalog("dune-truck","7aaea791-db5f-442f-8cb7-bd166788a8eb"),
 "porsche-coupe":catalog("ev-fastback","868f478b-3ca7-494c-9943-3c3ab0034a23"),
 "wedding-palace":catalog("wedding-palace","374147cd-dc76-46fc-8cd9-66853f1b502c"),
 "della-carshack":{file:"repair-garage.glb",source:"https://mint.gg/free-3d-models/auto-repair-garage"},
 "grinwick":catalog("grinwick","ff4d56d0-b21e-4f62-8cab-8a7292e1783f"),
 "ratchet-07":catalog("ratchet-07","34549d0a-2fbc-41b0-9a36-46547785b96c"),
 "airplane":catalog("airplane","389a6993-6b64-4d57-af21-b2bc31bfeaad"),
});
function scaleGLB(B,root,model,s){
 const pivot=new B.TransformNode("cameo-scale-"+s.id,root.getScene());
 for(const node of model.rootNodes)node.parent=pivot;
 for(const m of model.meshes){m.isPickable=false;m.computeWorldMatrix(true);}
 const bounds=pivot.getHierarchyBoundingVectors(),a=bounds.min,b=bounds.max;
 const longest=Math.max(b.x-a.x,b.y-a.y,b.z-a.z);
 if(!(longest>1e-5&&Number.isFinite(longest)))throw Error("Model lacks finite bounds");
 const isBuilding=["wedding-palace","della-carshack"].includes(s.id),isCreature=["grinwick","ratchet-07"].includes(s.id),height=b.y-a.y,horizontal=Math.max(b.x-a.x,b.z-a.z);
 const k=Math.min(s.long/longest,isBuilding?Math.min(8/Math.max(.01,height),s.long/Math.max(.01,horizontal)):isCreature?2.05/Math.max(.01,height):Infinity);pivot.scaling.setAll(k);
 pivot.position.set(-(a.x+b.x)*k/2,-a.y*k,-(a.z+b.z)*k/2);
 pivot.parent=root;
 root.rotation.y=s.yaw+(s.id==="della-carshack"?Math.PI:0);
}
export function createCityCameos(B,scene,state){
 const enabled=state?.realismAssets===true&&state?.districtAssets!==false;
 const noop={update(){},dispose(){},reviewFlyby(){return false;},reviewAnchors(){return [];},status(){return CITY_CAMEOS.concat([AIR]).map(s=>({id:s.id,state:"disabled",label:s.label}));}};
 if(!enabled)return noop;
 const rows=CITY_CAMEOS.map(item=>{const site=chooseCameoSite(state.world,item);const info=LICENSED[item.id];
  return {site,item,info,root:null,container:null,release:null,state:site?"pending":"unplaced",error:null,visible:false};
 });
 let dead=false,M=null,air=null,releaseAir=null,airContainer=null,airStatus="scheduled",airError=null,t=0,flyby=-1,forced=0,next=54;
 function root(s){
  const n=new B.TransformNode("pilot-cameo-"+s.id,scene);
  n.position.set(s.x*WORLD_SCALE,.03,s.y*WORLD_SCALE);n.rotation.y=s.yaw;n.setEnabled(false);return n;
 }
 function buildOriginal(row){
  if(!row.site||dead)return;
  M??=materials(B,scene);row.root?.dispose();row.root=root(row.site);
  row.release=art(B,scene,M,row.root,row.item.id);row.state=row.info?"fallback-original":"original";
 }
 function load(row){
  if(!row.site||row.state!=="pending")return;
  if(!row.info){buildOriginal(row);return;}
  row.state="loading";
  const url=new URL("../../../assets/realism/cameos/"+row.info.file,import.meta.url);
  ensureGLTF(B).then(()=>dead?null:B.SceneLoader.LoadAssetContainerAsync(url.href.slice(0,url.href.lastIndexOf("/")+1),url.href.slice(url.href.lastIndexOf("/")+1),scene,undefined,".glb")).then(model=>{
   if(!model)return;
   if(dead){model.dispose();return;}
   row.container=model;row.root=root(row.site);model.addAllToScene();scaleGLB(B,row.root,model,row.site);
   if(row.item.id==="ratchet-07"){row.idle=model.animationGroups?.[0]??null;row.idle?.stop();}
   row.root.setEnabled(true);for(const m of model.meshes)m.computeWorldMatrix(true);const bounds=row.root.getHierarchyBoundingVectors();row.solid={x:bounds.min.x/WORLD_SCALE,y:bounds.min.z/WORLD_SCALE,w:(bounds.max.x-bounds.min.x)/WORLD_SCALE,h:(bounds.max.z-bounds.min.z)/WORLD_SCALE,camera:true};row.root.setEnabled(false);
   if(![row.solid.x,row.solid.y,row.solid.w,row.solid.h].every(Number.isFinite)||row.solid.w<=0||row.solid.h<=0)throw Error("Invalid scenery footprint");
   if((state.vehicles||[]).some(v=>circleBoxHit(v.x,v.y,Math.hypot(v.w||52,v.h||26)/2,row.solid))){row.root.dispose();row.container.dispose();row.root=row.container=null;row.state="blocked-site";return;}
   row.state="loaded";
  }).catch(e=>{
   if(dead)return;
   row.error=String(e?.message||e).slice(0,160);row.container?.dispose();row.container=null;buildOriginal(row);
  });
 }
 function stageAir(){
  M??=materials(B,scene);
  air=new B.TransformNode("harbor-ambient-flyby",scene);
  air.scaling.setAll(.72);releaseAir=art(B,scene,M,air,"airplane");airStatus="loading";
  const info=LICENSED.airplane,url=new URL("../../../assets/realism/cameos/"+info.file,import.meta.url);
  ensureGLTF(B).then(()=>dead?null:B.SceneLoader.LoadAssetContainerAsync(url.href.slice(0,url.href.lastIndexOf("/")+1),url.href.slice(url.href.lastIndexOf("/")+1),scene,undefined,".glb")).then(model=>{
   if(!model)return;
   if(dead){model.dispose();return;}
   airContainer=model;model.addAllToScene();const authored=[...air.getChildren()];
   scaleGLB(B,air,model,{id:"airplane",long:24,yaw:0});for(const n of authored)n.dispose();
   releaseAir?.();releaseAir=null;airStatus="loaded";
  }).catch(e=>{if(!dead){airError=String(e?.message||e).slice(0,160);airContainer?.dispose();airContainer=null;airStatus="fallback-original";}});
 }
 function tickAir(dt){
  if(forced>0){forced-=dt;flyby=.20+(4-forced)*.018;}
  else if(flyby<0&&t>=next){flyby=0;next=t+94;}
  else if(flyby>=0){flyby+=dt/19;if(flyby>=1)flyby=-1;}
  if(flyby<0){air?.setEnabled(false);return;}
  if(!air)stageAir();
  const x=(4685-flyby*760)*WORLD_SCALE,z=(1288+34*Math.sin(flyby*2))*WORLD_SCALE;
  air.position.set(x,14.5+1.5*Math.sin(flyby*Math.PI),z);air.rotation.y=-Math.PI/2;air.rotation.z=Math.sin(flyby*4)*.043;air.setEnabled(true);
 }
 return {
  update(dt,p){if(dead||!p)return;dt=Math.max(0,Math.min(.1,Number(dt)||0));t+=dt;
   for(const row of rows){if(!row.site)continue;const near=d(p,row.site)<(row.item.long>8?520:305);if(near)load(row);const visible=near&&!!row.root;
    if(visible!==row.visible){if(visible)row.idle?.start(true);else row.idle?.stop();}
    row.visible=visible;row.root?.setEnabled(near);const box=row.solid||{x:row.site.x,y:row.site.y,r:Math.max(3,row.item.long*4),camera:true};setSceneryObstacles(state.world,"cameo:"+row.item.id,visible?[box]:[]);}
   tickAir(dt);
  },
  reviewAnchors(){return [...rows.flatMap(r=>r.site?[r.site.review]:[]),{...AIR}];},
  reviewFlyby(){if(dead)return false;forced=4;flyby=.20;tickAir(0);return true;},
  status(){return [...rows.map(r=>({id:r.item.id,label:r.item.label,state:r.state,path:r.info?"assets/realism/cameos/"+r.info.file:null,source:r.info?.source??"original project artwork",visible:r.visible,x:r.site?.x,y:r.site?.y,error:r.error})),{id:AIR.id,label:AIR.label,state:airStatus,path:"assets/realism/cameos/airplane.glb",source:LICENSED.airplane.source,error:airError,visible:!!air?.isEnabled()}];},
  dispose(){dead=true;for(const r of rows){setSceneryObstacles(state.world,"cameo:"+r.item.id,[]);r.release?.();r.root?.dispose();r.container?.dispose();}releaseAir?.();airContainer?.dispose();air?.dispose();for(const mat of Object.values(M||{}))mat.dispose();}
 };
}
