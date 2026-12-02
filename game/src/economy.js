// Economy: coins, the seed shop, the harvest inventory, and the season quota.
// Harvest goes into the inventory; selling converts it to coins at once.

import { CROPS, QUOTA_BONUS, SEASON_QUOTA } from './config.js';
import { seasonMultiplier } from './seasons.js';

export function newWallet() {
  return { coins: 120, compost: 2 };
}

export function newStock() {
  return { selada: 3, wortel: 2, bunga: 2, labu: 1 };
}

export function newHarvest() {
  return { selada: 0, wortel: 0, bunga: 0, labu: 0 };
}

/** Price of one seed of `cropId`. */
export function seedPrice(cropId) {
  return CROPS[cropId].seedPrice;
}

/** Sell price of one harvested crop today (season favourite pays 1.5x). */
export function sellPrice(day, cropId) {
  return Math.round(CROPS[cropId].sellPrice * seasonMultiplier(day, cropId));
}

/** Buy one seed: coins fall, stock rises. False when broke. */
export function buySeed(wallet, stock, cropId) {
  const price = seedPrice(cropId);
  if (wallet.coins < price) return false;
  wallet.coins -= price;
  stock[cropId] += 1;
  return true;
}

/** Spend one seed from stock to plant. False when none held. */
export function spendSeed(stock, cropId) {
  if (stock[cropId] <= 0) return false;
  stock[cropId] -= 1;
  return true;
}

/** Add a harvested crop to the inventory; sunflowers also drop a compost. */
export function addHarvest(wallet, harvest, cropId) {
  harvest[cropId] += 1;
  if (cropId === 'bunga') wallet.compost += 1;
}

/** Sell everything in the harvest inventory. Returns coins earned. */
export function sellAll(day, wallet, harvest) {
  let earned = 0;
  for (const id of Object.keys(harvest)) {
    earned += harvest[id] * sellPrice(day, id);
    harvest[id] = 0;
  }
  wallet.coins += earned;
  return earned;
}

/** Total crops sitting in the harvest inventory. */
export function harvestCount(harvest) {
  return Object.values(harvest).reduce((a, b) => a + b, 0);
}

/** Season quota check: harvest target met earns the bonus once. */
export function quotaMet(harvestedThisSeason) {
  return harvestedThisSeason >= SEASON_QUOTA;
}

export function quotaBonus(wallet) {
  wallet.coins += QUOTA_BONUS;
  return QUOTA_BONUS;
}
