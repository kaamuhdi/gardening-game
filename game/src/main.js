// Kebun Senja — game loop, state and actions. The canvas is the whole game:
// every button lives in the canvas (render.js) except the touch bar below it
// on small screens, which calls the same actions.

import { CROPS, DAILY_DRY, GARDEN, PEST_CHANCE, RAIN_CHANCE, SEASON_QUOTA, VIEW } from './config.js';
import { makeRng } from './random.js';
import { freshPlot, till, plant as plantCrop, water as waterPlot, fertilize as fertilizePlot, overnight, rain } from './soil.js';
import { isReady } from './plants.js';
import { dayOfSeason, isSeasonEnd, seasonOf } from './seasons.js';
import { addHarvest, buySeed, newHarvest, newStock, newWallet, quotaBonus, quotaMet, sellAll, spendSeed } from './economy.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

/** Build a fresh game state (new game, or the base a shot stages over). */
export function createState() {
  const layout = makeRng(7);
  const stars = Array.from({ length: 60 }, () => ({
    x: layout() * VIEW.width,
    y: layout() * 260,
    phase: layout() * Math.PI * 2,
  }));
  const butterflies = [
    { x: 700, y: 180, phase: 0, color: '#ffb3c7' },
    { x: 240, y: 150, phase: 2.1, color: '#bfe3ff' },
  ];
  return {
    screen: 'title',
    day: 1,
    wallet: newWallet(),
    stock: newStock(),
    harvest: newHarvest(),
    harvestedSeason: 0,
    plots: Array.from({ length: GARDEN.cols * GARDEN.rows }, () => freshPlot()),
    selectedSeed: 'wortel',
    tool: 'water',
    hoverPlot: -1,
    hover: { x: -1, y: -1 },
    floaters: [],
    butterflies,
    stars,
    summary: { title: '', lines: [] },
    wateringFx: 0,
    shot: null,
    frozenT: 0,
    rng: makeRng((Date.now() % 2147483647) || 1),
  };
}

const state = createState();

// ---- tiny synthesised sounds (WebAudio, no audio files) ----
let audioCtx = null;
function audio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}
function tone(freq, dur, type, vol, when) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.06, ac.currentTime + (when || 0));
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (when || 0) + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime + (when || 0));
    osc.stop(ac.currentTime + (when || 0) + dur);
  } catch {
    // Headless or muted: silence is fine.
  }
}
function sfx(name) {
  if (name === 'plant') tone(520, 0.12, 'triangle', 0.07);
  else if (name === 'water') { tone(300, 0.25, 'sine', 0.05); tone(420, 0.2, 'sine', 0.04, 0.08); }
  else if (name === 'harvest') { tone(660, 0.1, 'triangle', 0.07); tone(880, 0.14, 'triangle', 0.07, 0.09); }
  else if (name === 'coin') { tone(990, 0.08, 'square', 0.04); tone(1320, 0.12, 'square', 0.04, 0.07); }
  else if (name === 'dig') tone(180, 0.1, 'sawtooth', 0.05);
  else if (name === 'sleep') { tone(392, 0.3, 'sine', 0.05); tone(330, 0.4, 'sine', 0.05, 0.2); }
  else if (name === 'bad') tone(140, 0.18, 'sawtooth', 0.05);
}
window.addEventListener('pointerdown', () => audio(), { once: true });

// ---- actions ----
let lastHit = null;

function floater(x, y, text) {
  state.floaters.push({ x, y, text, life: 1 });
  if (state.floaters.length > 8) state.floaters.shift();
}

function plotCentre(i) {
  const col = i % GARDEN.cols;
  const row = Math.floor(i / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX) + GARDEN.plotW / 2,
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY) + 30,
  };
}

const actions = {
  hover(p) {
    state.hover = p;
    state.hoverPlot = -1;
    if (!lastHit || state.screen !== 'play') return;
    for (let i = 0; i < lastHit.plots.length; i += 1) {
      const r = lastHit.plots[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        state.hoverPlot = i;
        return;
      }
    }
  },
  start() {
    state.screen = 'play';
    sfx('coin');
  },
  help() {
    if (state.screen === 'play') state.screen = 'help';
  },
  closeOverlay() {
    if (state.screen === 'summary' || state.screen === 'help') state.screen = 'play';
  },
  tool(id) {
    state.tool = id;
    if (id === 'water') sfx('water');
  },
  seed(id) {
    state.selectedSeed = id;
    state.tool = 'plant';
  },
  buy(id) {
    if (buySeed(state.wallet, state.stock, id)) sfx('coin');
    else {
      sfx('bad');
      floater(1070, 200, 'Koin tidak cukup!');
    }
  },
  sell() {
    const earned = sellAll(state.day, state.wallet, state.harvest);
    if (earned > 0) {
      sfx('coin');
      floater(1070, 420, `+${earned} koin`);
    } else {
      sfx('bad');
      floater(1070, 420, 'Belum ada panen');
    }
  },
  plot(i) {
    if (state.screen !== 'play') return;
    const plot = state.plots[i];
    const c = plotCentre(i);
    if (plot.pest) {
      plot.pest = false;
      floater(c.x, c.y, 'Hama diusir!');
      sfx('dig');
      return;
    }
    if (state.tool === 'till') {
      if (till(plot)) sfx('dig');
      return;
    }
    if (state.tool === 'plant') {
      if (!plot.tilled) {
        floater(c.x, c.y, 'Cangkul dulu!');
        sfx('bad');
        return;
      }
      if (plot.crop) return;
      if (state.stock[state.selectedSeed] <= 0) {
        if (!buySeed(state.wallet, state.stock, state.selectedSeed)) {
          floater(c.x, c.y, 'Benih habis — beli dulu!');
          sfx('bad');
          return;
        }
      }
      spendSeed(state.stock, state.selectedSeed);
      plantCrop(plot, state.selectedSeed);
      sfx('plant');
      return;
    }
    if (state.tool === 'water') {
      if (waterPlot(plot)) {
        state.wateringFx = 45;
        sfx('water');
      }
      return;
    }
    if (state.tool === 'fertilize') {
      if (!plot.crop) {
        floater(c.x, c.y, 'Tidak ada tanaman');
        return;
      }
      if (state.wallet.compost <= 0) {
        floater(c.x, c.y, 'Pupuk habis!');
        sfx('bad');
        return;
      }
      state.wallet.compost -= 1;
      fertilizePlot(plot);
      floater(c.x, c.y, '+1 hari tumbuh');
      sfx('plant');
      return;
    }
    if (state.tool === 'harvest') {
      if (!plot.crop) return;
      if (!isReady(plot.crop, plot.grown)) {
        floater(c.x, c.y, 'Belum siap panen');
        sfx('bad');
        return;
      }
      const name = CROPS[plot.crop].name;
      addHarvest(state.wallet, state.harvest, plot.crop);
      state.harvestedSeason += 1;
      plot.crop = null;
      plot.grown = 0;
      plot.moisture = 55;
      floater(c.x, c.y, `+1 ${name}`);
      sfx('harvest');
    }
  },
  sleep() {
    if (state.screen !== 'play') return;
    const endedDay = state.day;
    let grown = 0;
    let wilted = 0;
    for (const p of state.plots) {
      const before = p.grown;
      overnight(p);
      if (p.grown > before) grown += 1;
      if (p.wilted && p.crop) wilted += 1;
    }
    const lines = [`${grown} tanaman tumbuh semalam.`];
    if (wilted > 0) lines.push(`${wilted} tanaman layu — siram pagi ini.`);
    if (state.rng() < RAIN_CHANCE) {
      rain(state.plots);
      lines.push('Hujan turun semalam — semua bedeng basah gratis.');
    }
    const planted = state.plots.map((p, i) => (p.crop && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0 && state.rng() < PEST_CHANCE) {
      const i = planted[Math.floor(state.rng() * planted.length)];
      state.plots[i].pest = true;
      lines.push('Hama mampir di salah satu bedeng — klik untuk mengusir!');
    }
    state.day += 1;
    let title = `Hari ${endedDay} selesai`;
    if (isSeasonEnd(endedDay)) {
      const season = seasonOf(endedDay);
      title = `Musim ${season.name} selesai`;
      if (quotaMet(state.harvestedSeason)) {
        const bonus = quotaBonus(state.wallet);
        lines.push(`Kuota ${SEASON_QUOTA} panen tercapai! Bonus +${bonus} koin.`);
      } else {
        lines.push(`Kuota musim ${state.harvestedSeason}/${SEASON_QUOTA} — belum tercapai.`);
      }
      state.harvestedSeason = 0;
    }
    lines.push(`Sekarang ${dayOfSeason(state.day) === 1 ? 'musim baru' : ''} hari ${dayOfSeason(state.day)} musim ${seasonOf(state.day).name}.`);
    state.summary = { title, lines };
    state.screen = 'summary';
    sfx('sleep');
  },
};

attachInput(canvas, () => lastHit, () => state, actions);

// Touch bar under the canvas (small screens): same actions as the toolbar.
document.querySelectorAll('#touchbar [data-act]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const [kind, arg] = btn.dataset.act.split(':');
    if (kind === 'tool') actions.tool(arg);
    else if (kind === 'sleep') actions.sleep();
    else if (kind === 'seed') actions.seed(arg);
    else if (kind === 'sell') actions.sell();
    else if (kind === 'help') actions.help();
  });
});

// ---- boot: a ?shot= scene is deterministic, anything else is the title ----
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  state.frozenT = stageShot(shot, state);
  statusEl.textContent = `Kebun Senja — adegan ${shot}, hari ${state.day} musim ${seasonOf(state.day).name}.`;
} else {
  statusEl.textContent = 'Kebun Senja — klik MULAI BERKEBUN untuk bermain.';
}

// ---- loop ----
function frame(now) {
  const t = state.shot ? state.frozenT : now;
  lastHit = render(ctx, state, t);
  if (!state.shot) {
    for (const f of state.floaters) {
      f.y -= 0.35;
      f.life -= 0.012;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    if (state.wateringFx > 0) state.wateringFx -= 1;
  }
  requestAnimationFrame(frame);
}
render(ctx, state, state.shot ? state.frozenT : 0); // first frame now, so a screenshot never catches a blank canvas
requestAnimationFrame(frame);
