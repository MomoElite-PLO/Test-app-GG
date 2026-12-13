import {CELL_SIZE,ROAD_WIDTH} from "../../core/config.js";
import {canTraverse} from "../../map/terrain.js";
import {buildingHeight,WORLD_SCALE as S} from "../coordinates.js";
// World pixels, unchanged collision footprint. Ocean Drive sits west of the
// existing coastal road between rows 3–4; east is a narrow seaside promenade.
export const OCEAN_DRIVE=Object.freeze({name:"OCEAN DRIVE SHOWCASE",x:9*CELL_SIZE,y:4*CELL_SIZE,roadX:9*CELL_SIZE,start:3*CELL_SIZE,end:5*CELL_SIZE});
export const SHOPS=Object.freeze([
 {name:"Coastal Brew Café",subtitle:"COFFEE • PATISSERIE",wall:"#F0E1C7",trim:"#398F91",sign:"#245F65",accent:"#C79E6B",kind:"cafe",district:"ocean_beach"},
 {name:"Sunset Burgers",subtitle:"BURGERS • SHAKES",wall:"#F5E4D0",trim:"#D86661",sign:"#A94D4B",accent:"#E9B975",kind:"diner",district:"ocean_beach"},
 {name:"Vice Threads",subtitle:"COASTAL STREETWEAR",wall:"#DDD3C1",trim:"#344357",sign:"#344357",accent:"#B99A68",kind:"fashion",district:"ocean_beach"},
 {name:"Ocean View Motel",subtitle:"VACANCY • OCEAN VIEW",wall:"#D4E3D9",trim:"#5A9FA3",sign:"#346A75",accent:"#F3AB9A",kind:"motel",district:"ocean_beach"},
 {name:"Vice Corner Market",subtitle:"FRESH • LOCAL",wall:"#E6D6AE",trim:"#50896C",sign:"#375E4C",accent:"#EBC05A",kind:"market",district:"ocean_beach"},
 {name:"Neon Mirage",subtitle:"LOUNGE • MUSIC",wall:"#B8A8CA",trim:"#51456E",sign:"#302B4E",accent:"#C17BBF",kind:"club",district:"ocean_beach"},
 {name:"Palm City Barbers",subtitle:"CUTS • STYLE",wall:"#F2E6D2",trim:"#365C79",sign:"#365C79",accent:"#BD555E",kind:"barber",district:"suburbs"},
 {name:"Havana Fresh Market",subtitle:"FRUTAS • MERCADO",wall:"#EDDBBD",trim:"#B86648",sign:"#98513A",accent:"#E9BC61",kind:"market",district:"little_havana"},
 {name:"Pixel Palace",subtitle:"ELECTRONICS",wall:"#D5DFE6",trim:"#3D718E",sign:"#314E74",accent:"#75C3CD",kind:"electronics",district:"downtown"},
 {name:"Palm Health Pharmacy",subtitle:"PHARMACY • WELLNESS",wall:"#E4EBD8",trim:"#649B79",sign:"#35634E",accent:"#F0EFE5",kind:"pharmacy",district:"suburbs"},
 {name:"Ink District",subtitle:"TATTOO STUDIO",wall:"#B97C68",trim:"#3E3744",sign:"#3E3744",accent:"#E7CDA4",kind:"tattoo",district:"little_havana"},
 {name:"Vice Auto Works",subtitle:"SERVICE • REPAIR",wall:"#9BA7AD",trim:"#4B5762",sign:"#394751",accent:"#D8A747",kind:"garage",district:"docks"}
]);
export const PALETTES=Object.freeze({ocean_beach:["#EED8BD","#C0E0DB","#E7B6AA","#EAE3D6","#B7C9DF"],downtown:["#9CAEBB","#D4D5D0","#8299AD","#C3B49D","#62768A"],little_havana:["#DA937B","#E7C179","#A6C3A4","#B5A0C0","#EDDBBD"],docks:["#83929B","#BA8E75","#A7AAA1","#788A8D","#B8A997"],suburbs:["#D7C5AF","#A5C3A5","#BACDDA","#C5AFC4","#EBE2D1"]});
export const hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
export function faceOf(b,side){
 // u travels to viewer's right from outside; depth positive outward.
 const x=(b.x+b.w/2)*S,z=(b.y+b.h/2)*S;
 if(side===0)return {x:x+b.w*S/2,z,ux:0,uz:1,nx:1,nz:0,width:b.h*S};
 if(side===1)return {x,z:z+b.h*S/2,ux:-1,uz:0,nx:0,nz:1,width:b.w*S};
 if(side===2)return {x:x-b.w*S/2,z,ux:0,uz:-1,nx:-1,nz:0,width:b.h*S};
 return {x,z:z-b.h*S/2,ux:1,uz:0,nx:0,nz:-1,width:b.w*S};
}
export function frontageSide(b){
 const c=Math.floor(b.x/CELL_SIZE),r=Math.floor(b.y/CELL_SIZE),g=[(c+1)*CELL_SIZE-ROAD_WIDTH/2-(b.x+b.w),(r+1)*CELL_SIZE-ROAD_WIDTH/2-(b.y+b.h),b.x-(c*CELL_SIZE+ROAD_WIDTH/2),b.y-(r*CELL_SIZE+ROAD_WIDTH/2)];
 return g.indexOf(Math.min(...g));
}
export function planShowcase(world){
 const buildings=world.buildings,byBuilding=new Map(),shops=[],featured=new Set(),used=new Set();
 const add=(i,side,shopIndex,u,width,showcase)=>{const f=faceOf(buildings[i],side),s={i,side,shopIndex,u,width,showcase,face:f};shops.push(s);if(!byBuilding.has(i))byBuilding.set(i,[]);byBuilding.get(i).push(s);used.add(i);if(showcase)featured.add(i);};
 // Pick the easternmost existing frontage in each showcase block. Three
 // distinct commercial bays per block; existing solid geometry is not split.
 for(let row=3;row<=4;row++){
  const matches=buildings.map((b,i)=>({b,i})).filter(({b})=>b.districtId==="ocean_beach"&&Math.floor(b.x/CELL_SIZE)===8&&Math.floor(b.y/CELL_SIZE)===row&&b.h*S>=12).sort((a,b)=>(b.b.x+b.b.w)-(a.b.x+a.b.w));
  if(!matches.length)continue;const {b,i}=matches[0],width=b.h*S/3;
  for(let j=0;j<3;j++)add(i,0,(row-3)*3+j,(j-1)*width,width-.14,true);
 }
 for(let k=6;k<SHOPS.length;k++){
  const s=SHOPS[k],choices=buildings.map((b,i)=>({b,i,side:frontageSide(b)})).filter(({b,i,side})=>b.districtId===s.district&&!used.has(i)&&faceOf(b,side).width>=6&&buildingHeight(b,i)>=3.4);
  choices.sort((a,b)=>hash(a.i*71+k*211)-hash(b.i*71+k*211));
  if(choices.length){const {b,i,side}=choices[0];add(i,side,k,0,Math.min(12,faceOf(b,side).width-.5),false);}
 }
 return {shops,byBuilding,featured};
}
export function propPlan(world){
 const props=[],x=OCEAN_DRIVE.roadX,occupied=[];
 const clear=(px,py,r)=>canTraverse(px,py,{radius:r})&&!world.buildings.some(b=>px+r>b.x&&px-r<b.x+b.w&&py+r>b.y&&py-r<b.y+b.h)&&!(world.pads||[]).some(p=>Math.hypot(px-p.x,py-p.y)<p.r+r)&&!(world.palms||[]).some(p=>Math.hypot(px-p.x,py-p.y)<Math.min(p.r||10,12)+r)&&!(world.barrels||[]).some(p=>Math.hypot(px-p.x,py-p.y)<(p.r||10)+r)&&!occupied.some(p=>Math.hypot(px-p.x,py-p.y)<p.r+r+3);
 function put(kind,px,py,r,turn=0){if(!clear(px,py,r))return false;props.push({kind,x:px,y:py,r,turn});occupied.push({x:px,y:py,r});return true;}
 for(let row=3;row<=4;row++){
  const start=row*CELL_SIZE;
  // Stay outside asphalt and intersection, keep a central promenade route.
  for(let j=0;j<3;j++){const y=start+112+j*96;for(const offset of [0,12,-12,24,-24])if(put("bench",x+73,y+offset,8,Math.PI/2))break;}
  for(let j=0;j<8;j++){const y=start+66+j*39;for(const offset of [0,8,-8])if(put(j%2===0?"palm":"planter",x+74,y+offset,5))break;}
  for(let j=0;j<4;j++){const y=start+87+j*76;put("lamp",x+54,y,3);}
  for(let j=0;j<3;j++){const y=start+118+j*96;put("bin",x+55,y+21,3);}
  for(let j=0;j<3;j++){const y=start+80+j*94;put("cafe",x-61,y,7,Math.PI/2);}
  for(let j=0;j<4;j++){const y=start+69+j*80;put(j%2?"menu":"planter",x-55,y,4,Math.PI/2);}
  put("hydrant",x-54,start+54,3);put("signal",x+54,start+54,3);
 }
 return props;
}
