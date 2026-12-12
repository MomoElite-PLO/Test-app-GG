// Additional coastal scenery and synchronized cosmetic road signals.
import { CELL_SIZE, WORLD_SIZE } from "../core/config.js";
import { TAU, hash, rect, line, oval, ring, label, tree, lamp, umbrella, path } from "./art.js";
function visible(v,x,y,w,h){return x+w>=v.minX&&x<=v.maxX&&y+h>=v.minY&&y<=v.maxY;}
function deck(c,x,y,w,h){rect(c,"rgba(7,23,33,.35)",x+4,y+6,w,h);rect(c,"#795b47",x,y,w,h);rect(c,"#b99870",x+4,y+4,w-8,h-8);for(let p=x+8;p<x+w-5;p+=9)line(c,"#8c6d52",1,p,y+4,p,y+h-4);c.strokeStyle="#e1c3a0";c.lineWidth=2;c.strokeRect(x+2,y+2,w-4,h-4);}
function wheel(c,x,y,t){
  oval(c,"rgba(6,25,39,.35)",x+7,y+12,40,27);
  line(c,"#e8d7bd",5,x-22,y+20,x,y-5);line(c,"#e8d7bd",5,x+22,y+20,x,y-5);
  oval(c,"#596b86",x,y,34,18);c.strokeStyle="#ffcf85";c.lineWidth=3;c.beginPath();c.ellipse(x,y,34,18,0,0,TAU);c.stroke();
  for(let i=0;i<10;i++){const a=i*TAU/10+t*.32,px=x+34*Math.cos(a),py=y+18*Math.sin(a);line(c,"#bcd5d8",1.3,x,y,px,py);rect(c,["#ec8ba9","#75cbd0","#f6cb77"][i%3],px-4,py-5,8,10);oval(c,"#fff0bf",px,py,1.7);}
  oval(c,"#e9d1b5",x,y,5);
}
function yacht(c,x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);
  oval(c,"rgba(165,230,225,.16)",1,4,12,27);
  c.beginPath();c.moveTo(0,-24);c.bezierCurveTo(13,-16,12,12,7,22);c.lineTo(-7,22);c.bezierCurveTo(-12,12,-13,-16,0,-24);c.closePath();c.fillStyle="#f5e9d2";c.fill();
  rect(c,"#788a99",-7,-12,14,22);rect(c,"#284d61",-5,-9,10,9);rect(c,"#c2a487",-7,13,14,7);c.restore();
}
export function drawCoastalDestinations(c,world,v,t){
  const ocean=world.oceanX,left=9*CELL_SIZE+48;
  if(v.maxX<left-15)return;
  // The existing movement clamp is x=3980. All promenade deck centers stay on its landward side.
  if(visible(v,left,925,190,235)){
    const x=left+5,y=966,w=180,h=151;deck(c,x,y,w,h);
    wheel(c,x+125,y+49,t);
    const cx=x+50,cy=y+48;oval(c,"#6a546d",cx,cy,25);ring(c,"#f2ca87",3,cx,cy,22);
    for(let i=0;i<6;i++){const a=i*TAU/6+t*.55;oval(c,["#da83ae","#77c5c3","#e4b967"][i%3],cx+Math.cos(a)*16,cy+Math.sin(a)*16,5);}
    for(let i=0;i<3;i++){const px=x+15+i*53;rect(c,"#795a57",px,y+97,40,32);for(let j=0;j<5;j++)rect(c,j%2?"#c96f78":"#f2d7a4",px+j*8,y+97,8,16);lamp(c,px+20,y+135);}
    label(c,"SUNSET ENTERTAINMENT PIER",x+w/2,y+12,9);
    for(let i=0;i<6;i++)lamp(c,x+10+i*31,y+82);
  }
  if(visible(v,left,3010,240,225)){
    const x=left+5,y=3056;deck(c,x,3050,181,60);deck(c,3853,3004,42,132);deck(c,3905,3016,42,110);
    for(let i=0;i<4;i++){const px=x+105+(i%2)*49,py=y-25+Math.floor(i/2)*69;yacht(c,px,py,.72+i*.07);}
    label(c,"ROYAL VICE MARINA",x+88,y+17,10);
  }
  if(visible(v,left,3640,190,220)){
    const x=left+26,y=3760;
    oval(c,"#9e9d87",x,y,25);oval(c,"#d6c9ac",x,y,20);oval(c,"#d5d0c0",x,y,13);ring(c,"#bd6b62",4,x,y,11);
    oval(c,"#637d89",x,y,7);oval(c,"#ffe8a1",x,y,3.8);
    c.save();c.translate(x,y);c.rotate(t*.35);c.beginPath();c.moveTo(0,0);c.arc(0,0,90,-.11,.11);c.closePath();c.fillStyle="rgba(255,239,176,.14)";c.fill();c.restore();
    label(c,"SUNSET LIGHTHOUSE",x+30,y+35,9);
  }
  for(const row of [0,4,6,9]){
    const y=row*CELL_SIZE+204,x=left+20;if(!visible(v,x-15,y-35,75,70))continue;
    rect(c,"#a88a60",x-10,y-15,20,29);rect(c,row%2?"#d17a6d":"#5bafbc",x-12,y-16,24,19);rect(c,"#f2d4a7",x-7,y-11,14,9);line(c,"#806a52",2,x-6,y+7,x-6,y+19);line(c,"#806a52",2,x+6,y+7,x+6,y+19);
  }
  // A few world-space birds over the water, not simulation entities.
  for(let i=0;i<5;i++){const x=ocean+42+i*47+Math.sin(t*.35+i)*12,y=((i*811+t*(14+i))%WORLD_SIZE);if(!visible(v,x-10,y-10,20,20))continue;const f=3+Math.sin(t*5+i)*2;path(c,"#d4ebdd",1.4,[[x-6,y+f],[x,y],[x+6,y+f]]);}
}
export function drawStreetLife(c,v,t,startCol,endCol,startRow,endRow){
  // Painted coastal boulevard and cosmetic lights only; all intersections stay in place.
  const x=9*CELL_SIZE;
  if(v.minX<x+48&&v.maxX>x-48){
    for(const d of [-22,22])line(c,"rgba(230,218,181,.50)",1.5,x+d,v.minY,x+d,v.maxY);
    for(let r=Math.max(0,startRow);r<=endRow;r++){const y=r*CELL_SIZE;for(const dy of [115,250]){lamp(c,x-39,y+dy);lamp(c,x+39,y+dy);}}
  }
  for(let col=startCol;col<=Math.min(8,endCol+1);col++)for(let row=startRow;row<=Math.min(9,endRow+1);row++){
    if((col+row)%2)continue;
    const px=col*CELL_SIZE,py=row*CELL_SIZE;if(px<48||py<48)continue;
    const phase=(t+col*1.3+row*.8)%12,ns=phase<5?"#6bdc86":phase<6?"#f1ce65":"#e87575",ew=phase<6?"#e87575":phase<11?"#6bdc86":"#f1ce65";
    for(const [dx,dy,color] of [[-42,-42,ns],[42,42,ns],[42,-42,ew],[-42,42,ew]]){rect(c,"#18242d",px+dx-3,py+dy-5,6,10);oval(c,color,px+dx,py+dy,2.5);}
  }
}
