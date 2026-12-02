// Season's Bounty — layout.js
// Every rectangle the game draws and clicks, in one place, so render.js and
// input.js always agree. Canvas is fixed at 1280 x 720 (desktop landscape).

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const HEADER_H = 56;

// Garden grid: 4 columns x 3 rows of beds.
export const PLOT_W = 168;
export const PLOT_H = 168;
export const PLOT_GAP = 12;
export const GRID_X = 276;
export const GRID_Y = 76;
export const GRID_COLS = 4;
export const GRID_ROWS = 3;

export function plotRect(col, row) {
  return {
    x: GRID_X + col * (PLOT_W + PLOT_GAP),
    y: GRID_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(px, py) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const r = plotRect(col, row);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) {
        return { col, row, index: row * GRID_COLS + col };
      }
    }
  }
  return null;
}

// Left panel: tools, seeds, harvest.
export const LEFT_X = 12;
export const LEFT_W = 240;
export const TOOL_NAMES = ['hoe', 'plant', 'water', 'harvest', 'fertilizer'];

export function toolButtonRect(i) {
  return { x: LEFT_X, y: 88 + i * 40, w: LEFT_W, h: 36 };
}

export function seedRowRect(i) {
  return { x: LEFT_X, y: 316 + i * 30, w: LEFT_W, h: 28 };
}

export function seedBuyRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 52, y: r.y + 3, w: 48, h: 22 };
}

export function harvestRowRect(i) {
  return { x: LEFT_X, y: 526 + i * 21, w: LEFT_W, h: 20 };
}

export const SELL_BUTTON = { x: LEFT_X, y: 658, w: LEFT_W, h: 34 };

// Header buttons.
export const END_DAY_BUTTON = { x: 1104, y: 10, w: 152, h: 36 };
export const MUTE_BUTTON = { x: 1052, y: 10, w: 44, h: 36 };
export const COINS_RECT = { x: 872, y: 10, w: 172, h: 36 };

// Right panel: season calendar, bonus, goal, hints.
export const RIGHT_X = 1008;
export const RIGHT_W = 260;

export function calendarCellRect(seasonIndex, dayIndex) {
  return {
    x: RIGHT_X + 14 + dayIndex * 32,
    y: 118 + seasonIndex * 66,
    w: 28,
    h: 28,
  };
}

export const BONUS_BOX = { x: RIGHT_X, y: 392, w: RIGHT_W, h: 78 };
export const GOAL_BOX = { x: RIGHT_X, y: 482, w: RIGHT_W, h: 66 };
export const HINTS_BOX = { x: RIGHT_X, y: 560, w: RIGHT_W, h: 148 };

// Gardener strip under the beds.
export const GARDENER_X = 330;
export const GARDENER_Y = 692;

// Modal buttons (centered overlays).
export const TITLE_START_BUTTON = { x: 490, y: 540, w: 300, h: 56 };
export const SUMMARY_NEXT_BUTTON = { x: 490, y: 520, w: 300, h: 52 };
export const END_RESTART_BUTTON = { x: 490, y: 540, w: 300, h: 52 };

export function inside(rect, px, py) {
  return px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h;
}
