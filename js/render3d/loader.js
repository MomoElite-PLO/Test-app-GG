// Lazy, version-pinned evaluation dependency. Stable production should self-host a verified copy.
export const BABYLON_URL="https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js";
let pending=null;
export function loadBabylon(){
 if(globalThis.BABYLON?.Engine)return Promise.resolve(globalThis.BABYLON);
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src=BABYLON_URL;script.async=true;script.crossOrigin="anonymous";
  let timer;const finish=(err)=>{clearTimeout(timer);script.onload=script.onerror=null;if(err){script.remove();pending=null;reject(err);}else resolve(globalThis.BABYLON);};
  script.onload=()=>globalThis.BABYLON?.Engine?finish():finish(new Error("Babylon namespace unavailable"));
  script.onerror=()=>finish(new Error("Babylon.js could not load"));
  timer=setTimeout(()=>finish(new Error("Babylon.js loading timed out")),20000);
  document.head.append(script);
 });
 return pending;
}
