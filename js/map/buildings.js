// Material- and district-specific roof treatments, entirely within collision footprints.
import { CELL_SIZE } from "../core/config.js";
import { TAU, hash, rect, line, oval, ring, label, tree, parking } from "./art.js";
import { LUXURY_SITES, siteKey } from "./layout.js";
function pool(c,x,y,w,h,t){
  rect(c,"#d4c0a3",x-3,y-3,w+6,h+6);rect(c,"#268c9f",x,y,w,h);
  for(let i=0;i<3;i++)line(c,"rgba(167,247,235,.6)",1,x+3,y+5+i*h/3+Math.sin(t+i),x+w-3,y+4+i*h/3+Math.sin(t+i));
}
function helipad(c,x,y,r){
  oval(c,"#343f4e",x,y,r+3);ring(c,"#e8d9b4",2,x,y,r);line(c,"#efefdc",2.5,x-r*.3,y-r*.38,x-r*.3,y+r*.38);line(c,"#efefdc",2.5,x+r*.3,y-r*.38,x+r*.3,y+r*.38);line(c,"#efefdc",2.5,x-r*.3,y,x+r*.3,y);
  for(let i=0;i<4;i++)oval(c,"#aeeed4",x+Math.cos(i*TAU/4)*r,y+Math.sin(i*TAU/4)*r,2);
}
function skylight(c,x,y,w,h){rect(c,"#162f45",x,y,w,h);rect(c,"#568ba1",x+2,y+2,w-4,h-4);for(let i=6;i<w-3;i+=9)line(c,"#b0ccd1",1,x+i,y+2,x+i,y+h-2);}
function vents(c,x,y,n){for(let i=0;i<n;i++){rect(c,"#8c9697",x+i*13,y,10,12);for(let j=2;j<10;j+=3)line(c,"#435762",1,x+i*13+2,y+j,x+i*13+8,y+j);}}
function roofBase(c,b,t){
  const {x,y,w,h}=b, cx=x+w/2,cy=y+h/2,n=hash(x,y);
  const lux=LUXURY_SITES.includes(siteKey(x,y));
  if(lux){
    rect(c,"#cbbba1",x+3,y+3,w-6,h-6);rect(c,n>.5?"#e7d9c3":"#b97e68",x+9,y+9,w-18,h-18);
    rect(c,"#6a8991",x+w*.17,y+h*.16,w*.66,h*.24);skylight(c,x+w*.20,y+h*.17,w*.6,h*.20);
    rect(c,"#a08f78",x+w*.15,y+h*.54,w*.7,h*.31);pool(c,x+w*.26,y+h*.61,w*.47,h*.16,t);
    return;
  }
  switch(b.districtId){
    case "downtown":{
      rect(c,"#58677b",x+3,y+3,w-6,h-6);rect(c,"#35445c",x+10,y+10,w-20,h-20);
      const inset=Math.min(w,h)*.19;
      rect(c,n>.5?"#26394e":"#4a526b",x+inset,y+inset,w-2*inset,h-2*inset);
      c.strokeStyle="#8195a4";c.lineWidth=1.5;c.strokeRect(x+inset,y+inset,w-2*inset,h-2*inset);
      skylight(c,x+13,y+13,Math.min(w*.4,68),15);vents(c,x+w-48,y+13,2);
      if(n<.33)helipad(c,cx,cy,Math.min(w,h)*.23);
      else if(n<.66){rect(c,"#56745b",cx-w*.20,cy-h*.17,w*.4,h*.34);for(let i=0;i<3;i++)tree(c,cx-w*.12+i*w*.12,cy,Math.min(8,w*.05),"tree",t);}
      else parking(c,cx-w*.27,cy-h*.22,w*.54,h*.44);
      for(let i=0;i<w-16;i+=15)rect(c,"rgba(189,224,234,.45)",x+9+i,y+h-7,7,2);
      break;}
    case "little_havana":{
      rect(c,n>.5?"#e2b187":"#d88a70",x+3,y+3,w-6,h-6);
      for(let i=10;i<h-5;i+=8)line(c,"rgba(111,69,52,.45)",1,x+5,y+i,x+w-5,y+i);
      line(c,"#f4cfa1",3,x+6,cy,x+w-6,cy);
      for(let i=0;i<Math.floor((w-12)/13);i++)rect(c,i%2?"#4a9a94":"#f4d2a3",x+6+i*13,y+5,13,9);
      oval(c,"#6c9394",x+w-22,y+h-22,10);ring(c,"#c4d2bb",1,x+w-22,y+h-22,7);
      if(n>.6){line(c,"#5e4e4d",1,x+20,y+h-22,x+w*.55,y+h-22);for(let i=0;i<3;i++)rect(c,["#f1e0b8","#7ab8bb","#d98b91"][i],x+24+i*13,y+h-26,9,11);}
      else skylight(c,cx-18,cy-17,36,22);
      break;}
    case "docks":{
      rect(c,"#65737a",x+3,y+3,w-6,h-6);
      for(let i=8;i<w-5;i+=9)line(c,"#485961",1.5,x+i,y+5,x+i,y+h-5);
      for(let i=15;i<h-18;i+=35)skylight(c,x+w*.27,y+i,w*.46,12);
      for(let i=0;i<3;i++)rect(c,"rgba(163,93,57,.35)",x+8+i*13,y+h-17,9,11);
      vents(c,x+w-42,y+12,2);break;}
    case "suburbs":{
      rect(c,n>.5?"#b77f68":"#9caaa4",x+3,y+3,w-6,h-6);
      for(let i=8;i<h-4;i+=7)line(c,"rgba(69,65,59,.35)",1,x+4,y+i,x+w-4,y+i);
      line(c,"#e0c2a4",3,x+8,cy,x+w-8,cy);
      rect(c,"#a9a095",x+w-23,y+15,12,14);rect(c,"#534f4a",x+w-21,y+17,8,10);
      if(b.hasPool)pool(c,x+14,y+h-35,Math.min(w*.38,54),20,t);
      else if(n>.4)skylight(c,x+15,y+15,Math.min(w*.34,42),25);
      break;}
    case "ocean_beach":{
      rect(c,"#f0d2b2",x+3,y+3,w-6,h-6);rect(c,n>.5?"#d48eaa":"#78b8ba",x+10,y+10,w-20,h-20);
      rect(c,"#f2e0c7",x+w*.16,y+h*.15,w*.68,h*.22);
      for(let i=8;i<w-9;i+=15)rect(c,"#fff1d4",x+i,y+h-9,8,4);
      pool(c,cx-w*.22,cy+h*.06,w*.44,h*.22,t);
      for(let i=0;i<3;i++)rect(c,"#f6dcba",cx-w*.20+i*w*.16,cy+h*.31,7,10);
      break;}
  }
}
export function drawDistrictRoof(c,b,landmark,time,legacy){
  c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
  roofBase(c,b,time);
  if(landmark){
    const [name,type]=landmark, {x,y,w,h}=b,cx=x+w/2,cy=y+h/2,r=Math.min(w,h)*.27;
    if(["tower","arena","market","port","hotel","club"].includes(type)){
      legacy(c,b,landmark);
      if(type==="port"){
        // Roof-contained crane illustration and animated cargo loading arm.
        const px=x+w*.22,py=y+h*.26,L=Math.min(w,h)*.23,a=-.6+Math.sin(time*.45)*.42;
        oval(c,"#2a343a",px+3,py+5,12,10);oval(c,"#d4a75b",px,py,9);
        const ex=px+Math.cos(a)*L,ey=py+Math.sin(a)*L;
        line(c,"#202b34",7,px+3,py+3,ex+3,ey+3);line(c,"#dfb566",5,px,py,ex,ey);
        line(c,"#f0d694",1.5,px,py-3,ex,ey-3);rect(c,"#a36f52",ex-6,ey-4,12,8);
        oval(c,Math.sin(time*2)>0?"#f5cf81":"#9f7252",px,py,2.6);
      }
      if(type==="tower"){
        const sx=x+w*.18,sy=y+h*.18,sw=w*.64;
        rect(c,"#1b2941",sx,sy,sw,14);
        const colors=["#76cfda","#eb8ebc","#eecb83"],k=Math.floor(time/4)%colors.length;
        for(let i=0;i<7;i++)rect(c,colors[(i+k)%3],sx+3+i*(sw-6)/7,sy+3,(sw-6)/7-2,8);
      }
    }
    else if(type==="police"||type==="hospital"){
      rect(c,type==="police"?"#d8dfe4":"#eee8d6",x+7,y+7,w-14,h-14);
      rect(c,type==="police"?"#3d6b9b":"#4b9c9f",x+12,y+12,w-24,14);
      helipad(c,cx,cy,r*.76);
      if(type==="hospital"){rect(c,"#cc5e61",cx-r*1.1-3,cy-10,6,20);rect(c,"#cc5e61",cx-r*1.1-10,cy-3,20,6);}
      else {oval(c,"#315981",cx-r*1.1,cy,9);ring(c,"#d4c38a",2,cx-r*1.1,cy,6);}
      label(c,name,cx,Math.min(y+h-13,cy+r+13),Math.min(10,w/(name.length*.68)));
    } else if(type==="casino"){
      rect(c,"#3f354f",x+8,y+8,w-16,h-16);ring(c,"#d9a85d",4,cx,cy,r*1.12);
      c.beginPath();c.moveTo(cx,cy-r);c.lineTo(cx+r,cy);c.lineTo(cx,cy+r);c.lineTo(cx-r,cy);c.closePath();c.fillStyle="#d3a14e";c.fill();c.strokeStyle="#ffebae";c.lineWidth=3;c.stroke();
      line(c,"#fff0c8",2,cx-r,cy,cx+r,cy);oval(c,"#f9df9b",cx,cy,3+Math.sin(time*2)*1.5);
      label(c,name,cx,Math.min(y+h-13,cy+r+15),10);
    } else if(type==="mall"){
      rect(c,"#8e9a9f",x+6,y+6,w-12,h-12);for(let i=0;i<3;i++)skylight(c,x+w*.10+i*w*.28,y+h*.23,w*.22,h*.35);
      label(c,name,cx,cy+h*.30,10);
    } else if(type==="fuel"){
      rect(c,"#4d565a",x+5,y+5,w-10,h-10);for(let i=0;i<3;i++){const px=cx+(i-1)*r*.92;oval(c,"#b6b6ac",px,cy,r*.39);ring(c,"#777f80",2,px,cy,r*.30);line(c,"#c58b54",2,px,cy-r*.38,px,cy-r*.70);}
      label(c,name,cx,cy+r*.75,10);
    } else if(type==="arcade"){
      rect(c,"#795e96",x+6,y+6,w-12,h-12);for(let i=0;i<5;i++)rect(c,["#faad6c","#e18bb8","#84c9d0"][i%3],x+12+i*(w-24)/5,y+14,(w-24)/5-3,h*.23);
      label(c,name,cx,cy,10);ring(c,"#ffe6a1",2,cx,cy+r*.65,7+Math.sin(time*2));
    }
  }
  c.restore();
}
