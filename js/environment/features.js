import { advanceEnvironment,configureEnvironment,getSettings,sampleClimate,disposeEnvironment } from "./climate.js";
import { renderWeather } from "./weather.js";

export const features=[{
 id:"environment:living-city-v4",
 init({state,hud,canvas,events}){
  configureEnvironment(state);
  let button;
  function open(){
   const root=document.createElement("div");
   root.style.cssText="display:grid;gap:12px;padding:6px;color:inherit;text-align:left";
   const intro=document.createElement("p");intro.textContent="Living City • visual settings only. Changes apply immediately for this session.";root.append(intro);
   const fields=[
    ["time","Time of day",[["auto","Dynamic cycle (8 minutes)"],["sunrise","Sunrise"],["day","Daytime"],["sunset","Sunset"],["afternoon","Late afternoon"],["blue","Blue hour"],["night","Night"]]],
    ["weather","Weather",[["auto","Dynamic weather"],["clear","Clear"],["rain","Rain"],["drizzle","Light drizzle"],["storm","Thunderstorm"],["fog","Coastal fog"]]],
    ["quality","Graphics quality",[["auto","Automatic"],["low","Smooth"],["medium","Balanced"],["high","Showcase"]]]
   ];
   const settings=getSettings(state);
   for(const [key,name,opts] of fields){
    const label=document.createElement("label");label.style.cssText="display:grid;gap:6px;font-weight:600";label.textContent=name;
    const select=document.createElement("select");select.style.cssText="width:100%;padding:10px;background:#202d40;color:#e8f2ff;border:1px solid #5b7186;border-radius:8px;font:inherit";
    for(const [value,text] of opts){const o=document.createElement("option");o.value=value;o.textContent=text;select.append(o);}
    select.value=settings[key];select.addEventListener("change",()=>configureEnvironment(state,{[key]:select.value}));label.append(select);root.append(label);
   }
   const label=document.createElement("label");label.style.cssText="display:flex;align-items:center;gap:10px";
   const check=document.createElement("input");check.type="checkbox";check.checked=settings.reduceFlash;check.addEventListener("change",()=>configureEnvironment(state,{reduceFlash:check.checked}));label.append(check,document.createTextNode("Reduce lightning flashes (recommended)"));root.append(label);
   const wet=document.createElement("label"),wetCheck=document.createElement("input");wetCheck.type="checkbox";wetCheck.checked=settings.wetEffects;wetCheck.addEventListener("change",()=>configureEnvironment(state,{wetEffects:wetCheck.checked}));wet.append(wetCheck,document.createTextNode(" Show rain and wet-road effects"));root.append(wet);
   const bright=document.createElement("label"),brightCheck=document.createElement("input");brightCheck.type="checkbox";brightCheck.checked=settings.brightNight;brightCheck.addEventListener("change",()=>configureEnvironment(state,{brightNight:brightCheck.checked}));bright.append(brightCheck,document.createTextNode(" Lift dark areas at night"));root.append(bright);
   const info=document.createElement("p");info.textContent="Auto quality adapts render resolution, shadow budget and visible effects to sustained frame time. Smooth/Balanced/Showcase lock a tier. Weather and lighting are cosmetic; movement and combat physics do not change.";root.append(info);
   const reset=document.createElement("button");reset.className="icon-btn";reset.textContent="RESET DEFAULTS";reset.addEventListener("click",()=>{configureEnvironment(state,{time:"auto",weather:"auto",quality:"auto",reduceFlash:true,wetEffects:true,brightNight:false});open();});root.append(reset);
   hud.openPluginModal("LIVING CITY",root);
  }
  if(hud?.registerHudAction&&typeof document!=="undefined")button=hud.registerHudAction({id:"environment-living-city",label:"WORLD",onClick:open});
  return {update(dt){advanceEnvironment(state,dt);},render(c,v){renderWeather(c,v,sampleClimate(state,canvas||{}));},dispose(){button?.remove();disposeEnvironment(state);}};
 }
}];
