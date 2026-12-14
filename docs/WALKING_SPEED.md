# VICE GRID VI 4.3 — Walking Speed

This draft builds the Ocean Drive reference walk from **The City at Walking Speed** concept book. It starts from the tested 4.2 iPhone branch. No changes are made to `main`, the default launch location, iOS signing, or the existing world seed.

## What to look for

- **Crosswalk:** pale sidewalk slabs, utility patches, flush tactile details, curb ramp geometry, gutter and drain, and scuffed zebra stripes. The detail kit continues for two adjacent blocks without adding new obstacles.
- **Café:** rounded cream Art Deco corner, green tile with grout and chipped color, striped canvas, recessed glass and genuine shallow interior furniture. Contrast the neighboring shutters and lobby.
- **Passage and shoreline:** blue service door, conduit, sconce, cart, and lighter passage opening; return to the same block using the other crossing. The broad composition and the original concept palette are art targets, not pixel-for-pixel screenshots.
- **On foot:** planted footfalls, idle and turn variation, walk camera sway with an off switch in Camera & Graphics, shoulder switching and automatically lowered equipment when you are just walking.
- **Street sound and life:** two locally weighted ambient beds, surface-dependent footfalls, café and delivery routines, a crossing walker, subtle wind and closing-time differences. Street Sound controls are in Start → Settings. Navigation works without audio.
- **Explore at your own pace:** read the café’s order, take the detour to the overlook, stamp the scenic postcard, and optionally return for Coastal Amber in Motor Studio. No countdown or mandatory waypoint. After closing time, the note changes. Previously earned rewards don’t pay twice.
- **Lighting:** explore late afternoon, blue hour, clear night, and light drizzle from World & Graphics. Turn wet effects off for contrast, or enable the brighter-night setting. The strongest local warmth is near the windows; the whole block should not be neon.

## Playing and reviewing

On the ordinary game map, head east to Ocean Drive and find the coastal block beside the north crossing at the café. In a **local browser preview only**, append `?walk=1` to the served URL to start directly at the reference crosswalk in blue hour. It preserves normal movement. This flag intentionally has no special behavior in the iOS app. If scene inspection is required, the existing debug namespace exposes the opt-in `VICE_GRID.walkingReview` with `anchors()`, `pose(id)`, `mood(name)`, `clean(true)`, and `startFrameSample()/endFrameSample()`. Posed screenshots are inspection checkpoints, not proof of travel between them.

Use the existing [Xcode sync steps](../mobile/ios/README.md) on this branch. No App Store release or signed app is part of this PR.

## Sign-off checklist

1. Follow the loop at normal walking speed with the HUD quiet. Check that the café and overlook are identifiable without a waypoint.
2. Run the same loop in dry afternoon, blue hour, clear night and light drizzle. Check that crossing edges, the player and doorway stay readable on an iPhone.
3. Stop and turn by a wall. Walk from concrete to asphalt and boardwalk. Listen for sensible footfall/ambient transitions; repeat with sound off.
4. Find the postcard through exploration, claim Coastal Amber, and check that profile state is durable across restart and safe to revisit.
5. Time frame pacing cold and after about ten minutes on iPhone, with both landscape orientations and offline. A steady 30 fps is an initial target, not a verified device result. Document stalls, battery/thermal behavior, and where details need to be reduced.
