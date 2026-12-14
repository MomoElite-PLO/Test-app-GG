// Small, bounded local cosmetic profiles: no stats or handling state.
import { COAST_PAINT } from "../environment/walkingProgress.js";
import { VEHICLE_CATALOG } from "./vehicleCatalog.js";

export const PAINTS = Object.freeze({"":"Factory", "#ed5e74":"Coral", "#36b8ae":"Lagoon", "#1e2e50":"Midnight", "#a385db":"Blue Hour", "#ffcb72":"Sunset Gold", [COAST_PAINT]:"Coastal Amber"});
export const TRIMS = Object.freeze({"":"Factory", "#23222b":"Carbon", "#bac7cb":"Satin Silver", "#ba8a59":"Bronze"});
export const WHEELS = Object.freeze({"":"Factory", classic:"Heritage five-spoke", turbine:"Turbine", split:"Split spoke", luxury:"Grand Touring"});
const models = new Set(VEHICLE_CATALOG.map(m => m.id));
export const FAVORITE_LIMIT = 6;
export function sanitizeBuild(data) {
  if (!data || !models.has(data.modelId)) return null;
  const value = (key, allowed) => typeof data[key] === "string" && Object.hasOwn(allowed,data[key]) ? data[key] : "";
  return {modelId:data.modelId,paint:value("paint",PAINTS),trim:value("trim",TRIMS),wheel:value("wheel",WHEELS)};
}
export function garageState(value={}) {
  const favorites = Array.isArray(value?.favorites) ? value.favorites.slice(0,FAVORITE_LIMIT).map(sanitizeBuild).filter(Boolean) : [];
  const equipped = {};
  for (const modelId of models) {
    const build = sanitizeBuild(value?.equipped?.[modelId]);
    if (build?.modelId === modelId) equipped[modelId] = build;
  }
  return {favorites,equipped};
}
export const unlockTier = (build) => build?.paint === "#ffcb72" || build?.wheel === "luxury" ? 3 : build?.paint === "#a385db" || build?.trim === "#ba8a59" ? 1 : 0;
export const buildSignature = (build) => build ? [build.modelId,build.paint,build.trim,build.wheel].join(":") : "";
