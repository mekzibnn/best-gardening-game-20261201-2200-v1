// Season's Bounty — inventory.js
// Coins, seed packets, fertilizer and the harvest basket. Buying spends
// coins, selling turns the basket into coins; the basket remembers the
// value each crop was worth when it was picked.

import { CROPS } from './crops.js';

export const FERTILIZER_PRICE = 8;

export function createInventory() {
  return {
    coins: 30,
    seeds: { radish: 3, lettuce: 2, strawberry: 0, tomato: 0, pumpkin: 0, cabbage: 0 },
    fertilizer: 2,
    harvest: {}, // cropId -> { count, value }
  };
}

export function buySeed(inv, cropId) {
  const crop = CROPS[cropId];
  if (inv.coins < crop.price) return false;
  inv.coins -= crop.price;
  inv.seeds[cropId] += 1;
  return true;
}

export function buyFertilizer(inv) {
  const price = FERTILIZER_PRICE;
  if (inv.coins < price) return false;
  inv.coins -= price;
  inv.fertilizer += 1;
  return true;
}

export function addHarvest(inv, cropId, value) {
  if (!inv.harvest[cropId]) inv.harvest[cropId] = { count: 0, value: 0 };
  inv.harvest[cropId].count += 1;
  inv.harvest[cropId].value += value;
}

export function harvestTotalValue(inv) {
  let total = 0;
  for (const key of Object.keys(inv.harvest)) total += inv.harvest[key].value;
  return total;
}

export function harvestTotalCount(inv) {
  let total = 0;
  for (const key of Object.keys(inv.harvest)) total += inv.harvest[key].count;
  return total;
}

export function sellAll(inv) {
  const earned = harvestTotalValue(inv);
  inv.coins += earned;
  inv.harvest = {};
  return earned;
}
