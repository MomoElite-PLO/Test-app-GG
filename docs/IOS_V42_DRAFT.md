# VICE GRID VI 4.2 — iPhone draft

The iPhone target remains a landscape shell around the same Babylon.js game. This batch does not merge or release the application or change the GitHub Pages setup.

| Upgrade | Where to verify |
| --- | --- |
| Car interaction | Board from beside a parked vehicle, drive, exit, repeat. Move the car if neither side has a safe exit. |
| Two-thumb touch | Settings → Touch controls. While steering, hold gas and drag the same finger to look. Cancel a held pointer and confirm the pedal resets. |
| Frame pacing | Explore → World & graphics → Automatic, Smooth, Balanced, and Showcase. Track a repeatable run rather than comparing screenshots only. |
| Compact HUD and GPS | On foot, verify the idle HUD stays out of the way; open the map and set a route; enter a car and check the speed and next-turn display. |
| Ocean Drive showcase | Compare storefront interiors and curbside art at sidewalk and behind-car height. |
| District routines | Observe café walkers and a beach cruiser near Ocean Drive, dock activity, and crossings Downtown. These visual routines don't affect traffic collisions. |
| Motor Studio | Customize a real model and preview it under both lighting modes. Save a favorite, equip it, get into that model, and relaunch to verify persistence. |
| Lighting and rain | Switch to Late afternoon, Blue hour, and Night; check that the wet effects toggle changes the visuals without changing handling. |
| City activities | Start Courier, Postcards at Dusk, and Clean Drive. Photos are in-game route stamps, not image exports. Test the payout, repeat payout, unlocks, cancellation, and a reload. |
| iPhone shell | Original launch art, native optional haptics, safe-point Continue, and pause/input/audio handling across lock and foreground. An active car or activity isn't restored from a checkpoint. |

Run `npm test` at the root and sync through the instructions in `mobile/ios/README.md`. The branch has a separate Xcode unsigned simulator compile check. Actual device validation is still required for GPU performance, WKWebView interaction, haptics, lifecycle and safe-area coverage; this is not a signed iPhone build.
