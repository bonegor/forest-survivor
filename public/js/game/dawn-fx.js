// The win staged in the world (the review of 22 November 2026, BS-3): as a night is won the light
// sweeps the field from the east and every monster burns as it reaches it, under the DAWN BREAKS
// logo and a count of how many burned (Game.update's dawn); on a map that has a dawn, rays from the
// sun past the screen's east edge too. Draw code here, no dice.
import { makeCanvas, ctx2d, clamp } from '../engine/util.js';

// boss: seconds a boss still standing burns over (Game.burnBoss); sweep: seconds the light takes to
// cross the screen (and `margin` world px past each edge); band: its width, world px; tick: the most
// ticks the count sounds as it climbs.
export const DAWN_BURN = { boss: 2.5, sweep: 1.6, margin: 40, band: 64, tick: 24 };

// The light's front (world x) at k of its sweep (0..1) across camera c: from past the east edge to
// past the west.
export const dawnFront = (c, k) => c.x + c.W + DAWN_BURN.margin - (c.W + 2 * DAWN_BURN.margin) * k;

// The band: whole-pixel columns, bright at its leading (west) edge and thinning behind it; made once.
const BAND = [[255, 246, 194, 0.85], [254, 231, 97, 0.55], [254, 231, 97, 0.38], [254, 231, 97, 0.26], [254, 231, 97, 0.17], [254, 231, 97, 0.1], [254, 231, 97, 0.06], [254, 231, 97, 0.03]];
let band = null;
function bandStrip() {
  if (band) return band;
  band = makeCanvas(BAND.length, 1);
  const b = ctx2d(band);
  BAND.forEach(([r, g, bl, a], i) => {
    b.fillStyle = `rgba(${r},${g},${bl},${a})`;
    b.fillRect(i, 0, 1, 1);
  });
  return band;
}

// Drawn over the world in screen space (Game.draw, before its white flash) while the dawn plays.
export function drawDawnLight(ctx, c, g) {
  if (g.state !== 'dawn') return;
  const B = DAWN_BURN, soft = g.settings.softFlash === true, k = Math.min(1, g.dawnT / B.sweep);
  const a = (soft ? 0.5 : 1) * (k < 1 ? 1 : Math.max(0, 1 - (g.dawnT - B.sweep) / 0.3));
  if (a > 0) {
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = a;
    ctx.drawImage(bandStrip(), Math.round((dawnFront(c, k) - c.x) * c.S), 0, B.band * c.S, c.pxH);
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = smooth;
  }
  // The sun's rays from past the east edge, on a map that has a dawn (a night's, not the sunlit
  // maps' or the Dungeon Run's), turning slowly, fading in and out with the dawn.
  if (g.mode !== 's15' || g.look.sun) return;
  const ra = (soft ? 0.05 : 0.1) * clamp(g.dawnT / 0.5, 0, 1) * clamp(5 - g.dawnT, 0, 1);
  if (ra <= 0) return;
  const len = c.pxW + c.pxH;
  ctx.save();
  ctx.translate(c.pxW + 12 * c.S, c.pxH * 0.4);
  ctx.globalAlpha = ra;
  ctx.fillStyle = '#fff3a8';
  for (let i = -3; i <= 3; i++) {
    const t = Math.PI + i * 0.22 + Math.sin(g.dawnT * 0.3) * 0.04;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t - 0.035) * len, Math.sin(t - 0.035) * len);
    ctx.lineTo(Math.cos(t + 0.035) * len, Math.sin(t + 0.035) * len);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
