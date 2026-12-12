import { WORLD_SIZE, GRID_COLS, GRID_ROWS, CELL_SIZE, ROAD_WIDTH } from "../core/config.js";
import { getDistrictAt, getDistrictForCell, getGridLabelAt } from "../map/districts.js";
import { createRouter } from "./routing.js";

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function button(label, title, fn){
  const b=document.createElement("button");b.type="button";b.textContent=label;b.title=title;b.setAttribute("aria-label",title);
  b.addEventListener("click",e=>{e.stopPropagation();fn();});return b;
}
export function createMinimap(){
  const mini=document.getElementById("minimap-canvas"), full=document.getElementById("fullmap-canvas");
  const miniCtx=mini.getContext("2d"),fullCtx=full.getContext("2d");
  const district=document.getElementById("district-label"),grid=document.getElementById("grid-label");
  const modal=document.getElementById("fullmap-modal"),wrap=document.getElementById("minimap-wrap");
  const card=modal.querySelector(".map-card");
  const cache=document.createElement("canvas");cache.width=cache.height=1024;
  const c=cache.getContext("2d");
  let state,worldRef,router,waypoint=null,route=[],lastRoute=-Infinity,lastPosition=null,arrivedUntil=-Infinity;
  let miniZoom=3,zoom=1,center={x:WORLD_SIZE/2,y:WORLD_SIZE/2};
  const controls=document.createElement("div");controls.className="vg-map-tools";
  controls.append(button("−","Zoom minimap out",()=>miniZoom=clamp(miniZoom-1,1,5)),
    button("+","Zoom minimap in",()=>miniZoom=clamp(miniZoom+1,1,5)));
  wrap.append(controls);
  const status=document.createElement("div");status.className="vg-gps-status";status.textContent="N ↑ · TAP FOR MAP";wrap.append(status);
  const toolbar=document.createElement("div");toolbar.className="vg-map-toolbar";
  const detail=document.createElement("p");detail.className="vg-map-detail";detail.textContent="Tap a location to set a waypoint · Drag / pinch to explore";
  function clear(){waypoint=null;route=[];lastPosition=null;}
  toolbar.append(button("−","Zoom city map out",()=>changeZoom(zoom/1.3)),
    button("+","Zoom city map in",()=>changeZoom(zoom*1.3)),
    button("YOU","Center on player",()=>{if(state){center={x:state.player.x,y:state.player.y};changeZoom(Math.max(zoom,2));}}),
    button("CLEAR","Clear destination",clear));
  card.insertBefore(toolbar,full);full.after(detail);
  const legend=card.querySelector(".map-legend");
  const routeLegend=document.createElement("span");routeLegend.textContent="◆ Waypoint · Cyan GPS";legend.append(routeLegend);
  function changeZoom(next,anchor=null){
    const old=zoom;zoom=clamp(next,1,8);
    if(anchor){center.x=anchor.x+(center.x-anchor.x)*old/zoom;center.y=anchor.y+(center.y-anchor.y)*old/zoom;}
    constrain();
  }
  function constrain(){const half=WORLD_SIZE/(2*zoom);center.x=clamp(center.x,half,WORLD_SIZE-half);center.y=clamp(center.y,half,WORLD_SIZE-half);}
  function rebuild(){
    worldRef=state.world.buildings;router=createRouter(state.world,WORLD_SIZE,CELL_SIZE);
    c.setTransform(1024/WORLD_SIZE,0,0,1024/WORLD_SIZE,0,0);
    c.fillStyle="#414b60";c.fillRect(0,0,WORLD_SIZE,WORLD_SIZE);
    for(let y=0;y<GRID_ROWS;y++)for(let x=0;x<GRID_COLS;x++){
      const d=getDistrictForCell(x,y),bx=x*CELL_SIZE+ROAD_WIDTH/2,by=y*CELL_SIZE+ROAD_WIDTH/2;
      c.fillStyle=x===9?"#a48e63":d.ground;c.fillRect(bx,by,CELL_SIZE-ROAD_WIDTH,CELL_SIZE-ROAD_WIDTH);
      c.strokeStyle="#66738a";c.lineWidth=5;c.strokeRect(bx,by,CELL_SIZE-ROAD_WIDTH,CELL_SIZE-ROAD_WIDTH);
    }
    c.fillStyle="#17435b";const ocean=state.world.oceanX||WORLD_SIZE;c.fillRect(ocean,0,WORLD_SIZE-ocean,WORLD_SIZE);
    for(const b of state.world.buildings){c.fillStyle=b.color||"#57637e";c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle="#8691a6";c.lineWidth=4;c.strokeRect(b.x,b.y,b.w,b.h);}
    const labels=new Map();
    for(let y=0;y<GRID_ROWS;y++)for(let x=0;x<GRID_COLS;x++){
      const d=getDistrictForCell(x,y);if(x===9)continue;
      const a=labels.get(d.name)||{x:0,y:0,n:0};a.x+=(x+.5)*CELL_SIZE;a.y+=(y+.5)*CELL_SIZE;a.n++;labels.set(d.name,a);
    }
    c.font="bold 57px sans-serif";c.textAlign="center";c.textBaseline="middle";c.lineWidth=12;
    for(const [name,a] of labels){c.strokeStyle="#101525";c.strokeText(name,a.x/a.n,a.y/a.n);c.fillStyle="#e1e7f3";c.fillText(name,a.x/a.n,a.y/a.n);}
    if(waypoint){waypoint=router.snap(waypoint);lastRoute=-Infinity;}
  }
  function sizeCanvas(canvas){
    const rect=canvas.getBoundingClientRect();const size=Math.max(1,Math.round(rect.width*Math.min(2,window.devicePixelRatio||1)));
    if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
    return size;
  }
  function transform(canvas,z,pos){
    const scale=canvas.width/WORLD_SIZE*z,half=WORLD_SIZE/(2*z);
    const x=clamp(pos.x,half,WORLD_SIZE-half),y=clamp(pos.y,half,WORLD_SIZE-half);
    return {scale,x,y,px:canvas.width/2-x*scale,py:canvas.width/2-y*scale};
  }
  function draw(ctx,canvas,z,pos,isFull){
    const size=sizeCanvas(canvas),t=transform(canvas,z,pos),px=size/(canvas.getBoundingClientRect().width||size);
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#111827";ctx.fillRect(0,0,size,size);
    ctx.setTransform(t.scale,0,0,t.scale,t.px,t.py);ctx.drawImage(cache,0,0,WORLD_SIZE,WORLD_SIZE);
    const unit=px/t.scale;
    if(route.length){
      ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(route[0].x,route[0].y);
      for(const p of route.slice(1))ctx.lineTo(p.x,p.y);
      ctx.strokeStyle="#102237";ctx.lineWidth=7*unit;ctx.stroke();ctx.strokeStyle="#5af5df";ctx.lineWidth=3.5*unit;ctx.stroke();
    }
    for(const pad of state.world.pads){
      ctx.fillStyle=pad.color;ctx.strokeStyle="#101525";ctx.lineWidth=2*unit;
      ctx.beginPath();ctx.arc(pad.x,pad.y,6*unit,0,Math.PI*2);ctx.fill();ctx.stroke();
      if(isFull){ctx.font="bold "+(11*unit)+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="bottom";ctx.fillStyle="#fff";ctx.fillText(pad.label,pad.x,pad.y-8*unit);}
    }
    for(const e of state.enemies){
      if(!e.alive||e.type==="civilian")continue;
      const police=e.type==="police"||e.type==="swat";
      ctx.fillStyle=police?(Math.floor(state.time*4)%2?"#ff5475":"#53baff"):"#bc8cff";
      ctx.beginPath();ctx.arc(e.x,e.y,(police?3.5:2.5)*unit,0,Math.PI*2);ctx.fill();
    }
    if(waypoint){
      ctx.save();ctx.translate(waypoint.x,waypoint.y);ctx.rotate(Math.PI/4);ctx.fillStyle="#ffe36e";ctx.strokeStyle="#102237";ctx.lineWidth=2*unit;
      ctx.fillRect(-5*unit,-5*unit,10*unit,10*unit);ctx.strokeRect(-5*unit,-5*unit,10*unit,10*unit);ctx.restore();
    }
    const p=state.player;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.beginPath();
    ctx.moveTo(10*unit,0);ctx.lineTo(-6*unit,6*unit);ctx.lineTo(-3*unit,0);ctx.lineTo(-6*unit,-6*unit);ctx.closePath();
    ctx.fillStyle="#59f8ff";ctx.strokeStyle="#fff";ctx.lineWidth=1.2*unit;ctx.fill();ctx.stroke();ctx.restore();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle="#e7efff";ctx.font="bold "+(11*px)+"px sans-serif";ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText("N ↑",8*px,8*px);
  }
  function worldAt(clientX,clientY){
    const rect=full.getBoundingClientRect(),t=transform(full,zoom,center);
    return {x:((clientX-rect.left)*full.width/rect.width-t.px)/t.scale,y:((clientY-rect.top)*full.height/rect.height-t.py)/t.scale};
  }
  function setDestination(x,y){
    if(!state||!router)return;
    const p=worldAt(x,y);if(p.x<0||p.y<0||p.x>WORLD_SIZE||p.y>WORLD_SIZE)return;
    const near=state.world.pads.find(q=>Math.hypot(q.x-p.x,q.y-p.y)<Math.max(45,WORLD_SIZE/zoom/30));
    waypoint=router.snap(near||p);route=[];lastRoute=-Infinity;lastPosition=null;arrivedUntil=-Infinity;
  }
  const pointers=new Map();let moved=false;
  full.style.touchAction="none";
  full.addEventListener("pointerdown",e=>{
    if(e.button!==0&&e.pointerType==="mouse")return;
    e.preventDefault();full.setPointerCapture(e.pointerId);
    if(!pointers.size)moved=false;else moved=true;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
  });
  full.addEventListener("pointermove",e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const old={...p};p.x=e.clientX;p.y=e.clientY;
    if(Math.hypot(p.x-p.startX,p.y-p.startY)>5)moved=true;
    const others=[...pointers.entries()].filter(([id])=>id!==e.pointerId);
    if(others.length){
      const q=others[0][1],d0=Math.hypot(old.x-q.x,old.y-q.y),d1=Math.hypot(p.x-q.x,p.y-q.y);
      if(d0>1&&d1>1)changeZoom(zoom*d1/d0,worldAt((old.x+q.x)/2,(old.y+q.y)/2));
    }else if(moved){
      const rect=full.getBoundingClientRect(),scale=rect.width*zoom/WORLD_SIZE;
      center.x-=(p.x-old.x)/scale;center.y-=(p.y-old.y)/scale;constrain();
    }
  });
  function end(e){if(!pointers.has(e.pointerId))return;const tap=pointers.size===1&&!moved&&e.type==="pointerup";pointers.delete(e.pointerId);if(tap)setDestination(e.clientX,e.clientY);}
  for(const type of ["pointerup","pointercancel","lostpointercapture"])full.addEventListener(type,end);
  full.addEventListener("wheel",e=>{e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.002),worldAt(e.clientX,e.clientY));},{passive:false});
  return {
    render(next){
      state=next;if(worldRef!==state.world.buildings)rebuild();
      const p=state.player;district.textContent=getDistrictAt(p.x,p.y).name;grid.textContent=getGridLabelAt(p.x,p.y);
      if(waypoint&&state.time-lastRoute>.45&&(!lastPosition||Math.hypot(p.x-lastPosition.x,p.y-lastPosition.y)>24||state.time-lastRoute>2)){
        route=router.route(p,waypoint);lastPosition={x:p.x,y:p.y};lastRoute=state.time;
      }
      if(waypoint&&Math.hypot(p.x-waypoint.x,p.y-waypoint.y)<32){clear();arrivedUntil=state.time+2.5;}
      if(waypoint){
        const dist=route.reduce((a,q,i)=>a+(i?Math.hypot(q.x-route[i-1].x,q.y-route[i-1].y):Math.hypot(q.x-p.x,q.y-p.y)),0);
        const q=route.find(q=>Math.hypot(q.x-p.x,q.y-p.y)>35)||waypoint;
        const compass=["E","SE","S","SW","W","NW","N","NE"][(Math.round(Math.atan2(q.y-p.y,q.x-p.x)/(Math.PI/4))+8)%8];
        status.textContent=route.length?"GPS "+compass+" · "+Math.round(dist)+" u":"NO ROUTE";
        detail.textContent=getDistrictAt(waypoint.x,waypoint.y).name+" · "+status.textContent+" · Tap to replace";
      }else{status.textContent=state.time<arrivedUntil?"DESTINATION REACHED":"N ↑ · TAP FOR MAP";detail.textContent="Tap a location to set a waypoint · Drag / pinch to explore";}
      draw(miniCtx,mini,miniZoom,p,false);
      if(!modal.classList.contains("hidden"))draw(fullCtx,full,zoom,center,true);
    },
    toggleFullMap(){modal.classList.toggle("hidden");if(modal.classList.contains("hidden"))pointers.clear();},
    closeFullMap(){modal.classList.add("hidden");pointers.clear();}
  };
}
