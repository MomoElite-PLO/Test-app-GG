// Original procedural map art. Geometry and public world contracts remain unchanged.
import { CELL_SIZE, BLOCK_SIZE, ROAD_WIDTH, WORLD_SIZE } from "../core/config.js";

const TAU = Math.PI * 2;
const palettes = {
  downtown: ["#303040", "#656070", "#d2a9d8"],
  little_havana: ["#544045", "#b77b59", "#f0c479"],
  docks: ["#343d43", "#788087", "#e8a15b"],
  suburbs: ["#374d43", "#71866b", "#d9c38b"],
  ocean_beach: ["#45505b", "#b8a792", "#f6d4a6"],
};
const landmarks = {
  "4,3": ["VICE TOWER", "tower"], "5,5": ["STAR ARENA", "arena"],
  "1,2": ["SOL MARKET", "market"], "1,7": ["PORT TERMINAL", "port"],
  "8,3": ["OCEAN PALACE", "hotel"], "7,7": ["PALM CLUB", "club"],
  "3,3": ["VICE POLICE HQ", "police"], "6,6": ["VICE GENERAL HOSPITAL", "hospital"],
  "5,3": ["DIAMOND CASINO", "casino"], "6,7": ["VICE CITY MALL", "mall"],
  "0,7": ["PORT FUEL TERMINAL", "fuel"], "8,4": ["NEON ARCADE", "arcade"],
};
function hash(x, y, n = 0) {
  const v = Math.sin(x * 12.9898 + y * 78.233 + n * 37.719) * 43758.5453;
  return v - Math.floor(v);
}
function rect(ctx, color, x, y, w, h) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
}
function line(ctx, color, width, x1, y1, x2, y2) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
}
function ellipse(ctx, color, x, y, rx, ry, angle = 0) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,angle,0,TAU); ctx.fill();
}
function label(ctx, text, x, y, color, size = 11) {
  ctx.save(); ctx.fillStyle = color; ctx.font = "bold " + size + "px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text,x,y); ctx.restore();
}
export function drawRoadDetails(ctx, view, startCol, endCol, startRow, endRow) {
  // Crosswalks remain decals; never alter existing road geometry.
  const edge = ROAD_WIDTH / 2;
  for (let c = startCol; c <= endCol + 1; c++) {
    const x = c * CELL_SIZE;
    if (x >= WORLD_SIZE) continue;
    for (let r = startRow; r <= endRow + 1; r++) {
      const y = r * CELL_SIZE;
      if (y >= WORLD_SIZE) continue;
      for (let k = -24; k <= 24; k += 12) {
        rect(ctx,"#66646e",x+k-3,y-edge+5,6,13);
        rect(ctx,"#66646e",x+k-3,y+edge-18,6,13);
        rect(ctx,"#66646e",x-edge+5,y+k-3,13,6);
        rect(ctx,"#66646e",x+edge-18,y+k-3,13,6);
      }
    }
  }
}
function planter(ctx, x,y, accent) {
  rect(ctx,"#151e23",x-9,y-9,18,18);
  rect(ctx,"#746b60",x-8,y-8,16,16);
  ellipse(ctx,"#1c4538",x,y,7,6);
  ellipse(ctx,"#609a57",x-2,y-2,4,4);
  ellipse(ctx,accent,x+3,y-2,2,2);
}
export function drawBlockDetails(ctx, bx, by, district, col, row) {
  const [ground, curb, trim] = palettes[district.id] || palettes.downtown;
  rect(ctx,ground,bx+3,by+3,BLOCK_SIZE-6,BLOCK_SIZE-6);
  // Paved curb, subtle joints, and warm streetlights.
  ctx.strokeStyle = curb; ctx.lineWidth = 6;
  ctx.strokeRect(bx+5,by+5,BLOCK_SIZE-10,BLOCK_SIZE-10);
  for (let i=24;i<BLOCK_SIZE-12;i+=32) {
    line(ctx,"#242a32",1,bx+i,by+2,bx+i,by+9);
    line(ctx,"#242a32",1,bx+i,by+BLOCK_SIZE-9,bx+i,by+BLOCK_SIZE-2);
    line(ctx,"#242a32",1,bx+2,by+i,bx+9,by+i);
    line(ctx,"#242a32",1,bx+BLOCK_SIZE-9,by+i,bx+BLOCK_SIZE-2,by+i);
  }
  // The safe-house plaza stays uncluttered; its pads are rendered later.
  if (col===4 && row===4) {
    rect(ctx,"#454a52",bx+62,by+62,BLOCK_SIZE-124,BLOCK_SIZE-124);
    ctx.strokeStyle="#b9a88a";ctx.lineWidth=2;
    ctx.strokeRect(bx+64,by+64,BLOCK_SIZE-128,BLOCK_SIZE-128);
    for (let i=80;i<250;i+=24) {
      line(ctx,"#53565e",1,bx+65,by+i,bx+255,by+i);
      line(ctx,"#53565e",1,bx+i,by+65,bx+i,by+255);
    }
    return;
  }
  // Actual seeded alleys and courtyards receive paving wherever roofs do not cover it.
  rect(ctx,"#292b35",bx+145,by+15,30,BLOCK_SIZE-30);
  rect(ctx,"#292b35",bx+15,by+145,BLOCK_SIZE-30,30);
  for(let i=30;i<BLOCK_SIZE-15;i+=26) {
    line(ctx,"#3a3c46",1,bx+146,by+i,bx+174,by+i);
    line(ctx,"#3a3c46",1,bx+i,by+146,bx+i,by+174);
  }
  for(const [x,y] of [[bx+13,by+13],[bx+BLOCK_SIZE-13,by+13],[bx+13,by+BLOCK_SIZE-13],[bx+BLOCK_SIZE-13,by+BLOCK_SIZE-13]]) {
    if(district.id==="docks") {
      rect(ctx,"#252b31",x-5,y-5,10,10); rect(ctx,trim,x-3,y-3,6,6);
    } else planter(ctx,x,y,district.id==="little_havana"?"#ff9779":trim);
  }
}
export function drawCoast(ctx, world, view, time) {
  const x = world.oceanX, left = 9*CELL_SIZE+ROAD_WIDTH/2;
  if(view.maxX<left || view.minY>WORLD_SIZE || view.maxY<0) return;
  const y0=Math.max(0,Math.floor(view.minY/96)*96), y1=Math.min(WORLD_SIZE,view.maxY+96);
  const height=y1-y0;
  if(height<=0) return;
  ctx.save();
  // Boardwalk and sand fit inside the existing east-edge land strip.
  rect(ctx,"#d9bb87",left,y0,x-left+12,height);
  rect(ctx,"#e7cb98",left+12,y0,x-left-12,height);
  rect(ctx,"#987754",left,y0,13,height);
  for(let y=y0;y<y1;y+=12) line(ctx,"#bd9b6d",1,left,y,left+13,y);
  for(let y=y0;y<y1;y+=24) {
    const n=hash(left,y);
    ellipse(ctx,"#c0a273",left+17+n*16,y+5,1.5,0.8);
  }
  // Layered, gently curved surf; world-space phase prevents camera flicker.
  const shore = y => x; // collision edge stays fixed; animated foam supplies organic detail
  const seaEdge=Math.max(WORLD_SIZE,view.maxX+40);
  function waterBand(offset,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(seaEdge,y0);ctx.lineTo(seaEdge,y1);
    ctx.lineTo(shore(y1)+offset,y1);
    for(let y=y1-12;y>y0;y-=12)ctx.lineTo(shore(y)+offset,y);
    ctx.lineTo(shore(y0)+offset,y0);ctx.closePath();ctx.fill();
  }
  waterBand(-7,"#a9af91");waterBand(0,"#56b6b1");waterBand(18,"#248e9e");
  waterBand(44,"#176d88");waterBand(100,"#12516e");waterBand(190,"#123d5b");
  for(let k=0;k<3;k++) {
    const offset=3+k*17+Math.sin(time*1.7+k*1.5)*5;
    ctx.strokeStyle=k===0?"rgba(242,255,231,0.86)":"rgba(184,241,230,0.37)";
    ctx.lineWidth=k===0?2.5:1.4;ctx.beginPath();
    for(let y=y0;y<=y1;y+=8) {
      const px=shore(y)+offset+Math.sin(y/27+time*1.8+k)*2;
      if(y===y0)ctx.moveTo(px,y);else ctx.lineTo(px,y);
    }
    ctx.stroke();
  }
  // Sparse offshore ripples, fixed world positions with animated shimmer.
  for(let y=y0;y<y1;y+=48) for(let i=0;i<3;i++) {
    const px=x+70+i*78+hash(x,y,i)*28;
    const py=y+hash(y,x,i)*31;
    if(px>view.maxX+24||px>WORLD_SIZE-8)continue;
    line(ctx,"rgba(126,215,224,"+(0.09+0.07*(1+Math.sin(time*1.3+y+i)))+")",1,px,py,px+10+hash(px,y)*13,py+1);
  }
  // Walkable-looking timber piers use existing open coordinates; no new collision.
  for(const row of [2,7]) {
    const y=row*CELL_SIZE+CELL_SIZE/2, end=x+112;
    if(y+48<view.minY||y-48>view.maxY)continue;
    rect(ctx,"rgba(5,22,38,0.42)",left+8,y-14,end-left+12,35);
    rect(ctx,"#604d43",left+5,y-17,end-left-5,34);
    rect(ctx,"#b38b62",left+8,y-13,end-left-11,26);
    for(let px=left+10;px<end-4;px+=9)line(ctx,"#826348",1,px,y-13,px,y+13);
    for(const dy of [-15,15]) {
      line(ctx,"#e2c6a0",2,left+8,y+dy,end-4,y+dy);
      for(let px=left+12;px<end;px+=24)rect(ctx,"#5b483c",px-2,y+dy-2,4,4);
    }
    rect(ctx,"#775b4b",end-15,y-24,22,48);
    rect(ctx,"#c19b72",end-12,y-21,16,42);
    label(ctx,row===2?"PIER 03":"PIER 08",left+25,y-32,"#fff0d1",10);
  }
  // Bright umbrellas and towels on the narrow beach, above the wet sand.
  for(let r=Math.max(0,Math.floor(y0/CELL_SIZE));r<Math.min(10,Math.ceil(y1/CELL_SIZE));r++) {
    for(let n=0;n<2;n++) {
      const y=r*CELL_SIZE+84+n*236,px=left+27;
      if(y<y0||y>y1)continue;
      rect(ctx,n?"#f3a762":"#6bbec6",px-5,y+10,10,17);
      ellipse(ctx,"rgba(40,45,45,.24)",px+4,y+4,10,9);
      for(let s=0;s<6;s++) {
        ctx.beginPath();ctx.moveTo(px,y);ctx.arc(px,y,9,s*TAU/6,(s+1)*TAU/6);ctx.closePath();
        ctx.fillStyle=s%2?"#fff4d6":(r%2?"#e36b75":"#37aebd");ctx.fill();
      }
      ellipse(ctx,"#fff4d6",px,y,2,2);
    }
  }
  ctx.restore();
}
export function selectLandmarks(buildings) {
  const selected=new Map();
  for(const b of buildings) {
    const key=Math.floor(b.x/CELL_SIZE)+","+Math.floor(b.y/CELL_SIZE);
    if(!landmarks[key])continue;
    const prev=selected.get(key);
    if(!prev||b.w*b.h>prev.w*prev.h)selected.set(key,b);
  }
  return new Map([...selected].map(([key,b])=>[b,landmarks[key]]));
}
export function drawRoofDetails(ctx,b,landmark) {
  const {x,y,w,h}=b, cx=x+w/2,cy=y+h/2;
  // Shadows and parapets preserve the exact collision silhouette.
  rect(ctx,"rgba(0,0,0,.24)",x+5,y+5,w-10,h-10);
  rect(ctx,b.color,x+9,y+9,w-18,h-18);
  rect(ctx,"rgba(15,20,33,.36)",x+15,y+15,w-30,h-30);
  ctx.strokeStyle="rgba(255,255,255,.22)";ctx.lineWidth=2;
  ctx.strokeRect(x+9,y+9,w-18,h-18);
  for(let i=20;i<w-18;i+=22) {
    rect(ctx,"rgba(255,240,183,.45)",x+i,y+4,10,3);
    rect(ctx,"rgba(255,240,183,.30)",x+i,y+h-7,10,3);
  }
  if(b.hasPool&&w>90&&h>90) {
    rect(ctx,"#c1b596",x+20,y+20,55,37);rect(ctx,"#147d9c",x+24,y+24,47,29);
    rect(ctx,"#57ccd1",x+27,y+27,41,23);
    for(let i=0;i<3;i++)line(ctx,"rgba(231,255,255,.6)",1,x+30,y+31+i*7,x+64,y+33+i*7);
  } else {
    const ax=x+w-43, ay=y+19;
    rect(ctx,"#1d2530",ax+3,ay+3,23,19);rect(ctx,"#77858b",ax,ay,23,19);
    for(let i=3;i<20;i+=5)line(ctx,"#3b4a52",1,ax+i,ay+3,ax+i,ay+16);
  }
  if(!landmark)return;
  const [name,type]=landmark, r=Math.min(w,h)*.26;
  if(type==="tower") {
    rect(ctx,"#172a46",cx-r,cy-r,r*2,r*2);
    ctx.strokeStyle="#82ddea";ctx.lineWidth=3;ctx.strokeRect(cx-r+4,cy-r+4,2*r-8,2*r-8);
    ellipse(ctx,"#34466a",cx,cy,r*.62,r*.62);
    line(ctx,"#f3b8ff",3,cx,cy+r*.6,cx,cy-r*.7);ellipse(ctx,"#ff7ce0",cx,cy-r*.7,4,4);
  } else if(type==="arena") {
    ellipse(ctx,"#101d31",cx,cy,r*1.3,r);
    ellipse(ctx,"#7a477e",cx,cy,r*1.15,r*.84);
    ellipse(ctx,"#233d55",cx,cy,r*.8,r*.52);
    ctx.strokeStyle="#ffd28a";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(cx,cy,r*.92,r*.65,0,0,TAU);ctx.stroke();
  } else if(type==="market") {
    for(let i=0;i<5;i++) {
      const px=cx-r+i*r*.4;
      rect(ctx,i%2?"#f3c77c":"#e97870",px,cy-r,r*.4,r*1.6);
    }
  } else if(type==="port") {
    const colors=["#bb734d","#597d93","#a2a96c","#8e637e"];
    for(let i=0;i<4;i++) {
      rect(ctx,colors[i],cx-r+(i%2)*r,cy-r+Math.floor(i/2)*r,r-4,r-4);
      for(let j=5;j<r-4;j+=7)line(ctx,"rgba(20,20,30,.35)",1,cx-r+(i%2)*r+j,cy-r+Math.floor(i/2)*r,cx-r+(i%2)*r+j,cy-r+Math.floor(i/2)*r+r-4);
    }
  } else {
    rect(ctx,"#d9c0a0",cx-r,cy-r,r*2,r*1.5);
    ellipse(ctx,type==="hotel"?"#46c6d0":"#398c6f",cx,cy-r*.25,r*.78,r*.49);
    for(const s of [-1,1])ellipse(ctx,"#ffdf92",cx+s*r*.8,cy+r*.67,4,4);
  }
  const nameWidth=Math.min(w-16, name.length*7+14);
  rect(ctx,"rgba(11,17,27,.87)",cx-nameWidth/2,cy+r+7,nameWidth,17);
  label(ctx,name,cx,cy+r+15,"#fff1c9",Math.min(11,Math.floor((nameWidth-8)/name.length*1.65)));
}
export function drawPalm(ctx,p,oceanX,time=0,wind=.24) {
  const x=p.x>=9*CELL_SIZE+ROAD_WIDTH/2?Math.min(p.x,oceanX-15):p.x;
  const y=p.y,r=p.r,rotation=hash(p.x,p.y)*TAU;
  ctx.save();ctx.translate(x,y);
  ellipse(ctx,"rgba(0,0,0,.28)",r*.48,r*.5,r*1.0,r*.63,.35);
  ctx.rotate(rotation);
  for(let i=0;i<8;i++){
    ctx.rotate(TAU/8 + Math.sin(time*.8+i+p.x*.017)*(.012+.045*wind));
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(r*.45,-r*.55,r*1.13,-r*.3,r*1.32,0);
    ctx.bezierCurveTo(r*.8,r*.36,r*.35,r*.22,0,0);
    ctx.fillStyle=i%2?"#367b58":"#4c9c65";ctx.fill();
    line(ctx,"#a4c778",.8,r*.12,0,r*1.12,0);
    for(let j=1;j<=3;j++) {
      const t=j*.24*r;
      line(ctx,"rgba(23,74,49,.55)",.8,t,0,t+r*.18,-r*.18);
      line(ctx,"rgba(23,74,49,.55)",.8,t,0,t+r*.15,r*.15);
    }
  }
  ellipse(ctx,"#694e38",0,0,4,4);ellipse(ctx,"#b99d6a",-1,-1,2,2);
  ctx.restore();
}
