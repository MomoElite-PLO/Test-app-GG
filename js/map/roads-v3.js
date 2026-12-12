// V3 dry geography: deliberately curated connectors through existing blocks.
import { CELL_SIZE, ROAD_WIDTH, BLOCK_SIZE } from "../core/config.js";
import { rect, line, oval, ring, label, path, curve, tree, flowers, lamp, parking } from "./art.js";
const origin=(col,row)=>({x:col*CELL_SIZE+ROAD_WIDTH/2,y:row*CELL_SIZE+ROAD_WIDTH/2});
const FREEZE=o=>Object.freeze(o);
export const ROAD_SITES=FREEZE({
  "5,1":FREEZE({name:"PALM CRESCENT",kind:"crescent",col:5,row:1}),
  "5,2":FREEZE({name:"VICE GARDEN CIRCLE",kind:"circle",col:5,row:2}),
  "6,1":FREEZE({name:"SUNRISE CROSSING",kind:"diagonal",col:6,row:1})
});
const key=(x,y)=>Math.floor(x/CELL_SIZE)+","+Math.floor(y/CELL_SIZE);
const width=84;
const island={x:128,y:128,w:64,h:64};
const corners={
  crescent:[[24,24,65,62],[230,230,66,66]],
  diagonal:[[24,218,66,78],[225,25,71,66]],
  circle:[]
};
// Actual buildings, not hidden navigation blockers. All footprints match the rendered roofs.
export function applyRoadGeometry(buildings){
  const kept=buildings.filter(b=>!ROAD_SITES[key(b.x,b.y)]);
  for(const s of Object.values(ROAD_SITES)){
    const o=origin(s.col,s.row);
    for(const [x,y,w,h] of corners[s.kind]){
      kept.push({x:o.x+x,y:o.y+y,w,h,color:"#ac8873",neon:"#a4c49b",districtId:"suburbs"});
    }
    if(s.kind==="circle")kept.push({x:o.x+island.x,y:o.y+island.y,w:island.w,h:island.h,color:"#d3c1a3",neon:"#b8aa88",districtId:"suburbs"});
  }
  return kept;
}
export function isCircleMonument(b){
  const s=ROAD_SITES[key(b.x,b.y)];if(s?.kind!=="circle")return false;
  const o=origin(s.col,s.row);
  return b.x===o.x+island.x&&b.y===o.y+island.y&&b.w===island.w&&b.h===island.h;
}
const roadStroke=(c,draw)=>{
  c.save();c.lineJoin="round";c.lineCap="round";
  draw("#aaab9d",width+12);draw("#424953",width);draw("#535a62",width-8);
  c.setLineDash([13,12]);draw("#d5c084",2);c.setLineDash([]);c.restore();
};
const crescent=(c,color,w)=>curve(c,color,w,-50,160,88,160,160,234,160,370);
const diagonal=(c,color,w)=>path(c,color,w,[[-50,160],[0,160],[78,123],[225,197],[320,160],[370,160]]);
const circular=(c,color,w)=>{
  for(const [x,y,ex,ey] of [[160,-50,160,68],[370,160,252,160],[160,370,160,252],[-50,160,68,160]])line(c,color,w,x,y,ex,ey);
  ring(c,color,w,160,160,92);
};
export function drawRoadSite(c,bx,by,col,row,t){
  const site=ROAD_SITES[col+","+row];if(!site)return false;
  c.save();c.translate(bx,by);c.beginPath();c.rect(0,0,BLOCK_SIZE,BLOCK_SIZE);c.clip();
  rect(c,"#9ba690",0,0,320,320);rect(c,"#657e60",6,6,308,308);
  if(site.kind==="crescent"){
    roadStroke(c,(color,w)=>crescent(c,color,w));
    for(const [x,y] of [[40,250],[85,264],[260,50],[276,110]])tree(c,x,y,13,"tree",t);
    parking(c,219,178,78,35);
  }else if(site.kind==="diagonal"){
    roadStroke(c,(color,w)=>diagonal(c,color,w));
    for(const [x,y] of [[36,34],[96,28],[218,281],[288,262]])tree(c,x,y,13,"flower",t);
    parking(c,215,219,76,35);
  }else{
    roadStroke(c,(color,w)=>circular(c,color,w));
    // Low, nonblocking corner landscaping, raised monument drawn as its own building.
    for(const [x,y] of [[32,32],[288,32],[32,288],[288,288]]){tree(c,x,y,16,"flower",t);flowers(c,x-15,y+16,30,8);}
    for(const [x,y] of [[95,52],[268,95],[225,268],[52,225]])lamp(c,x,y,t);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4,x=160+Math.cos(a)*92,y=160+Math.sin(a)*92;
      c.save();c.translate(x,y);c.rotate(a+Math.PI/2);path(c,"#ebe3c6",2,[[-5,8],[0,0],[5,8]]);line(c,"#ebe3c6",2,0,0,0,15);c.restore();
    }
  }
  label(c,site.name,160,18,11);c.restore();return true;
}
export function drawRoadMonument(c,b,t){
  c.save();rect(c,"#bfb29d",b.x,b.y,b.w,b.h);rect(c,"#ddc9a5",b.x+4,b.y+4,b.w-8,b.h-8);
  const x=b.x+b.w/2,y=b.y+b.h/2;
  oval(c,"#597a80",x,y,23);oval(c,"#68b6bb",x,y,20);
  ring(c,"#b8ebe0",1,x,y,7+12*((t*.45)%1));oval(c,"#d4c2a3",x,y,9);oval(c,"#f2e6c9",x,y,5);
  c.restore();
}
export function roadCenterlines(){
  const result=[];
  for(const s of Object.values(ROAD_SITES)){
    const o=origin(s.col,s.row),put=pts=>result.push({name:s.name,points:pts.map(([x,y])=>({x:o.x+x,y:o.y+y}))});
    if(s.kind==="diagonal")put([[-48,160],[0,160],[78,123],[225,197],[320,160],[368,160]]);
    if(s.kind==="crescent"){const p=[];for(let i=0;i<=20;i++){const t=i/20,u=1-t;p.push([u*u*u*(-50)+3*u*u*t*88+3*u*t*t*160+t*t*t*160,u*u*u*160+3*u*u*t*160+3*u*t*t*234+t*t*t*370]);}put(p);}
    if(s.kind==="circle"){for(const pts of [[[160,-48],[160,68]],[[368,160],[252,160]],[[160,368],[160,252]],[[-48,160],[68,160]]])put(pts);put(Array.from({length:33},(_,i)=>[160+92*Math.cos(i*Math.PI/16),160+92*Math.sin(i*Math.PI/16)]));}
  }
  return result;
}
