// Seasons and the on-screen calendar: 4 seasons x 7 days, a favourite crop
// per season that sells for 1.5x, and the day counter.

import { DAYS_PER_SEASON, SEASONS } from './config.js';

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayOfSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Season index 0..3 for a given absolute day. */
export function seasonIndexOf(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

/** Is `day` the last day of its season? */
export function isSeasonEnd(day) {
  return dayOfSeason(day) === DAYS_PER_SEASON;
}

/** Sell-price multiplier for a crop on this day (1.5 for the season favourite). */
export function seasonMultiplier(day, cropId) {
  return seasonOf(day).fav === cropId ? 1.5 : 1;
}

/** Label shown in the HUD: "Hari 3 · Semi". */
export function dayLabel(day) {
  return `Hari ${dayOfSeason(day)} · ${seasonOf(day).name}`;
}
