import { WORLD_SIZE, GRID_COLS, GRID_ROWS, CELL_SIZE, ROAD_WIDTH } from "../core/config.js";
import { getDistrictAt, getDistrictForCell, getGridLabelAt } from "../map/districts.js";
import { selectLandmarks } from "../map/visuals.js";
import { environmentRevision } from "../physics/collision.js";
import { makeRouter } from "./routing.js";
import { WATER_REGIONS,CROSSINGS,COAST_DECKS,TERRAIN_LANDMARKS,terrainEnabled } from "../map/terrain.js";
import { OCEAN_DRIVE } from "../render3d/environment/showcase.js";
import { roadCenterlines } from "../map/roads-v3.js";
// Canvas Y grows toward south, so a positive cross product is a right turn.
export function nextManeuver(player,route){
 if(!Array.isArray(route)||!route.length)return null;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 // The router starts at a snapped point. Project onto the closest early leg
 // so a stale path never sends a driver back to a node they just passed.
 const points=distance(player,route[0])===0?route:[player,...route];
 let first=0,fraction=0,nearest=Infinity;
 if(points.length>2&&points[0]===player){
  for(let i=1;i<Math.min(points.length-1,4);i++){
   const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
   if(!len2)continue;
   const f=clamp(((player.x-a.x)*dx+(player.y-a.y)*dy)/len2,0,1);
   const d=Math.hypot(player.x-a.x-f*dx,player.y-a.y-f*dy);
   if(d+2<nearest&&d+2<distance(player,route[0])){nearest=d;first=i;fraction=f;}
  }
 }
 let travel=0,turn=null;
 for(let i=first;i+1<points.length;i++){
  const a=points[i],b=points[i+1],c=points[i+2];
  const bin=distance(a,b),bout=c?distance(b,c):0;
  const leg=bin*(i===first?1-fraction:1);
  travel+=leg;
  if(turn||bin<16||bout<16||leg<3)continue;
  const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y;
  const angle=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);
  if(Math.abs(angle)>.57)turn={turn:angle>0?"right":"left",distance:Math.round(travel)};
 }
 return {...(turn??{turn:"straight",distance:Math.round(travel)}),remaining:Math.round(travel)};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function button(label,title,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.title=title;b.setAttribute("aria-label",title);b.addEventListener("click",e=>{e.stopPropagation();fn();});return b;}
export function createMinimap(){
 const mini=document.getElementById("minimap-canvas"),full=document.getElementById("fullmap-canvas"),mc=mini.getContext("2d"),fc=full.getContext("2d");
 const district=document.getElementById("district-label"),grid=document.getElementById("grid-label"),modal=document.getElementById("fullmap-modal"),wrap=document.getElementById("minimap-wrap"),card=modal.querySelector(".map-card");
 const cache=document.createElement("canvas");cache.width=cache.height=1024;const c=cache.getContext("2d");
 let miniDrawAt=-Infinity,miniDrawSize=0,lastMiniZoom=0;let state,worldRef,router,navRevision=-1,routeMode="foot",destination=null,landmarks=[],waypoint=null,route=[],last=-Infinity,lastPos=null,miniZoom=3,zoom=1,center={x:WORLD_SIZE/2,y:WORLD_SIZE/2},arrivalUntil=0;
 const tools=document.createElement("div");tools.className="vg-map-tools";tools.append(button("−","Zoom radar out",()=>miniZoom=clamp(miniZoom-1,1,5)),button("+","Zoom radar in",()=>miniZoom=clamp(miniZoom+1,1,5)));wrap.append(tools);
 mini.setAttribute("tabindex","0");mini.setAttribute("role","button");mini.setAttribute("aria-label","Open city map and GPS");
 mini.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();wrap.click();}});
 const status=document.createElement("div");status.className="vg-gps-status";wrap.append(status);
 const toolbar=document.createElement("div");toolbar.className="vg-map-toolbar";const detail=document.createElement("p");detail.className="vg-map-detail";
 function clear(){destination=null;waypoint=null;route=[];lastPos=null;}
 toolbar.append(button("−","Zoom city map out",()=>changeZoom(zoom/1.3)),button("+","Zoom city map in",()=>changeZoom(zoom*1.3)),button("YOU","Center on player",()=>{if(state){center={x:state.player.x,y:state.player.y};changeZoom(Math.max(zoom,2));}}),button("CLEAR","Clear waypoint",clear));card.insertBefore(toolbar,full);full.after(detail);
 function constrain(){const half=WORLD_SIZE/(2*zoom);center.x=clamp(center.x,half,WORLD_SIZE-half);center.y=clamp(center.y,half,WORLD_SIZE-half);}
 function changeZoom(next,anchor){const old=zoom;zoom=clamp(next,1,8);if(anchor){center.x=anchor.x+(center.x-anchor.x)*old/zoom;center.y=anchor.y+(center.y-anchor.y)*old/zoom;}constrain();}
 function rebuild(){
  worldRef=state.world.buildings;navRevision=environmentRevision(state.world);routeMode=state.player.inVehicleId===null?"foot":"vehicle";router=makeRouter(state.world,WORLD_SIZE,CELL_SIZE,undefined,routeMode);landmarks=[...selectLandmarks(worldRef)].map(([b,[name]])=>({x:b.x+b.w/2,y:b.y+b.h/2,name}));if(terrainEnabled(state.world))landmarks.push(...TERRAIN_LANDMARKS,OCEAN_DRIVE);
  c.setTransform(1024/WORLD_SIZE,0,0,1024/WORLD_SIZE,0,0);c.fillStyle="#49566c";c.fillRect(0,0,WORLD_SIZE,WORLD_SIZE);
  const labels=new Map();for(let y=0;y<GRID_ROWS;y++)for(let x=0;x<GRID_COLS;x++){const d=getDistrictForCell(x,y),bx=x*CELL_SIZE+ROAD_WIDTH/2,by=y*CELL_SIZE+ROAD_WIDTH/2;c.fillStyle=x===9?"#a48e63":d.ground;c.fillRect(bx,by,CELL_SIZE-ROAD_WIDTH,CELL_SIZE-ROAD_WIDTH);c.strokeStyle="#67758b";c.lineWidth=5;c.strokeRect(bx,by,CELL_SIZE-ROAD_WIDTH,CELL_SIZE-ROAD_WIDTH);if(x===9)continue;const a=labels.get(d.name)||{x:0,y:0,n:0};a.x+=(x+.5)*CELL_SIZE;a.y+=(y+.5)*CELL_SIZE;a.n++;labels.set(d.name,a);}
  c.fillStyle="#17435b";const ocean=state.world.oceanX||WORLD_SIZE;c.fillRect(ocean,0,WORLD_SIZE-ocean,WORLD_SIZE);
  if(terrainEnabled(state.world)){
    for(const r of roadCenterlines()){c.beginPath();c.moveTo(r.points[0].x,r.points[0].y);for(const p of r.points.slice(1))c.lineTo(p.x,p.y);c.strokeStyle="#65778b";c.lineWidth=84;c.lineCap="round";c.stroke();}
    c.fillStyle="#287d91";for(const r of WATER_REGIONS)c.fillRect(r.x1,r.y1,r.x2-r.x1,r.y2-r.y1);
    for(const b of [...CROSSINGS,...COAST_DECKS]){c.fillStyle=b.kind==="road"?"#8594a5":"#bd9c72";c.fillRect(b.x1,b.y1,b.x2-b.x1,b.y2-b.y1);}
  }
  for(const b of state.world.buildings){c.fillStyle=b.color||"#57637e";c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle="#8691a6";c.lineWidth=4;c.strokeRect(b.x,b.y,b.w,b.h);}
  c.font="bold 57px sans-serif";c.textAlign="center";c.textBaseline="middle";c.lineWidth=12;for(const [name,a] of labels){c.strokeStyle="#101525";c.strokeText(name,a.x/a.n,a.y/a.n);c.fillStyle="#e1e7f3";c.fillText(name,a.x/a.n,a.y/a.n);}
  if(destination){waypoint=router.snap(destination);last=-Infinity;route=[];}
 }
 function transform(canvas,z,pos){const scale=canvas.width/WORLD_SIZE*z,half=WORLD_SIZE/(2*z),x=clamp(pos.x,half,WORLD_SIZE-half),y=clamp(pos.y,half,WORLD_SIZE-half);return {scale,px:canvas.width/2-x*scale,py:canvas.width/2-y*scale};}
 function draw(ctx,canvas,z,pos,isFull){
  const css=canvas.getBoundingClientRect().width||156,px=Math.min(2,window.devicePixelRatio||1),size=Math.round(css*px);if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
  const t=transform(canvas,z,pos),unit=px/t.scale;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#111827";ctx.fillRect(0,0,size,size);ctx.setTransform(t.scale,0,0,t.scale,t.px,t.py);ctx.drawImage(cache,0,0,WORLD_SIZE,WORLD_SIZE);
  if(route.length){ctx.beginPath();ctx.moveTo(route[0].x,route[0].y);for(const p of route.slice(1))ctx.lineTo(p.x,p.y);ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle="#102237";ctx.lineWidth=7*unit;ctx.stroke();ctx.strokeStyle="#5af5df";ctx.lineWidth=3*unit;ctx.stroke();}
  for(const pad of state.world.pads){ctx.fillStyle=pad.color;ctx.strokeStyle="#101525";ctx.lineWidth=2*unit;ctx.beginPath();ctx.arc(pad.x,pad.y,6*unit,0,Math.PI*2);ctx.fill();ctx.stroke();if(isFull){ctx.font="bold "+(11*unit)+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="bottom";ctx.fillStyle="#fff";ctx.fillText(pad.label,pad.x,pad.y-8*unit);}}
  for(const lm of landmarks){ctx.fillStyle="#e1b5ff";ctx.beginPath();ctx.arc(lm.x,lm.y,3.5*unit,0,Math.PI*2);ctx.fill();if(isFull&&z>=2){ctx.font="bold "+(10*unit)+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="bottom";ctx.fillText(lm.name,lm.x,lm.y-5*unit);}}
  for(const e of state.enemies){if(!e.alive||e.type==="civilian")continue;const police=e.type==="police"||e.type==="swat";ctx.fillStyle=police?(Math.floor(state.time*4)%2?"#ff5475":"#53baff"):"#bc8cff";ctx.beginPath();ctx.arc(e.x,e.y,(police?3.5:2.5)*unit,0,Math.PI*2);ctx.fill();}
  if(waypoint){ctx.save();ctx.translate(waypoint.x,waypoint.y);ctx.rotate(Math.PI/4);ctx.fillStyle="#ffe36e";ctx.strokeStyle="#102237";ctx.lineWidth=2*unit;ctx.fillRect(-5*unit,-5*unit,10*unit,10*unit);ctx.strokeRect(-5*unit,-5*unit,10*unit,10*unit);ctx.restore();}
  const p=state.player;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.beginPath();ctx.moveTo(10*unit,0);ctx.lineTo(-6*unit,6*unit);ctx.lineTo(-3*unit,0);ctx.lineTo(-6*unit,-6*unit);ctx.closePath();ctx.fillStyle="#59f8ff";ctx.strokeStyle="#fff";ctx.lineWidth=unit;ctx.fill();ctx.stroke();ctx.restore();
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#e7efff";ctx.font="bold "+(11*px)+"px sans-serif";ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText("N ↑",8*px,8*px);
 }
 function worldAt(x,y){const r=full.getBoundingClientRect(),t=transform(full,zoom,center);return {x:((x-r.left)*full.width/r.width-t.px)/t.scale,y:((y-r.top)*full.height/r.height-t.py)/t.scale};}
 function choose(x,y){if(!router)return;const p=worldAt(x,y);const near=[...state.world.pads,...landmarks].find(q=>Math.hypot(q.x-p.x,q.y-p.y)<Math.max(45,WORLD_SIZE/zoom/30));destination=near||p;waypoint=router.snap(destination);last=-Infinity;lastPos=null;route=[];}
 const pointers=new Map();let moved=false;full.style.touchAction="none";
 full.addEventListener("pointerdown",e=>{if(e.button!==0&&e.pointerType==="mouse")return;e.preventDefault();full.setPointerCapture(e.pointerId);if(!pointers.size)moved=false;else moved=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});});
 full.addEventListener("pointermove",e=>{const p=pointers.get(e.pointerId);if(!p)return;const old={...p};p.x=e.clientX;p.y=e.clientY;if(Math.hypot(p.x-p.sx,p.y-p.sy)>5)moved=true;const other=[...pointers.entries()].find(([id])=>id!==e.pointerId);if(other){const q=other[1],d0=Math.hypot(old.x-q.x,old.y-q.y),d1=Math.hypot(p.x-q.x,p.y-q.y);if(d0>1&&d1>1)changeZoom(zoom*d1/d0,worldAt((old.x+q.x)/2,(old.y+q.y)/2));}else if(moved){const s=full.getBoundingClientRect().width*zoom/WORLD_SIZE;center.x-=(p.x-old.x)/s;center.y-=(p.y-old.y)/s;constrain();}});
 function end(e){if(!pointers.has(e.pointerId))return;const tap=pointers.size===1&&!moved&&e.type==="pointerup";pointers.delete(e.pointerId);if(tap)choose(e.clientX,e.clientY);}
 for(const t of ["pointerup","pointercancel","lostpointercapture"])full.addEventListener(t,end);
 full.addEventListener("wheel",e=>{e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.002),worldAt(e.clientX,e.clientY));},{passive:false});
 function setText(el,s){if(el.textContent!==s)el.textContent=s;}
 return {render(next){state=next;if(worldRef!==state.world.buildings)rebuild();const rev=environmentRevision(state.world);if(rev!==navRevision){navRevision=rev;waypoint=destination?router.snap(destination):null;route=[];last=-Infinity;lastPos=null;}const p=state.player;const mode=p.inVehicleId===null?"foot":"vehicle";if(mode!==routeMode){routeMode=mode;router=makeRouter(state.world,WORLD_SIZE,CELL_SIZE,undefined,mode);waypoint=destination?router.snap(destination):null;route=[];last=-Infinity;lastPos=null;}setText(district,getDistrictAt(p.x,p.y).name);setText(grid,getGridLabelAt(p.x,p.y));
  if(waypoint&&state.time-last>.45&&(!lastPos||Math.hypot(p.x-lastPos.x,p.y-lastPos.y)>24||state.time-last>2)){route=router.route(p,waypoint);lastPos={x:p.x,y:p.y};last=state.time;}
  if(waypoint&&Math.hypot(p.x-waypoint.x,p.y-waypoint.y)<32){clear();arrivalUntil=state.time+3;}
  const guidance=waypoint?nextManeuver(p,route):null;
  const arriving=!waypoint&&state.time<arrivalUntil;
  wrap.dataset.navigation=waypoint?(guidance?guidance.turn:"unavailable"):arriving?"arrived":"idle";
  if(waypoint){
   const cue=guidance?({right:"↱ RIGHT",left:"↰ LEFT",straight:"↑ STRAIGHT"}[guidance.turn]+" · "+guidance.distance+" u"):"NO ROUTE";
   setText(status,cue);setText(detail,getDistrictAt(waypoint.x,waypoint.y).name+" · "+cue+" · Tap to replace");
  }else{
   setText(status,arriving?"DESTINATION REACHED":"MAP / GPS");
   setText(detail,"Tap to set waypoint · Drag / pinch to explore");
  }
  const now=performance.now(),size=mini.getBoundingClientRect().width;if(now-miniDrawAt>=66||size!==miniDrawSize||miniZoom!==lastMiniZoom){draw(mc,mini,miniZoom,p,false);miniDrawAt=now;miniDrawSize=size;lastMiniZoom=miniZoom;}if(!modal.classList.contains("hidden"))draw(fc,full,zoom,center,true);
 },toggleFullMap(){modal.classList.toggle("hidden");if(modal.classList.contains("hidden"))pointers.clear();},closeFullMap(){modal.classList.add("hidden");pointers.clear();},
 setActivityTarget(point){if(!point)return;destination={...point,activityTarget:true};waypoint=router?router.snap(destination):destination;last=-Infinity;lastPos=null;route=[];},
 clearActivityTarget(){if(destination?.activityTarget)clear();}
 };
}
