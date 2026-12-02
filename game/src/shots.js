// Screenshot scenes behind ?shot=start|plant|water|harvest.
// Each scene sets a fixed day, fixed beds and a fixed clock, so the same
// shot loads identically every time. No play is simulated: the beds are
// laid out by hand to show the game at its best.

import { freshPlot, plant as plantCrop } from './soil.js';
import { makeRng } from './random.js';

function setPlot(state, i, cropId, grown, moisture, wilted) {
  const plot = state.plots[i];
  plot.tilled = true;
  plot.moisture = moisture;
  plot.pest = false;
  if (cropId) {
    plantCrop(plot, cropId);
    plot.grown = grown;
  }
  // plant() clears wilt, so set it last.
  plot.wilted = !!wilted;
}

function baseScene(state, name) {
  state.screen = 'play';
  state.shot = name;
  state.floaters = [];
  state.wateringFx = 0;
  state.hoverPlot = -1;
  state.rng = makeRng(20261202);
}

/** Stage the named scene on `state` and return the frozen clock for it. */
export function stageShot(name, state) {
  state.plots = Array.from({ length: 12 }, () => freshPlot());
  state.harvest = { selada: 0, wortel: 0, bunga: 0, labu: 0 };
  state.harvestedSeason = 0;
  state.wallet.compost = 2;
  if (name === 'plant') {
    baseScene(state, name);
    state.day = 1;
    state.wallet.coins = 120;
    state.stock = { selada: 3, wortel: 2, bunga: 2, labu: 1 };
    state.selectedSeed = 'selada';
    state.tool = 'plant';
    setPlot(state, 0, 'selada', 0.4, 70, false);
    setPlot(state, 1, 'wortel', 0.6, 70, false);
    setPlot(state, 2, 'bunga', 0.6, 70, false);
    setPlot(state, 3, 'labu', 0.6, 70, false);
    setPlot(state, 4, 'selada', 1.3, 65, false);
    for (const i of [5, 6, 7, 8, 9, 10, 11]) {
      state.plots[i].tilled = true;
      state.plots[i].moisture = 60;
    }
    state.hoverPlot = 5; // empty tilled bed, ready for the next seed
    return 2500;
  }
  if (name === 'water') {
    baseScene(state, name);
    state.day = 3;
    state.wallet.coins = 132;
    state.stock = { selada: 2, wortel: 1, bunga: 2, labu: 1 };
    state.selectedSeed = 'wortel';
    state.tool = 'water';
    setPlot(state, 0, 'selada', 2, 55, false); // ready
    setPlot(state, 1, 'wortel', 2, 60, false); // grown
    setPlot(state, 2, 'bunga', 2.2, 60, false); // young
    setPlot(state, 3, 'labu', 2.4, 60, false); // young
    setPlot(state, 4, 'wortel', 1.2, 12, true); // dry + wilted
    setPlot(state, 5, 'selada', 1.1, 45, false);
    setPlot(state, 6, 'bunga', 3.1, 60, false);
    setPlot(state, 7, 'labu', 3.4, 60, false);
    for (const i of [8, 9, 10, 11]) {
      state.plots[i].tilled = true;
      state.plots[i].moisture = 55;
    }
    state.hoverPlot = 4; // the thirsty bed, can tilted over it
    state.wateringFx = 30;
    return 4200;
  }
  if (name === 'harvest') {
    baseScene(state, name);
    state.day = 5;
    state.wallet.coins = 214;
    state.stock = { selada: 1, wortel: 2, bunga: 1, labu: 0 };
    state.selectedSeed = 'labu';
    state.tool = 'harvest';
    setPlot(state, 0, 'selada', 2, 70, false); // ready
    setPlot(state, 1, 'wortel', 3, 70, false); // ready
    setPlot(state, 2, 'bunga', 4, 70, false); // ready
    setPlot(state, 3, 'labu', 4.2, 70, false); // grown, almost ready
    setPlot(state, 4, 'selada', 2, 70, false); // ready
    setPlot(state, 5, 'wortel', 3, 70, false); // ready
    setPlot(state, 6, 'bunga', 2.6, 65, false);
    setPlot(state, 7, 'labu', 3.1, 65, false);
    for (const i of [8, 9, 10, 11]) {
      state.plots[i].tilled = true;
      state.plots[i].moisture = 60;
    }
    state.harvest = { selada: 4, wortel: 3, bunga: 2, labu: 1 };
    state.harvestedSeason = 9;
    state.hoverPlot = 1;
    state.floaters = [{ x: 552, y: 185, text: '+45 koin', life: 1 }];
    return 6100;
  }
  // Default: start — day 1, freshly tilled empty beds, can in hand.
  baseScene(state, 'start');
  state.day = 1;
  state.wallet.coins = 120;
  state.stock = { selada: 3, wortel: 2, bunga: 2, labu: 1 };
  state.selectedSeed = 'wortel';
  state.tool = 'water';
  for (const plot of state.plots) {
    plot.tilled = true;
    plot.moisture = 60;
  }
  return 1000;
}
