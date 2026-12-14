// Versioned, bounded UI preferences; independent of the gameplay save.
export const HUD_KEY="vice_grid_hud_3d_v2";
export const CONTROL_IDS=["move","aim","fire","action","precision"];
export const defaultHud=()=>({layoutVersion:3,opacity:.78,scale:1,leftHand:false,joystickSize:130,swipeLook:true,lookSensitivity:1,drivingLookSensitivity:1,drivingSteerSensitivity:1,invertSteering:false,invertLook:false,cameraMode:"locked",positions:{portrait:{},landscape:{}}});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function normalizeHud(raw){
 const d=defaultHud(),r=raw&&typeof raw==="object"?raw:{};
 for(const [k,min,max] of [["opacity",.2,1],["scale",.7,1.5],["joystickSize",90,170],["lookSensitivity",.35,2.5],["drivingLookSensitivity",.45,2],["drivingSteerSensitivity",.45,2]])if(typeof r[k]==="number"&&Number.isFinite(r[k]))d[k]=clamp(r[k],min,max);
 d.leftHand=r.leftHand===true;d.swipeLook=r.swipeLook!==false;d.invertLook=r.invertLook===true;d.invertSteering=r.invertSteering===true;d.cameraMode=["locked","smart","free","follow"].includes(r.cameraMode)?r.cameraMode:"locked";
 for(const mode of ["portrait","landscape"])for(const id of CONTROL_IDS){const p=r.positions?.[mode]?.[id];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))d.positions[mode][id]={x:clamp(p.x,.04,.96),y:clamp(p.y,.08,.95)};}
 // V2.2 intentionally adopts the new default mobile mode and relocates the
 // former corner fire pad once; retain other custom positions and handedness.
 if(r.layoutVersion!==3){d.cameraMode="locked";d.swipeLook=true;for(const o of ["portrait","landscape"]){delete d.positions[o].fire;delete d.positions[o].precision;} }
 return d;
}
export function loadHud(storage){try{return normalizeHud(JSON.parse(storage.getItem(HUD_KEY)));}catch{return defaultHud();}}
export function saveHud(storage,hud){try{storage.setItem(HUD_KEY,JSON.stringify(normalizeHud(hud)));}catch{}}
export function pointInLayout(x,y,w,h,halfW=0,halfH=0){
 return {x:clamp(x,Math.min(w/2,halfW),Math.max(w/2,w-halfW)),y:clamp(y,Math.min(h/2,halfH),Math.max(h/2,h-halfH))};
}
export function compassHeading(yaw){const deg=((yaw*180/Math.PI+90)%360+360)%360;return {deg:Math.round(deg)%360,name:["N","NE","E","SE","S","SW","W","NW"][Math.round(deg/45)%8]};}
export function reticleGap({moving=0,firing=false,precision=false}){return (precision?4:9)+Math.min(1.3,Math.max(0,moving))*7+(firing?5:0);}
