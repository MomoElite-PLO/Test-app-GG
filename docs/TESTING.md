# Regression testing

Run Node 22+ from repository root: npm test. No npm install required. Built-in node:test checks module imports/cycles, feature lanes, seeded world, weapon catalog, persistence, wanted state, vehicles, pickups and feature hooks.

Serve locally: python3 -m http.server 8000; open http://localhost:8000. Do not use file://. Test a clean and existing saved profile.

Browser checklist (desktop and phone-sized viewport; actual iPhone touch test when available):
- Page loads without console/module errors; city and HUD render.
- Movement, aiming, all ten weapon slots, projectiles, collisions, health, armor, respawn.
- Enter/exit a car, drive against buildings, vehicle damage and camera tracking.
- Wanted stars increase and clear, pickups and save survive reload.
- Minimap/full map, weapon drawer, sound, plugin modal and touch input.
- Record viewport/browser/commit, console errors, actual screenshots and performance observations.
- Repeat after each integration merge; check relative assets on deployment subpath.

Do not merge until tests pass and manual checks are recorded. No automatic workflow execution or paid services introduced by this PR.
