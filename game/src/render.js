// Render: every pixel of Kebun Senja — dusk sky, beds, crops, the gardener
// with the watering can in hand, the seed & harvest panels, the season
// calendar, and the day-end overlays. Also returns the hit rectangles input
// uses, so what you see is exactly what you can click.

import { BAR, CROP_ORDER, CROPS, DAYS_PER_SEASON, GARDEN, PANEL, SEASONS, TOOLS, VIEW } from './config.js';
import { drawCrop, growthStage, isReady } from './plants.js';
import { soilColor } from './soil.js';
import { dayLabel, seasonIndexOf } from './seasons.js';
import { sellPrice } from './economy.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 600} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

function drawSky(ctx, state, t) {
  const season = SEASONS[seasonIndexOf(state.day)];
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, season.sky[0]);
  g.addColorStop(0.55, season.sky[1]);
  g.addColorStop(1, '#7a4a2b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const s of state.stars) {
    const tw = 0.5 + 0.5 * Math.sin(t / 700 + s.phase);
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillRect(s.x, s.y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Warm dusk glow along the horizon, behind the hills.
  const hg = ctx.createLinearGradient(0, 230, 0, 340);
  hg.addColorStop(0, 'rgba(255, 150, 80, 0)');
  hg.addColorStop(0.5, 'rgba(255, 150, 80, 0.30)');
  hg.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 230, VIEW.width, 110);
  // Distant hills and the grass the beds sit on.
  ctx.fillStyle = '#3d5a34';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(320, 270, 640, 320);
  ctx.quadraticCurveTo(960, 360, 1280, 300);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#466b3a';
  ctx.fillRect(0, 560, VIEW.width, 160);
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(24, 16, 40, 0.72)';
  roundRect(ctx, 16, 10, VIEW.width - 32, 72, 14);
  ctx.fill();
  text(ctx, 'KEBUN SENJA', 36, 34, 26, '#ffd682', 800);
  text(ctx, 'Dusk Harvest', 36, 60, 12, '#e8b4c8', 600);
  // Season calendar: 4 seasons x 7 day dots, current day ringed.
  const calX = 330;
  const calY = 46;
  text(ctx, dayLabel(state.day), calX, 24, 14, '#fff', 700);
  for (let s = 0; s < 4; s += 1) {
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const x = calX + 14 + s * 92 + d * 12;
      const y = calY;
      const isNow = s === seasonIndexOf(state.day) && d === ((state.day - 1) % DAYS_PER_SEASON);
      const isPast = s < seasonIndexOf(state.day) || (s === seasonIndexOf(state.day) && d < ((state.day - 1) % DAYS_PER_SEASON));
      ctx.fillStyle = isNow ? '#ffd93b' : isPast ? SEASONS[s].accent : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(x, y, isNow ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (isNow) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    text(ctx, SEASONS[s].name, calX + 14 + s * 92 + 30, 68, 10, 'rgba(255,255,255,0.65)', 600, 'center');
  }
  // Coins and compost, right side.
  const coinX = 1150;
  ctx.fillStyle = '#ffd93b';
  ctx.beginPath();
  ctx.arc(coinX, 34, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = '800 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', coinX, 35);
  text(ctx, `${state.wallet.coins}`, coinX + 22, 34, 22, '#fff', 800);
  text(ctx, `Pupuk ${state.wallet.compost}`, coinX - 30, 62, 13, '#c9e7a8', 700, 'right');
  text(ctx, `Kuota ${state.harvestedSeason}/12`, 1010, 62, 13, '#ffd93b', 700, 'right');
}

function drawPlot(ctx, state, plot, rect, hovered, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, rect.x + 3, rect.y + 4, rect.w, rect.h, 12);
  ctx.fill();
  if (!plot.tilled) {
    // Untilled grass with a hint to dig.
    ctx.fillStyle = '#55763f';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 5; i += 1) {
      const gx = rect.x + 24 + i * 36;
      ctx.beginPath();
      ctx.moveTo(gx, rect.y + rect.h - 18);
      ctx.lineTo(gx + 4, rect.y + rect.h - 34);
      ctx.lineTo(gx + 8, rect.y + rect.h - 18);
      ctx.closePath();
      ctx.fill();
    }
    if (hovered) text(ctx, 'Cangkul dulu', rect.x + rect.w / 2, rect.y + 42, 14, 'rgba(255,255,255,0.9)', 700, 'center');
  } else {
    ctx.fillStyle = soilColor(plot.moisture);
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (const fy of [rect.y + 38, rect.y + 74, rect.y + 110]) {
      ctx.beginPath();
      ctx.moveTo(rect.x + 12, fy);
      ctx.lineTo(rect.x + rect.w - 12, fy);
      ctx.stroke();
    }
    if (plot.crop) {
      const stage = growthStage(plot.crop, plot.grown);
      const ready = isReady(plot.crop, plot.grown);
      drawCrop(ctx, plot.crop, stage, rect.x + rect.w / 2, rect.y + rect.h - 34, 1.05, t, ready);
      if (plot.wilted) {
        ctx.fillStyle = 'rgba(120, 72, 20, 0.35)';
        roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
        ctx.fill();
        ctx.fillStyle = 'rgba(20, 10, 5, 0.72)';
        roundRect(ctx, rect.x + rect.w / 2 - 62, rect.y + 12, 124, 24, 12);
        ctx.fill();
        text(ctx, 'LAYU — siram!', rect.x + rect.w / 2, rect.y + 25, 14, '#ffd9a0', 800, 'center');
      }
      if (ready) {
        ctx.fillStyle = 'rgba(20, 10, 5, 0.72)';
        roundRect(ctx, rect.x + rect.w / 2 - 58, rect.y + 12, 116, 24, 12);
        ctx.fill();
        text(ctx, 'SIAP PANEN', rect.x + rect.w / 2, rect.y + 25, 14, '#fff7ae', 800, 'center');
      }
    }
    if (plot.pest) {
      // A beetle pest: click it away.
      const px = rect.x + rect.w - 30;
      const py = rect.y + 26;
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.ellipse(px, py, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b2b2b';
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(px + s * 8, py - 4);
        ctx.lineTo(px + s * 16, py - 10);
        ctx.moveTo(px + s * 8, py + 4);
        ctx.lineTo(px + s * 16, py + 10);
        ctx.stroke();
      }
      text(ctx, 'HAMA!', px, py - 20, 12, '#ff9d9d', 800, 'center');
    }
    // Moisture bar along the bottom of the bed.
    const bw = rect.w - 24;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, rect.x + 12, rect.y + rect.h - 14, bw, 7, 3);
    ctx.fill();
    ctx.fillStyle = plot.moisture >= 40 ? '#4db2ff' : '#ff9d5c';
    roundRect(ctx, rect.x + 12, rect.y + rect.h - 14, (bw * plot.moisture) / 100, 7, 3);
    ctx.fill();
  }
  if (hovered) {
    ctx.strokeStyle = '#ffd93b';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 14);
    ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#3f8f4f';
  ctx.beginPath();
  ctx.moveTo(-16, -12);
  ctx.lineTo(14, -12);
  ctx.lineTo(18, 10);
  ctx.lineTo(-14, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6e3c';
  ctx.fillRect(-16, -16, 32, 6);
  // Spout.
  ctx.strokeStyle = '#3f8f4f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -16);
  ctx.stroke();
  ctx.fillStyle = '#2f6e3c';
  ctx.beginPath();
  ctx.arc(31, -17, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f6e3c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, -2, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, state, t) {
  const gx = 120;
  const gy = 596;
  const bob = Math.sin(t / 500) * 1.5;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 34, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: dark jacket with amber trim, dusk palette.
  ctx.fillStyle = '#2c2440';
  roundRect(ctx, gx - 16, gy - 6 + bob, 32, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(gx - 16, gy + 26 + bob, 32, 4);
  // Head + hair with a violet streak.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(gx, gy - 18 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1426';
  ctx.beginPath();
  ctx.arc(gx, gy - 21 + bob, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b5cf6';
  ctx.fillRect(gx + 4, gy - 32 + bob, 4, 12);
  // Straw hat.
  ctx.fillStyle = '#e0a458';
  ctx.beginPath();
  ctx.ellipse(gx, gy - 26 + bob, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(gx - 10, gy - 38 + bob, 20, 12);
  // Arm + the watering can in hand (tilted while watering).
  const watering = state.tool === 'water';
  ctx.strokeStyle = '#2c2440';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(gx + 12, gy + 4 + bob);
  ctx.lineTo(gx + 30, gy + 12 + bob);
  ctx.stroke();
  drawWateringCan(ctx, gx + 42, gy + 14 + bob, 1.0, watering ? -0.5 : -0.1);
  // Droplets while watering.
  if (watering && state.wateringFx > 0) {
    ctx.fillStyle = '#7cc7ff';
    for (let i = 0; i < 8; i += 1) {
      const dx = 66 + ((i * 7 + state.wateringFx * 3) % 26);
      const dy = 26 + ((i * 13 + state.wateringFx * 9) % 30);
      ctx.beginPath();
      ctx.arc(gx + dx, gy + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  text(ctx, 'Senja, si tukang kebun', gx + 110, gy + 18, 12, 'rgba(255,255,255,0.8)', 600);
}

function drawPanel(ctx, state, hit) {
  const p = PANEL;
  ctx.fillStyle = 'rgba(24, 16, 40, 0.78)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  let y = p.y + 26;
  text(ctx, 'BENIH — klik untuk pilih, BELI untuk stok', p.x + 18, y, 13, '#ffd682', 800);
  y += 30;
  hit.seeds = [];
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    const row = { x: p.x + 12, y, w: p.w - 24, h: 48 };
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? 'rgba(255, 217, 59, 0.22)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, row.x, row.y, row.w, row.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd93b';
      ctx.lineWidth = 2;
      roundRect(ctx, row.x, row.y, row.w, row.h, 10);
      ctx.stroke();
    }
    // Seed icon: a little sprout in the crop's colour.
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.ellipse(row.x + 22, row.y + 28, 9, 6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(row.x + 30, row.y + 28, 9, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 26, row.y + 20, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, row.x + 48, row.y + 16, 15, '#fff', 700);
    text(ctx, `${def.blurb} · ${def.growDays} hari · jual ${sellPrice(state.day, id)}`, row.x + 48, row.y + 36, 11, 'rgba(255,255,255,0.65)', 600);
    text(ctx, `x${state.stock[id]}`, row.x + 218, row.y + 24, 16, '#fff', 800);
    const buy = { x: row.x + 246, y: row.y + 8, w: 68, h: 32 };
    ctx.fillStyle = '#3f8f4f';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 8);
    ctx.fill();
    text(ctx, `BELI ${def.seedPrice}`, buy.x + buy.w / 2, buy.y + 17, 12, '#fff', 800, 'center');
    hit.seeds.push({ id, row, buy });
    y += 54;
  }
  y += 4;
  text(ctx, 'PANEN — hasil yang sudah dipetik', p.x + 18, y, 13, '#ffd682', 800);
  y += 24;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, p.x + 12, y, p.w - 24, 24, 8);
    ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(p.x + 30, y + 12, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, p.x + 48, y + 13, 13, '#fff', 700);
    text(ctx, `x${state.harvest[id]}`, p.x + p.w - 30, y + 13, 14, '#fff', 800, 'right');
    y += 30;
  }
  const sell = { x: p.x + 12, y: y + 2, w: p.w - 24, h: 36 };
  ctx.fillStyle = '#e8a13c';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fill();
  text(ctx, 'JUAL PANEN  (klik di sini)', sell.x + sell.w / 2, sell.y + 19, 15, '#241a10', 800, 'center');
  hit.sellBtn = sell;
  y = sell.y + sell.h + 16;
  text(ctx, `KUOTA MUSIM — panen ${state.harvestedSeason}/12 (+50 koin)`, p.x + 18, y, 12, '#ffd682', 800);
  const bar = { x: p.x + 18, y: y + 12, w: p.w - 36, h: 12 };
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 6);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  roundRect(ctx, bar.x, bar.y, (bar.w * Math.min(12, state.harvestedSeason)) / 12, bar.h, 6);
  ctx.fill();
}

function drawToolbar(ctx, state, hit) {
  const y = BAR.y;
  ctx.fillStyle = 'rgba(24, 16, 40, 0.72)';
  roundRect(ctx, 16, y, VIEW.width - 32, BAR.h, 14);
  ctx.fill();
  hit.tools = [];
  let x = 32;
  for (const tool of TOOLS) {
    const r = { id: tool.id, x, y: y + 10, w: 148, h: 56 };
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffd93b' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
    }
    if (tool.id === 'water') drawWateringCan(ctx, r.x + 26, r.y + 30, 0.7, active ? -0.4 : 0);
    else if (tool.id === 'till') {
      // Hoe: handle + blade.
      ctx.strokeStyle = active ? '#241a10' : '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r.x + 16, r.y + 42);
      ctx.lineTo(r.x + 32, r.y + 18);
      ctx.stroke();
      ctx.fillStyle = active ? '#241a10' : '#fff';
      ctx.beginPath();
      ctx.moveTo(r.x + 32, r.y + 14);
      ctx.lineTo(r.x + 42, r.y + 22);
      ctx.lineTo(r.x + 34, r.y + 28);
      ctx.closePath();
      ctx.fill();
    } else if (tool.id === 'plant') {
      ctx.fillStyle = '#7ed957';
      ctx.beginPath();
      ctx.ellipse(r.x + 20, r.y + 32, 8, 5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(r.x + 32, r.y + 32, 8, 5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool.id === 'fertilize') {
      ctx.fillStyle = active ? '#241a10' : '#c9e7a8';
      for (const [dx, dy] of [[-8, 6], [0, -2], [8, 6]]) {
        ctx.beginPath();
        ctx.arc(r.x + 26 + dx, r.y + 28 + dy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Basket.
      ctx.strokeStyle = active ? '#241a10' : '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r.x + 16, r.y + 24);
      ctx.lineTo(r.x + 36, r.y + 24);
      ctx.lineTo(r.x + 32, r.y + 40);
      ctx.lineTo(r.x + 20, r.y + 40);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r.x + 26, r.y + 24, 8, Math.PI, 0);
      ctx.stroke();
    }
    text(ctx, tool.name, r.x + 48, r.y + 22, 15, active ? '#241a10' : '#fff', 800);
    text(ctx, `${tool.hint} · ${tool.key}`, r.x + 48, r.y + 42, 10, active ? '#5a4a20' : 'rgba(255,255,255,0.6)', 600);
    hit.tools.push(r);
    x += 160;
  }
  const sleep = { x: 1092, y: y + 10, w: 152, h: 56 };
  ctx.fillStyle = '#6b5ce7';
  roundRect(ctx, sleep.x, sleep.y, sleep.w, sleep.h, 10);
  ctx.fill();
  text(ctx, 'TIDUR  ▶', sleep.x + sleep.w / 2, sleep.y + 22, 16, '#fff', 800, 'center');
  text(ctx, 'Akhiri hari (Enter)', sleep.x + sleep.w / 2, sleep.y + 42, 10, 'rgba(255,255,255,0.75)', 600, 'center');
  hit.sleepBtn = sleep;
  text(ctx, '1–4 benih · H bantuan', 852, y + 38, 12, 'rgba(255,255,255,0.65)', 600);
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y, 18, '#ffe66d', 800, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawCritters(ctx, state, t) {
  // Butterflies drift on a fixed loop; bees hover over sunflowers.
  for (const b of state.butterflies) {
    const bx = b.x + Math.sin(t / 1400 + b.phase) * 26;
    const by = b.y + Math.cos(t / 1100 + b.phase) * 12;
    const flap = Math.sin(t / 90 + b.phase) * 0.5;
    ctx.fillStyle = b.color;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flap * 0.3);
    ctx.beginPath();
    ctx.ellipse(-5, 0, 6, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(5, 0, 6, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const plot of state.plots) {
    if (plot.crop === 'bunga' && growthStage('bunga', plot.grown) >= 3) {
      const i = state.plots.indexOf(plot);
      const rect = plotRect(i % GARDEN.cols, Math.floor(i / GARDEN.cols));
      const bx = rect.x + rect.w / 2 + Math.sin(t / 300 + i) * 14;
      const by = rect.y + 40 + Math.cos(t / 260 + i) * 8;
      ctx.fillStyle = '#ffd93b';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b2b2b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx - 3, by - 3);
      ctx.lineTo(bx + 3, by + 3);
      ctx.stroke();
    }
  }
}

function drawTitle(ctx, state, hit) {
  ctx.fillStyle = 'rgba(16, 10, 32, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'KEBUN SENJA', VIEW.width / 2, 220, 72, '#ffd682', 800, 'center');
  text(ctx, 'Dusk Harvest — kebun kecil di ujung senja', VIEW.width / 2, 282, 22, '#fff', 600, 'center');
  text(ctx, 'Gali bedeng · tanam benih · siram sampai tumbuh · panen sebelum musim berganti', VIEW.width / 2, 330, 16, 'rgba(255,255,255,0.8)', 600, 'center');
  const btn = { x: VIEW.width / 2 - 140, y: 380, w: 280, h: 64 };
  ctx.fillStyle = '#ffd93b';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  text(ctx, 'MULAI BERKEBUN', btn.x + btn.w / 2, btn.y + 33, 22, '#241a10', 800, 'center');
  hit.startBtn = btn;
  text(ctx, 'Mouse / sentuh: klik bedeng · 1–4 pilih benih · Spasi siram · Enter tidur · H bantuan', VIEW.width / 2, 480, 14, 'rgba(255,255,255,0.75)', 600, 'center');
  text(ctx, 'Hujan kadang turun gratis. Hama suka mampir — klik untuk mengusirnya.', VIEW.width / 2, 510, 14, 'rgba(255,255,255,0.75)', 600, 'center');
}

function drawSummary(ctx, state, hit) {
  ctx.fillStyle = 'rgba(16, 10, 32, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const box = { x: VIEW.width / 2 - 260, y: 150, w: 520, h: 380 };
  ctx.fillStyle = '#241a30';
  roundRect(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd93b';
  ctx.lineWidth = 2;
  roundRect(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.stroke();
  text(ctx, state.summary.title, box.x + box.w / 2, box.y + 44, 26, '#ffd682', 800, 'center');
  let y = box.y + 100;
  for (const line of state.summary.lines) {
    text(ctx, line, box.x + box.w / 2, y, 16, '#fff', 600, 'center');
    y += 30;
  }
  const btn = { x: box.x + box.w / 2 - 110, y: box.y + box.h - 76, w: 220, h: 52 };
  ctx.fillStyle = '#ffd93b';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  text(ctx, 'LANJUT  ▶', btn.x + btn.w / 2, btn.y + 27, 18, '#241a10', 800, 'center');
  hit.closeBtn = btn;
}

function drawHelp(ctx, state, hit) {
  ctx.fillStyle = 'rgba(16, 10, 32, 0.65)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const box = { x: VIEW.width / 2 - 280, y: 130, w: 560, h: 420 };
  ctx.fillStyle = '#241a30';
  roundRect(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.fill();
  text(ctx, 'CARA MAIN', box.x + box.w / 2, box.y + 40, 26, '#ffd682', 800, 'center');
  const lines = [
    '1. Cangkul bedeng yang masih rumput.',
    '2. Pilih benih di panel kanan (1–4), lalu klik bedeng untuk menanam.',
    '3. Siram dengan watering can — tanah kering bikin tanaman layu.',
    '4. Pupuk kompos mempercepat tumbuh 1 hari.',
    '5. Panen saat tanaman berkilau, lalu JUAL PANEN untuk koin.',
    '6. Tiap musim punya tanaman favorit: harganya naik 1,5x.',
    '7. Panen 12 hasil dalam satu musim untuk bonus 50 koin.',
    '8. Hujan menyiram gratis. Usir hama dengan sekali klik.',
  ];
  let y = box.y + 92;
  for (const line of lines) {
    text(ctx, line, box.x + 40, y, 15, '#fff', 600);
    y += 32;
  }
  const btn = { x: box.x + box.w / 2 - 110, y: box.y + box.h - 70, w: 220, h: 50 };
  ctx.fillStyle = '#ffd93b';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  text(ctx, 'TUTUP  (H)', btn.x + btn.w / 2, btn.y + 26, 17, '#241a10', 800, 'center');
  hit.closeBtn = btn;
}

/** Draw the whole game and return the hit rectangles for this frame. */
export function render(ctx, state, t) {
  const hit = { plots: [], tools: [], seeds: [], sellBtn: null, sleepBtn: null, startBtn: null, closeBtn: null };
  drawSky(ctx, state, t);
  drawHud(ctx, state);
  for (let i = 0; i < state.plots.length; i += 1) {
    const rect = plotRect(i % GARDEN.cols, Math.floor(i / GARDEN.cols));
    hit.plots.push(rect);
    const hovered = state.hoverPlot === i;
    drawPlot(ctx, state, state.plots[i], rect, hovered, t);
  }
  drawCritters(ctx, state, t);
  drawGardener(ctx, state, t);
  drawPanel(ctx, state, hit);
  drawToolbar(ctx, state, hit);
  drawFloaters(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, hit);
  else if (state.screen === 'summary') drawSummary(ctx, state, hit);
  else if (state.screen === 'help') drawHelp(ctx, state, hit);
  return hit;
}
