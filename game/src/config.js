// Kebun Senja — configuration: canvas size, crops, seasons, prices, tools.
// Every number the game balances on lives here so tuning never touches logic.

export const VIEW = { width: 1280, height: 720 };

// Garden bed grid: 4 columns x 3 rows of plots.
export const GARDEN = { x: 36, y: 100, cols: 4, rows: 3, plotW: 196, plotH: 140, gapX: 16, gapY: 14 };

// Right-hand panel (seed shop + harvest inventory + quota).
export const PANEL = { x: 892, y: 104, w: 352, h: 512 };

// Bottom toolbar (tools, hints, sleep button).
export const BAR = { y: 632, h: 76 };

// Crops: growDays = days from seed to ready; price = sell price in coins.
export const CROPS = {
  selada: { id: 'selada', name: 'Selada', growDays: 2, seedPrice: 8, sellPrice: 14, leaf: '#7ed957', fruit: '#a8e063', blurb: 'Cepat panen' },
  wortel: { id: 'wortel', name: 'Wortel', growDays: 3, seedPrice: 12, sellPrice: 22, leaf: '#4caf50', fruit: '#ff8c42', blurb: 'Manis & stabil' },
  bunga: { id: 'bunga', name: 'Bunga Matahari', growDays: 4, seedPrice: 15, sellPrice: 30, leaf: '#558b2f', fruit: '#ffd93b', blurb: 'Panggil lebah' },
  labu: { id: 'labu', name: 'Labu', growDays: 5, seedPrice: 20, sellPrice: 45, leaf: '#2e7d32', fruit: '#ff7b24', blurb: 'Lama, mahal' },
};
export const CROP_ORDER = ['selada', 'wortel', 'bunga', 'labu'];

// Seasons: 7 days each. The favourite crop sells for 1.5x during its season.
export const SEASONS = [
  { id: 'semi', name: 'Semi', fav: 'selada', sky: ['#3b2a63', '#ff9a5c'], accent: '#ffb3c7' },
  { id: 'panas', name: 'Panas', fav: 'wortel', sky: ['#274b8f', '#ffb347'], accent: '#ffd93b' },
  { id: 'gugur', name: 'Gugur', fav: 'labu', sky: ['#4a2c1a', '#e07840'], accent: '#ff8c42' },
  { id: 'dingin', name: 'Dingin', fav: 'bunga', sky: ['#1d2b53', '#7fa8c9'], accent: '#bfe3ff' },
];
export const DAYS_PER_SEASON = 7;

// Tools the player picks from the bottom bar.
export const TOOLS = [
  { id: 'till', name: 'Cangkul', key: 'C', hint: 'Gali bedeng' },
  { id: 'plant', name: 'Tanam', key: 'T', hint: 'Tanam benih' },
  { id: 'water', name: 'Siram', key: 'Spasi', hint: 'Siram bedeng' },
  { id: 'fertilize', name: 'Pupuk', key: 'P', hint: 'Pupuk kompos' },
  { id: 'harvest', name: 'Panen', key: 'H', hint: 'Panen hasil' },
];

export const START_COINS = 120;
export const START_COMPOST = 2;
export const START_SEEDS = { selada: 3, wortel: 2, bunga: 2, labu: 1 };
export const SEASON_QUOTA = 12;
export const QUOTA_BONUS = 50;
export const DRY_LINE = 25; // moisture below this: no growth, crop wilts
export const DAILY_DRY = 35; // moisture lost per night
export const RAIN_CHANCE = 0.25;
export const PEST_CHANCE = 0.2;
