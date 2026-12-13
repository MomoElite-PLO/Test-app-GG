// Optional interchange preview; live customizable character never waits for it.
const URL="https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js";
let pending=null;
export function ensureGLTF(B){
 if(B.SceneLoader?.IsPluginForExtensionAvailable?.(".glb"))return Promise.resolve();
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{const tag=document.createElement("script");tag.src=URL;tag.async=true;tag.crossOrigin="anonymous";
 const finish=error=>{clearTimeout(timeout);tag.onload=tag.onerror=null;if(error){tag.remove();pending=null;reject(error);}else resolve();};
 const timeout=setTimeout(()=>finish(new Error("GLB loader timeout")),12000);tag.onload=()=>B.SceneLoader?.IsPluginForExtensionAvailable?.(".glb")?finish():finish(new Error("GLB plugin unavailable"));tag.onerror=()=>finish(new Error("GLB loader failed"));document.head.append(tag);});return pending;
}
export async function loadMasterAsset(B,scene){
 await ensureGLTF(B);
 const url=new URL("../../../assets/models/characters/vice-master.glb?v=3d-3.1.0",import.meta.url);
 return B.SceneLoader.LoadAssetContainerAsync(url.href.slice(0,url.href.lastIndexOf("/")+1),url.href.slice(url.href.lastIndexOf("/")+1),scene,undefined,".glb");
}
