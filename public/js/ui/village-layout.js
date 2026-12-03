// Where the village's panels stand (ui/village-shop.js): Nanni's (BUY, SELL), Kessa's (GAMBLE) and
// the stash chest's (STASH). Arithmetic alone, as ui/loot-layout.js is: no canvas, nothing read but
// the numbers handed in, so a test can walk every size the village comes in. A rect is [x, y, w, h],
// whole pixels. The three layouts are told as the run's shop tells them (loot-layout.js inside), from
// the screen left inside its insets:
// - wide (400 or more across): the cells on the left, the pane beside them, the action bar under both;
// - tall (narrower, but 400 or more high: a phone held upright): the pane under the cells and the
//   three buttons under the pane, where the thumbs are, the panel standing at the screen's foot;
// - small (anything else, down to 228 x 172): the pane is a strip under the cells, LEAVE is the only
//   button, and a chosen cell's second press opens its sheet (ui/loot-ui.js ItemSheet).

import { inside, cellRow } from './loot-layout.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The room a caption takes beside its row in the small layout (bagLayout's 38 px), and above it in
// the others (a 10 px line).
const BESIDE = 38, ABOVE = 10;

// A tab's cells in the list's room from (lx, ly), lw wide: each row of `rows` (the cell counts) at
// side c, wrapped onto a further line where it is longer than fits. With more than one row the
// first (WORN) has a caption of its own and the rest (the STASH's two rows) share one, above the
// rows or, `beside`, in the BESIDE px left of them; a single row (a shelf, Kessa's kinds) has none.
// Returns { grid (every cell, row by row), caps ([x, y] per row, null where it has none), h (the
// height used), wrapped (a row did not fit one line) }.
function place(lx, ly, lw, rows, c, beside) {
  const multi = rows.length > 1, step = c + 2, pitch = beside ? c + 3 : step;
  const cx = lx + (beside && multi ? BESIDE : 4);
  const per = Math.max(1, Math.floor((lx + lw - cx + 2) / step));
  const grid = [], caps = [];
  let y = ly, wrapped = false;
  rows.forEach((n, i) => {
    const cap = multi && i < 2;
    if (cap && !beside) {
      caps.push([cx, y]);
      y += ABOVE;
    } else caps.push(cap ? [lx, y] : null);
    const lines = Math.max(1, Math.ceil(n / per));
    if (lines > 1) wrapped = true;
    for (let line = 0; line < lines; line++) grid.push(...cellRow(Math.min(per, n - line * per), cx, y + line * pitch, c, step));
    y += lines * pitch;
  });
  return { grid, caps, h: y - ly - (pitch - c), wrapped };
}

// The panel for a tab whose cells come in `rows` (Nanni's BUY [9], SELL [8, 6, 6]; Kessa's [9]; the
// chest's [8, 6, 6]). Top to bottom: the header (the speaker's face where there is room, the name,
// the words, the purse and the stash's count), the tabs (two places; a panel with one tab uses the
// first), the body of cells with the pane beside or under it, and the action bar.
// Returns { mode, panel, face (null without one), head, tabs: [2], grid, caps, body, pane, reveal
// (where a gamble's reveal plays), primary, secondary (both null in the small layout), leave, cs }.
// The body has the same height for every tab of a size, so the panel keeps its shape as the tabs
// change; the cells take the largest side that fits it without wrapping, wrapping only where none
// does.
export function villageLayout(W, H, touch, safe, rows) {
  const { x0, sw, sh, mode } = inside(W, H, safe);
  const wide = mode === 'wide', tall = mode === 'tall', small = mode === 'small';
  const pw = wide ? Math.min(sw - 8, 464) : tall ? sw - 8 : sw - 4;
  const px = wide ? x0 + Math.floor((sw - pw) / 2) : tall ? x0 + 4 : x0 + 2;
  // A finger wants taller buttons than a pointer, and larger cells where they fit.
  const thumbH = clamp(Math.floor((sh - 400) / 12) + 22, 22, 40);
  const btnH = touch ? (wide ? 18 : tall ? thumbH : 16) : small ? 13 : 14;
  let headH = small ? 12 : 34; // 34 holds a face at twice its size; 12 the name and the purse alone
  const tabH = wide ? 13 : tall ? (touch ? Math.min(thumbH, 30) : 16) : 12;
  // pad: from the panel's top to the header; edge: from its sides to what it holds; gap: between
  // the tabs, the body, the pane and the buttons; foot: under the last button.
  const pad = small ? 2 : 4, edge = small ? 4 : 6, gap = small ? 2 : 3, foot = small ? 3 : 4;
  const lead = () => pad + headH + 2 + tabH + gap;
  const sides = wide ? [touch ? 24 : 20, 20, 18, 16] : tall ? [24, 20, 18] : [touch ? 20 : 18, 18, 16];
  // The body: six rows of the shop's 18 px beside the pane; a little more on a phone held upright;
  // the three rows of cells of SELL at the first side, beside their captions, in the small layout.
  const stock = rows.length === 1;
  let bodyH = wide ? 162 : tall ? Math.min(324, Math.floor(sh * 0.39)) : 3 * (sides[0] + 3) - 3;
  // A wide screen too low for it all loses the face first, then body rows down to 60 px.
  const wideH = () => lead() + bodyH + gap + btnH + foot;
  if (wide && 2 + wideH() > sh) headH = 14;
  if (wide && 2 + wideH() > sh) bodyH = Math.max(60, sh - 4 - (wideH() - bodyH));
  // The pane: as high as the body beside it; ten lines under it; or a strip of what the small screen
  // has to spare over LEAVE, three to seven lines (a strip that would be lower takes rows of the
  // body first, down to two rows of cells).
  const spare = () => sh - 2 - (lead() + bodyH + gap) - gap - btnH - foot - 2;
  if (small && spare() < 30) bodyH = Math.max(2 * (sides[sides.length - 1] + 3) - 3, bodyH - (30 - spare()));
  const paneH = wide ? bodyH : tall ? 104 : clamp(spare(), 30, 70);
  if (tall) bodyH = Math.min(bodyH, sh - 8 - lead() - paneH - 2 * gap - 3 * btnH - 6 - foot);
  const ph = wide ? wideH() : lead() + bodyH + gap + paneH + gap + (tall ? 3 * btnH + 6 : btnH) + foot;
  // Centred, but for the tall layout, which stands at the screen's foot for the thumbs.
  const py = tall ? Math.max(2, sh - 4 - ph) : Math.max(2, Math.floor((sh - ph) / 2));

  const ty = py + pad + headH + 2, by = ty + tabH + gap;
  const head = [px + edge, py + pad, pw - 2 * edge, headH];
  const face = headH >= 34 ? [px + edge, py + pad + 1, 32, 32] : null;
  const tw = wide ? 56 : tall ? Math.floor((pw - 2 * edge - gap) / 2) : 48;
  const tabs = [[px + edge, ty, tw, tabH], [px + edge + tw + gap, ty, tw, tabH]];
  const lw = wide ? Math.floor((pw - 16) * 0.52) : pw - 2 * edge; // the cells' width
  const body = [px + edge, by, lw, bodyH];
  // The largest side whose cells fit the body unwrapped; else the largest that fits it wrapped;
  // else the smallest.
  const tries = sides.map((c) => ({ c, ...place(px + edge, by, lw, rows, c, small) }));
  const fit = tries.find((t) => t.h <= bodyH && !t.wrapped) || tries.find((t) => t.h <= bodyH) || tries[tries.length - 1];
  // Shelved wares get full-width named lines. Tiny landscape screens keep the compact icon shelf.
  const rh = Math.floor(bodyH / rows[0]);
  const list = stock && !small && rh >= 13;
  const grid = list ? Array.from({ length: rows[0] }, (_, i) => [body[0], by + i * rh, lw, rh]) : fit.grid;
  const pane = wide ? [px + 10 + lw, by, pw - 16 - lw, paneH] : [px + edge, by + bodyH + gap, pw - 2 * edge, paneH];
  // A reveal plays over the pane; a strip is too low for a name and its stamped lines, so in the
  // small layout it takes the body and the strip together.
  const reveal = small ? [px + edge, by, pw - 2 * edge, bodyH + gap + paneH] : pane;
  const ay = wide ? by + bodyH + gap : pane[1] + paneH + gap;
  let primary = null, secondary = null, leave;
  if (wide) {
    primary = [px + 6, ay, 150, btnH];
    secondary = [px + 160, ay, 110, btnH];
    leave = [px + pw - 96, ay, 90, btnH];
  } else if (tall) {
    primary = [px + 6, ay, pw - 12, btnH];
    secondary = [px + 6, ay + btnH + 3, pw - 12, btnH];
    leave = [px + 6, ay + 2 * (btnH + 3), pw - 12, btnH];
  } else leave = [px + pw - 94, ay, 90, btnH];
  return {
    mode, panel: [px, py, pw, ph], face, head, tabs, grid, list, caps: fit.caps, body, pane, reveal,
    primary, secondary, leave, cs: fit.c,
  };
}
