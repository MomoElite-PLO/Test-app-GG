// Map-side renderer for proposed terrain. Call only when gameplay collision is integrated.
import { WATER_REGIONS, CROSSINGS } from "./terrain.js";
import { rect,line,oval,label } from "./art.js";
const visible=(v,r)=>r.x2>=v.minX&&r.x1<=v.maxX&&r.y2>=v.minY&&r.y1<=v.maxY;
export function renderProposedWaterways(c,v,t){
  c.save();
  // Build a union clip so overlapping bands have no artificial internal bank edges.
  c.beginPath();
  for(const r of WATER_REGIONS)c.rect(r.x1,r.y1,r.x2-r.x1,r.y2-r.y1);
  c.save();c.clip();
  for(const r of WATER_REGIONS){
    if(!visible(v,r))continue;
    rect(c,"#2f9a9b",r.x1,r.y1,r.x2-r.x1,r.y2-r.y1);
    rect(c,"#246b83",r.x1+13,r.y1+13,r.x2-r.x1-26,r.y2-r.y1-26);
    for(let y=r.y1+18;y<r.y2-10;y+=23){
      const x=r.x1+24+Math.sin(y*.1+t*1.4)*7;
      line(c,"rgba(182,241,224,.35)",1.3,x,y,x+22,y+1);
      line(c,"rgba(182,241,224,.22)",1.1,r.x2-45,y+9,r.x2-22,y+10);
    }
  }
  c.restore();
  // Retaining-wall detail on exposed vertical canal banks. Draw only outside overlaps.
  for(const r of WATER_REGIONS.filter(r=>r.id.startsWith("canal"))){
    if(!visible(v,r))continue;
    for(const x of [r.x1,r.x2])for(let y=r.y1;y<r.y2;y+=12){
      const mid=Math.min(r.y2,y+6),external=x===r.x1?x-2:x+2;
      if(WATER_REGIONS.some(q=>external>q.x1&&external<q.x2&&mid>q.y1&&mid<q.y2))continue;
      line(c,"#9eaa9d",3,x,y,x,Math.min(y+12,r.y2));
    }
  }
  for(const b of CROSSINGS){
    if(!visible(v,b))continue;
    const w=b.x2-b.x1,h=b.y2-b.y1,road=b.kind==="road";
    rect(c,"rgba(12,30,39,.30)",b.x1+4,b.y1+4,w,h);
    rect(c,road?"#a1a6a5":"#8c684e",b.x1,b.y1,w,h);
    rect(c,road?"#49535e":"#b79b72",b.x1,b.y1+4,w,h-8);
    if(road){c.setLineDash([15,12]);line(c,"#d9c38a",2,b.x1,b.y1+h/2,b.x2,b.y1+h/2);c.setLineDash([]);}
    else for(let x=b.x1+5;x<b.x2;x+=8)line(c,"#8b7155",1,x,b.y1+5,x,b.y2-5);
    for(const y of [b.y1+3,b.y2-3]){line(c,"#d3d7ca",2,b.x1,y,b.x2,y);for(let x=b.x1+12;x<b.x2;x+=28)oval(c,"#e8d8aa",x,y,2);}
    label(c,b.id.replaceAll("-"," ").toUpperCase(),(b.x1+b.x2)/2,b.y1+12,9);
  }
  c.restore();
}
