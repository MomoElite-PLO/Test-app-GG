// Curated map-only destinations. The grid, road centerlines and shared schemas are unchanged.
import { CELL_SIZE } from "../core/config.js";

export const OPEN_SITES = Object.freeze({
  "6,2": "park", "2,2": "plaza", "1,3": "market", "6,8": "sports",
  "2,8": "rail", "8,6": "beachPlaza",
});
export const LUXURY_SITES = Object.freeze(["7,1","7,2","8,1"]);
export const siteKey = (x,y) => Math.floor(x/CELL_SIZE)+","+Math.floor(y/CELL_SIZE);
export const getSite = (col,row) => OPEN_SITES[col+","+row] || null;
export const isLuxury = (col,row) => LUXURY_SITES.includes(col+","+row);

// Apply only to the generated building list. Never change the RNG sequence, pads,
// barrel records, world dimensions, road intersections or spawn coordinates.
// Open sites remove buildings; luxury sites inset their existing rectangular footprints.
export function curateBuildings(buildings) {
  return buildings.filter(b=>!OPEN_SITES[siteKey(b.x,b.y)]).map(b=>{
    if(!LUXURY_SITES.includes(siteKey(b.x,b.y)))return b;
    const inset=Math.min(24, Math.floor(Math.min(b.w,b.h)*.13));
    return {...b,x:b.x+inset,y:b.y+inset,w:b.w-2*inset,h:b.h-2*inset};
  });
}
