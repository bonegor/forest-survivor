// What the run's overlays draw alike (ui/levelup.js, ui/chest.js, ui/pause.js): the dim that comes
// up as a screen opens, and a stamp's word set aslant. No die thrown.
import { makeCanvas, ctx2d } from '../engine/util.js';
import { textCanvas, textWidth } from './ui.js';

// A screen's dim comes up over DIM_IN s rather than on at once (the level-up's, a chest's, the pause's).
export const DIM_IN = 0.12;

// A stamp's word set aslant at its own size, each letter whole on a baseline that steps (about the
// 0.12 rad the stamps lean), so drawn at twice its size every pixel stays a block of four: turned
// on the screen with ctx.rotate, the letters' pixels would break into strokes one pixel and two wide.
// rise: the right end up (LUCKY!), else down (the chain's). Kept, each made once.
const TILT = Math.tan(0.12), tilted = new Map();
export function tiltedStamp(str, colors, rise) {
  const key = `${rise}|${colors}|${str}`;
  let c = tilted.get(key);
  if (c) return c;
  const full = textCanvas(str, colors, '#181425'), drift = Math.round((full.width - 1) * TILT);
  c = makeCanvas(full.width, full.height + drift);
  const g = ctx2d(c);
  let pen = 0;
  for (const ch of str) {
    // Each glyph's canvas carries the outline's pixel round it, as the word's does: drawn at its
    // pen, it stands where it stands in the word.
    const gc = textCanvas(ch, colors, '#181425'), dy = Math.round((pen + gc.width / 2) * TILT);
    g.drawImage(gc, pen, rise ? drift - dy : dy);
    pen += textWidth(ch) + 1;
  }
  tilted.set(key, c);
  return c;
}
