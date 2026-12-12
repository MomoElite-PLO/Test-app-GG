// Southeast commercial harbor, using existing ocean and an explicit dry dock.
import { rect,line,oval,ring,label,TAU } from "./art.js";
const visible=(v,x,y,w,h)=>x+w>=v.minX&&x<=v.maxX&&y+h>=v.minY&&y<=v.maxY;
function container(c,x,y,w,h,color){
 rect(c,"rgba(8,17,28,.32)",x+3,y+4,w,h);rect(c,color,x,y,w,h);
 for(let i=5;i<w-3;i+=5)line(c,"rgba(18,31,38,.36)",1,x+i,y+2,x+i,y+h-2);
 rect(c,"rgba(245,238,203,.65)",x+3,y+3,5,2);
}
function cargoShip(c,x,y,t){
 c.save();c.translate(x,y);
 oval(c,"rgba(116,210,218,.18)",0,0,51,124);
 c.beginPath();c.moveTo(0,-116);c.bezierCurveTo(36,-97,39,-73,39,-52);c.lineTo(39,96);c.lineTo(24,110);c.lineTo(-24,110);c.lineTo(-39,96);c.lineTo(-39,-52);c.bezierCurveTo(-39,-73,-36,-97,0,-116);c.closePath();c.fillStyle="#213b4d";c.fill();c.strokeStyle="#bdc5b8";c.lineWidth=2;c.stroke();
 rect(c,"#7b8d8e",-32,-60,64,147);rect(c,"#d9d7be",-22,75,44,28);rect(c,"#446677",-17,78,34,8);
 for(let r=0;r<5;r++)for(let col=0;col<3;col++)container(c,-29+col*20,-48+r*23,18,20,["#b96e56","#748b84","#d2a855","#517d98"][(r+col)%4]);
 label(c,"MV VICE FREIGHT",0,-78,8);oval(c,"#ecce85",0,96,3);c.restore();
}
function crane(c,x,y,t){
 oval(c,"rgba(7,20,29,.28)",x+5,y+6,17,14);rect(c,"#263745",x-9,y-10,18,20);rect(c,"#bda04e",x-7,y-7,14,14);
 const a=-.3+Math.sin(t*.33+y*.003)*.32,ex=x+Math.cos(a)*52,ey=y+Math.sin(a)*52;
 line(c,"#2a343b",9,x+4,y+4,ex+4,ey+4);line(c,"#dab86a",6,x,y,ex,ey);line(c,"#f1d695",1.5,x,y-4,ex,ey-4);
 line(c,"#283944",2,ex,ey,ex,ey+12);container(c,ex-7,ey+9,14,7,"#a96e54");oval(c,"#f4db92",x,y,2.8);
}
export function drawHarbor(c,v,t){
 if(!visible(v,3720,3290,440,270))return;
 c.save();
 // Walking surface matches COAST_DECKS in terrain.js. Waterborne vessels remain scenery.
 rect(c,"#696f71",3797,3350,171,120);rect(c,"#a5a69a",3801,3354,163,112);
 for(let x=3810;x<3960;x+=14)line(c,"#828982",1,x,3357,x,3463);
 for(const y of [3355,3465]){line(c,"#ddd5b6",3,3801,y,3964,y);for(let x=3810;x<3964;x+=23)oval(c,"#4e5c5b",x,y,3);}
 for(let i=0;i<4;i++)container(c,3805+i*28,3359,25,12,["#b86e51","#d0ab5d","#688c83","#5d7a9e"][i]);
 for(let i=0;i<3;i++)container(c,3810+i*30,3448,26,12,["#678a83","#bc7a58","#b5a055"][i]);
 for(let i=0;i<7;i++)line(c,"#e3c46e",2,3935+i*4,3374,3935+i*4,3385);
 crane(c,3938,3386,t);crane(c,3938,3438,t+2);
 label(c,"VICE COMMERCIAL HARBOR",3874,3410,10);
 cargoShip(c,4030,3407+Math.sin(t*.65)*1.6,t);
 const tx=4110+Math.sin(t*.07)*12,ty=3310+(Math.sin(t*.035)+1)*102;
 oval(c,"rgba(177,226,225,.20)",tx,ty+14,11,24);oval(c,"#304f60",tx,ty,12,22);rect(c,"#e4d5ba",tx-8,ty-7,16,14);rect(c,"#5d8496",tx-6,ty-5,12,6);oval(c,"#edd097",tx,ty-14,2);
 c.restore();
}
