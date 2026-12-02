// Season's Bounty — crops.js
// Every crop: what it costs, what it pays, how long it takes, and which
// season rewards it. Fast crops pay little; slow crops pay a lot; the
// seasonal crop harvested in its season pays double.

export const CROP_ORDER = ['radish', 'lettuce', 'strawberry', 'tomato', 'pumpkin', 'cabbage'];

export const CROPS = {
  radish: {
    name: 'Radish', price: 3, sell: 8, days: 2,
    color: '#d93838', leaf: '#3f9e4d', bonusSeason: null,
    blurb: 'Fast & cheap',
  },
  lettuce: {
    name: 'Lettuce', price: 4, sell: 11, days: 3,
    color: '#7bc043', leaf: '#5da32e', bonusSeason: null,
    blurb: 'Steady grower',
  },
  strawberry: {
    name: 'Strawberry', price: 6, sell: 18, days: 4,
    color: '#ef4d7b', leaf: '#2f8f3a', bonusSeason: 'spring',
    blurb: 'Spring star',
  },
  tomato: {
    name: 'Tomato', price: 8, sell: 24, days: 5,
    color: '#e2483d', leaf: '#3a7d2c', bonusSeason: 'summer',
    blurb: 'Summer star',
  },
  pumpkin: {
    name: 'Pumpkin', price: 10, sell: 34, days: 7,
    color: '#ef8f1f', leaf: '#4c8a2f', bonusSeason: 'autumn',
    blurb: 'Slow & rich',
  },
  cabbage: {
    name: 'Cabbage', price: 5, sell: 15, days: 4,
    color: '#8fc25a', leaf: '#6da344', bonusSeason: 'winter',
    blurb: 'Winter hardy',
  },
};

// Visual growth stage: 0 seed, 1 sprout, 2 growing, 3 mature.
export function stageOf(growth, days) {
  if (growth <= 0) return 0;
  if (growth < days * 0.45) return 1;
  if (growth < days) return 2;
  return 3;
}

// Winter slows every crop except cabbage by one extra day.
export function effectiveDays(cropId, seasonId) {
  const base = CROPS[cropId].days;
  if (seasonId === 'winter' && cropId !== 'cabbage') return base + 1;
  return base;
}

export function harvestValue(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (crop.bonusSeason && crop.bonusSeason === seasonId) return crop.sell * 2;
  return crop.sell;
}

export function isBonusSeason(cropId, seasonId) {
  const crop = CROPS[cropId];
  return crop.bonusSeason !== null && crop.bonusSeason === seasonId;
}
