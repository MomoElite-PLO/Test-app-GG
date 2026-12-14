# Ocean Drive collision phase 1
Base: 12c15230442a6070350a5cd17a8df906f5cd4b9d; target: feature/vice-grid-ocean-drive-expansion. Scope: shared physics and vehicle movement plus tests. No core, rendering, controls, assets, dependency, workflow, state/save schema or event payload changes.
- Continuous oriented chassis sweep against other vehicles, including visible wrecks. Stop before contact; preserve wall/terrain response and existing collision event.
- Steering checked in small angular increments against other chassis and existing terrain.
- Embedded actor ejection chooses a usable rectangle face; world-aware fallback avoids returning actors to invalid previous positions, including water. Player and NPC already call both shared functions.
- No full rigid-body dynamics, car pushing, reverse control, NPC route planning, or imported-prop collision proxies in this phase. Those need separate review.
- 13/13 targeted assertions passed in an isolated JavaScript harness using the actual selected source functions and stubbed audiovisual/event/combat dependencies. New Node tests: tests/collision-phase1.test.js. Full npm test and interactive browser/iPhone testing not run in this environment; run before merge. Current iOS CI push trigger does not cover this fix branch.
- Verify sustained acceleration into parked/moving/wrecked cars, diagonal side-swipes and steering beside parked cars; walk along walls and recover an embedded player/NPC near water. Test entry/exit and terrain bridges on actual device.
