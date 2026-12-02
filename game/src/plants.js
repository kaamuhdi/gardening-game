// Crop definitions and their procedural sprites: every plant is drawn from
// code, stage by stage, so each crop is recognisable at every growth stage.

import { CROPS } from './config.js';

export function cropDef(id) {
  return CROPS[id];
}

/** Growth stage 0..4 from days grown vs the crop's full schedule. */
export function growthStage(cropId, grown) {
  const days = CROPS[cropId].growDays;
  if (grown >= days) return 4;
  if (grown >= days * 0.66) return 3;
  if (grown >= days * 0.33) return 2;
  if (grown > 0) return 1;
  return 0;
}

export function isReady(cropId, grown) {
  return grown >= CROPS[cropId].growDays;
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw one crop at centre (cx, cy) — the soil line is cy — at `stage` 0..4.
 * `t` is a frozen or running clock for the gentle sway; `glow` marks ready.
 */
export function drawCrop(ctx, cropId, stage, cx, cy, scale, t, glow) {
  const def = CROPS[cropId];
  const s = scale;
  const sway = Math.sin(t / 900 + cx / 90) * 2 * s;
  ctx.save();
  ctx.translate(sway, 0);
  if (glow) {
    ctx.save();
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(255, 230, 109, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy - 26 * s, 34 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stage === 0) {
    // Freshly sown: three seed dots in the soil.
    ctx.fillStyle = '#5b3a1e';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy - 2 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    leaf(ctx, cx - 4 * s, cy - 4 * s, 14 * s, -0.6, def.leaf);
    leaf(ctx, cx + 4 * s, cy - 4 * s, 14 * s, 0.6, def.leaf);
    ctx.restore();
    return;
  }
  if (stage === 2) {
    // Young plant: stem + a ring of leaves.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - 16 * s);
    ctx.stroke();
    for (const a of [-0.9, -0.3, 0.3, 0.9]) leaf(ctx, cx, cy - 12 * s, 16 * s, a, def.leaf);
    ctx.restore();
    return;
  }
  // Stages 3 (grown) and 4 (ready): the crop's own fruit/flower.
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 4 * s;
  const stemH = cropId === 'bunga' ? 52 : cropId === 'labu' ? 26 : 30;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - stemH * s);
  ctx.stroke();
  for (const a of [-1.0, -0.4, 0.4, 1.0]) leaf(ctx, cx, cy - stemH * 0.55 * s, 20 * s, a, def.leaf);

  if (cropId === 'selada') {
    // Ruffly lettuce head.
    ctx.fillStyle = def.fruit;
    for (const [dx, dy, r] of [[-12, -8, 11], [0, -14, 13], [12, -8, 11], [-6, -2, 10], [6, -2, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'wortel') {
    // Orange carrot shoulder poking out of the soil.
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s, cy - 16 * s);
    ctx.lineTo(cx + 9 * s, cy - 16 * s);
    ctx.lineTo(cx, cy + 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e56b1f';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 5 * s, cy - 10 * s);
    ctx.lineTo(cx + 5 * s, cy - 10 * s);
    ctx.moveTo(cx - 3 * s, cy - 5 * s);
    ctx.lineTo(cx + 3 * s, cy - 5 * s);
    ctx.stroke();
  } else if (cropId === 'labu') {
    // Big ribbed pumpkin resting on the soil.
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 12 * s, 22 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d95f0e';
    ctx.lineWidth = 2 * s;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s * 0.4, cy - 12 * s, 6 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6b8e23';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26 * s);
    ctx.quadraticCurveTo(cx + 4 * s, cy - 32 * s, cx + 8 * s, cy - 30 * s);
    ctx.stroke();
  } else if (cropId === 'bunga') {
    // Sunflower: yellow petals around a brown face.
    ctx.fillStyle = def.fruit;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const px = cx + Math.cos(a) * 20 * s;
      const py = cy - stemH * s + Math.sin(a) * 20 * s;
      ctx.beginPath();
      ctx.ellipse(px, py, 9 * s, 5 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx, cy - stemH * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    for (const [dx, dy] of [[-4, -3], [4, -3], [0, 3], [-4, 4], [4, 4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy - stemH * s + dy * s, 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    // Ready sparkle.
    ctx.fillStyle = '#fff7ae';
    for (const [dx, dy] of [[-24, -30], [22, -36], [26, -8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
