// Top-left 10x10 radar minimap + expandable full tactical map

import { WORLD_SIZE, GRID_COLS, GRID_ROWS, CELL_SIZE } from "../core/config.js";
import { getDistrictAt, getDistrictForCell, getGridLabelAt } from "../map/districts.js";

export function createMinimap() {
  const miniCanvas = document.getElementById("minimap-canvas");
  const miniCtx = miniCanvas.getContext("2d");
  const fullCanvas = document.getElementById("fullmap-canvas");
  const fullCtx = fullCanvas.getContext("2d");
  const districtEl = document.getElementById("district-label");
  const gridEl = document.getElementById("grid-label");
  const fullModal = document.getElementById("fullmap-modal");

  function drawCityMap(ctx, size, state, mainCanvas) {
    const scale = size / WORLD_SIZE;
    ctx.clearRect(0, 0, size, size);

    // District tiles
    const tile = size / GRID_COLS;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const d = getDistrictForCell(c, r);
        ctx.fillStyle = c === 9 ? "#0f7a96" : d.ground;
        ctx.fillRect(c * tile, r * tile, tile, tile);
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 1;
        ctx.strokeRect(c * tile, r * tile, tile, tile);
      }
    }

    // Buildings silhouette
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    for (const b of state.world.buildings) {
      ctx.fillRect(b.x * scale, b.y * scale, Math.max(2, b.w * scale), Math.max(2, b.h * scale));
    }

    // Downtown pads
    for (const pad of state.world.pads) {
      ctx.fillStyle = pad.color;
      ctx.beginPath();
      ctx.arc(pad.x * scale, pad.y * scale, size > 200 ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemy blips
    const flash = Math.floor(state.time * 8) % 2 === 0;
    for (const e of state.enemies) {
      if (!e.alive || e.type === "civilian") continue;
      if (e.type === "police" || e.type === "swat") {
        ctx.fillStyle = flash ? "#ff2b55" : "#26b7ff";
      } else {
        ctx.fillStyle = "#b84dff";
      }
      ctx.beginPath();
      ctx.arc(e.x * scale, e.y * scale, size > 200 ? 4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Current zoomed camera quadrant outline
    const vw = (mainCanvas.width / state.camera.zoom) * scale;
    const vh = (mainCanvas.height / state.camera.zoom) * scale;
    const vx = state.camera.x * scale - vw / 2;
    const vy = state.camera.y * scale - vh / 2;
    ctx.strokeStyle = "rgba(0, 240, 255, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, vw, vh);

    // Player cone + dot
    const px = state.player.x * scale;
    const py = state.player.y * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(state.player.angle);
    ctx.fillStyle = "rgba(0, 240, 255, 0.35)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, size > 200 ? 22 : 13, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#00f0ff";
    ctx.beginPath();
    ctx.arc(px, py, size > 200 ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  return {
    render(state, mainCanvas) {
      districtEl.textContent = getDistrictAt(state.player.x, state.player.y).name;
      gridEl.textContent = getGridLabelAt(state.player.x, state.player.y);
      drawCityMap(miniCtx, miniCanvas.width, state, mainCanvas);
      if (!fullModal.classList.contains("hidden")) {
        drawCityMap(fullCtx, fullCanvas.width, state, mainCanvas);
      }
    },
    toggleFullMap() {
      fullModal.classList.toggle("hidden");
    },
    closeFullMap() {
      fullModal.classList.add("hidden");
    },
  };
}
