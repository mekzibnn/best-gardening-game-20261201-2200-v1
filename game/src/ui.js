// Season's Bounty — ui.js
// Text the overlays show: the day summary, the final screen and the
// short hints. Pure text builders, so render.js stays about drawing.

export function summaryLines(stats) {
  const lines = [];
  lines.push('Day ' + stats.day + ' is done. The garden rests.');
  lines.push('Crops that grew today: ' + stats.grew);
  lines.push('Crops ready to pick: ' + stats.matured);
  lines.push('Crops that wilted: ' + stats.wilted);
  lines.push('Coins earned today: ' + stats.earnedToday);
  lines.push('Harvest in the basket: ' + stats.basketCount + ' crops');
  return lines;
}

export function endLines(state) {
  const lines = [];
  if (state.won) {
    lines.push('A beautiful harvest year!');
    lines.push('You reached ' + state.inv.coins + ' coins — goal was ' + state.goal + '.');
  } else {
    lines.push('The year is over, and the goal slipped away.');
    lines.push('You finished with ' + state.inv.coins + ' coins — goal was ' + state.goal + '.');
  }
  lines.push('Crops harvested all year: ' + state.stats.totalHarvested);
  lines.push('Coins earned all year: ' + state.stats.totalEarned);
  lines.push('Best season tip: harvest each crop in its bonus season for double pay.');
  return lines;
}

export const HINT_LINES = [
  '1-5 tools  •  Click a bed to use the tool',
  'Click a seed to select it, BUY to stock up',
  'Water daily: wet soil grows, dry soil wilts',
  'SPACE ends the day  •  M mutes sound',
];
