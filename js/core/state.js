// Shared game state container + localStorage persistence

import { PLAYER_DEFAULTS, SAVE_KEY, CELL_SIZE } from "./config.js";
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

export function saveProfile(state) {
  try {
    const payload = {
      cash: state.player.cash,
      kills: state.player.kills,
      appearance: state.player.appearance,
      weaponIndex: state.player.weaponIndex,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadSavedProfile(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.cash === "number") state.player.cash = saved.cash;
    if (typeof saved.kills === "number") state.player.kills = saved.kills;
    if (saved.appearance) {
      state.player.appearance = { ...state.player.appearance, ...saved.appearance };
    }
    if (typeof saved.weaponIndex === "number" && saved.weaponIndex >= 0 && saved.weaponIndex < state.weapons.length) {
      state.player.weaponIndex = saved.weaponIndex;
    }
  } catch {
    // Ignore malformed saves
  }
}
