import { GRID_COLS, GRID_ROWS, CELL_SIZE, DISTRICTS } from "../core/config.js";

export function getDistrictForCell(col, row) {
  if (col >= 8) return DISTRICTS.OCEAN_BEACH;
  if (col >= 3 && col <= 6 && row >= 3 && row <= 6) return DISTRICTS.DOWNTOWN;
  if (col <= 2 && row <= 5) return DISTRICTS.LITTLE_HAVANA;
  if (col <= 3 && row >= 6) return DISTRICTS.DOCKS;
  return DISTRICTS.SUBURBS;
}

export function getDistrictAt(x, y) {
  const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_SIZE)));
  const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_SIZE)));
  return getDistrictForCell(col, row);
}

export function getGridLabelAt(x, y) {
  const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_SIZE)));
  const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_SIZE)));
  const letter = String.fromCharCode(65 + col);
  return `${letter}${row + 1}`;
}
