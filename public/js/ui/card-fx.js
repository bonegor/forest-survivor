// What the level-up's screen and a trophy's or an altar's screen draw alike (ui/gamescreen.js
// LevelUpOverlay, ui/trophy.js): the light rays turning behind the title, a card's flip from face
// down, a card's back, and the run of pitches the flips ring at (which a chest's things, the
// results' chips and stamps and the Armory's ranks bought climb too). No die thrown. It imports
// neither screen, so both import it.
import { TAU } from '../engine/util.js';
import { panel } from './ui.js';

// The cards come face down and flip up FLIP.gap apart from FLIP.first, each in FLIP.dur.
export const FLIP = { first: 0.05, gap: 0.1, dur: 0.1 };

// The run of sfx pitches a screen's notes climb a step at a time: a major pentatonic from the root
// up to the second above its octave.
export const STEPS = [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245];
// Step i of the run (0 the root), held on the top step past its end.
export const stepPitch = (i) => STEPS[Math.min(STEPS.length - 1, i)];

// Twelve light rays turning about (cx, cy), W px long, in `color` at `alpha`, by the screen's
// clock t. The alpha is 1 again after.
export function drawRays(ctx, cx, cy, W, t, color, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, -14 + Math.sin(t * 2 + i) * 4);
    ctx.lineTo(W, 14);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// A card from x, w wide, turned about its middle as its flip fk runs from 0 to 1: narrowing to an
// edge face down, then widening face up. Scales ctx, which the caller saves and restores; true once
// the card shows its face.
export function flipCard(ctx, x, w, fk) {
  const face = fk >= 0.5;
  ctx.translate(x + w / 2, 0);
  ctx.scale(Math.max(0.05, face ? fk * 2 - 1 : 1 - fk * 2), 1);
  ctx.translate(-(x + w / 2), 0);
  return face;
}

// A card face down: a panel in its colours [fill, trim, mark] (rivets on it if asked), a lattice in
// the mark at 0.35 of the alpha it is drawn at, and a glyph (a canvas) k times its size in the
// middle. The alpha is as it was after.
export function drawCardBack(ctx, x, y, w, h, [fill, trim, mark], glyph, k = 2, rivets = false) {
  panel(ctx, x, y, w, h, { trim: [trim, '#181425'], fill, rivets });
  const a = ctx.globalAlpha;
  ctx.fillStyle = mark;
  ctx.globalAlpha = a * 0.35;
  for (let yy = y + 6; yy < y + h - 6; yy += 8) for (let xx = x + 6 + ((yy - y) % 16 ? 4 : 0); xx < x + w - 6; xx += 8) ctx.fillRect(xx, yy, 2, 2);
  ctx.globalAlpha = a;
  ctx.drawImage(glyph, Math.round(x + w / 2 - (glyph.width * k) / 2), Math.round(y + h / 2 - (glyph.height * k) / 2), glyph.width * k, glyph.height * k);
}
