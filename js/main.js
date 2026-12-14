// Core bootstrap & game loop for VICE GRID VI

import { create3DView } from "./render3d/view.js";
import { createFeatureRuntime } from "./core/features.js";
import { createInitialState } from "./core/state.js";
import { createInput } from "./core/input.js";
import { events } from "./core/events.js";
import { generateWorld } from "./map/map.js";
import { updatePlayer, setPlayerAppearance } from "./player/player.js";
import { updateWeapons, selectWeapon } from "./weapons/weapons.js";
import { spawnInitialVehicles, updateVehicles } from "./vehicles/vehicles.js";
import { updateEnemies } from "./npcs/enemies.js";
import { updateEffects } from "./effects/effects.js";
import { createMinimap } from "./ui/minimap.js";
import { createHud } from "./ui/hud.js";
import { initIPhoneShell } from "./ios/iphoneShell.js";
import { audio } from "./audio/audio.js";
import { saveProfile } from "./persistence/profile.js";
import { createWalkReview, moveToWalkAnchor } from "./core/walkReview.js";

const canvas = document.getElementById("game-canvas");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// Initialize core game state & world
const state = createInitialState();
generateWorld(state);
// The branch defaults to the confined asset pilot; -- assets=0 restores the old art.
const assetParams = new URLSearchParams(location.search);
state.realismAssets = assetParams.get("assets") !== "0";
state.world.realismAssets = state.realismAssets;
state.districtAssets = assetParams.get("district") !== "0";
state.world.districtAssets=state.districtAssets;
spawnInitialVehicles(state);
const reviewMode = !globalThis.Capacitor?.isNativePlatform?.() && new URLSearchParams(location.search).get("walk")==="1";
if (reviewMode) moveToWalkAnchor(state,"crosswalk");

const minimap = createMinimap();
const hud = createHud(state, minimap);

const input = createInput(canvas, {
  onSelectWeapon: (idx) => selectWeapon(state, idx),
  onCycleWeapon: (dir) => selectWeapon(state, state.player.weaponIndex + dir),
  onToggleMap: () => minimap.toggleFullMap(),
  onCloseModals: () => hud.closeAllModals(),
  onSupply: () => document.getElementById("plugin-btn-weapons-arsenal")?.click(),
});

const features = createFeatureRuntime({ state, events, hud, minimap, input, canvas });
const view3d = create3DView({state,input,hud,canvas,events});
const ios = initIPhoneShell({state,input,hud,events,audio,saveProfile});
const walkingReview=reviewMode?createWalkReview(state,input,view3d):null;
if(walkingReview){
  const style=document.createElement("link");style.rel="stylesheet";
  style.href=new URL("../css/walk-review.css",import.meta.url);
  document.head.append(style);
  walkingReview.api.mood("blue");
}

// Expose clean debug & plugin API on window for devtools / future feature modules
window.VICE_GRID = {
  build: "3D 4.4.1 · World Physics QA",
  state,
  graphicsDiagnostics:()=>view3d.diagnostics(),
  realismReport:()=>view3d.realismReport?.()??{status:state.realismAssets?"loading":"disabled"},
  districtReport:()=>view3d.districtReport?.()??{status:state.realismAssets&&state.districtAssets?"loading":"disabled"},
  ...(walkingReview ? {walkingReview:walkingReview.api} : {}),
  events,
  hud,
  minimap,
  selectWeapon: (idx) => selectWeapon(state, idx),
  setPlayerAppearance: (partial) => setPlayerAppearance(state, partial),
};


let lastTime = performance.now();

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  // A native lifecycle pause does not overwrite the game/menu pause state.
  if (ios?.blocking()) { walkingReview?.pause(); requestAnimationFrame(tick); return; }
  // Do not advance simulation behind the loading/error overlay.
  if (!view3d.ready()) { walkingReview?.pause(); requestAnimationFrame(tick); return; }
  if (hud.isMenuOpen()) { walkingReview?.pause(); input.sample(state,0); hud.update(); minimap.render(state,canvas); requestAnimationFrame(tick); return; }
  walkingReview?.sample(now);
  state.time += dt;

  input.sample(state,dt);
  view3d.prepareInput(dt);

  // Update gameplay systems
  updatePlayer(state, input, dt, canvas);
  updateVehicles(state, input, dt);
  // Resolve the center ray after movement/collision, before firing.
  view3d.prepareShot(dt);
  updateWeapons(state, input, dt);
  updateEnemies(state, dt);
  updateEffects(state, dt);
  if (!state.paused && !state.gameOver) features.update(dt);
  ios?.update();

  // Smooth camera follow + screen shake
  const targetZoom = (state.player.inVehicleId !== null ? 0.86 : 1.04) * input.cameraScale;
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 4);
  state.camera.x += (state.player.x - state.camera.x) * Math.min(1, dt * 7);
  state.camera.y += (state.player.y - state.camera.y) * Math.min(1, dt * 7);
  if (state.camera.shake > 0) {
    state.camera.shake = Math.max(0, state.camera.shake - dt * 28);
  }
  if (state.damageFlash > 0) {
    state.damageFlash = Math.max(0, state.damageFlash - dt);
  }

  view3d.render(dt);
  hud.update();
  minimap.render(state, canvas);

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
