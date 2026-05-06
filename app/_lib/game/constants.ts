export const BOARD_COLS = 6;
export const BOARD_ROWS = 13;
export const VISIBLE_ROWS = 12;
export const SPAWN_AXIS_COL = 2;
export const SPAWN_AXIS_ROW = 1;

export const LOCK_DELAY_MS = 500;
export const LOCK_RESET_MAX = 15;
export const RESOLVE_STEP_MS = 500;
export const SOFT_DROP_GRAVITY_MS = 40;

export const GRAVITY_MS_PER_CELL: number[] = [
  800, 700, 600, 500, 450, 400, 350, 300, 250, 200, 150, 100, 80, 60,
];

export const CHAIN_BONUS: number[] = [
  0, 8, 16, 32, 64, 96, 128, 160, 192, 224,
];

export const COLOR_BONUS: Record<number, number> = {
  1: 0, 2: 3, 3: 6, 4: 12,
};

export const LEVEL_THRESHOLDS: number[] = [
  0, 500, 1500, 3500, 7000, 12000, 20000, 30000, 45000, 65000, 90000, 120000, 160000, 210000,
];

export const CELL_SIZE_PX = 48;

export const COLOR_HEX: Record<string, string> = {
  red:     '#ff3355',
  green:   '#33ff77',
  blue:    '#3388ff',
  yellow:  '#ffdd22',
  garbage: '#aaaaaa',
};
