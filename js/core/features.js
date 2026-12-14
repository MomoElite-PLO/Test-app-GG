import { features as map } from "../map/features.js";
import { features as player } from "../player/features.js";
import { features as weapons } from "../weapons/features.js";
import { features as vehicles } from "../vehicles/features.js";
import { features as npcs } from "../npcs/features.js";
import { features as police } from "../police/features.js";
import { features as effects } from "../effects/features.js";
import { features as physics } from "../physics/features.js";
import { features as missions } from "../missions/features.js";
import { features as economy } from "../economy/features.js";
import { walkingDiscoveryFeature } from "../environment/walkingDiscovery.js";
import { features as environment } from "../environment/features.js";
import { features as audio } from "../audio/features.js";
import { features as persistence } from "../persistence/features.js";
import { features as ui } from "../ui/features.js";
export function createFeatureRuntime(context, descriptors = [map, player, weapons, vehicles, npcs, police, effects, physics, missions, economy, environment, walkingDiscoveryFeature, audio, persistence, ui].flat()) {
  const hooks = [], ids = new Set();
  for (const feature of descriptors) {
    if (!feature || typeof feature.id !== "string" || !feature.id.includes(":") || typeof feature.init !== "function") throw new TypeError("Invalid feature descriptor");
    if (ids.has(feature.id)) throw new Error("Duplicate feature: " + feature.id);
    ids.add(feature.id);
    hooks.push(feature.init(Object.freeze({...context})) || {});
  }
  return {
    update(dt) { for (const h of hooks) h.update?.(dt); },
    render(ctx, view) { for (const h of hooks) { if (!h.render) continue; ctx.save(); try { h.render(ctx, view); } finally { ctx.restore(); } } },
    dispose() { for (const h of [...hooks].reverse()) h.dispose?.(); }
  };
}
