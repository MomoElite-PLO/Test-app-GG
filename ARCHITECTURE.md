# VICE GRID VI — Modular Architecture & Parallel AI Rulebook

This project uses native browser ES Modules (`<script type="module">`) with **zero build tools required**, so it deploys directly to **GitHub Pages** and can be worked on by multiple AI agents (e.g., Gemini in Antigravity + ChatGPT in Codex) on parallel Git branches without stepping on each other.

---

## Folder Lanes (Ownership Boundaries)

When spinning up a parallel feature branch, assign each AI to a specific lane and instruct it **not** to edit files in another branch's lane.

| Lane / Folder | Responsibility | Safe to Sub-Modularize Later? |
| :--- | :--- | :--- |
| `js/core/` | Shared config, `state.js`, `events.js` (EventBus), `audio.js`, `input.js` | Keep edits minimal on feature branches |
| `js/map/` | 10x10 city blocks, districts, landmarks, buildings, collision | Yes (e.g., `districts.js`, `interiors.js`, `weather.js`) |
| `js/player/` | Player movement, stats, appearance/skins, perks, progression | Yes (e.g., `customizer.js`, `perks.js`, `inventory.js`) |
| `js/weapons/` | Weapon catalog, firing, projectiles, attachments, gun workbench | Yes (e.g., `attachments.js`, `reload.js`, `workbenchUI.js`) |
| `js/entities/` | Enemies (civilians/gangs/police/SWAT), vehicles, particles/FX | Yes (e.g., `policeAI.js`, `helicopters.js`, `missions.js`) |
| `js/ui/` | HUD bars, minimap/full map, extensible plugin button/modal slots | Use `hud.registerHudAction()` instead of editing `index.html` |

---

## How to Avoid Merge Conflicts Across Parallel Branches

1. **Register new HUD buttons dynamically instead of editing `index.html`:**
   ```js
   // Inside your feature module (e.g., js/player/customizer.js or js/weapons/workbench.js):
   hud.registerHudAction({
     id: "customizer",
     label: "STYLE",
     onClick: () => hud.openPluginModal("CHARACTER CUSTOMIZER", buildCustomizerDom()),
   });
   ```
2. **Communicate between features with `js/core/events.js`:**
   Use `events.emit(...)` and `events.on(...)` instead of hard-wiring cross-module dependencies.
   Built-in events:
   - `player:shoot`
   - `player:appearanceChanged`
   - `player:wasted`
   - `weapon:changed`
   - `enemy:killed`
   - `wanted:changed`
   - `vehicle:toggle`
   - `explosion`
   - `hud:toast`
3. **Keep `js/main.js` tiny:**
   If you create a new feature module, export a single `initMyFeature({ state, events, hud })` function and add just **one import + one call** inside `js/main.js`.
4. **Add new CSS in a separate file or cleanly scoped block:**
   For large feature UIs, either add scoped class names (e.g., `.customizer-*`, `.workbench-*`) at the bottom of `css/style.css` or inject a feature `<link>` stylesheet.

---

## Example Parallel Branch Prompts

- **Branch 1 (`feature/gun-upgrades` — e.g. ChatGPT Codex):**
  > Read `ARCHITECTURE.md`. Working strictly inside `js/weapons/` (plus one bootstrap call in `js/main.js`), add weapon attachments (`optic`, `barrel`, `mag`, `skin`), reload/magazine mechanics, and a Gun Workbench UI registered via `hud.registerHudAction()`. Do not edit `js/player/`.

- **Branch 2 (`feature/character-customizer` — e.g. Gemini Antigravity):**
  > Read `ARCHITECTURE.md`. Working strictly inside `js/player/` (plus one bootstrap call in `js/main.js`), add a Character Customizer modal using `setPlayerAppearance()` and `hud.registerHudAction()` with outfits, neon trims, hats, and passive perks. Do not edit `js/weapons/`.
