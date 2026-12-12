// Small original Canvas drawing primitives, used by the curated city art.
export const TAU=Math.PI*2;
export function hash(x,y,n=0){const z=Math.sin(x*12.9898+y*78.233+n*19.19)*43758.5453;return z-Math.floor(z);}
export function rect(c,color,x,y,w,h){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(x,y,w,h);}
export function line(c,color,width,x1,y1,x2,y2){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
export function oval(c,color,x,y,rx,ry=rx,angle=0){if(rx<=0||ry<=0)return;c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill();}
export function ring(c,color,width,x,y,r){if(r<=0)return;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();}
export function label(c,s,x,y,size=10,color="#fff4d8"){
  c.save();c.font="bold "+size+"px sans-serif";c.textAlign="center";c.textBaseline="middle";
  c.fillStyle="rgba(12,22,29,.86)";c.fillRect(x-s.length*size*.32-5,y-size*.72,s.length*size*.64+10,size*1.44);
  c.fillStyle=color;c.fillText(s,x,y);c.restore();
}
export function path(c,color,width,points){c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.lineJoin="round";c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke();}
export function curve(c,color,width,x,y,a,b,d,e,f,g){c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,d,e,f,g);c.stroke();}
export function tree(c,x,y,r,kind,time=0){
  const shift=Math.sin(time*.7+x*.035+y*.01)*1.8;
  oval(c,"rgba(16,28,23,.24)",x+r*.35,y+r*.42,r*1.1,r*.7);
  oval(c,"#72593d",x,y,Math.max(2,r*.16));
  const colors=kind==="flower"?["#427655","#a2ad69","#df92aa"]:kind==="palm"?["#285c4b","#4a925e","#87b971"]:["#294d3d","#43744e","#78a65d"];
  for(let i=0;i<7;i++){const a=i*TAU/7+hash(x,y)*TAU;const dx=Math.cos(a)*r*.53+shift,dy=Math.sin(a)*r*.53;oval(c,colors[0],x+dx,y+dy,r*.54,r*.43,a);oval(c,colors[1],x+dx-1,y+dy-2,r*.43,r*.32,a);if(i%2===0)oval(c,colors[2],x+dx-2,y+dy-3,r*.22,r*.18,a);}
  oval(c,colors[1],x+shift,y,r*.46);
}
export function bench(c,x,y,vertical=false){c.save();c.translate(x,y);if(vertical)c.rotate(Math.PI/2);rect(c,"#26383a",-12,-5,24,11);rect(c,"#af8860",-11,-4,22,7);line(c,"#614b3d",1,-11,-1,11,-1);c.restore();}
export function lamp(c,x,y,t=0){oval(c,"rgba(255,215,124,.13)",x,y,12);oval(c,"#283844",x+2,y+2,4);oval(c,"#ffdf99",x,y,2.8);}
export function flowers(c,x,y,w,h,seed=0){rect(c,"#506847",x,y,w,h);for(let i=0;i<Math.floor(w*h/33);i++){const a=hash(x,y,i+seed),b=hash(y,x,i+seed);oval(c,i%3===0?"#f8d477":i%3===1?"#e48fa7":"#eee4bc",x+3+a*(w-6),y+3+b*(h-6),1.6);}}
export function fountain(c,x,y,r,t){oval(c,"#586a69",x+2,y+3,r+4);oval(c,"#d3c5a8",x,y,r+3);oval(c,"#397f8d",x,y,r);oval(c,"#6bbec5",x,y,r*.82);ring(c,"#a9e4e0",1,x,y,r*(.35+.5*((t*.6)%1)));ring(c,"#d1f6ed",1,x,y,r*(.35+.5*((t*.6+.5)%1)));oval(c,"#f0e2c1",x,y,r*.25);for(let i=0;i<6;i++){const a=i*TAU/6+t*.3;const k=.65+.12*Math.sin(t*3+i);oval(c,"#e5ffff",x+Math.cos(a)*r*k,y+Math.sin(a)*r*k,1.7);}oval(c,"#fff3d0",x,y,2.7);}
export function umbrella(c,x,y,r,color){oval(c,"rgba(0,0,0,.25)",x+3,y+4,r);for(let i=0;i<8;i++){c.beginPath();c.moveTo(x,y);c.arc(x,y,r,i*TAU/8,(i+1)*TAU/8);c.closePath();c.fillStyle=i%2?color:"#fff0cd";c.fill();}oval(c,"#f8e0b4",x,y,2);}
export function court(c,x,y,w,h,kind){
  rect(c,"#d8ccad",x-3,y-3,w+6,h+6);rect(c,kind==="basket"?"#a96950":"#45867a",x,y,w,h);
  c.strokeStyle="#e8ebce";c.lineWidth=1.6;c.strokeRect(x+3,y+3,w-6,h-6);line(c,"#e8ebce",1.5,x+w/2,y+3,x+w/2,y+h-3);ring(c,"#e8ebce",1.5,x+w/2,y+h/2,Math.min(w,h)*.16);
  if(kind==="basket"){for(const a of [x+8,x+w-8]){ring(c,"#faf2cc",1.5,a,y+h/2,6);line(c,"#f6eee0",2,a,y+h/2-10,a,y+h/2+10);}}
  else{line(c,"#e8ebce",1,x+3,y+h*.25,x+w-3,y+h*.25);line(c,"#e8ebce",1,x+3,y+h*.75,x+w-3,y+h*.75);}
}
export function parking(c,x,y,w,h){rect(c,"#343e48",x,y,w,h);c.strokeStyle="#828b91";c.lineWidth=1;c.strokeRect(x,y,w,h);for(let px=x+6;px<x+w-5;px+=18){line(c,"#c8c7b6",1,px,y+3,px,y+h*.32);line(c,"#c8c7b6",1,px,y+h*.68,px,y+h-3);}line(c,"#d6bd78",1,x+5,y+h/2,x+w-5,y+h/2);}
