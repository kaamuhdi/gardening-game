// Soil: moisture, wilting and compost fertiliser, per plot.
// A plot is { tilled, crop, grown, moisture, wilted, pest }.

import { DRY_LINE } from './config.js';

/** A fresh untilled plot. */
export function freshPlot() {
  return { tilled: false, crop: null, grown: 0, moisture: 40, wilted: false, pest: false };
}

export function till(plot) {
  if (plot.tilled) return false;
  plot.tilled = true;
  plot.moisture = 55;
  return true;
}

export function plant(plot, cropId) {
  if (!plot.tilled || plot.crop) return false;
  plot.crop = cropId;
  plot.grown = 0;
  plot.wilted = false;
  plot.pest = false;
  return true;
}

/** Water a plot: soil soaked, wilt cleared. Returns false when already soaked. */
export function water(plot) {
  if (!plot.tilled) return false;
  if (plot.moisture >= 100) return false;
  plot.moisture = 100;
  plot.wilted = false;
  return true;
}

/** Compost: +1 day of growth at once, if the plot holds a growing crop. */
export function fertilize(plot) {
  if (!plot.crop) return false;
  plot.grown += 1;
  return true;
}

/** One night passes for a plot: dry out, grow if wet enough, wilt if dry. */
export function overnight(plot) {
  if (!plot.tilled) return;
  plot.moisture = Math.max(0, plot.moisture - 35);
  if (!plot.crop) return;
  if (plot.pest) return; // a pest eats the night's growth
  if (plot.moisture >= DRY_LINE) {
    plot.grown += 1;
    plot.wilted = false;
  } else {
    plot.wilted = true;
  }
}

/** Rain soaks every plot for free. */
export function rain(plots) {
  for (const p of plots) if (p.tilled) p.moisture = Math.min(100, p.moisture + 70);
}

/** Soil colour: wet soil is dark, dry soil pale and cracked. */
export function soilColor(moisture) {
  if (moisture >= 70) return '#5a3a22';
  if (moisture >= 40) return '#6e4a2c';
  if (moisture >= 25) return '#8a6136';
  return '#a07a48';
}
