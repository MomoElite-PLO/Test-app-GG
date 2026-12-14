import {sampleClimate} from "../environment/climate.js";
import {audio} from "./audio.js";
import {CELL_SIZE,ROAD_WIDTH} from "../core/config.js";
import {consumeFootContact} from "../render3d/characters/animation.js";

export function walkingSurface(p,anchors,wet=0){
 const fit=(a,r)=>a&&Math.hypot(a.x-p.x,a.y-p.y)<r;
 const nearEdge=(v)=>Math.abs(v/CELL_SIZE-Math.round(v/CELL_SIZE))*CELL_SIZE;
 const road=Math.min(nearEdge(p.x),nearEdge(p.y))<ROAD_WIDTH*.40;
 if(fit(anchors.overlook,57))return "wood";
 if(wet>.60&&road&&Math.floor(p.x/22+p.y/37)%5===0)return "water";
 return road?"asphalt":"concrete";
}
function proximity(p,q,rad){return q?Math.max(0,1-Math.hypot(q.x-p.x,q.y-p.y)/rad)**1.35:0;}
export function walkingAmbience(p,a){
 return {
  ocean:Math.max(proximity(p,a.overlook,280),proximity(p,a.promenade,210))*.33,
  cafe:proximity(p,a.cafe,106)*.24,
  passage:proximity(p,a.passage,95)*.19
 };
}
function synth(ctx,name){
 const seconds=5,sr=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(seconds*sr),sr),d=b.getChannelData(0);
 let seed=681,lo=0,mid=0;
 for(let i=0;i<d.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const w=seed/2147483648-1,t=i/sr;
  lo+=(w-lo)*.012;mid+=(w-mid)*.046;
  const gate=.7+.3*Math.cos(2*Math.PI*t/seconds);
  const value=name==="ocean"?lo*1.14*gate+mid*.12:
   name==="cafe"?lo*.47+mid*.12+Math.sin(t*2*Math.PI*144)*.006*(1+Math.sin(t*2*Math.PI*.8)):
   lo*.24+Math.sin(t*2*Math.PI*96)*.014+Math.sin(t*2*Math.PI*144)*.005;
  const fade=Math.min(1,i/(sr*.10),(d.length-1-i)/(sr*.10));
  d[i]=value*fade;
 }
 return b;
}
function saved(){try{return JSON.parse(localStorage.getItem("vice_walking_sound")||"{}");}catch{return {};}}
function write(opts){try{localStorage.setItem("vice_walking_sound",JSON.stringify(opts));}catch{}}
function anchorMap(world){
 const p=world.walkingSpeed?.anchors??world.walkingSpeed??{};
 if(Array.isArray(p))return Object.fromEntries(p.map(x=>[x.id??x.key,x]));
 return p;
}
export const features=[{id:"audio:walking-soundscape",init({state,hud}){
 const opts={ambient:saved()?.ambient!==false,steps:saved()?.steps!==false};
 let ctx=null,graph={},last="",next=0;
 function release(){
  for(const record of Object.values(graph)){try{record.source.stop();}catch{}record.source.disconnect();record.gain.disconnect();}
  graph={};ctx=null;
 }
 function mix(levels){
  const wanted=opts.ambient&&audio.appActive&&!audio.muted&&!document.hidden?audio.ctx:null;
  if(ctx!==wanted){release();ctx=wanted;}
  if(!ctx||ctx.state!=="running")return;
  const audible=Object.entries(levels).filter(([,v])=>v>.004).sort((a,b)=>b[1]-a[1]).slice(0,2);
  const targets=Object.fromEntries(audible);
  for(const [name,target] of audible){
   if(!graph[name]){
    if(Object.keys(graph).length>=2){
     const old=Object.keys(graph).find(k=>!(k in targets));
     if(old){const r=graph[old];r.source.stop();r.source.disconnect();r.gain.disconnect();delete graph[old];}
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=synth(ctx,name);source.loop=true;gain.gain.value=0;
    source.connect(gain);gain.connect(ctx.destination);source.start();graph[name]={source,gain,expires:null};
   }
  }
  for(const [name,rec] of Object.entries(graph)){
   const target=targets[name]??0;
   if(target){rec.expires=null;}
   else if(rec.expires===null)rec.expires=ctx.currentTime+.65;
   if(rec.expires!==null&&rec.expires<=ctx.currentTime){rec.source.stop();rec.source.disconnect();rec.gain.disconnect();delete graph[name];continue;}
   rec.gain.gain.setTargetAtTime(target,ctx.currentTime,.18);
  }
 }
 let b;
 if(typeof document!=="undefined"&&hud?.registerHudAction)b=hud.registerHudAction({id:"audio-walking",label:"Street Sound",onClick(){
  const panel=document.createElement("div");
  for(const [key,title] of [["ambient","Neighborhood ambience"],["steps","Walking footsteps"]]){
   const label=document.createElement("label");label.style.cssText="display:flex;align-items:center;gap:10px;min-height:44px";
   const check=document.createElement("input");check.type="checkbox";check.checked=opts[key];
   check.onchange=()=>{opts[key]=check.checked;write(opts);if(!opts.ambient)release();};
   label.append(check,document.createTextNode(title));panel.append(label);
  }
  hud.openPluginModal("STREET SOUND",panel);
 }});
 const visibility=()=>{if(document.hidden)release();};
 if(typeof document!=="undefined")document.addEventListener("visibilitychange",visibility);
 return {update(dt){
  if(typeof document==="undefined")return;
  const p=state.player,a=anchorMap(state.world);
  const contact=consumeFootContact(p);
  if(contact&&opts.steps&&audio.ctx?.state==="running"&&!audio.muted&&!document.hidden&&p.inVehicleId===null){
   const wet=sampleClimate(state).rain;
   const surface=walkingSurface(contact,a,wet);
   const tones={wood:[440,.065],asphalt:[680,.043],concrete:[990,.035],water:[1400,.13]};
   const [cut,length]=tones[surface],variant=last===contact.foot?1.08:contact.foot==="left"?.93:1.04;
   audio.playNoise(length,Math.min(.052,.023+contact.speed*.0017),cut*variant);
   last=contact.foot;
  }
  next-=dt;if(next<=0){next=.22;mix(walkingAmbience(p,a));}
 },dispose(){release();b?.remove();if(typeof document!=="undefined")document.removeEventListener("visibilitychange",visibility);}};
}}];
