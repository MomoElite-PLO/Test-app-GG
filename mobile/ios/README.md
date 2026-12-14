# VICE GRID VI for iPhone

This experimental iOS target packages the same Babylon.js 3D game as the website. It does not start a separate game engine, add a 2D mode, or load GitHub Pages inside the app. The website still uses the repository root and needs no Node installation or iOS build step. Shared game updates live at the root; the optional native haptics and app lifecycle bridge live only in this target.

## Open in Xcode

On a Mac with an Xcode version supported by Capacitor 8 and Node 22+, from the repository root:

```sh
cd mobile/ios
npm ci --ignore-scripts
npm run ios:open
```

This stages the latest game from your checkout, adds the two version-matched Babylon scripts locally, and syncs the Xcode project. Choose a simulator and press Run. For a physical iPhone, select your team in Signing & Capabilities and change the bundle identifier if needed. Do not commit personal signing settings. Run the same command again to pick up shared game changes. Never edit www or the copied Xcode public directory by hand.

Saves use the game's existing local storage inside the app. Safari and the app store saves separately; installing the app does not import existing Safari saves. The iPhone app also offers a separate local last-safe-location checkpoint, without restoring a transient vehicle, pursuit, or in-progress activity.

## Before merging or releasing

- On an iPhone, launch in airplane mode; check that the city, menus, and character load.
- Check landscape with the notch on either side, move and look simultaneously, then enter a car, drive, exit and enter again.
- Verify audio after first touch, background/resume, minimap, save and relaunch, and frame pacing in a busy neighborhood.
- Run the root test suite and confirm that the website is unchanged. Original app icon and launch artwork are checked in. The optional artwork generator in tools/generate-art.py uses Pillow, Bebas Neue and DM Mono (both SIL Open Font License); those fonts are not bundled in the iPhone app. No App Store submission or release has been configured.

