// Coins, seed stock and the harvest basket: the economy of Sunpetal Farm.
// Seeds are bought with coins, crops are harvested into the basket, and the
// basket is sold in one go. Money is the score.
import { CROPS, cropById } from './crops.js';

/** Starting purse and seed stock for a new game. */
export function freshEconomy() {
  return {
    coins: 40,
    earned: 0,
    seeds: { radish: 4, lettuce: 3, carrot: 2, tomato: 0, sunpetal: 0, pumpkin: 0 },
    harvest: {},
  };
}

/** How many seeds of one crop the player owns. */
export function seedCount(economy, cropId) {
  return economy.seeds[cropId] ?? 0;
}

/** How many harvested pieces of one crop sit in the basket. */
export function harvestCount(economy, cropId) {
  return economy.harvest[cropId] ?? 0;
}

/** Total pieces in the harvest basket. */
export function basketTotal(economy) {
  return Object.values(economy.harvest).reduce((sum, count) => sum + count, 0);
}

/** Value of the whole basket at current sell prices. */
export function basketValue(economy) {
  let value = 0;
  for (const [cropId, count] of Object.entries(economy.harvest)) {
    const crop = cropById(cropId);
    if (crop) value += crop.sellPrice * count;
  }
  return value;
}

/**
 * Buy one seed: costs coins, adds to the seed stock. Returns false when the
 * player cannot afford it or the crop id is unknown.
 */
export function buySeed(economy, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (economy.coins < crop.seedPrice) return false;
  economy.coins -= crop.seedPrice;
  economy.seeds[cropId] = seedCount(economy, cropId) + 1;
  return true;
}

/** Spend one seed from the stock (planting). Returns false when none is left. */
export function spendSeed(economy, cropId) {
  if (seedCount(economy, cropId) <= 0) return false;
  economy.seeds[cropId] -= 1;
  return true;
}

/** Add harvested pieces to the basket. */
export function addHarvest(economy, cropId, count) {
  economy.harvest[cropId] = harvestCount(economy, cropId) + count;
}

/**
 * Sell the whole basket: coins in, basket emptied. Returns the coins gained.
 */
export function sellHarvest(economy) {
  const value = basketValue(economy);
  if (value <= 0) return 0;
  economy.coins += value;
  economy.earned += value;
  economy.harvest = {};
  return value;
}

/** Cheapest seed price on the shelf — the bankruptcy line. */
export function cheapestSeedPrice() {
  return Math.min(...CROPS.map((crop) => crop.seedPrice));
}

/**
 * True when the player is broke with nothing left to grow or sell: no coins
 * for the cheapest seed, no seeds, no planted crops, an empty basket.
 */
export function isBankrupt(economy, beds) {
  if (economy.coins >= cheapestSeedPrice()) return false;
  if (basketTotal(economy) > 0) return false;
  if (Object.values(economy.seeds).some((count) => count > 0)) return false;
  return !beds.some((bed) => bed.cropId !== null);
}
