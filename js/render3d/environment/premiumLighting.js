import {sampleClimate,getSettings,configureEnvironment} from "../../environment/climate.js";
import {WORLD_SCALE as S} from "../coordinates.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
export function lightingProfile(c,q){
 const day=clamp(c.day,0,1),warm=clamp(c.twilight,0,1),cloud=clamp(c.cloud,0,1),night=1-day;
 let sky=[mix(.075,.43,day)+warm*.12,mix(.105,.65,day)-warm*.10,mix(.19,.82,day)-warm*.17].map(v=>clamp(v,0,1));
 if(c.mood==="afternoon")sky=[.54,.67,.81];
 if(c.mood==="blue")sky=[.17,.24,.405];
 if(c.mood==="night")sky=c.brightNight?[.095,.122,.186]:[.054,.072,.118];
 const nightLift=c.mood==="night"&&c.brightNight?.14:0;
 const fogColor=sky.map((v,i)=>mix(v,[.52,.61,.65][i],c.fog*.64));
 const fogEnd=[78,116,145][q]*(1-.54*c.fog-.18*c.rain);
 return {sky,fogColor,fogStart:fogEnd*.40,fogEnd,hemi:(c.mood==="blue"?.62:mix(.43,1.0,day)+nightLift)*(1-cloud*.22),sun:(c.mood==="blue"?.29:mix(.14,1.52,day))*(1-cloud*.65),sunColor:c.mood==="afternoon"?[1,.74,.48]:c.mood==="blue"?[.74,.82,1]:[mix(.52,1,day),mix(.65,.93,day)-warm*.18,mix(.89,.80,day)-warm*.30],ambient:[mix(.21,.46,day)+nightLift,mix(.24,.49,day)+nightLift,mix(.31,.54,day)+nightLift],lamp:c.mood==="blue"?.68:night*.84+warm*.08,wet:c.wetEffects===false?0:c.rain,water:[mix(.10,.28,day),mix(.21,.56,day),mix(.32,.66,day)],sunDirection:c.mood==="afternoon"?[.72,-.36,.38]:[Math.cos((c.hour-6)*Math.PI/12)*.70,-Math.max(.26,Math.sin((c.hour-6)*Math.PI/12)),.38],lightning:c.reduceFlash?0:c.lightning};
}
export function newAdaptive(){return {quality:1,average:16.7,samples:0,elapsed:0,slow:0,fast:0,scaleStep:0,scaleSlow:0,scaleFast:0};}
export function adaptiveStep(a,ms,seconds,mode="auto"){
 if(mode!=="auto"){a.quality=({low:0,medium:1,high:2})[mode]??1;a.slow=a.fast=a.scaleSlow=a.scaleFast=a.scaleStep=0;return a.quality;}
 if(!Number.isFinite(ms)||ms<=0||ms>200||!Number.isFinite(seconds)||seconds<=0)return a.quality;
 a.average=mix(a.average,ms,.07);a.samples++;a.elapsed+=Math.min(seconds,.1);
 if(a.samples<45)return a.quality;
 const before=a.quality;
 if(a.average>22){a.scaleSlow+=seconds;a.scaleFast=0;}else if(a.average<18){a.scaleFast+=seconds;a.scaleSlow=0;}else{a.scaleSlow=a.scaleFast=0;}
 if(a.scaleSlow>1.8&&a.scaleStep<2){a.scaleStep++;a.scaleSlow=0;}
 if(a.scaleFast>6&&a.scaleStep>0){a.scaleStep--;a.scaleFast=0;}
 if(a.average>29){a.slow+=seconds;a.fast=0;}else if(a.average<18.5){a.fast+=seconds;a.slow=0;}else{a.slow=a.fast=0;}
 if(a.slow>2.5&&a.quality>0){a.quality--;a.slow=a.fast=0;}else if(a.fast>9&&a.quality<2){a.quality++;a.fast=a.slow=0;}if(before!==a.quality)a.scaleStep=a.scaleSlow=a.scaleFast=0;return a.quality;
}
// Original local HDR sky, shared PBR IBL, bounded image processing. No
// remote textures or per-frame reflection rendering. WebGL1 stays supported.
export function graphicsProfile(c,q){
 const day=clamp(c.day,0,1),wet=clamp(c.rain||0,0,1),warm=clamp(c.twilight||0,0,1);
 return {ibl:(.12+.58*day+.10*warm)*(1-.28*wet),exposure:.99+.10*(1-day),contrast:1.07+.035*warm,
  bloom:q===2,fxaa:q>=1,ao:q===2,shadowSize:q===2?1536:q===1?768:0,
  bloomWeight:.075+.09*(1-day),bloomThreshold:1.1,bloomScale:.25};
}
export function createCinematicPipeline(B,scene,engine,camera,{compatibility=false}={}){
 let pipeline=null,ao=null,hdr=null,disposed=false,disabled=compatibility,failed=false,aoFailed=false,hdrReady=false,tier=-1;
 const caps=engine.getCaps?.()||{},webgl2=(engine.webGLVersion||0)>=2,canHDR=webgl2&&!!(caps.textureHalfFloatRender||caps.textureFloatRender);
 const cfg=scene.imageProcessingConfiguration,old=cfg?{toneMappingEnabled:cfg.toneMappingEnabled,toneMappingType:cfg.toneMappingType,exposure:cfg.exposure,contrast:cfg.contrast,applyByPostProcess:cfg.applyByPostProcess}:null,oldEnv=scene.environmentTexture,oldIntensity=scene.environmentIntensity;
 const report=()=>({tier,enabled:!disabled,hdr:hdrReady&&scene.environmentTexture===hdr,post:!!pipeline,ao:!!ao,fxaa:!!pipeline?.fxaaEnabled,bloom:!!pipeline?.bloomEnabled,failed,aoFailed});
 function releaseAO(){if(ao){try{ao.dispose();}catch{}ao=null;}}
 function releasePipeline(){releaseAO();if(pipeline){try{pipeline.dispose();}catch{}pipeline=null;}if(cfg&&old)Object.assign(cfg,old);}
 function drop(){
  const changed=!disabled||!!pipeline||!!ao||(hdr&&scene.environmentTexture===hdr);disabled=true;releasePipeline();
  if(hdr&&scene.environmentTexture===hdr){scene.environmentTexture=oldEnv;scene.environmentIntensity=oldIntensity;}
  return !!changed;
 }
 // Generate diffuse harmonics and specular mip chain once from the bundled
 // 256x128 RGBE panorama, on capable GPUs only. Keep old lighting while loading.
 function ensureHDR(){
  if(hdr||!canHDR||!B.HDRCubeTexture||disposed||disabled||failed)return;
  try{
   hdr=new B.HDRCubeTexture(new URL("../../../assets/realism/lighting/coastal-sky.hdr",import.meta.url).href,scene,64,false,true,false,true,
    ()=>{if(!disposed&&!disabled)hdrReady=true;},
    ()=>{failed=true;hdrReady=false;});
  }catch{failed=true;hdr=null;}
 }
 function setTier(q,p){
  if(tier===q)return;tier=q;
  releasePipeline();
  if(q===0||disabled||!camera||!B.DefaultRenderingPipeline)return;
  try{
   pipeline=new B.DefaultRenderingPipeline("vice-cinematic",canHDR,scene,[camera],false);
   pipeline.fxaaEnabled=p.fxaa;pipeline.bloomEnabled=p.bloom&&canHDR;
   pipeline.bloomScale=p.bloomScale;pipeline.bloomThreshold=p.bloomThreshold;pipeline.bloomWeight=p.bloomWeight;pipeline.bloomKernel=32;
   pipeline.samples=1;pipeline.imageProcessingEnabled=true;
   if(cfg){cfg.toneMappingEnabled=true;cfg.toneMappingType=B.ImageProcessingConfiguration?.TONEMAPPING_ACES??1;}
   pipeline.prepare?.();
  }catch(e){failed=true;drop();console.warn("Cinematic pipeline fallback",e);return;}
  // SSAO is opt-in only on fixed High, not automatically promoted on phones.
  // Attach before the final color pipeline when possible; keep it cheap.
 }
 function update(q,c,mode){
  if(disposed||disabled)return;
  const p=graphicsProfile(c,q);setTier(q,p);if(disabled)return;
  if(q>0)ensureHDR();
  if(hdrReady&&hdr&&q>0){if(scene.environmentTexture!==hdr)scene.environmentTexture=hdr;scene.environmentIntensity=p.ibl;}
  else if(scene.environmentTexture===hdr){scene.environmentTexture=oldEnv;scene.environmentIntensity=oldIntensity;}
  if(pipeline){if(cfg){cfg.exposure=p.exposure;cfg.contrast=p.contrast;}pipeline.bloomWeight=p.bloomWeight;}
  const wantAO=!!pipeline&&mode==="high"&&p.ao&&webgl2&&B.SSAO2RenderingPipeline&&B.SSAO2RenderingPipeline.IsSupported&&!aoFailed;
  if(wantAO&&!ao){
   try{
    // Reorder the default color pipeline after SSAO, so occlusion is applied
    // in the scene buffer rather than on already color-graded pixels.
    const manager=scene.postProcessRenderPipelineManager;
    if(manager){manager.detachCamerasFromRenderPipeline("vice-cinematic",camera);
     try{ao=new B.SSAO2RenderingPipeline("vice-ao",scene,{ssaoRatio:.5,blurRatio:.5},[camera]);ao.samples=8;ao.radius=1.4;ao.totalStrength=.60;ao.expensiveBlur=false;}
     finally{manager.attachCamerasToRenderPipeline("vice-cinematic",camera);}}
   }catch(e){releaseAO();aoFailed=true;console.warn("Ambient occlusion fallback",e);}
  }else if(!wantAO&&ao)releaseAO();
 }
 return {update,report,drop,dispose(){if(disposed)return;drop();disposed=true;hdr?.dispose();hdr=null;}};
}
// Fixed Showcase explicitly requests a sharper buffer on high-density
// screens; cap density to 1.5x CSS to avoid uncapped 3x phone fill cost.
// Automatic quality keeps its original conservative performance budget.
export function renderScale(q,scaleStep=0,mode="auto",dpr=1,compatibility=false){
 const density=Number.isFinite(dpr)?clamp(dpr,1,1.5):1;
 return (q===2&&mode==="high"&&!compatibility?1/density:[1.85,1.35,1][q])+Math.max(0,scaleStep)*.13;
}
export function premiumLighting(B,scene,engine,{state,canvas,sun,hemi,ground,cityArt,streets,camera,compatibility=false}){
 let shadow=null,shadowDisabled=false,lastTier=-1,lastTime=0,clock=0,refresh=0,lastPosition=null,lastMode="",lastScale=-1,quality=1;let staticShadowList=[];const adaptive=newAdaptive(),lights=[],staticCasters=cityArt?.meshes.filter(m=>/vice-city-(solid|stucco|scanned-plaster|wall|tile|cloth|roof|metal)/.test(m.material?.name||""))||[];
 const cinematic=createCinematicPipeline(B,scene,engine,camera,{compatibility});
 const color=v=>new B.Color3(...v);
 let sea=null,seaTex=null,seaMat=null,rainMesh=null,rainCount=0,rainAt=-1,lampAt=-1,near=[],skyDome=null,skyTex=null,skyMat=null,skyAt=-1;
 // Offshore moving ripples beyond the existing harbor/deck art; never cover
 // navigable crossings. A texture animation is much cheaper than water RTTs.
 try{
 seaTex=new B.DynamicTexture("offshore-ripples",{width:128,height:128},scene,true);const c=seaTex.getContext();c.fillStyle="#AFD4D8";c.fillRect(0,0,128,128);
 for(let i=0;i<22;i++){c.fillStyle=i%2?"#E1F0E9":"#91BFC7";const y=i*6;c.fillRect((i*37)%100,y,16+i%5*4,1);c.fillRect((i*53+25)%105,y+2,12,1);}
 seaTex.update();seaTex.uScale=5;seaTex.vScale=32;seaMat=new B.StandardMaterial("offshore-water",scene);seaMat.diffuseTexture=seaTex;seaMat.specularColor=new B.Color3(.42,.46,.50);seaMat.specularPower=64;seaMat.alpha=.84;
 sea=B.MeshBuilder.CreateGround("offshore-water",{width:160*S,height:4160*S},scene);sea.position.set(4080*S,.026,2080*S);sea.material=seaMat;sea.isPickable=false;
 }catch(e){sea?.dispose();seaTex?.dispose();seaMat?.dispose();sea=seaTex=seaMat=null;}
 // Optional camera-centered sky gradient. Fallback is the scene clear color;
 // no HDR environment download, postprocess or render-to-texture pass.
 try{
  if(B.MeshBuilder.CreateSphere){skyTex=new B.DynamicTexture("vice-sky-gradient",{width:256,height:128},scene,false);skyMat=new B.StandardMaterial("vice-sky",scene);skyMat.disableLighting=true;skyMat.backFaceCulling=false;skyMat.emissiveTexture=skyTex;skyMat.diffuseColor=new B.Color3(0,0,0);skyMat.specularColor=new B.Color3(0,0,0);skyMat.disableDepthWrite=true;skyMat.fogEnabled=false;skyDome=B.MeshBuilder.CreateSphere("vice-sky-dome",{diameter:270,segments:20},scene);skyDome.material=skyMat;skyDome.infiniteDistance=true;skyDome.isPickable=false;skyDome.applyFog=false;}
 }catch(e){skyDome?.dispose();skyMat?.dispose();skyTex?.dispose();skyDome=skyMat=skyTex=null;}
 // Bounded reusable point lights near the player. No per-lamp light allocation.
 try{for(let i=0;i<4;i++){const l=new B.PointLight("local-streetlight-"+i,new B.Vector3(0,3,0),scene);l.diffuse=new B.Color3(1,.76,.43);l.range=8;l.intensity=0;l.setEnabled(false);lights.push(l);}}catch(e){for(const l of lights)l.dispose();lights.length=0;}
 const lamps=[...(cityArt?.practicalLights||[]),...(streets?.practicalLights||[]),...(streets?.lamps||[]),...(cityArt?.props||[]).filter(p=>p.kind==="lamp").map(p=>({x:p.x*S+.2,y:3.59,z:p.y*S}))];
 const awnings=[...(cityArt?.sheltered||[]),...(streets?.sheltered||[])];
 const dry=(x,z)=>awnings.some(r=>x>=r.x1&&x<=r.x2&&z>=r.z1&&z<=r.z2);
 const puddleSites=[...(streets?.wetSites||[]),...(streets?.plan?.patches||[]).filter((a,i)=>a.kind==="road"&&i%11===3).map((a,i)=>{
  const dx=a.x2-a.x1,dz=a.y2-a.y1,vertical=dx>dz,k=(i%2?1:-1)*.22;
  return {x:((a.x1+a.x2)*.5+(vertical?dx*k:0))*S,z:((a.y1+a.y2)*.5+(vertical?0:dz*k))*S,angle:vertical?0:Math.PI*.5};
 })].filter(p=>!dry(p.x,p.z));
 const puddles=[];let puddleMaterials=[],wetAt=-1,wetTier=-1;
 function releasePuddles(){for(const m of puddles)m.dispose();puddles.length=0;for(const m of puddleMaterials)m.dispose();puddleMaterials=[];}
 // Reuse six small ground patches. Tinted highlights are deliberately not render-to-texture mirrors.
 try{
  if(puddleSites.length&&B.MeshBuilder.CreateDisc){
   for(let i=0;i<2;i++){const m=new B.StandardMaterial("wet-road-shine-"+i,scene);m.disableLighting=true;m.disableDepthWrite=true;m.emissiveColor=color([.2,.3,.4]);puddleMaterials.push(m);}
   for(let i=0;i<6;i++){const m=B.MeshBuilder.CreateDisc("wet-road-puddle-"+i,{radius:1,tessellation:8},scene);m.rotation.x=Math.PI/2;m.scaling.set(.32+i%3*.11,.75+i%2*.31,1);m.material=puddleMaterials[i%2];m.isPickable=false;m.setEnabled(false);puddles.push(m);}
  }
 }catch(e){releasePuddles();}
 function wetHighlights(focus,p){
  if(!puddles.length)return;
  const tier=p.wet>.12?quality:-1;
  if(tier!==wetTier||wetAt<0||clock-wetAt>.38){
   const budget=tier===2?6:tier===1?3:0;
   const near=budget?puddleSites.map(site=>({site,d:(site.x-focus.x)**2+(site.z-focus.z)**2})).filter(s=>s.d<280).sort((a,b)=>a.d-b.d).slice(0,budget):[];
   for(let i=0;i<puddles.length;i++){
    const s=near[i]?.site,m=puddles[i];m.setEnabled(!!s);
    if(s){m.position.set(s.x,.024,s.z);m.rotation.z=s.angle||0;m.scaling.x=s.width??(.22+i%3*.11);m.scaling.y=s.length??(.62+i%2*.34);}
   }
   wetAt=clock;wetTier=tier;
  }
  for(let i=0;i<puddleMaterials.length;i++){
   const m=puddleMaterials[i];m.alpha=p.wet*(i?.16:.12);
   m.emissiveColor=color(p.sky.map((v,c)=>clamp(v*.64+p.lamp*(i?[.60,.35,.17]:[.13,.29,.40])[c],0,1)));
  }
 }
 function disableShadow(){shadow?.dispose();shadow=null;staticShadowList=[];ground.receiveShadows=false;for(const m of staticCasters)m.receiveShadows=false;for(const m of streets?.meshes||[])m.receiveShadows=false;}
 function setTier(q){
  if(lastTier===q)return;lastTier=q;disableShadow();for(const m of new Set([ground.material,...(cityArt?.meshes||[]).map(x=>x.material),...(streets?.meshes||[]).map(x=>x.material)]))if(m)m.maxSimultaneousLights=q===2?6:4;
  if(q===0||shadowDisabled||!B.ShadowGenerator)return;
  try{sun.shadowMinZ=1;sun.shadowMaxZ=100;sun.shadowFrustumSize=q===2?76:55;shadow=new B.ShadowGenerator(q===2?1536:768,sun);shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=q===2?(B.ShadowGenerator.QUALITY_HIGH??0):(B.ShadowGenerator.QUALITY_MEDIUM??1);shadow.bias=.0015;shadow.normalBias=.035;shadow.darkness=.30;const sm=shadow.getShadowMap();if(sm)sm.refreshRate=q===2?1:2;ground.receiveShadows=true;for(const m of staticCasters)m.receiveShadows=true;for(const m of streets?.meshes||[])m.receiveShadows=true;refresh=1;}
  catch(e){disableShadow();shadowDisabled=true;console.warn("Dynamic shadows unavailable",e);}
 }
 // Always collect live dynamic casters immediately before rendering. Only the
 // expensive static distance query is throttled; disposed LOD meshes cannot
 // survive in the shadow map render list across a frame.
 function syncCasters(focus,roots=[]){
  if(!shadow)return;
  try{
   if(refresh>.32||!lastPosition||Math.hypot(focus.x-lastPosition.x,focus.z-lastPosition.z)>5){
    refresh=0;lastPosition={...focus};
    const distance=m=>{if(m.isDisposed?.()||m.isEnabled?.()===false)return Infinity;const q=m.getBoundingInfo?.()?.boundingBox?.centerWorld;return q?Math.hypot(q.x-focus.x,q.z-focus.z):Infinity;};
    staticShadowList=staticCasters.filter(m=>distance(m)<(quality===2?72:53));
    const imported=(scene.meshes||[]).filter(m=>m.metadata?.viceGraphicsCaster&&distance(m)<(quality===2?50:33)).map(m=>({m,d:distance(m)})).sort((a,b)=>a.d-b.d).slice(0,quality===2?64:24);
    for(const {m} of imported){m.receiveShadows=true;staticShadowList.push(m);}
   }
   const map=shadow.getShadowMap(),cas=staticShadowList.filter(m=>!m.isDisposed?.()&&m.isEnabled?.()!==false);
   for(const root of roots)if(root&&!root.isDisposed?.()&&root.isEnabled?.()!==false&&Math.hypot(root.position.x-focus.x,root.position.z-focus.z)<30){
    for(const m of root.getChildMeshes?.()||[])if(!m.name.includes("shadow")&&!m.name.includes("contact")&&!m.isDisposed?.()&&m.isEnabled?.()!==false)cas.push(m);
   }
   if(map)map.renderList=[...new Set(cas)];
  }catch(e){disableShadow();shadowDisabled=true;console.warn("Shadow caster fallback",e);}
 }
 function update(dt,requested,focus,roots=[]){
  const now=typeof performance!=="undefined"?performance.now():0,ms=lastTime?now-lastTime:16.7;lastTime=now;clock+=dt;refresh+=dt;
  const settings=getSettings(state),mode=settings.quality;
  if(lastMode!==mode){adaptive.slow=adaptive.fast=0;adaptive.samples=0;adaptive.average=16.7;adaptive.scaleStep=adaptive.scaleSlow=adaptive.scaleFast=0;lastMode=mode;}
  quality=adaptiveStep(adaptive,ms,dt,mode);const scale=renderScale(quality,adaptive.scaleStep,mode,typeof devicePixelRatio==="number"?devicePixelRatio:1,compatibility);if(scale!==lastScale){engine.setHardwareScalingLevel(scale);lastScale=scale;}setTier(quality);
  const c=sampleClimate(state,canvas),p=lightingProfile(c,quality);cinematic.update(quality,c,mode);scene.clearColor=new B.Color4(...p.sky,1);scene.fogColor=color(p.fogColor);scene.fogStart=p.fogStart;scene.fogEnd=p.fogEnd;scene.ambientColor=color(p.ambient);
  sun.intensity=p.sun+p.lightning;sun.diffuse=color(p.sunColor);hemi.intensity=p.hemi*(cinematic.report().hdr?.63:1);hemi.groundColor=color(p.ambient.map(v=>v*.60));sun.direction.set(...p.sunDirection);
  if(skyDome&&(skyAt<0||clock-skyAt>1)){try{const ctx=skyTex.getContext(),css=v=>"rgb("+v.map(x=>Math.round(clamp(x,0,1)*255)).join(",")+")",g=ctx.createLinearGradient(0,0,0,128);g.addColorStop(0,css(p.sky.map(v=>v*.54)));g.addColorStop(.43,css(p.sky));g.addColorStop(.53,css(p.sky.map((v,i)=>v+(c.mood==="blue"?[.29,.18,.20][i]:c.twilight*[.21,.08,.025][i])+c.day*.10)));g.addColorStop(.66,css(p.fogColor.map((v,i)=>v+c.twilight*[.14,.07,.025][i])));g.addColorStop(1,css(p.fogColor.map(v=>v*.82)));ctx.fillStyle=g;ctx.fillRect(0,0,256,128);
    // Subtle static wisps give a coast horizon room to breathe, one canvas upload per second at most.
    const cloudAlpha=(c.mood==="blue"?.049:c.mood==="afternoon"?.04:.02)*(1-c.fog*.5);
    for(let i=0;i<25;i++){
     const x=(i*103+23)%256,y=37+(i*19)%31,w=18+(i*13)%58;
     const edge=ctx.createLinearGradient(x-w,0,x+w,0);
     edge.addColorStop(0,"rgba(202,175,183,0)");edge.addColorStop(.48,"rgba(202,175,183,"+cloudAlpha+")");edge.addColorStop(1,"rgba(202,175,183,0)");
     ctx.fillStyle=edge;ctx.fillRect(x-w,y,w*2,1+i%4);
    }
    skyTex.update();skyAt=clock;}catch(e){skyDome.dispose();skyMat.dispose();skyTex.dispose();skyDome=skyMat=skyTex=null;}}
  if(sea){seaMat.diffuseColor=color(p.water);seaTex.uOffset=clock*.018%1;seaTex.vOffset=clock*.011%1;}
  if(streets?.surfaceMaterial){streets.surfaceMaterial.specularColor=color([.04+p.wet*.22,.04+p.wet*.22,.04+p.wet*.24]);streets.surfaceMaterial.specularPower=32+48*p.wet;}
  if(streets?.lampMaterial)streets.lampMaterial.emissiveColor=color([p.lamp*(1+1.2*(1-c.day)),p.lamp*.74,p.lamp*.42]);
  streets?.updateMaterials?.(p.wet,c.day);cityArt?.updateMaterials?.(p.wet,p.lamp);
  wetHighlights(focus,p);
  const count=[0,2,4][quality];if(clock-lampAt>.25||lampAt<0){near=count?lamps.map(l=>({...l,d:Math.hypot(l.x-focus.x,l.z-focus.z)})).filter(l=>l.d<23).sort((a,b)=>(a.d-(a.kind==="cafe"?4:0))-(b.d-(b.kind==="cafe"?4:0))).slice(0,4):[];lampAt=clock;}
  for(let i=0;i<lights.length;i++){const l=lights[i],v=near[i];if(i<count&&v&&p.lamp>.04){l.position.set(v.x,v.y,v.z);l.range=v.range??(v.kind==="cafe"?5.5:8);l.diffuse.set(1,v.kind==="cafe"?.69:.77,v.kind==="cafe"?.37:.49);l.intensity=p.lamp*(v.kind==="cafe"?1.30:1.04);l.setEnabled(true);}else{l.intensity=0;l.setEnabled(false);}}
  if(shadow){
   sun.position.set(focus.x-p.sunDirection[0]*35,Math.max(30,-p.sunDirection[1]*45),focus.z-p.sunDirection[2]*35);
   shadow.darkness=mix(.52,.24,c.day);
   if(roots!==null)syncCasters(focus,roots);
  }
  // Light rain uses a single camera-local line mesh, updated at 12 Hz.
  if(p.wet>.10&&quality>0&&(!rainMesh||clock-rainAt>.083)){
   try{const n=quality===2?60:26,lines=[];for(let i=0;i<n;i++){const x=focus.x+Math.sin(i*7.13+clock*.71)*9,z=focus.z+Math.cos(i*3.27+clock*.57)*9,y=.4+((i*.73-clock*7)%6+6)%6;const y0=dry(x,z)?-1:y;lines.push([new B.Vector3(x,y0,z),new B.Vector3(x-.08,y0-.44,z-.04)]);}if(rainMesh&&rainCount!==lines.length){rainMesh.dispose();rainMesh=null;}if(!lines.length)return quality;rainMesh=B.MeshBuilder.CreateLineSystem("weather-rain",{lines,updatable:true,...(rainMesh?{instance:rainMesh}:{})},scene);rainCount=lines.length;rainAt=clock;rainMesh.color=new B.Color3(.62,.79,.88);rainMesh.alpha=p.wet*.36;rainMesh.isPickable=false;}catch(e){rainMesh?.dispose();rainMesh=null;}
  }else if((p.wet<=.10||quality===0)&&rainMesh){rainMesh.dispose();rainMesh=null;}
  return quality;
 }
 return {update,syncCasters,graphicsReport:()=>({...cinematic.report(),quality,mode:lastMode,scale:lastScale,width:engine.getRenderWidth?.()??null,height:engine.getRenderHeight?.()??null,compatibility}),dropCinematic:cinematic.drop,disableDynamicShadows(){disableShadow();shadowDisabled=true;},setQuality(q){configureEnvironment(state,{quality:["low","medium","high"][q]||"auto"});},dropShadows(){if(!shadow)return false;disableShadow();shadowDisabled=true;return true;},get quality(){return quality;},dispose(){cinematic.dispose();disableShadow();releasePuddles();for(const l of lights)l.dispose();sea?.dispose();seaMat?.dispose();seaTex?.dispose();skyDome?.dispose();skyMat?.dispose();skyTex?.dispose();rainMesh?.dispose();}};
}
