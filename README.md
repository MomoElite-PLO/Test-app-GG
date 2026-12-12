# VICE GRID VI (Modular Web Game)

A mobile-friendly third-person 3D neon city sandbox built with Babylon.js, vanilla HTML, CSS, and native ES Modules — ready for **GitHub Pages** and **parallel AI development** across Git branches.

## Quick Upload to GitHub Pages

1. Unzip `vice-grid-vi-modular.zip` on your computer.
2. Open your repository on GitHub (e.g., `Test-app-GG`).
3. Click **Add file → Upload files** and drag the **contents inside** the `vice-grid-vi/` folder (`index.html`, `README.md`, `ARCHITECTURE.md`, `css/`, `js/`) onto the page so `index.html` sits in the root of your repo.
4. Click **Commit changes** to `main`.
5. Go to **Settings → Pages**, set **Branch** to `main` and folder to `/ (root)`, and click **Save**.
6. Wait ~60 seconds and open your live game URL on desktop or phone!

## Local Preview Note (ES Modules)

Because this project uses modern ES Modules (`<script type="module">`), browsers block module imports if you double-click `index.html` directly via `file://`. To preview locally on your computer before pushing to GitHub, run any tiny local server inside the folder:

```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000` in your browser (or just open the folder in Google Antigravity / VS Code Live Server).

## Controls

- **Desktop:** `WASD` / Arrow keys to move & drive, right-drag or Q/R to orbit, mouse click to aim and shoot, `1-9` & `0` (or scroll wheel) to switch weapons, `E` to enter/exit cars, `M` for full city map.
- **Mobile:** Left thumbstick to move/steer, drag free right-side screen to look, hold FIRE (drag to look while firing), AIM for shoulder view, CAM for SMART/FREE/FOLLOW; optional twin-stick in HUD, `CAR` button to enter/exit vehicles, tap minimap for full tactical view.

## Architecture v2 development
See [architecture](ARCHITECTURE.md), [AI instructions](AGENTS.md), [module contracts](docs/MODULE_CONTRACTS.md) and [parallel workflow](docs/PARALLEL_WORKFLOW.md). Run `npm test` with Node 22+ (no installation required). See [testing checklist](docs/TESTING.md). Main remains the deployment source.

### Mobile V2.2
LOCKED camera is the default: swipe to turn the character and center aim together, left stick to strafe or backpedal, hold/drag the large FIRE pad, tap AIM for closer view. CAM can select legacy modes. LAYOUT repositions buttons.
