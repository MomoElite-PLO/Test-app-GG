// 10x10 Vice Grid City generator, district lookups, collision helpers, and renderer

import {
  GRID_COLS,
  GRID_ROWS,
  BLOCK_SIZE,
  ROAD_WIDTH,
  CELL_SIZE,
  WORLD_SIZE,
  DISTRICTS,
} from "../core/config.js";

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDistrictForCell(col, row) {
  if (col >= 8) return DISTRICTS.OCEAN_BEACH;
  if (col >= 3 && col <= 6 && row >= 3 && row <= 6) return DISTRICTS.DOWNTOWN;
  if (col <= 2 && row <= 5) return DISTRICTS.LITTLE_HAVANA;
  if (col <= 3 && row >= 6) return DISTRICTS.DOCKS;
  return DISTRICTS.SUBURBS;
}

export function getDistrictAt(x, y) {
  const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_SIZE)));
  const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_SIZE)));
  return getDistrictForCell(col, row);
}

export function getGridLabelAt(x, y) {
  const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_SIZE)));
  const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_SIZE)));
  const letter = String.fromCharCode(65 + col);
  return `${letter}${row + 1}`;
}

export function generateWorld(state) {
  const rng = mulberry32(202606);
  const buildings = [];
  const palms = [];
  const pads = [];
  const barrels = [];

  const oceanX = 9 * CELL_SIZE + ROAD_WIDTH * 0.5 + 40;
  state.world.oceanX = oceanX;

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const bx = col * CELL_SIZE + ROAD_WIDTH / 2;
      const by = row * CELL_SIZE + ROAD_WIDTH / 2;
      const district = getDistrictForCell(col, row);

      // Col 9 is beachfront sand & ocean waves
      if (col === 9) {
        for (let p = 0; p < 3; p++) {
          palms.push({
            x: bx + 18 + rng() * 64,
            y: by + 24 + rng() * (BLOCK_SIZE - 48),
            r: 16 + rng() * 7,
          });
        }
        continue;
      }

      // Downtown Plaza Hub (4,4): Safe House & Ammu-Nation Pads
      if (col === 4 && row === 4) {
        pads.push({
          id: "safehouse",
          label: "SAFE HOUSE",
          color: "#4dff9b",
          x: bx + 85,
          y: by + 160,
          r: 40,
        });
        pads.push({
          id: "ammunation",
          label: "AMMU-NATION",
          color: "#ffcf33",
          x: bx + 235,
          y: by + 160,
          r: 40,
        });
        palms.push({ x: bx + 34, y: by + 34, r: 17 });
        palms.push({ x: bx + BLOCK_SIZE - 34, y: by + 34, r: 17 });
        palms.push({ x: bx + 34, y: by + BLOCK_SIZE - 34, r: 17 });
        palms.push({ x: bx + BLOCK_SIZE - 34, y: by + BLOCK_SIZE - 34, r: 17 });
        continue;
      }

      // Build 1 to 3 structures per block
      const layout = rng();
      const pad = 22;
      const inner = BLOCK_SIZE - pad * 2;
      const pickRoof = () => district.roofs[Math.floor(rng() * district.roofs.length)];

      if (layout < 0.35) {
        // One large landmark block
        buildings.push({
          x: bx + pad + 8,
          y: by + pad + 8,
          w: inner - 16,
          h: inner - 16,
          color: pickRoof(),
          neon: district.accent,
          districtId: district.id,
          hasPool: district.id === "suburbs" || district.id === "ocean_beach",
        });
      } else if (layout < 0.72) {
        // Two buildings separated by an alley
        const horiz = rng() > 0.5;
        if (horiz) {
          const h1 = inner * 0.44;
          buildings.push({
            x: bx + pad,
            y: by + pad,
            w: inner,
            h: h1,
            color: pickRoof(),
            neon: district.accent,
            districtId: district.id,
          });
          buildings.push({
            x: bx + pad,
            y: by + pad + h1 + 32,
            w: inner,
            h: inner - h1 - 32,
            color: pickRoof(),
            neon: district.accent,
            districtId: district.id,
          });
        } else {
          const w1 = inner * 0.44;
          buildings.push({
            x: bx + pad,
            y: by + pad,
            w: w1,
            h: inner,
            color: pickRoof(),
            neon: district.accent,
            districtId: district.id,
          });
          buildings.push({
            x: bx + pad + w1 + 32,
            y: by + pad,
            w: inner - w1 - 32,
            h: inner,
            color: pickRoof(),
            neon: district.accent,
            districtId: district.id,
          });
        }
      } else {
        // Three compact buildings + courtyard
        const half = (inner - 28) / 2;
        buildings.push({
          x: bx + pad,
          y: by + pad,
          w: half,
          h: half,
          color: pickRoof(),
          neon: district.accent,
          districtId: district.id,
        });
        buildings.push({
          x: bx + pad + half + 28,
          y: by + pad,
          w: half,
          h: inner,
          color: pickRoof(),
          neon: district.accent,
          districtId: district.id,
        });
        buildings.push({
          x: bx + pad,
          y: by + pad + half + 28,
          w: half,
          h: half,
          color: pickRoof(),
          neon: district.accent,
          districtId: district.id,
        });
      }

      // Decorative palms in Suburbs & Beach
      if (district.id === "suburbs" || district.id === "ocean_beach") {
        palms.push({ x: bx + 12, y: by + 12, r: 15 });
        palms.push({ x: bx + BLOCK_SIZE - 12, y: by + BLOCK_SIZE - 12, r: 15 });
      }

      // Explosive red barrels in Industrial Docks & alleys
      if (district.id === "docks" || (district.id === "little_havana" && rng() < 0.45)) {
        const count = district.id === "docks" ? 2 : 1;
        for (let b = 0; b < count; b++) {
          const rx = bx + 14 + rng() * (BLOCK_SIZE - 28);
          const ry = by + 14 + rng() * (BLOCK_SIZE - 28);
          if (!pointInAnyBuilding(rx, ry, buildings, 14)) {
            barrels.push({ x: rx, y: ry, r: 12, hp: 30, alive: true });
          }
        }
      }
    }
  }

  state.world.buildings = buildings;
  state.world.palms = palms;
  state.world.pads = pads;
  state.world.barrels = barrels;
}

export function pointInAnyBuilding(x, y, buildings, padding = 0) {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (
      x >= b.x - padding &&
      x <= b.x + b.w + padding &&
      y >= b.y - padding &&
      y <= b.y + b.h + padding
    ) {
      return true;
    }
  }
  return false;
}

export function resolveCircleBuildings(entity, buildings) {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const cx = Math.max(b.x, Math.min(entity.x, b.x + b.w));
    const cy = Math.max(b.y, Math.min(entity.y, b.y + b.h));
    const dx = entity.x - cx;
    const dy = entity.y - cy;
    const distSq = dx * dx + dy * dy;
    const r = entity.radius;
    if (distSq < r * r) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = r - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
    }
  }
  // Keep inside city + shoreline bounds
  entity.x = Math.max(entity.radius + 8, Math.min(WORLD_SIZE - 180, entity.x));
  entity.y = Math.max(entity.radius + 8, Math.min(WORLD_SIZE - entity.radius - 8, entity.y));
}

export function renderWorld(ctx, state, view) {
  const { minX, maxX, minY, maxY } = view;

  // Base asphalt road backdrop
  ctx.fillStyle = "#161623";
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

  // Visible grid cells
  const startCol = Math.max(0, Math.floor(minX / CELL_SIZE));
  const endCol = Math.min(GRID_COLS - 1, Math.ceil(maxX / CELL_SIZE));
  const startRow = Math.max(0, Math.floor(minY / CELL_SIZE));
  const endRow = Math.min(GRID_ROWS - 1, Math.ceil(maxY / CELL_SIZE));

  // Road lane dashes
  ctx.strokeStyle = "rgba(255, 214, 102, 0.28)";
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  for (let c = startCol; c <= endCol + 1; c++) {
    const rx = c * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(rx, minY);
    ctx.lineTo(rx, maxY);
    ctx.stroke();
  }
  for (let r = startRow; r <= endRow + 1; r++) {
    const ry = r * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(minX, ry);
    ctx.lineTo(maxX, ry);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Sidewalks & district blocks
  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      const bx = col * CELL_SIZE + ROAD_WIDTH / 2;
      const by = row * CELL_SIZE + ROAD_WIDTH / 2;
      const district = getDistrictForCell(col, row);

      if (col === 9) {
        // Golden beach sand
        ctx.fillStyle = "#d9b97e";
        ctx.fillRect(bx, by - ROAD_WIDTH / 2, BLOCK_SIZE + ROAD_WIDTH, CELL_SIZE);
        continue;
      }

      ctx.fillStyle = district.ground;
      ctx.fillRect(bx, by, BLOCK_SIZE, BLOCK_SIZE);
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 1.5, by + 1.5, BLOCK_SIZE - 3, BLOCK_SIZE - 3);
    }
  }

  // Animated Ocean Beach water on east edge
  const oceanX = state.world.oceanX;
  if (maxX > oceanX - 40) {
    const waveOffset = Math.sin(state.time * 2.2) * 10;
    ctx.fillStyle = "#0b6e8a";
    ctx.fillRect(oceanX, minY, maxX - oceanX + 40, maxY - minY);

    ctx.fillStyle = "rgba(92, 245, 255, 0.32)";
    ctx.fillRect(oceanX + waveOffset - 8, minY, 18, maxY - minY);
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(oceanX + waveOffset - 12, minY, 6, maxY - minY);
  }

  // Interactive Downtown Pads (Safe House & Ammu-Nation)
  for (const pad of state.world.pads) {
    if (pad.x + 60 < minX || pad.x - 60 > maxX || pad.y + 60 < minY || pad.y - 60 > maxY) continue;
    const pulse = 1 + Math.sin(state.time * 4) * 0.08;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, pad.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = pad.color + "26";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = pad.color;
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = "800 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(pad.label, pad.x, pad.y + 4);
    ctx.restore();
  }

  // Buildings with 2.5D drop shadow & neon rooftop trim
  for (const b of state.world.buildings) {
    if (b.x + b.w + 20 < minX || b.x - 20 > maxX || b.y + b.h + 20 < minY || b.y - 20 > maxY) continue;

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(b.x + 10, b.y + 12, b.w, b.h);

    // Main roof
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Inner rooftop detail
    ctx.fillStyle = "rgba(10, 10, 24, 0.28)";
    ctx.fillRect(b.x + 12, b.y + 12, Math.max(8, b.w - 24), Math.max(8, b.h - 24));

    // Pool or skylight detail
    if (b.hasPool && b.w > 90 && b.h > 90) {
      ctx.fillStyle = "#14d2ff";
      ctx.fillRect(b.x + 22, b.y + 22, 42, 24);
    }

    // Neon rim
    ctx.strokeStyle = b.neon;
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  }

  // Explosive red barrels
  for (const barrel of state.world.barrels) {
    if (!barrel.alive) continue;
    if (barrel.x < minX - 20 || barrel.x > maxX + 20 || barrel.y < minY - 20 || barrel.y > maxY + 20) continue;
    ctx.beginPath();
    ctx.arc(barrel.x, barrel.y, barrel.r, 0, Math.PI * 2);
    ctx.fillStyle = "#e62e3d";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffd166";
    ctx.stroke();
  }

  // Palm trees
  for (const p of state.world.palms) {
    if (p.x < minX - 30 || p.x > maxX + 30 || p.y < minY - 30 || p.y > maxY + 30) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(p.r * 0.6, 0, p.r * 0.65, p.r * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#24b47e";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#8d5b2c";
    ctx.fill();
    ctx.restore();
  }
}
