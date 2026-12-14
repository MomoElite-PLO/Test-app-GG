# Ocean Drive expansion review
This draft builds on the sourced-asset pilot (7f8546c), not main. It changes only visual presentation around selected streets and adds scenic objects. The existing traffic, driving, navigation, map, collision layout, save data, controls, and Capacitor wrapper remain shared.

## What's in the world
- Along Ocean Drive: a recessed Tevy storefront, five separately fitted Miami Street Kit buildings, and new Innerscene road and junction surfaces. The original walkable sidewalks, building footprints, and road logic stay authoritative.
- At the pier, a shallow 3D deck now follows the existing walkable footprint. The imported shore has open water between it and the pier. Background actors are kept on allowed surfaces, and palms are kept off the deck and out of the water.
- Off the entertainment pier: the complete Miami Beach Deco Drive source scene. Its 953 original placements are kept with repeated meshes instanced. It is a shoreline vista, not newly playable terrain.
- Elsewhere: the red Sports Coupe, DUNEWORKS 827, Wedding Palace, Grinwick and Ratchet 07 as non-interactive scenery staged in open lots or curbside; the catalog airplane makes occasional ambient passes. Animated source groups on Ratchet are preserved, with one chosen ambient animation when available.
- Two transparent substitutions: the catalog's unbranded Neon Current EV replaces the branded Porsche study (third-party branding clearance not verified), and Mint's Auto Repair Garage fills the requested Carshack role (exact catalog item not located).
- Companion sources: [Scenery sources](DISTRICT_ASSET_PROVENANCE.md), [cameo sources](../assets/realism/cameos/SOURCES.md). The game credits the adapted Miami Beach scene in **ART CREDITS**.

## Try it
The new scene is enabled by default on this draft. Normal controls are unchanged. Browser-only review mode at `?walk=1` exposes named camera anchors through `VICE_GRID.walkingReview.anchors()` and a deterministic flyby in `VICE_GRID.walkingReview.flyby()`. Append `&district=0` to retain the prior sourced-asset pilot while disabling the expansion. These flags do not write to saved state. If the engine enters compatibility recovery, scenery is disabled rather than letting an optional model prevent the base game from loading.

Offline packages use the pinned Babylon renderer, local decoded GLBs, and no live asset URLs. Browser and unsigned Xcode checks do not establish physical iPhone frame rate, heat, or touch feel; profile the walk and the waterfront before merging.
