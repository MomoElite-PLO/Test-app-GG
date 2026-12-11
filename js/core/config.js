// Core world & gameplay constants for VICE GRID VI

export const GRID_COLS = 10;
export const GRID_ROWS = 10;
export const BLOCK_SIZE = 320;
export const ROAD_WIDTH = 96;
export const CELL_SIZE = BLOCK_SIZE + ROAD_WIDTH; // 416px per city block + road
export const WORLD_SIZE = GRID_COLS * CELL_SIZE;  // 4160 x 4160 world

export const SAVE_KEY = "vice_grid_vi_save_v1";

export const DISTRICTS = {
  OCEAN_BEACH: {
    id: "ocean_beach",
    name: "OCEAN BEACH",
    ground: "#24223a",
    accent: "#00f0ff",
    roofs: ["#ff5db1", "#00d2ff", "#ffae42", "#9f6bff"],
  },
  DOWNTOWN: {
    id: "downtown",
    name: "DOWNTOWN VICE",
    ground: "#1d1b30",
    accent: "#ff4fd8",
    roofs: ["#313866", "#3d2c68", "#27496d", "#502863"],
  },
  LITTLE_HAVANA: {
    id: "little_havana",
    name: "LITTLE HAVANA",
    ground: "#271d32",
    accent: "#c56bff",
    roofs: ["#a84b6c", "#c96f4b", "#8a4fff", "#b3588b"],
  },
  DOCKS: {
    id: "docks",
    name: "INDUSTRIAL DOCKS",
    ground: "#1c202c",
    accent: "#ff9f43",
    roofs: ["#3a4454", "#495464", "#5c4738", "#2f3e46"],
  },
  SUBURBS: {
    id: "suburbs",
    name: "PALM SUBURBS",
    ground: "#1c2b2f",
    accent: "#5dff9e",
    roofs: ["#e27d60", "#85cdca", "#e8a87c", "#c38d9e"],
  },
};

export const WANTED_HEAT_LEVELS = [0, 35, 95, 180, 290, 420];

export const PLAYER_DEFAULTS = {
  radius: 15,
  speed: 235,
  maxHp: 100,
  maxArmor: 100,
  appearance: {
    bodyColor: "#00f0ff",
    trimColor: "#ff4fd8",
    hat: "none",
    trail: "none",
  },
};
