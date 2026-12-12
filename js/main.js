// Core bootstrap & game loop for VICE GRID VI

import { create3DView } from "./render3d/view.js";
import { createFeatureRuntime } from "./core/features.js";
import { createInitialState } from "./core/state.js";
import { createInput } from "./core/input.js";
import { events } from "./core/events.js";
import { generateWorld, renderWorld } from "./map/map.js";
import { updatePlayer, renderPlayer, setPlayerAppearance } from "./player/player.js";
import { updateWeapons, renderWeapons, selectWeapon } from "./weapons/weapons.js";
import { spawnInitialVehicles, updateVehicles, renderVehicles } from "./vehicles/vehicles.js";
import { updateEnemies, renderEnemies } from "./npcs/enemies.js";
import { updateEffects, renderGroundEffects, renderTopEffects } from "./effects/effects.js";
import { createMinimap } from "./ui/minimap.js";
import { createHud } from "./ui/hud.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// Initialize core game state & world
const state = createInitialState();
generateWorld(state);
spawnInitialVehicles(state);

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

// Expose clean debug & plugin API on window for devtools / future feature modules
window.VICE_GRID = {
  state,
  events,
  hud,
  minimap,
  selectWeapon: (idx) => selectWeapon(state, idx),
  setPlayerAppearance: (partial) => setPlayerAppearance(state, partial),
};

events.emit("hud:toast", "WELCOME TO VICE GRID VI — 10 GUNS UNLOCKED!");

let lastTime = performance.now();

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.time += dt;

  input.sample(state,dt);
  view3d.prepareInput(dt);

  // Update gameplay systems
  updatePlayer(state, input, dt, canvas);
  updateVehicles(state, input, dt);
  updateWeapons(state, input, dt);
  updateEnemies(state, dt);
  updateEffects(state, dt);
  if (!state.paused && !state.gameOver) features.update(dt);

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

  if (!view3d.render(dt)) renderFrame();
  hud.update();
  minimap.render(state, canvas);

  requestAnimationFrame(tick);
}

function renderFrame() {
  const { camera } = state;
  const shake = input.cameraShake ? camera.shake : 0;
  const shakeX = (Math.random() - 0.5) * shake;
  const shakeY = (Math.random() - 0.5) * shake;

  const halfW = canvas.width / 2 / camera.zoom;
  const halfH = canvas.height / 2 / camera.zoom;
  const view = {
    minX: camera.x - halfW - 60,
    maxX: camera.x + halfW + 60,
    minY: camera.y - halfH - 60,
    maxY: camera.y + halfH + 60,
  };

  ctx.save();
  ctx.fillStyle = "#090714";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.translate(canvas.width / 2 + shakeX, canvas.height / 2 + shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  renderWorld(ctx, state, view);
  renderGroundEffects(ctx, state);
  renderVehicles(ctx, state, view);
  renderEnemies(ctx, state, view);
  renderPlayer(ctx, state);
  renderWeapons(ctx, state);
  renderTopEffects(ctx, state);
  features.render(ctx, view);
  input.renderMobilePath(ctx);

  ctx.restore();

  // Hit flash overlay
  if (state.damageFlash > 0) {
    ctx.fillStyle = `rgba(255, 35, 85, ${state.damageFlash * 0.65})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

requestAnimationFrame(tick);
