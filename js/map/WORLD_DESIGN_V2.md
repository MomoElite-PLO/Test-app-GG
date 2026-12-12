# World design V2 — integration handoff
The 4,160 × 4,160 grid, district IDs, road centerlines, public map exports, seed, pads, existing barrel data and shoreline coordinate are retained. Open sites remove nine generated building rectangles in six blocks; luxury sites inset existing footprints only. Existing rectangular collision consumers continue to read world.buildings. This is a geometry change and requires integration review before merge.

## Coordinates (zero-based column,row)
- 6,2: Vice Central Park (walk-over decorative splash fountain, not a deep lake)
- 2,2: Plaza del Sol
- 1,3: Sol Market Annex
- 6,8: Vice Sports Complex
- 2,8: Abandoned Rail Yard
- 8,6: Ocean Beach Club
- 7,1; 7,2; 8,1: Millionaire's Row
- Eastern coast: Sunset Entertainment Pier, Royal Vice Marina, Sunset Lighthouse

## Deferred coordinated work
- Genuine inland canals, lakes, harbor, water boundaries, bridge traversal, road rerouting, roundabouts and pedestrian-only corridors: agree on map/physics/vehicle/NPC navigation contract first.
- Existing shore movement clamp is unchanged; no swimming or boat mechanics. Piers are art, not a new water traversal system.
- Market, rail, lifeguard and park props are visual and nonblocking. Physical obstacles require explicit collision design and review.
- Minimap/GPS already consumes building geometry and selectLandmarks; open-site names, coastal locations, terrain and eventual road/water polygons require UI coordination.
- Actual traffic AI, ship movement, interactive rides, shops, hospital respawn and police behavior are out of scope.
- Shared day/night, weather, wind and lighting systems belong to environment lane.
- Run npm test (Node 22+), node --test js/map/tests/world-design.test.js, and actual desktop/phone browser tests before approval. Inspect collision consistency and mobile FPS, especially near the park and coast.
