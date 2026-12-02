// Season's Bounty — seasons.js
// Four seasons, seven days each, a 28-day year. Each season rewards one
// crop with double harvest value, so when you plant matters as much as
// what you plant.

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', color: '#7ec850', bonusCrop: 'strawberry' },
  { id: 'summer', name: 'Summer', short: 'SUM', color: '#f2b705', bonusCrop: 'tomato' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', color: '#e07b39', bonusCrop: 'pumpkin' },
  { id: 'winter', name: 'Winter', short: 'WIN', color: '#6fb7d6', bonusCrop: 'cabbage' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

export function seasonIndexOfDay(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

export function seasonDayOfYear(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function bonusText(seasonId) {
  const season = SEASONS.find((s) => s.id === seasonId);
  if (!season) return '';
  const names = { strawberry: 'Strawberry', tomato: 'Tomato', pumpkin: 'Pumpkin', cabbage: 'Cabbage' };
  return names[season.bonusCrop] + ' harvests pay DOUBLE';
}

export function winterNote(seasonId) {
  if (seasonId !== 'winter') return '';
  return 'Cold: non-cabbage crops need +1 day.';
}
