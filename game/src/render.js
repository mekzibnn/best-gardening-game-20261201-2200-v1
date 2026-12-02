// Season's Bounty — render.js
// Everything the player sees, drawn on one canvas: the beds, the crops at
// every stage of growth, the gardener with the tool in hand, the seed and
// harvest panels, the season calendar, and the title / day / end overlays.

import {
  CANVAS_W, CANVAS_H, GRID_X, GRID_Y, plotRect, toolButtonRect, seedRowRect,
  seedBuyRect, harvestRowRect, SELL_BUTTON, END_DAY_BUTTON, MUTE_BUTTON,
  COINS_RECT, BONUS_BOX, GOAL_BOX, HINTS_BOX, GARDENER_X, GARDENER_Y,
  TITLE_START_BUTTON, SUMMARY_NEXT_BUTTON, END_RESTART_BUTTON,
  calendarCellRect, TOOL_NAMES, LEFT_X, LEFT_W, RIGHT_X, RIGHT_W,
} from './layout.js';
import { CROPS, CROP_ORDER, stageOf, effectiveDays, harvestValue, isBonusSeason } from './crops.js';
import { SEASONS, seasonIndexOfDay, seasonDayOfYear, seasonOfDay, bonusText, winterNote } from './seasons.js';
import { isMature } from './soil.js';
import { harvestTotalValue, harvestTotalCount, FERTILIZER_PRICE } from './inventory.js';
import { summaryLines, endLines, HINT_LINES } from './ui.js';

const CREAM = '#fdf6e3';
const CREAM_DARK = '#f3e6c8';
const INK = '#3a2c1a';
const GREEN = '#4c9a3f';
const GREEN_DARK = '#35702c';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// One plant, drawn procedurally. cx, cy is the soil centre; size scales it.
export function drawPlant(ctx, cropId, stage, cx, cy, size, time, wilted) {
  const crop = CROPS[cropId];
  const s = size / 100;
  const leafColor = wilted ? '#8a7a4a' : crop.leaf;
  const fruitColor = wilted ? '#9a8a6a' : crop.color;

  if (stage === 0) {
    ellipse(ctx, cx, cy + 8 * s, 16 * s, 6 * s, '#6b4423');
    leaf(ctx, cx - 4 * s, cy + 4 * s, 12 * s, -0.5, leafColor);
    leaf(ctx, cx + 4 * s, cy + 4 * s, 12 * s, 0.5, leafColor);
    return;
  }

  // Stem.
  ctx.strokeStyle = wilted ? '#7a6a3a' : '#3f8f37';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 10 * s);
  ctx.lineTo(cx, cy - (stage === 1 ? 14 : 26) * s);
  ctx.stroke();

  if (stage === 1) {
    leaf(ctx, cx - 6 * s, cy - 6 * s, 16 * s, -0.7, leafColor);
    leaf(ctx, cx + 6 * s, cy - 6 * s, 16 * s, 0.7, leafColor);
    leaf(ctx, cx, cy - 14 * s, 15 * s, 0, leafColor);
    return;
  }

  if (stage === 2) {
    leaf(ctx, cx - 14 * s, cy - 4 * s, 22 * s, -0.9, leafColor);
    leaf(ctx, cx + 14 * s, cy - 4 * s, 22 * s, 0.9, leafColor);
    leaf(ctx, cx - 8 * s, cy - 18 * s, 20 * s, -0.4, leafColor);
    leaf(ctx, cx + 8 * s, cy - 18 * s, 20 * s, 0.4, leafColor);
    leaf(ctx, cx, cy - 26 * s, 20 * s, 0, leafColor);
    if (cropId === 'pumpkin') circle(ctx, cx, cy + 2 * s, 9 * s, fruitColor);
    if (cropId === 'tomato' || cropId === 'strawberry') {
      circle(ctx, cx - 10 * s, cy - 8 * s, 4 * s, fruitColor);
      circle(ctx, cx + 10 * s, cy - 12 * s, 4 * s, fruitColor);
    }
    return;
  }

  // Stage 3: mature, fruit on show.
  leaf(ctx, cx - 18 * s, cy - 2 * s, 26 * s, -1.0, leafColor);
  leaf(ctx, cx + 18 * s, cy - 2 * s, 26 * s, 1.0, leafColor);
  leaf(ctx, cx - 10 * s, cy - 20 * s, 24 * s, -0.4, leafColor);
  leaf(ctx, cx + 10 * s, cy - 20 * s, 24 * s, 0.4, leafColor);
  leaf(ctx, cx, cy - 30 * s, 24 * s, 0, leafColor);
  const sway = Math.sin(time * 2 + cx) * 1.5 * s;

  if (cropId === 'radish') {
    circle(ctx, cx + sway, cy + 2 * s, 15 * s, fruitColor);
    circle(ctx, cx + sway - 5 * s, cy - 2 * s, 5 * s, '#f2f2f2');
  } else if (cropId === 'lettuce') {
    circle(ctx, cx + sway, cy - 2 * s, 17 * s, fruitColor);
    circle(ctx, cx + sway, cy - 2 * s, 11 * s, '#9ed45f');
    circle(ctx, cx + sway, cy - 2 * s, 5 * s, '#c4e88a');
  } else if (cropId === 'strawberry') {
    const spots = [[-12, -8], [10, -14], [0, -4], [-4, -18], [14, -2]];
    for (const [dx, dy] of spots) {
      circle(ctx, cx + dx * s + sway, cy + dy * s, 6 * s, fruitColor);
      circle(ctx, cx + dx * s + sway - 2 * s, cy + dy * s - 2 * s, 1.5 * s, '#ffd7e6');
    }
  } else if (cropId === 'tomato') {
    const spots = [[-13, -6], [12, -12], [0, -2], [-6, -20], [14, -4]];
    for (const [dx, dy] of spots) circle(ctx, cx + dx * s + sway, cy + dy * s, 7 * s, fruitColor);
  } else if (cropId === 'pumpkin') {
    ellipse(ctx, cx + sway, cy + 2 * s, 22 * s, 17 * s, fruitColor);
    ctx.strokeStyle = '#c96a10';
    ctx.lineWidth = 2 * s;
    for (const off of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + sway + off * s, cy + 2 * s, 6 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (cropId === 'cabbage') {
    circle(ctx, cx + sway, cy - 2 * s, 18 * s, fruitColor);
    ctx.strokeStyle = '#5da32e';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(cx + sway, cy - 2 * s, 12 * s, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, cx + sway, cy - 2 * s, 6 * s, '#cfe8a8');
  }
}

function drawPlot(ctx, plot, col, row, seasonId, time) {
  const r = plotRect(col, row);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 12;

  // Soil.
  let soil = '#7ec850';
  if (plot.tilled) {
    soil = plot.moisture === 2 ? '#4e3018' : plot.moisture === 1 ? '#6b4423' : '#8a5a33';
  }
  roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 14);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.strokeStyle = plot.tilled ? '#5d3a1e' : '#5da32e';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (!plot.tilled) {
    // Wild grass tufts.
    ctx.strokeStyle = '#4c8a2f';
    ctx.lineWidth = 2;
    for (const [dx, dy] of [[-40, -20], [30, 10], [-10, 30], [45, -35], [0, -40]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + dy);
      ctx.lineTo(cx + dx - 4, cy + dy - 12);
      ctx.moveTo(cx + dx, cy + dy);
      ctx.lineTo(cx + dx + 4, cy + dy - 12);
      ctx.stroke();
    }
    text(ctx, 'wild', cx, r.y + r.h - 18, 'italic 13px Arial', '#e8f5d8', 'center');
    return;
  }

  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + 26 + i * 34;
    ctx.beginPath();
    ctx.moveTo(r.x + 16, y);
    ctx.lineTo(r.x + r.w - 16, y);
    ctx.stroke();
  }

  if (plot.fertilizer > 0) {
    ctx.fillStyle = '#ffd94d';
    for (const [dx, dy] of [[-56, -52], [56, -52], [-56, 52], [56, 52]]) {
      circle(ctx, cx + dx, cy + dy, 3, '#ffd94d');
    }
    text(ctx, 'fed', cx, r.y + 20, 'bold 11px Arial', '#ffd94d', 'center');
  }

  if (plot.moisture > 0) {
    ctx.fillStyle = 'rgba(90,160,255,0.85)';
    for (const [dx, dy] of [[-48, -30], [48, -18], [0, 44]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (plot.crop) {
    const days = effectiveDays(plot.crop.type, seasonId);
    const stage = stageOf(plot.crop.growth, days);
    drawPlant(ctx, plot.crop.type, stage, cx, cy, 100, time, plot.wilted);
    if (plot.wilted) {
      text(ctx, 'WILTED — hoe to clear', cx, r.y + r.h - 16, 'bold 12px Arial', '#ffe08a', 'center');
    } else if (isMature(plot, seasonId)) {
      const pulse = 0.55 + 0.35 * Math.sin(time * 4);
      ctx.strokeStyle = 'rgba(255,215,77,' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 14);
      ctx.stroke();
      text(ctx, 'READY!', cx, r.y + r.h - 16, 'bold 13px Arial', '#ffe08a', 'center');
    } else {
      text(
        ctx,
        CROPS[plot.crop.type].name + '  ' + Math.min(plot.crop.growth, days) + '/' + days + ' days',
        cx, r.y + r.h - 16, '12px Arial', '#fff3d6', 'center',
      );
    }
  } else {
    text(ctx, 'tilled — ready to plant', cx, r.y + r.h - 16, '12px Arial', '#ffe9c4', 'center');
  }
}

function drawGardener(ctx, state, time) {
  const x = GARDENER_X;
  const feetY = GARDENER_Y;
  const bob = Math.sin(time * 2) * 1.5;

  // Scale the gardener down around the feet so the hat stays clear of the
  // bottom row of beds.
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(0.68, 0.68);
  ctx.translate(-x, -feetY);

  // Shadow.
  ellipse(ctx, x, feetY + 2, 46, 8, 'rgba(0,0,0,0.18)');
  // Legs + overalls.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(x - 16, feetY - 34, 13, 34);
  ctx.fillRect(x + 3, feetY - 34, 13, 34);
  ctx.fillStyle = '#7a5a2e';
  ctx.fillRect(x - 18, feetY - 58, 36, 28);
  // Shirt + arms.
  ctx.fillStyle = '#4c9a3f';
  roundRect(ctx, x - 24, feetY - 84, 48, 32, 10);
  ctx.fill();
  // Head.
  circle(ctx, x, feetY - 98, 17, '#f2c79b');
  // Straw hat.
  ellipse(ctx, x, feetY - 108, 26, 7, '#e8c33c');
  ctx.fillStyle = '#d9a91f';
  ctx.beginPath();
  ctx.arc(x, feetY - 110, 14, Math.PI, 0);
  ctx.fill();
  // Arm + tool in hand, reaching toward the beds.
  ctx.strokeStyle = '#4c9a3f';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 16, feetY - 76 + bob);
  ctx.lineTo(x + 44, feetY - 62 + bob);
  ctx.stroke();

  const hx = x + 44;
  const hy = feetY - 62 + bob;
  if (state.tool === 'water') {
    // Watering can, spout tipped down, droplets falling.
    ctx.fillStyle = '#3f8fd1';
    roundRect(ctx, hx - 4, hy - 14, 30, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#2f6ea8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx + 26, hy - 8);
    ctx.lineTo(hx + 44, hy + 2);
    ctx.stroke();
    ctx.fillStyle = '#7ec8f2';
    for (let i = 0; i < 3; i++) {
      const dy = ((time * 60 + i * 14) % 34);
      circle(ctx, hx + 44 + i * 3, hy + 6 + dy, 2.5, '#7ec8f2');
    }
  } else if (state.tool === 'hoe') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy - 22);
    ctx.lineTo(hx + 16, hy + 14);
    ctx.stroke();
    ctx.fillStyle = '#b9c4cc';
    ctx.fillRect(hx + 12, hy + 10, 14, 8);
  } else if (state.tool === 'plant') {
    ctx.fillStyle = '#e8c33c';
    roundRect(ctx, hx - 2, hy - 16, 22, 26, 4);
    ctx.fill();
    text(ctx, 'SEED', hx + 9, hy - 2, 'bold 8px Arial', '#7a5a10', 'center');
    leaf(ctx, hx + 20, hy - 18, 12, -0.4, '#3f9e4d');
  } else if (state.tool === 'harvest') {
    ctx.fillStyle = '#b07a3a';
    ctx.beginPath();
    ctx.ellipse(hx + 12, hy - 4, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, hx + 4, hy - 12, 6, '#e2483d');
    circle(ctx, hx + 16, hy - 14, 6, '#ef8f1f');
  } else {
    // Fertilizer bag.
    ctx.fillStyle = '#8a6fb8';
    roundRect(ctx, hx - 2, hy - 16, 24, 26, 4);
    ctx.fill();
    text(ctx, 'FEED', hx + 10, hy - 2, 'bold 8px Arial', '#ffffff', 'center');
  }

  ctx.restore();
  text(ctx, 'Pip the gardener', x + 96, feetY - 78, 'italic 13px Arial', '#5d4a2f', 'left');
  text(ctx, state.message, x + 96, feetY - 56, '13px Arial', '#3a2c1a', 'left');
}

function drawHeader(ctx, state) {
  ctx.fillStyle = '#fff8e1';
  ctx.fillRect(0, 0, CANVAS_W, 56);
  ctx.fillStyle = '#e8d9ae';
  ctx.fillRect(0, 54, CANVAS_W, 2);
  text(ctx, "SEASON'S BOUNTY", 16, 30, 'bold 24px Arial', '#2f6b23', 'left');
  const season = seasonOfDay(state.day);
  text(
    ctx,
    'Day ' + state.day + ' / 28  •  ' + season.name + ' (day ' + seasonDayOfYear(state.day) + ')',
    640, 30, 'bold 18px Arial', INK, 'center',
  );
  // Coins.
  roundRect(ctx, COINS_RECT.x, COINS_RECT.y, COINS_RECT.w, COINS_RECT.h, 18);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();
  ctx.strokeStyle = '#d9a91f';
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, COINS_RECT.x + 20, COINS_RECT.y + 18, 11, '#f2b705');
  text(ctx, 'C', COINS_RECT.x + 20, COINS_RECT.y + 19, 'bold 13px Arial', '#7a5a10', 'center');
  text(ctx, state.inv.coins + ' coins', COINS_RECT.x + 38, COINS_RECT.y + 19, 'bold 16px Arial', INK, 'left');
  // Mute.
  roundRect(ctx, MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, 8);
  ctx.fillStyle = '#efe6cc';
  ctx.fill();
  ctx.strokeStyle = '#c9b98a';
  ctx.stroke();
  text(ctx, state.sfx.muted ? 'X' : 'SFX', MUTE_BUTTON.x + 22, MUTE_BUTTON.y + 19, 'bold 12px Arial', INK, 'center');
  // End day.
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 8);
  ctx.fillStyle = state.screen === 'play' ? GREEN : '#9a9a9a';
  ctx.fill();
  text(ctx, 'END DAY  (Space)', END_DAY_BUTTON.x + 76, END_DAY_BUTTON.y + 19, 'bold 14px Arial', '#ffffff', 'center');
}

function toolLabel(tool) {
  return { hoe: 'Hoe  [1]', plant: 'Plant  [2]', water: 'Water  [3]', harvest: 'Harvest  [4]', fertilizer: 'Feed  [5]' }[tool];
}

function drawLeftPanel(ctx, state) {
  // Tools.
  text(ctx, 'TOOLS', LEFT_X, 76, 'bold 14px Arial', '#2f6b23', 'left');
  TOOL_NAMES.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const active = state.tool === tool;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = active ? '#2f6b23' : CREAM;
    ctx.fill();
    ctx.strokeStyle = active ? '#2f6b23' : '#d9c9a0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, toolLabel(tool), r.x + 12, r.y + 19, 'bold 14px Arial', active ? '#ffffff' : INK, 'left');
    if (tool === 'fertilizer') {
      roundRect(ctx, r.x + r.w - 66, r.y + 7, 58, 22, 5);
      ctx.fillStyle = state.inv.coins >= 5 ? '#f2b705' : '#cfc4a4';
      ctx.fill();
      text(ctx, 'BUY ' + FERTILIZER_PRICE + 'c', r.x + r.w - 37, r.y + 19, 'bold 11px Arial', '#3a2c1a', 'center');
    }
  });

  // Seeds.
  text(ctx, 'SEEDS — click to select, BUY to stock up', LEFT_X, 304, 'bold 13px Arial', '#2f6b23', 'left');
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const r = seedRowRect(i);
    const selected = state.tool === 'plant' && state.selectedSeed === cropId;
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fillStyle = selected ? '#dcefc2' : CREAM;
    ctx.fill();
    ctx.strokeStyle = selected ? GREEN : '#e0d3ae';
    ctx.lineWidth = 1;
    ctx.stroke();
    circle(ctx, r.x + 12, r.y + 14, 7, crop.color);
    text(ctx, crop.name, r.x + 26, r.y + 15, '13px Arial', INK, 'left');
    text(ctx, 'x' + state.inv.seeds[cropId], r.x + 108, r.y + 15, 'bold 13px Arial', INK, 'left');
    text(ctx, crop.price + 'c', r.x + 138, r.y + 15, '12px Arial', '#7a5a10', 'left');
    const b = seedBuyRect(i);
    roundRect(ctx, b.x, b.y, b.w, b.h, 5);
    ctx.fillStyle = state.inv.coins >= crop.price ? '#f2b705' : '#cfc4a4';
    ctx.fill();
    text(ctx, 'BUY', b.x + 24, b.y + 12, 'bold 11px Arial', '#3a2c1a', 'center');
  });

  // Harvest basket.
  const totalValue = harvestTotalValue(state.inv);
  text(ctx, 'HARVEST BASKET — ' + totalValue + ' coins', LEFT_X, 514, 'bold 13px Arial', '#2f6b23', 'left');
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const held = state.inv.harvest[cropId] || { count: 0, value: 0 };
    const r = harvestRowRect(i);
    circle(ctx, r.x + 10, r.y + 10, 6, crop.color);
    text(ctx, crop.name, r.x + 22, r.y + 11, '13px Arial', held.count > 0 ? INK : '#a99a78', 'left');
    text(ctx, 'x' + held.count, r.x + 108, r.y + 11, 'bold 13px Arial', held.count > 0 ? INK : '#a99a78', 'left');
    text(ctx, held.value > 0 ? held.value + 'c' : '—', r.x + 150, r.y + 11, '12px Arial', '#7a5a10', 'left');
  });
  roundRect(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 8);
  ctx.fillStyle = totalValue > 0 ? '#e07b39' : '#cfc4a4';
  ctx.fill();
  text(ctx, totalValue > 0 ? 'SELL ALL  (+' + totalValue + ' coins)' : 'SELL ALL', SELL_BUTTON.x + 120, SELL_BUTTON.y + 18, 'bold 14px Arial', '#ffffff', 'center');
}

function drawRightPanel(ctx, state) {
  text(ctx, 'SEASON CALENDAR', RIGHT_X, 76, 'bold 14px Arial', '#2f6b23', 'left');
  const currentSeason = seasonIndexOfDay(state.day);
  SEASONS.forEach((season, si) => {
    const y = 92 + si * 66;
    text(ctx, season.name, RIGHT_X + 2, y + 10, 'bold 13px Arial', si === currentSeason ? season.color : '#8a7a5a', 'left');
    for (let d = 0; d < 7; d++) {
      const cell = calendarCellRect(si, d);
      const cellDay = si * 7 + d + 1;
      const isCurrent = cellDay === state.day;
      const isPast = cellDay < state.day;
      roundRect(ctx, cell.x, cell.y, cell.w, cell.h, 5);
      ctx.fillStyle = isCurrent ? '#ffd94d' : isPast ? season.color : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isCurrent ? '#b8860b' : '#c9b98a';
      ctx.lineWidth = isCurrent ? 2.5 : 1;
      ctx.stroke();
      text(ctx, String(d + 1), cell.x + 14, cell.y + 15, 'bold 12px Arial', isPast && !isCurrent ? '#ffffff' : INK, 'center');
    }
  });

  // Bonus box.
  roundRect(ctx, BONUS_BOX.x, BONUS_BOX.y, BONUS_BOX.w, BONUS_BOX.h, 10);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();
  ctx.strokeStyle = '#d9a91f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'SEASON BONUS', BONUS_BOX.x + 12, BONUS_BOX.y + 16, 'bold 13px Arial', '#7a5a10', 'left');
  const season = seasonOfDay(state.day);
  text(ctx, bonusText(season.id), BONUS_BOX.x + 12, BONUS_BOX.y + 38, 'bold 14px Arial', INK, 'left');
  const note = winterNote(season.id);
  if (note) text(ctx, note, BONUS_BOX.x + 12, BONUS_BOX.y + 60, '12px Arial', '#7a5a10', 'left');
  else text(ctx, 'Plant the bonus crop before the season ends!', BONUS_BOX.x + 12, BONUS_BOX.y + 60, '12px Arial', '#7a5a10', 'left');

  // Goal box.
  roundRect(ctx, GOAL_BOX.x, GOAL_BOX.y, GOAL_BOX.w, GOAL_BOX.h, 10);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = '#d9c9a0';
  ctx.stroke();
  text(ctx, 'GOAL: ' + state.goal + ' coins by Day 28', GOAL_BOX.x + 12, GOAL_BOX.y + 16, 'bold 13px Arial', INK, 'left');
  const frac = Math.min(1, state.inv.coins / state.goal);
  roundRect(ctx, GOAL_BOX.x + 12, GOAL_BOX.y + 30, GOAL_BOX.w - 24, 16, 8);
  ctx.fillStyle = '#e8dfc2';
  ctx.fill();
  roundRect(ctx, GOAL_BOX.x + 12, GOAL_BOX.y + 30, (GOAL_BOX.w - 24) * frac, 16, 8);
  ctx.fillStyle = frac >= 1 ? GREEN : '#f2b705';
  ctx.fill();
  text(ctx, state.inv.coins + ' / ' + state.goal, GOAL_BOX.x + 12, GOAL_BOX.y + 58, '12px Arial', '#7a5a10', 'left');

  // Hints.
  roundRect(ctx, HINTS_BOX.x, HINTS_BOX.y, HINTS_BOX.w, HINTS_BOX.h, 10);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = '#d9c9a0';
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', HINTS_BOX.x + 12, HINTS_BOX.y + 16, 'bold 13px Arial', '#2f6b23', 'left');
  HINT_LINES.forEach((line, i) => {
    text(ctx, line, HINTS_BOX.x + 12, HINTS_BOX.y + 40 + i * 20, '12px Arial', '#5d4a2f', 'left');
  });
  text(ctx, 'Fertilizer: ' + FERTILIZER_PRICE + 'c each, BUY with the Feed tool.', HINTS_BOX.x + 12, HINTS_BOX.y + 124, '12px Arial', '#5d4a2f', 'left');
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x, p.y, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 'bold 15px Arial', f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawOverlayCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(30,40,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.strokeStyle = '#d9a91f';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle(ctx, state) {
  drawOverlayCard(ctx, 290, 90, 700, 540);
  text(ctx, "SEASON'S BOUNTY", 640, 170, 'bold 52px Arial', '#2f6b23', 'center');
  text(ctx, 'A little garden, four seasons, one big harvest.', 640, 215, 'italic 19px Arial', '#5d4a2f', 'center');
  const lines = [
    'Hoe the wild beds, plant seeds, water them every day,',
    'and harvest each crop in its bonus season for DOUBLE pay.',
    'Radishes are quick, pumpkins are rich, cabbage loves winter.',
    'Reach ' + state.goal + ' coins by the end of Day 28 to win the year!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 268 + i * 28, '16px Arial', INK, 'center'));
  text(ctx, 'Tools 1-5  •  Click a bed  •  SPACE ends the day  •  M mutes', 640, 420, '14px Arial', '#7a5a10', 'center');
  roundRect(ctx, TITLE_START_BUTTON.x, TITLE_START_BUTTON.y, TITLE_START_BUTTON.w, TITLE_START_BUTTON.h, 12);
  ctx.fillStyle = GREEN;
  ctx.fill();
  text(ctx, 'START GARDENING', TITLE_START_BUTTON.x + 150, TITLE_START_BUTTON.y + 29, 'bold 20px Arial', '#ffffff', 'center');
  text(ctx, '28 days  •  6 crops  •  4 seasons', 640, 612, '13px Arial', '#8a7a5a', 'center');
}

function drawSummary(ctx, state) {
  drawOverlayCard(ctx, 360, 130, 560, 440);
  text(ctx, 'Day ' + state.stats.day + ' Complete', 640, 190, 'bold 34px Arial', '#2f6b23', 'center');
  summaryLines(state.stats).forEach((line, i) => {
    text(ctx, line, 640, 248 + i * 30, '16px Arial', INK, 'center');
  });
  roundRect(ctx, SUMMARY_NEXT_BUTTON.x, SUMMARY_NEXT_BUTTON.y, SUMMARY_NEXT_BUTTON.w, SUMMARY_NEXT_BUTTON.h, 12);
  ctx.fillStyle = GREEN;
  ctx.fill();
  text(ctx, state.day > 28 ? 'SEE RESULTS' : 'START DAY ' + state.day, SUMMARY_NEXT_BUTTON.x + 150, SUMMARY_NEXT_BUTTON.y + 27, 'bold 18px Arial', '#ffffff', 'center');
}

function drawEnd(ctx, state) {
  drawOverlayCard(ctx, 330, 110, 620, 500);
  text(ctx, state.won ? 'HARVEST FESTIVAL!' : "SEASON'S END", 640, 180, 'bold 40px Arial', state.won ? '#2f6b23' : '#8a5a2e', 'center');
  endLines(state).forEach((line, i) => {
    text(ctx, line, 640, 238 + i * 30, '16px Arial', INK, 'center');
  });
  roundRect(ctx, END_RESTART_BUTTON.x, END_RESTART_BUTTON.y, END_RESTART_BUTTON.w, END_RESTART_BUTTON.h, 12);
  ctx.fillStyle = GREEN;
  ctx.fill();
  text(ctx, 'PLAY AGAIN  (R)', END_RESTART_BUTTON.x + 150, END_RESTART_BUTTON.y + 27, 'bold 18px Arial', '#ffffff', 'center');
}

export function drawGame(ctx, state, time) {
  // Grass background.
  ctx.fillStyle = '#8fce62';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#7ec850';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % CANVAS_W;
    const gy = 70 + ((i * 97) % 620);
    ellipse(ctx, gx, gy, 26, 10, 'rgba(255,255,255,0.06)');
  }
  // Garden soil patch behind the beds.
  roundRect(ctx, GRID_X - 12, GRID_Y - 12, 4 * 168 + 3 * 12 + 24, 3 * 168 + 2 * 12 + 24, 18);
  ctx.fillStyle = '#a9804e';
  ctx.fill();

  drawHeader(ctx, state);
  drawLeftPanel(ctx, state);
  const season = seasonOfDay(state.day);
  state.plots.forEach((plot, i) => {
    drawPlot(ctx, plot, i % 4, Math.floor(i / 4), season.id, time);
  });

  // Hover highlight.
  if (state.hoverPlot !== null && state.screen === 'play') {
    const r = plotRect(state.hoverPlot % 4, Math.floor(state.hoverPlot / 4));
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 14);
    ctx.stroke();
  }

  drawGardener(ctx, state, time);
  drawRightPanel(ctx, state);
  drawParticles(ctx, state);

  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'summary') drawSummary(ctx, state);
  else if (state.screen === 'end') drawEnd(ctx, state);

  // Hover tooltip.
  if (state.hoverPlot !== null && state.screen === 'play' && state.hoverText) {
    const tx = Math.min(state.mouseX + 14, CANVAS_W - 260);
    const ty = Math.min(state.mouseY + 14, CANVAS_H - 30);
    roundRect(ctx, tx, ty, 250, 24, 6);
    ctx.fillStyle = 'rgba(30,30,20,0.85)';
    ctx.fill();
    text(ctx, state.hoverText, tx + 8, ty + 13, '12px Arial', '#ffffff', 'left');
  }
}
