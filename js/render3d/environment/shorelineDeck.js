import {environmentBox,setEnvironmentColliders} from "../../physics/collision.js";
import {COAST_DECKS,OCEAN,surfaceAt} from "../../map/terrain.js";
import {WORLD_SCALE as S} from "../coordinates.js";

export const ENTERTAINMENT_DECK=COAST_DECKS.find(d=>d.id==="entertainment-pier");
const has=(a,x,y)=>x>=a.x1&&x<=a.x2&&y>=a.y1&&y<=a.y2;

// Match physical foreground art to the canonical walkable pier. Exotic
// offshore models are vistas and never confer walkable land or prop sites.
export function sunPierGround(x,y){return has(ENTERTAINMENT_DECK,x,y);}
export function dryCoastActor(x,y,enabled=true){
 if(!enabled || x<OCEAN.x1 || y<ENTERTAINMENT_DECK.y1-90 || y>ENTERTAINMENT_DECK.y2+90)return true;
 return surfaceAt(x,y)!=="water"&&sunPierGround(x,y);
}
export function dryCoastPlant(x,y){return surfaceAt(x,y)==="land" && x<OCEAN.x1-8 && !sunPierGround(x,y);}

export function createShorelineDeck(B,scene,enabled,world,{enhanced=true}={}){
 if(!enabled)return {dispose(){}};
 const b=ENTERTAINMENT_DECK, meshes=[], mats=[];
 const color=hex=>B.Color3.FromHexString(hex);
 let wood,pbr=false;const under=new B.StandardMaterial("sunset-pier-understructure",scene),rail=new B.StandardMaterial("sunset-pier-rail",scene);
 if(enhanced&&world?.realismAssets&&B.PBRMaterial)try{wood=new B.PBRMaterial("sunset-pier-wood",scene);wood.albedoColor=color("#d2c0a8");wood.metallic=0;wood.roughness=.86;wood.specularIntensity=.35;pbr=true;}catch{wood?.dispose();wood=null;}
 if(!wood){wood=new B.StandardMaterial("sunset-pier-wood",scene);wood.diffuseColor=color("#a28b70");wood.specularColor=color("#222824");}
 mats.push(wood,under,rail);under.diffuseColor=color("#5e5145");rail.diffuseColor=color("#59645e");
 let tex=null,normal=null;
 if(B.DynamicTexture && typeof document!=="undefined"){
  tex=new B.DynamicTexture("sunset-pier-planks",{width:512,height:512},scene,true);
  const ctx=tex.getContext();ctx.fillStyle="#b49a77";ctx.fillRect(0,0,512,512);
  for(let n=0;n<16;n++){
   const y=n*32;ctx.fillStyle=["#ac9071","#b39a7a","#9b8266","#baa283","#a58c6f"][n%5];ctx.fillRect(0,y,512,30);
   ctx.fillStyle="#65513e";ctx.fillRect(0,y+30,512,2);
   ctx.fillRect((n*137)%512,y,1,30);ctx.fillRect((n*137+242)%512,y,1,30);
   ctx.strokeStyle="#69584436";
   for(let j=0;j<4;j++){const x=(n*53+j*119)%512;ctx.beginPath();ctx.moveTo(x,y+6+j*5);ctx.lineTo(x+78,y+7+j*5);ctx.stroke();}
  }
  tex.update();tex.uScale=3;tex.vScale=1;if(pbr){wood.albedoTexture=tex;
   // Original shallow board seam and grain tangent normals.
   try{normal=new B.DynamicTexture("sunset-pier-normal",{width:128,height:128},scene,true);const n=normal.getContext();n.fillStyle="rgb(128,128,255)";n.fillRect(0,0,128,128);
    for(let y=0;y<128;y++){const v=y%8===0?105:y%8===7?151:128+Math.round(4*Math.sin(y*2.3));n.fillStyle="rgb(128,"+v+",252)";n.fillRect(0,y,128,1);}normal.update();normal.gammaSpace=false;normal.uScale=3;normal.vScale=1;normal.level=.42;wood.bumpTexture=normal;}catch{normal?.dispose();normal=null;}
  }else wood.diffuseTexture=tex;
 }
 function box(name,x,y,z,w,h,d,m){
  const a=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
  a.position.set(x,y,z);a.material=m;a.isPickable=false;a.receiveShadows=true;a.freezeWorldMatrix();meshes.push(a);return a;
 }
 const x=(b.x1+b.x2)/2*S,z=(b.y1+b.y2)/2*S,w=(b.x2-b.x1)*S,d=(b.y2-b.y1)*S;
 // Ground and actors have y=0. Let the shallow deck cover atlas graphics
 // without visibly swallowing shoes or changing motion/collision heights.
 box("sunset-pier-walkable-deck",x,-.065,z,w,.18,d,wood);
 for(const xx of [x-w/2+.23,x+w/2-.23])for(const zz of [z-d/2+.28,z+d/2-.28])
  box("sunset-pier-pile",xx,-.15,zz,.23,.36,.23,under);
 // Far perimeter only. Leave the true dry approach and game edge clear.
 const waterSide=x+w/2-.26;
 for(let i=0;i<=6;i++){
  const zz=z-d/2+.20+(d-.40)*i/6;
  box("sunset-pier-rail-post",waterSide,.47,zz,.095,.89,.095,rail);
 }
 for(const h of [.48,.88])box("sunset-pier-far-side-rail",waterSide,h,z,.085,.066,d-.40,rail);
 if(world)setEnvironmentColliders(world,"pier-rail",[environmentBox(waterSide/S,z/S,.095/S,(d-.40)/S,"pier-rail")]);
 return {dispose(){if(world)setEnvironmentColliders(world,"pier-rail",[]);for(const m of meshes)m.dispose();for(const m of mats)m.dispose();tex?.dispose();normal?.dispose();}};
}
