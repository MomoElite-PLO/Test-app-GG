// Shared game state container + localStorage persistence

import { PLAYER_DEFAULTS, CELL_SIZE } from "./config.js";
import { loadSavedProfile } from "../persistence/profile.js";
import { WEAPON_CATALOG } from "../weapons/weaponCatalog.js";

export function createInitialState() {
  const spawnX = 4.5 * CELL_SIZE;
  const spawnY = 4.5 * CELL_SIZE;

  const state = {
    time: 0,
    paused: false,
    gameOver: false,
    damageFlash: 0,
    camera: {
      x: spawnX,
      y: spawnY,
      zoom: 1.0,
      shake: 0,
    },
    player: {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: PLAYER_DEFAULTS.radius,
      speed: PLAYER_DEFAULTS.speed,
      hp: PLAYER_DEFAULTS.maxHp,
      maxHp: PLAYER_DEFAULTS.maxHp,
      armor: 50,
      maxArmor: PLAYER_DEFAULTS.maxArmor,
      cash: 500,
      kills: 0,
      wanted: 0,
      wantedHeat: 0,
      wantedDecayTimer: 0,
      weaponIndex: 0,
      fireTimer: 0,
      spinUp: 0,
      inVehicleId: null,
      appearance: { ...PLAYER_DEFAULTS.appearance },
      perks: [],
    },
    // Cloned weapon instances so future branches can attach upgrades/skins per weapon
    weapons: WEAPON_CATALOG.map((w) => ({
      ...w,
      attachments: { optic: null, barrel: null, mag: null, skin: "default" },
    })),
    world: {
      buildings: [],
      palms: [],
      pads: [],
      barrels: [],
      oceanX: 0,
    },
    bullets: [],
    flames: [],
    enemies: [],
    vehicles: [],
    pickups: [],
    particles: [],
    shockwaves: [],
    scorchMarks: [],
    floatingTexts: [],
    interactText: "",
  };

  loadSavedProfile(state);
  return state;
}


export { saveProfile, loadSavedProfile } from "../persistence/profile.js";
