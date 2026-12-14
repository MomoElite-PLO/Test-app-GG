import { WORLD_SIZE } from "../core/config.js";
import { isMovementClear } from "../physics/collision.js";

export const CHECKPOINT_KEY = "vice_ios_checkpoint_v1";
const HAPTICS_KEY = "vice_ios_haptics";
const HAPTICS_LABEL = "iPhone haptics";
const MIN_AUTOSAVE_INTERVAL = 6;

function readJSON(storage,key) {
  try { return JSON.parse(storage?.getItem(key) ?? "null"); } catch { return null; }
}
function store(storage,key,value) {
  try { storage?.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export function validCheckpoint(point, state) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.angle)) return false;
  const r = Math.max(8, state.player.radius || 15) + 8;
  return point.x >= r && point.y >= r && point.x <= WORLD_SIZE - 180 && point.y <= WORLD_SIZE - r
    && isMovementClear(state.world,point.x,point.y,"foot",r);
}

export function captureCheckpoint(state) {
  const p = state.player;
  if (state.gameOver || p.inVehicleId !== null || p.wanted > 0 || p.wantedHeat > 0) return null;
  if (state.vehicles?.some(v => Math.hypot(v.x - p.x, v.y - p.y) < 44)) return null;
  const point = { v: 1, x: Math.round(p.x*10)/10, y: Math.round(p.y*10)/10, angle: p.angle % (Math.PI * 2) };
  return validCheckpoint(point,state) ? point : null;
}

export function restoreCheckpoint(point,state) {
  if (point?.v !== 1 || !validCheckpoint(point,state)) return false;
  const p = state.player;
  Object.assign(p,{x:point.x,y:point.y,angle:point.angle,vx:0,vy:0,inVehicleId:null});
  Object.assign(state.camera,{x:point.x,y:point.y,shake:0});
  return true;
}

export function initIPhoneShell({state,input,hud,events,audio,saveProfile}) {
  const cap = globalThis.Capacitor;
  if (cap?.getPlatform?.() !== "ios" || cap?.isNativePlatform?.() !== true) return null;

  let storage;
  try { storage = globalThis.localStorage; } catch { /* Optional if storage is unavailable */ }
  let haptics = readJSON(storage,HAPTICS_KEY) !== false;
  let checkpoint = readJSON(storage,CHECKPOINT_KEY);
  let lastSavedAt = -Infinity;
  let nativeActive = true;
  let active = !document.hidden;
  let showWelcome = checkpoint?.v === 1 && validCheckpoint(checkpoint,state);
  const shell = document.getElementById("game-shell");
  shell.classList.add("vg-iphone-app");
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./iphoneShell.css",import.meta.url).href;
  document.head.append(link);

  const setHaptics = (value) => {
    haptics = value;
    store(storage,HAPTICS_KEY,value);
  };
  const pulse = (style) => {
    if (!haptics || !active) return;
    try { Promise.resolve(cap.nativePromise?.("ViceHaptics","pulse",{style})).catch(()=>{}); }
    catch { /* Missing feedback never interrupts gameplay */ }
  };
  const clearInput = () => {
    input.mobileReset?.();
    input.keys?.clear();
    input.mouseDown = input.justPressedCar = input.frameFirePulse = input.firePulse = false;
    input.moveX = input.moveY = 0;
  };
  function checkpointSave(force = false) {
    if (showWelcome || (!force && state.time - lastSavedAt < MIN_AUTOSAVE_INTERVAL)) return;
    let point = captureCheckpoint(state);
    // If the first session ends in a car, seed a known safe location instead.
    if (!point && !checkpoint) {
      const pad = state.world.pads?.find(p => p.id === "safehouse");
      const candidate = pad && { v:1, x:pad.x, y:pad.y, angle:0 };
      if (validCheckpoint(candidate,state)) point = candidate;
    }
    if (point && store(storage,CHECKPOINT_KEY,point)) checkpoint = point;
    if (point || force) lastSavedAt = state.time;
  }
  function setActive() {
    const next = nativeActive && !document.hidden;
    if (active === next) return;
    active = next;
    clearInput();
    audio.setAppActive?.(next);
    if (!next && !showWelcome) {
      saveProfile(state);
      checkpointSave(true);
    }
  }
  window.addEventListener("vice:native-active",e=>{
    nativeActive = e.detail !== false;
    setActive();
  });
  document.addEventListener("visibilitychange",setActive);
  window.addEventListener("pagehide",()=>{
    nativeActive = false;
    setActive();
  });
  window.addEventListener("pageshow",()=>{
    nativeActive = true;
    setActive();
  });
  events.on("vehicle:toggle",e=>pulse(e?.inVehicle ? "impact" : "selection"));
  events.on("garage:equipped",()=>pulse("success"));

  hud.registerHudAction({id:"ios-haptics",label:HAPTICS_LABEL,onClick:()=>{
    setHaptics(!haptics);
    if (haptics) pulse("selection");
    events.emit("hud:toast",haptics ? "IPHONE HAPTICS ON" : "IPHONE HAPTICS OFF");
  }});

  if (showWelcome) {
    const cover = document.createElement("section");
    cover.className = "vg-ios-continue";
    cover.setAttribute("role","dialog");
    cover.setAttribute("aria-modal","true");
    cover.setAttribute("aria-labelledby","vg-ios-continue-title");
    const body = document.createElement("div");
    body.className = "vg-ios-continue-card";
    const label = document.createElement("p");
    label.className = "vg-ios-kicker";
    label.textContent = "VICE GRID VI  /  OFFLINE PROFILE";
    const title = document.createElement("h1");
    title.id = "vg-ios-continue-title";
    title.textContent = "Back to the city";
    const intro = document.createElement("p");
    intro.textContent = "Pick up at your last safe location, or return to the Downtown safe house.";
    const actions = document.createElement("div");
    actions.className = "vg-ios-continue-actions";
    const finish = (resume)=>{
      if (resume) restoreCheckpoint(checkpoint,state);
      else {
        const pad = state.world.pads?.find(p => p.id === "safehouse");
        if (pad) restoreCheckpoint({v:1,x:pad.x,y:pad.y,angle:0},state);
      }
      showWelcome = false;
      cover.remove();
      clearInput();
      checkpointSave(true);
      pulse("selection");
    };
    for (const [text,resume] of [["Continue",true],["Go to safe house",false]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.onclick = ()=>finish(resume);
      actions.append(button);
    }
    body.append(label,title,intro,actions);
    cover.append(body);
    shell.append(cover);
    const buttons = [...actions.querySelectorAll("button")];
    cover.addEventListener("keydown",e=>{
      if(e.key!=="Tab")return;
      e.preventDefault();
      buttons[document.activeElement===buttons[0]?1:0]?.focus();
    });
    buttons[0]?.focus();
  }
  return {
    blocking:()=>!active || showWelcome,
    update:()=>checkpointSave(),
  };
}
