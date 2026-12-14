// Shared automotive materials, original procedural reflection map and texture
// details. No network-dependent art, no real-time reflection probes.
export function createAutomotiveMaterials(B,scene){
 const cache=new Map(),textures=[],color=h=>B.Color3.FromHexString(h),hex=(h,d)=>/^#[\da-f]{6}$/i.test(h||"")?h:d;
 let env=null,plate=null,police=null,pbrEnabled=true,lastShared=null;const sharedPBR=new Set();const badges=new Map(),grainMaps=new Map();
 try{
  if(B.RawCubeTexture&&B.Constants){const n=64,faces=[];for(let face=0;face<6;face++){const data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,dir=[[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]][face],d=Math.hypot(...dir),h=dir[1]/d,sky=Math.max(0,h),ground=Math.max(0,-h),horizon=Math.exp(-Math.abs(h)*10),stripe=Math.exp(-Math.pow((h-.48)*17,2))*.32,cloud=.05*Math.sin(u*11+face)*Math.sin(v*8);const q=(y*n+x)*4;data[q]=Math.min(255,Math.max(0,95+sky*79-ground*44+horizon*55+stripe*180+cloud*120));data[q+1]=Math.min(255,Math.max(0,112+sky*96-ground*61+horizon*48+stripe*170+cloud*120));data[q+2]=Math.min(255,Math.max(0,133+sky*116-ground*83+horizon*24+stripe*150+cloud*120));data[q+3]=255;}faces.push(data);}
   env=new B.RawCubeTexture(scene,faces,n,B.Constants.TEXTUREFORMAT_RGBA,B.Constants.TEXTURETYPE_UNSIGNED_BYTE,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);env.coordinatesMode=B.Texture.CUBIC_MODE;env.gammaSpace=true;textures.push(env);}
 }catch(e){env?.dispose();env=null;}
 function label(name,text,sub,bg,fg){const t=new B.DynamicTexture(name,{width:256,height:96},scene,true),c=t.getContext();c.fillStyle=bg;c.fillRect(0,0,256,96);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(4,4,248,88);c.textAlign="center";c.fillStyle=fg;c.font="bold 34px sans-serif";c.fillText(text,128,45);c.font="bold 15px sans-serif";c.fillText(sub,128,72);t.update(true);textures.push(t);return t;}
 try{plate=label("vice-plate","VICE 041","COASTAL STATE","#E8E3D1","#344959");police=label("vice-police","VCPD","VICE CITY POLICE","#E4E9E7","#243C56");}catch(e){}
 const params={paint:[.38,.26],accent:[.30,.30],trim:[.12,.64],rubber:[0,.94],tread:[0,.98],chrome:[.82,.22],rotor:[.65,.40],caliper:[.15,.35],glass:[.08,.15],mirror:[.9,.13],grille:[.25,.75],leather:[0,.76],under:[.1,.85],bed:[.15,.76],console:[.05,.67],dash:[.1,.42],head:[.1,.22],tail:[.1,.25],plate:[0,.53],police:[0,.55],badge:[0,.32],stitch:[0,.9],red:[0,.23],blue:[0,.23],smoke:[0,.95],ember:[0,.65]};
 function grain(kind){
  if(grainMaps.has(kind))return grainMaps.get(kind);let t;try{const n=64;t=new B.DynamicTexture("vehicle-normal-"+kind,{width:n,height:n},scene,true);const c=t.getContext();c.fillStyle="rgb(128,128,255)";c.fillRect(0,0,n,n);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=Math.sin(x*2.9+y*1.7),b=Math.cos(x*1.1-y*3.3),amplitude=kind==="rubber"?11:kind==="leather"?7:3;c.fillStyle="rgb("+Math.round(128+a*amplitude)+","+Math.round(128+b*amplitude)+",254)";c.fillRect(x,y,1,1);}t.update();t.gammaSpace=false;t.uScale=4;t.vScale=4;t.level=kind==="paint"?.12:.35;textures.push(t);grainMaps.set(kind,t);return t;
  }catch(e){t?.dispose();grainMaps.set(kind,null);return null;}
 }
 function get(kind,v,spec,stage=0,lod=0){
  const damaged=stage>=4,body=hex(v.garageBuild?.paint,hex(v.color,spec.color)),trim=hex(v.garageBuild?.trim,hex(spec.trim,"#303945")),colors={paint:damaged?"#45454A":body,accent:hex(v.accent,spec.accent),trim,rubber:"#202124",tread:"#111317",chrome:"#BEC6CB",rotor:"#7A8287",caliper:spec.accent,glass:stage>=2?"#83929B":"#38536B",mirror:"#C3D5DC",grille:"#181E24",leather:spec.seat,under:"#292B30",bed:"#444A4C",console:"#29333A",dash:"#629FBA",head:stage>=3?"#61696E":"#F2F4DD",tail:stage>=3?"#583235":"#CB253E",plate:"#FFFFFF",police:"#FFFFFF",badge:"#FFFFFF",stitch:"#B4ABA0",red:"#E62B42",blue:"#3289F1",smoke:"#74777A",ember:"#F19A4C"};
  const h=colors[kind]||trim,key=kind+":"+h+":"+stage+":"+(kind==="badge"?spec.id:"")+":"+lod+":"+pbrEnabled;if(cache.has(key))return cache.get(key);
  const [metal,rough]=params[kind]||params.trim,glow=["head","tail","dash","red","blue"].includes(kind)&&stage<3;
  let m;
  // PBR with clearcoat for painted panels; standard fallback uses the same
  // original reflection map and conservative specular lobe.
  try{
   if(pbrEnabled&&lod<2&&B.PBRMaterial&&(env||scene.environmentTexture)&&["paint","accent","chrome","rotor","mirror"].includes(kind)){m=new B.PBRMaterial("vehicle-"+key,scene);m.albedoColor=color(h).toLinearSpace?.()||color(h);m.metallic=metal;m.roughness=stage>=2?Math.min(.9,rough+.18):rough;m.reflectionTexture=scene.environmentTexture||env;m.environmentIntensity=scene.environmentTexture?1:.64;m.directIntensity=1.05;sharedPBR.add(m);if(kind==="paint"&&m.clearCoat){m.clearCoat.isEnabled=true;m.clearCoat.intensity=.92;m.clearCoat.roughness=.19;}}
   else{m=new B.StandardMaterial("vehicle-"+key,scene);m.diffuseColor=color(h);m.specularColor=new B.Color3(metal*.55+.04,metal*.55+.04,metal*.55+.04);m.specularPower=8+(1-rough)*104;if(glow)m.emissiveColor=color(h).scale(kind==="dash"?.25:.65);if(pbrEnabled&&env&&["paint","accent","chrome","mirror"].includes(kind)){m.reflectionTexture=env;m.reflectionFresnelParameters=B.FresnelParameters?new B.FresnelParameters():undefined;if(m.reflectionFresnelParameters){m.reflectionFresnelParameters.leftColor=new B.Color3(.30,.30,.30);m.reflectionFresnelParameters.rightColor=new B.Color3(.035,.035,.035);}}}
   m.backFaceCulling=false;m.maxSimultaneousLights=4;if(pbrEnabled&&lod===0&&["paint","rubber","leather"].includes(kind)){const bump=grain(kind);if(bump)m.bumpTexture=bump;}if(kind==="glass"){m.alpha=lod===2?1:stage>=2?.62:.43;m.specularColor=new B.Color3(.45,.48,.50);m.specularPower=115;}if(kind==="plate"&&plate)m.diffuseTexture=plate;if(kind==="police"&&police)m.diffuseTexture=police;if(kind==="badge"){if(!badges.has(spec.id))try{badges.set(spec.id,label("make-"+spec.id,spec.make,"MOTOR CITY","#212B32","#E9EBE4"));}catch(e){}if(badges.has(spec.id))m.diffuseTexture=badges.get(spec.id);}if(kind==="ember")m.emissiveColor=color(h);if(kind==="smoke"){m.alpha=.22;m.disableLighting=true;}
  }catch(e){sharedPBR.delete(m);m?.dispose();m=new B.StandardMaterial("vehicle-fallback-"+key,scene);m.diffuseColor=color(h);m.backFaceCulling=false;}
  cache.set(key,m);return m;
 }
 function updateEnvironment(){const shared=scene.environmentTexture||null;if(shared===lastShared)return;lastShared=shared;for(const m of sharedPBR){m.reflectionTexture=shared||env;m.environmentIntensity=shared?1:.64;}}
 return {get,updateEnvironment,disablePBR(){if(!pbrEnabled)return false;pbrEnabled=false;return true;},dispose(){for(const m of cache.values())m.dispose();for(const t of textures)t.dispose();cache.clear();sharedPBR.clear();}};
}
