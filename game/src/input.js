// Input: mouse, touch and keyboard, all through one pointer layer.
// The canvas is drawn at a fixed 1280x720 and scaled by CSS, so every
// pointer position is mapped back into game coordinates before hit-testing.

import { VIEW } from './config.js';

/** Map a pointer event to game coordinates inside the canvas. */
export function toGameCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function inside(p, r) {
  return r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

/**
 * Wire the canvas to the game's actions. `hit` is a function returning the
 * current hit rectangles (plots, tools, seeds, buttons) from render.js;
 * `get` returns the live game state; `act` holds the action callbacks.
 */
export function attachInput(canvas, hit, get, act) {
  let hover = { x: -1, y: -1 };

  canvas.addEventListener('pointermove', (e) => {
    hover = toGameCoords(canvas, e);
    act.hover(hover);
  });

  canvas.addEventListener('pointerdown', (e) => {
    const p = toGameCoords(canvas, e);
    hover = p;
    act.hover(p);
    const state = get();
    const r = hit();
    if (state.screen === 'title') {
      if (inside(p, r.startBtn)) act.start();
      return;
    }
    if (state.screen === 'summary' || state.screen === 'help') {
      if (inside(p, r.closeBtn)) act.closeOverlay();
      return;
    }
    // Bottom toolbar: tool buttons then the sleep button.
    for (let i = 0; i < r.tools.length; i += 1) {
      if (inside(p, r.tools[i])) {
        act.tool(r.tools[i].id);
        return;
      }
    }
    if (inside(p, r.sleepBtn)) {
      act.sleep();
      return;
    }
    if (inside(p, r.sellBtn)) {
      act.sell();
      return;
    }
    // Right panel: seed rows (select) and their buy buttons.
    for (let i = 0; i < r.seeds.length; i += 1) {
      if (inside(p, r.seeds[i].buy)) {
        act.buy(r.seeds[i].id);
        return;
      }
      if (inside(p, r.seeds[i].row)) {
        act.seed(r.seeds[i].id);
        return;
      }
    }
    // Garden plots.
    for (let i = 0; i < r.plots.length; i += 1) {
      if (inside(p, r.plots[i])) {
        act.plot(i);
        return;
      }
    }
  });

  canvas.addEventListener('pointerleave', () => act.hover({ x: -1, y: -1 }));

  window.addEventListener('keydown', (e) => {
    const state = get();
    if (e.key === 'h' || e.key === 'H') {
      if (state.screen === 'play') act.help();
      else if (state.screen === 'help') act.closeOverlay();
      return;
    }
    if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      act.start();
      return;
    }
    if (state.screen === 'summary' && e.key === 'Enter') {
      act.closeOverlay();
      return;
    }
    if (state.screen !== 'play') return;
    if (e.key === 'Enter') act.sleep();
    else if (e.key === ' ') {
      e.preventDefault();
      act.tool('water');
    } else if (e.key === '1') act.seed('selada');
    else if (e.key === '2') act.seed('wortel');
    else if (e.key === '3') act.seed('bunga');
    else if (e.key === '4') act.seed('labu');
    else if (e.key === 'c' || e.key === 'C') act.tool('till');
    else if (e.key === 't' || e.key === 'T') act.tool('plant');
    else if (e.key === 'p' || e.key === 'P') act.tool('fertilize');
  });

  return { getHover: () => hover };
}
