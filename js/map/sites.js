// Walkable open destinations. All ground props are decals/low-profile art;
// no new solid object or water collision is implied by the map contract.
import { CELL_SIZE, BLOCK_SIZE } from "../core/config.js";
import { getSite, isLuxury } from "./layout.js";
import { TAU, hash, rect, line, oval, ring, label, path, curve, tree, bench, lamp, flowers, fountain, umbrella, court, parking } from "./art.js";

function border(c,ground){rect(c,"#454951",0,0,320,320);rect(c,"#b0aa93",5,5,310,310);rect(c,ground,11,11,298,298);}
function park(c,t){
  border(c,"#557958");
  curve(c,"#d9c5a2",24,0,162,90,162,44,39,160,40);
  curve(c,"#d9c5a2",24,160,40,276,33,277,167,320,161);
  curve(c,"#d9c5a2",24,160,40,90,142,254,230,160,320);
  curve(c,"#bda985",12,0,254,78,262,75,190,161,192);
  // A flush, walk-over splash plaza rather than a deep lake with missing physics.
  oval(c,"#d8cbb0",161,144,49,45);fountain(c,161,144,26,t);
  flowers(c,26,28,48,19);flowers(c,244,28,48,19);flowers(c,26,281,58,15);flowers(c,237,281,58,15);
  for(const [x,y,r,k] of [[33,82,16,"flower"],[83,28,18,"tree"],[239,83,20,"tree"],[287,81,16,"flower"],[29,213,18,"tree"],[99,250,16,"tree"],[217,264,18,"flower"],[286,218,20,"tree"]])tree(c,x,y,r,k,t);
  for(const [x,y] of [[111,119],[212,119],[111,180],[212,180]])bench(c,x,y);
  court(c,27,185,65,40,"basket");
  rect(c,"#a4b88b",227,190,63,51);rect(c,"#dbba83",234,197,49,37);ring(c,"#ea836e",3,259,215,11);line(c,"#62a9bd",4,246,204,271,225);
  for(let i=0;i<3;i++){rect(c,"#6b6043",111+i*15,277,11,20);for(let j=0;j<3;j++)oval(c,"#9abd72",116+i*15,281+j*6,2.7);}
  label(c,"VICE CENTRAL PARK",160,18,12);lamp(c,160,76);lamp(c,160,240);
}
function plaza(c,t){
  border(c,"#ae8e74");
  for(let y=15;y<305;y+=14)for(let x=15;x<305;x+=14)rect(c,(x+y)%28===2?"#caad89":"#b49a83",x,y,12,12);
  oval(c,"#e3ca9f",160,155,67);ring(c,"#9f6f64",4,160,155,63);fountain(c,160,155,29,t);
  for(const [x,y] of [[46,45],[274,45],[46,271],[274,271]]){tree(c,x,y,19,"flower",t);bench(c,x,y+28);}
  for(const [x,y] of [[56,120],[264,120],[56,217],[264,217]]){oval(c,"#6d5347",x,y,13);umbrella(c,x,y,12,"#ce7965");}
  rect(c,"#66514f",105,245,110,40);rect(c,"#ba8969",109,249,102,32);for(let i=0;i<6;i++)line(c,"#97705f",1,109,253+i*5,211,253+i*5);
  label(c,"PLAZA DEL SOL",160,24,12);
  for(let i=0;i<8;i++){const x=35+i*35,y=70+Math.sin(i*.6)*9;oval(c,"#ffe2a2",x,y,2.5);}
}
function market(c,t){
  border(c,"#b58e75");
  for(let y=18;y<302;y+=18)line(c,"#9e7a65",1,14,y,306,y);
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const x=24+col*72,y=47+row*79;
    rect(c,"rgba(0,0,0,.20)",x+3,y+4,56,38);
    const colors=["#cf6a68","#459f9a","#d69f52","#b17eb6"];
    for(let s=0;s<7;s++)rect(c,s%2?colors[(col+row)%4]:"#eed2a0",x+s*8,y,8,34);
    rect(c,"#714d3b",x,y+34,56,8);
    for(let n=0;n<5;n++)oval(c,["#f0b64b","#d56351","#6c9f59"][n%3],x+6+n*10,y+37,2.5);
  }
  for(let i=0;i<8;i++){const x=28+i*37;oval(c,"#ffe0a0",x,35+Math.sin(i*.8)*3,2);}
  for(let i=0;i<5;i++)bench(c,49+i*56,287);
  label(c,"SOL MARKET ANNEX",160,18,12);
}
function sports(c,t){
  border(c,"#5c795a");
  c.strokeStyle="#a86556";c.lineWidth=18;c.beginPath();c.ellipse(160,126,132,91,0,0,TAU);c.stroke();
  for(let n=0;n<3;n++){c.strokeStyle="#e8c7ad";c.lineWidth=1;c.beginPath();c.ellipse(160,126,126+n*5,85+n*5,0,0,TAU);c.stroke();}
  rect(c,"#41845d",62,65,196,122);
  for(let i=0;i<7;i++)rect(c,i%2?"#528b62":"#45815b",62+i*28,65,28,122);
  c.strokeStyle="#e6ebce";c.lineWidth=2;c.strokeRect(65,68,190,116);line(c,"#e6ebce",2,160,68,160,184);ring(c,"#e6ebce",2,160,126,19);c.strokeRect(65,100,28,52);c.strokeRect(227,100,28,52);
  for(const x of [57,258]){rect(c,"#d5e3c9",x,115,5,22);}
  court(c,24,240,124,58,"basket");court(c,172,240,124,58,"tennis");
  for(const [x,y] of [[18,22],[302,22],[18,224],[302,224]])lamp(c,x,y);
  label(c,"VICE SPORTS COMPLEX",160,18,12);
}
function rail(c,t){
  border(c,"#555653");
  for(let i=0;i<3;i++){
    const y=67+i*72;
    for(let x=16;x<304;x+=13)rect(c,"#725d4d",x,y-12,6,24);
    line(c,"#a8a79a",3,13,y-7,307,y-7);line(c,"#a8a79a",3,13,y+7,307,y+7);
    for(let x=32+i*9;x<290;x+=87){
      rect(c,"rgba(0,0,0,.27)",x+3,y-16,70,34);rect(c,["#91604c","#687e79","#a18b59"][(i+Math.floor(x/87))%3],x,y-14,68,28);
      for(let n=7;n<66;n+=8)line(c,"rgba(34,33,32,.45)",1,x+n,y-11,x+n,y+11);
      rect(c,"#444441",x+4,y-10,6,20);rect(c,"#444441",x+58,y-10,6,20);
    }
  }
  for(let i=0;i<13;i++){const x=20+hash(2,8,i)*280,y=260+hash(8,2,i)*36;oval(c,"#657653",x,y,4,2);}
  label(c,"ABANDONED RAIL YARD",160,22,12);
}
function beachPlaza(c,t){
  border(c,"#d4bc91");
  rect(c,"#cbb09a",14,14,292,292);rect(c,"#e0c799",22,24,276,272);
  for(let i=0;i<2;i++){
    const x=31+i*136,y=57;rect(c,"#d4b27b",x,y,118,75);c.strokeStyle="#f9edc8";c.lineWidth=2;c.strokeRect(x+4,y+4,110,67);line(c,"#eee6c8",3,x+59,y+4,x+59,y+71);for(let j=0;j<5;j++)line(c,"#c0a685",1,x+56,y+8+j*13,x+62,y+8+j*13);
  }
  parking(c,25,231,270,65);
  for(const [x,y] of [[45,171],[100,171],[218,171],[273,171]]){umbrella(c,x,y,14,x<160?"#d66e79":"#49b6b3");rect(c,"#eee1b5",x-5,y+16,10,19);}
  for(const x of [23,297])tree(c,x,207,12,"palm",t);
  label(c,"OCEAN BEACH CLUB",160,18,12);
}
export function drawOpenSite(c,bx,by,col,row,t){
  const site=getSite(col,row);if(!site)return false;
  c.save();c.translate(bx,by);c.beginPath();c.rect(0,0,BLOCK_SIZE,BLOCK_SIZE);c.clip();
  ({park,plaza,market,sports,rail,beachPlaza})[site](c,t);
  c.restore();return true;
}
export function drawLuxuryGround(c,bx,by,col,row,t){
  if(!isLuxury(col,row))return false;
  c.save();c.translate(bx,by);border(c,"#54785b");
  rect(c,"#a6a387",136,9,48,302);rect(c,"#a6a387",10,136,300,48);
  ring(c,"#cfc2a7",18,160,160,44);oval(c,"#6d9267",160,160,34);fountain(c,160,160,13,t);
  for(const [x,y] of [[24,24],[296,24],[24,296],[296,296]]){tree(c,x,y,13,"flower",t);flowers(c,x<160?13:275,y<160?41:266,31,12);}
  for(const [x,y] of [[25,111],[245,111],[25,190],[245,190]]){rect(c,"#d7c4a3",x,y,50,19);oval(c,"#419ca8",x+25,y+9,21,7);oval(c,"#76d4d0",x+25,y+7,17,4);}
  label(c,"MILLIONAIRE'S ROW",160,19,11);c.restore();return true;
}
export function drawNeighborhoodDetails(c,bx,by,district,col,row,t){
  c.save();c.translate(bx,by);
  // Restrict details to the outer sidewalk; roofs and gameplay objects draw later.
  for(const [x,y] of [[12,75],[308,245],[75,308],[245,12]]){
    if(district.id==="docks"){rect(c,"#68645d",x-5,y-5,10,10);line(c,"#c6a256",1,x-4,y-3,x+4,y+3);}
    else{tree(c,x,y,9,district.id==="little_havana"?"flower":"tree",t);}
  }
  if(district.id==="little_havana"){for(let i=0;i<8;i++)oval(c,"#ffdb8c",38+i*35,13+Math.sin(i*.7)*3,1.8);bench(c,160,308);}
  if(district.id==="suburbs"){flowers(c,35,8,50,8);flowers(c,235,304,50,8);}
  if(district.id==="ocean_beach"){for(const x of [70,160,250])lamp(c,x,12);}
  if(district.id==="downtown"){for(const x of [80,240]){lamp(c,x,12);rect(c,"#737b83",x-4,301,8,11);}}
  c.restore();
}
