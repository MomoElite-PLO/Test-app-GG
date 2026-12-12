import { WORLD_SIZE } from "../core/config.js";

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
