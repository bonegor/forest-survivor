// Where the village's panels stand (ui/village-shop.js): Nanni's (BUY, SELL, UPGRADES), Kessa's (GAMBLE) and
// the stash chest's (STASH). Arithmetic alone, as ui/loot-layout.js is: no canvas, nothing read but
// the numbers handed in, so a test can walk every size the village comes in. A rect is [x, y, w, h],
// whole pixels. The three layouts are told as the run's shop tells them, from the screen left inside
// its insets, and the panel stands in the shop's frame (loot-layout.js panelFrame, panelParts):
// - wide (400 or more across): the cells on the left, the pane beside them, the action bar under both;
// - tall (narrower, but 400 or more high: a phone held upright): the pane under the cells and the
//   three buttons under the pane, where the thumbs are, the panel standing at the screen's foot;
// - small (anything else, down to 228 x 172): the pane is a strip under the cells, LEAVE is the only
//   button, and a chosen cell's second press opens its sheet (ui/loot-ui.js ItemSheet).

import { panelFrame, panelParts, cellRow } from './loot-layout.js';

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
// the words, the purse and the stash's count), the tabs, the body of cells with the pane beside or under it, and the action bar.
// Returns { mode, panel, face (null without one), head, tabs, grid, caps, body, pane, reveal
// (where a gamble's reveal plays), wearer (null on short screens and stock tabs),
// primary, secondary (both null in the small layout), leave, cs }.
// The body has the same height for every tab of a size, so the panel keeps its shape as the tabs
// change; the cells take the largest side that fits it without wrapping, wrapping only where none
// does.
export function villageLayout(W, H, touch, safe, rows, tabCount = 2) {
  const f = panelFrame(W, H, safe), { sh, mode, wide, tall, small, pw, px, pad, edge, gap, foot, lw } = f;
  // A finger wants taller buttons than a pointer, and larger cells where they fit.
  const thumbH = clamp(Math.floor((sh - 400) / 12) + 22, 22, 40);
  const btnH = touch ? (wide ? 18 : tall ? thumbH : 16) : small ? 13 : 14;
  let headH = small ? 12 : 34; // 34 holds a face at twice its size; 12 the name and the purse alone
  const tabH = wide ? 13 : tall ? (touch ? Math.min(thumbH, 30) : 16) : 12;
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

  // SECONDARY is wider than the shop's, whose label is a word: here it carries the price as well
  // ('INVENTORY · 480').
  const parts = panelParts(f, py, headH, tabH, bodyH, paneH, btnH, 110), { ty, by } = parts;
  const tw = tall ? Math.floor((pw - 2 * edge - gap * (tabCount - 1)) / tabCount) : wide ? 62 : 54;
  const tabs = Array.from({ length: tabCount }, (_, i) => [px + edge + i * (tw + gap), ty, tw, tabH]);
  const body = [px + edge, by, lw, bodyH]; // the cells' room, lw wide
  // The largest side whose cells fit the body unwrapped; else the largest that fits it wrapped;
  // else the smallest.
  // Give the shared chest and the sell grid bigger targets, with space below them
  // for the hero wearing the first row. Keep the compact layout on low screens.
  const roomy = !stock && !small && bodyH >= 136;
  const sizes = roomy ? [40, 36, 34, 30, 28, 26, 24, 22, 20, 18, 16].filter(c => 3 * c + 24 + 54 <= bodyH) : sides;
  const tries = sizes.map((c) => ({ c, ...place(px + edge, by, lw, rows, c, small) }));
  const fit = tries.find((t) => t.h <= bodyH && !t.wrapped) || tries.find((t) => t.h <= bodyH) || tries[tries.length - 1];
  // Shelved wares get full-width named lines. Tiny landscape screens keep the compact icon shelf.
  const rh = Math.floor(bodyH / rows[0]);
  const list = stock && !small && rh >= 13;
  const grid = list ? Array.from({ length: rows[0] }, (_, i) => [body[0], by + i * rh, lw, rh]) : fit.grid;
  const space = bodyH - fit.h - 4;
  const wearer = !stock && !small && space >= 48 && lw >= 190 ? [body[0], by + fit.h + 4, lw, space] : null;
  const { face, head, pane, reveal, primary, secondary, leave } = parts;
  return {
    mode, panel: [px, py, pw, ph], face, head, tabs, grid, list, caps: fit.caps, body, pane, reveal, wearer,
    primary, secondary, leave, cs: fit.c,
  };
}
