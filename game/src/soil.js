// Season's Bounty — soil.js
// One garden bed: tilled or wild, dry or wet, fed or plain, and the crop
// living in it. Water and fertilizer carry between days; a crop left dry
// for two days in a row wilts and must be cleared with the hoe.

import { effectiveDays } from './crops.js';

export function createPlot() {
  return {
    tilled: false,
    moisture: 0, // 0 dry, 1 damp, 2 wet
    fertilizer: 0, // days of feed left
    crop: null, // { type, growth } or null
    wilted: false,
    dryDays: 0,
  };
}

export function tillPlot(plot) {
  if (plot.crop) return false;
  plot.tilled = true;
  plot.wilted = false;
  return true;
}

export function clearPlot(plot) {
  plot.crop = null;
  plot.wilted = false;
  plot.dryDays = 0;
  return true;
}

export function plantInPlot(plot, cropId) {
  if (!plot.tilled || plot.crop) return false;
  plot.crop = { type: cropId, growth: 0 };
  plot.wilted = false;
  plot.dryDays = 0;
  return true;
}

export function waterPlot(plot) {
  if (!plot.tilled) return false;
  plot.moisture = 2;
  return true;
}

export function fertilizePlot(plot) {
  if (!plot.tilled) return false;
  plot.fertilizer = 3;
  return true;
}

export function isMature(plot, seasonId) {
  if (!plot.crop || plot.wilted) return false;
  return plot.crop.growth >= effectiveDays(plot.crop.type, seasonId);
}

// One night passes for a single bed. Returns what happened, for the summary.
export function advancePlot(plot, seasonId) {
  const events = { grew: false, matured: false, wilted: false };
  if (plot.crop && !plot.wilted) {
    if (plot.moisture > 0) {
      const before = plot.crop.growth;
      plot.crop.growth += plot.fertilizer > 0 ? 2 : 1;
      const target = effectiveDays(plot.crop.type, seasonId);
      if (plot.crop.growth > target) plot.crop.growth = target;
      events.grew = plot.crop.growth > before;
      events.matured = before < target && plot.crop.growth >= target;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        events.wilted = true;
      }
    }
  }
  if (plot.moisture > 0) plot.moisture -= 1;
  if (plot.fertilizer > 0) plot.fertilizer -= 1;
  return events;
}
