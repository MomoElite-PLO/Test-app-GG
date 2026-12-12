# VICE GRID VI — Architecture v2

Mobile-friendly third-person Babylon.js game with planar world simulation, native browser ES modules and zero-build GitHub Pages deployment. Root index.html loads js/main.js. Babylon.js is version-pinned and loaded at startup; Canvas helpers remain for ground atlas, minimap and previews.

## Module ownership
| Lane | Responsibility |
| --- | --- |
| js/render3d | Babylon scene, camera, coordinate mapping, engine loading and 3D presentation |
| js/core | Bootstrap, shared state/config, input, event bus, feature registry, cross-system combat |
| js/map | Seeded world generation, districts, roads/buildings, renderer |
| js/player | Movement, appearance, health, respawn, future inventory/progression |
| js/weapons | Catalog, selection, projectile simulation/rendering, future attachments |
| js/vehicles | Vehicle catalog, driving, entry/exit, renderer |
| js/npcs | Civilians, gangs, NPC AI and spawning (including existing police NPC behavior) |
| js/police | Wanted heat, escalation, decay; future pursuit AI |
| js/effects | Particles, shockwaves, ground/top effects |
| js/physics | Shared collision queries and resolution |
| js/economy | Pickups, future purchases/rewards/shops |
| js/missions | Future objectives and mission progression |
| js/environment | Future atmosphere, weather and day/night |
| js/audio | Procedural audio, future sound assets |
| js/persistence | Save/load and compatibility |
| js/ui | HUD, minimap, menus; CSS in css/ |
| assets | Licensed static resources |
| tests | Unit and regression tests |

Legacy js/entities/* and js/core/audio.js are compatibility exports. Selected public functions retain their former exports. New code should import the canonical owner. Police spawning and steering still live in NPCs; future extraction must preserve behavior. Shared state remains mutable; rules below are logical boundaries, not security isolation.

## Feature extensions
Each lane exports an array named features from its features.js. Add an entry in your own lane rather than modifying main.js:
```js
export const features = [{
  id: "map:landmarks",
  init({ state, events, hud }) {
    const off = events.on("hud:toast", message => { /* optional listener */ });
    // hud.registerHudAction({ id: "map-landmarks", label: "MAP+", onClick() {} });
    return { update(dt) {}, render(ctx, view) {}, dispose() { off(); } };
  }
}];
```
Init runs once after baseline world, HUD and input. Update hooks run after baseline simulation when not paused or game over; legacy Canvas render hooks are retained for compatibility but are not invoked by the 3D-only game loop; 3D effects require scene integration. Render must not mutate simulation. IDs are namespaced and unique. New layers, initialization order or shared interface changes require integration review. Use scoped CSS and dynamic HUD slots.

## Parallel development
Read AGENTS.md and docs/MODULE_CONTRACTS.md. Work from an approved baseline, one short-lived branch and one assigned lane per task. Core, root HTML, global CSS, state/event schemas, asset manifest and contracts are integration-owned. Merge one PR at a time into an integration branch; rerun tests after each merge. Main is the approved deployment source. A clean Git merge does not prove compatibility.

See docs/GAME_DESIGN.md, docs/VISUAL_STANDARDS.md, docs/TESTING.md, docs/PARALLEL_WORKFLOW.md and docs/ROADMAP.md.
