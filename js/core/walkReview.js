// Explicit opt-in browser review tool. No effect on a regular launch.
import { configureEnvironment } from "../environment/climate.js";

const VALID_MOODS = new Set(["afternoon","blue","night","drizzle"]);
const MAX_SAMPLES = 2400;

export function summarizeFrames(samples) {
  const clean = samples.filter(x=>Number.isFinite(x) && x>0).sort((a,b)=>a-b);
  const q=(p)=>clean.length ? clean[Math.ceil(clean.length*p)-1] : null;
  const median=q(.5);
  return {
    frames:clean.length, medianMs:median, p95Ms:q(.95), p99Ms:q(.99),
    hitchesOver50ms:clean.filter(x=>x>50).length,
    medianFps:median ? Math.round(10000/median)/10 : null
  };
}

export function moveToWalkAnchor(state,id,extra=[]) {
  const itinerary=state.world?.walkingSpeed;
  if (!itinerary?.available || state.player.inVehicleId!==null) return null;
  const anchor=Object.hasOwn(itinerary.anchors,id)?itinerary.anchors[id]:extra.find(a=>a.id===id);
  if (!anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y) || !Number.isFinite(anchor.yaw)) return null;
  Object.assign(state.player,{x:anchor.x,y:anchor.y,angle:anchor.yaw,vx:0,vy:0});
  Object.assign(state.camera,{x:anchor.x,y:anchor.y,shake:0});
  return anchor;
}

export function createWalkReview(state, input, view) {
  let samples=[],last=null,measuring=false;
  const api={
    anchors: ()=>[...Object.values(state.world.walkingSpeed?.anchors||{}),...(view.districtAnchors?.()||[])].map(a=>({...a})),
    flyby: () => view.districtFlyby?.()===true,
    pose(id,pitch=.12) {
      const a=moveToWalkAnchor(state,id,view.districtAnchors?.()||[]);
      if (!a) return false;
      input.mobileReset?.();input.keys?.clear();
      view.setReviewPose?.(a.yaw,Number.isFinite(pitch)?Math.max(.06, Math.min(.4,pitch)):.12);
      return true;
    },
    mood(name) {
      if (!VALID_MOODS.has(name)) return false;
      configureEnvironment(state,name==="drizzle"?{time:"night",weather:"drizzle",wetEffects:true}:{time:name,weather:"clear",wetEffects:true});
      return true;
    },
    clean(on=true){document.documentElement.classList.toggle("vg-review-clean",!!on);},
    startFrameSample(){samples=[];last=null;measuring=true;},
    endFrameSample(){measuring=false;last=null;return summarizeFrames(samples);},
  };
  return {api, sample(now){if(!measuring)return;if(last!==null&&now>last){
    if(samples.length===MAX_SAMPLES)samples.shift();
    samples.push(now-last);
  }last=now;},pause(){last=null;}};
}
