// Environment settings are session-local; no shared state or save schema changes.
const sessions=new WeakMap();
const cycle=["clear","rain","clear","storm","clear","fog"];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
export const QUALITY=Object.freeze({
 low:Object.freeze({lamps:12,headlights:3,rain:45,fog:3,reflections:16,texture:0}),
 medium:Object.freeze({lamps:26,headlights:6,rain:100,fog:6,reflections:36,texture:1}),
 high:Object.freeze({lamps:48,headlights:12,rain:180,fog:10,reflections:70,texture:2})
});
export const DEFAULTS=Object.freeze({time:"auto",weather:"auto",quality:"auto",reduceFlash:true,wetEffects:true,brightNight:false});
const keys={time:["auto","sunrise","day","sunset","afternoon","blue","night"],weather:["auto","clear","rain","drizzle","storm","fog"],quality:["auto","low","medium","high"]};
const fixed={sunrise:6.5,day:12,sunset:18.5,afternoon:16.4,blue:18.8,night:0};
export function getSettings(state){return {...(sessions.get(state)?.settings||DEFAULTS)};}
export function configureEnvironment(state,changes={}){
 const s=sessions.get(state)||{elapsed:0,windClock:0,settings:{...DEFAULTS}};
 changes={...changes,quality:({smooth:"low",balanced:"medium",showcase:"high"})[changes.quality]??changes.quality};
 for(const k of Object.keys(keys))if(keys[k].includes(changes[k]))s.settings[k]=changes[k];
 if(typeof changes.reduceFlash==="boolean")s.settings.reduceFlash=changes.reduceFlash;
 if(typeof changes.wetEffects==="boolean")s.settings.wetEffects=changes.wetEffects;
 if(typeof changes.brightNight==="boolean")s.settings.brightNight=changes.brightNight;
 sessions.set(state,s);return {...s.settings};
}
export function advanceEnvironment(state,dt){
 const s=sessions.get(state)||{elapsed:0,windClock:0,settings:{...DEFAULTS}};
 if(Number.isFinite(dt)&&dt>0){const step=Math.min(dt,.05);s.windClock+=step*(.65+.8*sampleClimate(state).wind);s.elapsed+=step;}
 sessions.set(state,s);
}
export function disposeEnvironment(state){sessions.delete(state);}
export function sampleClimate(state,viewport={}){
 const s=sessions.get(state),settings=s?.settings||DEFAULTS,elapsed=s?.elapsed||0;
 const hour=settings.time==="auto"?(9+elapsed/480*24)%24:fixed[settings.time];
 const phase=hour*Math.PI/12;
 const sun=Math.sin((hour-6)*Math.PI/12);
 const day=smooth(clamp((sun+.16)/.48));
 const twilight=clamp(1-Math.abs(sun)*4.8);
 const night=1-day;
 const phaseName=settings.time==="afternoon"?"Late afternoon":settings.time==="blue"?"Blue hour":hour>=5&&hour<8?"Sunrise":hour>=8&&hour<17?"Daytime":hour>=17&&hour<20?"Sunset":"Night";
 const weatherIndex=Math.floor(elapsed/100),weatherProgress=elapsed%100/100;
 const current=cycle[weatherIndex%cycle.length],next=cycle[(weatherIndex+1)%cycle.length];
 const blend=smooth(clamp((weatherProgress-.84)/.16));
 const weather=settings.weather==="auto"?(blend<.5?current:next):settings.weather;
 const val=(name)=>({rain:name==="rain"?.65:name==="drizzle"?.30:name==="storm"?1:0,fog:name==="fog"?1:0,cloud:name==="rain"?.45:name==="drizzle"?.27:name==="storm"?.83:name==="fog"?.30:0,wind:name==="storm"?1:name==="rain"?.62:name==="fog"?.18:.24});
 const a=val(settings.weather==="auto"?current:weather),b=val(settings.weather==="auto"?next:weather),k=settings.weather==="auto"?blend:0;
 const rain=mix(a.rain,b.rain,k),fog=mix(a.fog,b.fog,k),cloud=mix(a.cloud,b.cloud,k),wind=mix(a.wind,b.wind,k);
 const pixels=(viewport.width||1280)*(viewport.height||720);
 const quality=settings.quality==="auto"?(Math.min(viewport.width||1280,viewport.height||720)<600?"medium":pixels>2500000?"medium":"high"):settings.quality;
 const angle=(hour-12)*Math.PI/12,shadowLen=8+27*twilight+6*night;
 const lightning=weather==="storm"&&!settings.reduceFlash?Math.max(0,1-Math.abs(elapsed%19-16)/.22)*.12:0;
 return {mood:settings.time,wetEffects:settings.wetEffects,brightNight:settings.brightNight,elapsed,vegetationTime:s?.windClock??(Number.isFinite(state.time)?state.time*.85:0),hour,phaseName,weather,day,night,twilight,rain,fog,cloud,wind,windX:.7+.25*Math.sin(elapsed*.025),windY:.23+.18*Math.cos(elapsed*.031),shadowX:Math.sin(angle)*shadowLen,shadowY:(.45+.55*Math.cos(angle))*shadowLen,lightning,quality,budget:QUALITY[quality],reduceFlash:settings.reduceFlash};
}
