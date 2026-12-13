# V3.2 + V3.4 — Ocean Drive & Living City
Base 6713db2 (merged V3.1). Branch feature/npc-ocean-drive-v34. Requested combined visual release. No movement, projectile, AI spawn count, collision, persistence or road network changes.

## Population
40 district civilian presets (8 each), 10 gang, 6 police, 4 tactical. Stable appearance per entity across renderer culling and district boundaries, hashed independent body/face/skin/hair/beard/glasses/footwear, subtle height and gait variation. Skirts/dresses, aprons, coveralls, uniforms, reflective vest strips, coat hems, backpacks, shoulder bags, cases, cameras, radios, tools, chains and watches are original skinned geometric accessories. No new AI behavior; idle head/torso motion is cosmetic. Existing 25-joint rig, LOD and controls preserved. Height visual range .94–1.06; existing simplified hit bounds unchanged.

## City art
Original chunked vertex-color meshes, separate glass and shared 2048x1024 signage atlas. Replaces basic building shell art citywide while preserving seeded rectangles and heights; softened corners, spaced windows, frames, sills, cornice and district palettes. Detailed store exteriors (not enterable): 12 original names and designs, six showcase bays on eastern frontages of two existing col-8 buildings at rows 3–4, six additional shops placed by district. Faux depth panels, door hardware, product displays, awnings, small lamps, accent trims and balcony rails. Road center at x=3744, y=1248–2080; GPS landmark at x=3744,y=1664. Walkable road network unchanged. Raised curbs and pavers, lane paint, crosswalks, pavement patches, drains, tactile tiles, promenade, sculpted palms, benches, planters, bins, café seating, menu boards, lamps, hydrants, decorative signals and gateway signs. Decorative objects are not colliders and may be traversed; no false claim of traffic signal functionality. Exact placement varies with clearance. Showcase road detail is included to support V3.4; full citywide V3.3 sidewalk/road reconstruction and V3.5 lighting remain separate. No external artwork, texture purchases or dependencies.

## Verified seeded-world statistics
{
  "shops": 12,
  "showcase": 6,
  "props": {
    "bench": 6,
    "palm": 5,
    "planter": 8,
    "lamp": 8,
    "bin": 4,
    "cafe": 6,
    "menu": 4,
    "hydrant": 2,
    "signal": 2
  },
  "chunks": 56,
  "triangles": 105050
}
## Test evidence
17 focused isolated JS checks passed (7 new + 10 existing character art), including 180 NPC mesh variants, seeded plan, prop clearance, immutable world, chunk geometry and legacy Canvas tests. The harness evaluates source with module imports removed and a simple building-clearance stub for world generation. Full native npm suite, real Babylon GPU render, actual Safari screenshots and iPhone frame-rate not verified. Preview quality, text orientation, exact materials, visual overlap and real performance need device review. Version 3d-3.4.0. No merge or deployment.

A strict-mode simulated Babylon atlas/mesh lifecycle check passed after correcting an undeclared context binding. 18 focused checks total. Node v22.16.0 present; git ls-remote failed DNS for github.com in this session. Actual native npm and GPU/device validation remain outstanding.
