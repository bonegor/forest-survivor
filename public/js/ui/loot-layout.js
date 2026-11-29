// Where the loot layer's two screens stand (27 November 2026; gear and the shared stash since 28
// November): Nanni's shop (ui/shop.js) and the inventory (ui/bag.js). Arithmetic alone: no canvas,
// no import, nothing read but the numbers handed in, so a test can walk every size a screen comes
// in. A rect is [x, y, w, h], whole pixels. The village's panels build on `inside` and `cellRow`
// (ui/village-layout.js).
//
// Three layouts, told from the screen that is left inside its insets (a phone's notch and home
// bar: view.safe) and never from W and H themselves: 427 x 240 is wide, and with 20 px lost on
// either side it is small.
// - wide (400 or more across): the list on the left, the pane beside it;
// - tall (narrower, but 400 or more high: a phone held upright): the pane under the list, the
//   buttons under the pane, where the thumbs are;
// - small (anything else, down to 228 x 172): the pane is a strip under the list, and what does
//   not fit a strip is read on the item's sheet (ui/loot-ui.js ItemSheet).

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The screen inside its insets: where it starts, how wide and how high it is, and its layout.
export function inside(W, H, safe) {
  const sw = W - safe.left - safe.right, sh = H - safe.bottom;
  return { x0: safe.left, sw, sh, mode: sw >= 400 ? 'wide' : sh >= 400 ? 'tall' : 'small' };
}

// n square cells in a row from (x, y), each cs a side and step from one's left edge to the next's.
export const cellRow = (n, x, y, cs, step) => Array.from({ length: Math.max(0, n) }, (_, i) => [x + i * step, y, cs, cs]);

// How many of n finds a row shows from x, its cells c a side and step apart, none reaching past
// `end`: all of them where they fit, else one place fewer than fit, the last place left free for
// the count of the rest (+N).
function findsFit(n, x, end, c, step) {
  const places = Math.max(0, Math.floor((end - x - c) / step) + 1);
  return n <= places ? n : Math.max(0, places - 1);
}

// SELL's cells in the body's room (from y `by`, `6 * rowH` high), from the list's x `lx` and
// within its width `lw`: four rows, WORN (8), STASH (two rows of 6) and FINDS (as many of `finds`
// as fit). With captions above (the wide layout only, where a cell of 18 or more and the caption
// lines fit the body), a 10 px caption over WORN, one over both STASH rows and one over FINDS,
// 2 px between a row and the next caption or row. Beside (every other case: the small and tall
// layouts, and a wide screen too low for the captions' lines), the captions stand in the 38 px
// left of the cells, as the inventory's small layout has them. Returns { worn, stash, finds, more,
// cs, captions, findsAt: where the first find stands, also when there is none to show }.
function sellCells(mode, touch, by, rowH, lx, lw, finds) {
  const room = 6 * rowH;
  if (mode === 'wide') {
    const c = [touch ? 24 : 20, 20, 18].find((s) => 36 + 4 * s <= room && 4 + 8 * (s + 2) - 2 <= lw);
    if (c) {
      const step = c + 2, x = lx + 4, fy = by + 36 + 3 * c, shown = findsFit(finds, x, lx + lw - 4, c, step);
      return {
        worn: cellRow(8, x, by + 10, c, step),
        stash: [...cellRow(6, x, by + 22 + c, c, step), ...cellRow(6, x, by + 24 + 2 * c, c, step)],
        finds: cellRow(shown, x, fy, c, step), more: finds - shown, cs: c, captions: 'above', findsAt: [x, fy],
      };
    }
  }
  const c = mode === 'tall' && 38 + 7 * 26 + 24 <= lw ? 24 : 18;
  const step = c + 2, pitch = c + 3, x = lx + 38, fy = by + 3 * pitch, shown = findsFit(finds, x, lx + lw - 4, c, step);
  return {
    worn: cellRow(8, x, by, c, step),
    stash: [...cellRow(6, x, by + pitch, c, step), ...cellRow(6, x, by + 2 * pitch, c, step)],
    finds: cellRow(shown, x, fy, c, step), more: finds - shown, cs: c, captions: 'beside', findsAt: [x, fy],
  };
}

// Nanni's shop. Top to bottom: the header (his face where there is room, his name, his words, the
// purse), the four tabs, the body (six rows, or SELL's cells in the same room) with the pane beside
// or under it, and the action bar: PRIMARY, SECONDARY and LEAVE (LEAVE alone in the small layout,
// where every row's press opens its sheet). plates: the HUD's WEAPONS and POWERS plates
// (Hud.loadout; only their top, y, is read); the tall layout stands on top of them, or over them
// where the screen is too low for both. finds: how many undecided finds SELL has to show.
// Returns { mode, panel, face (null without one), head, tabs: [4], rows: [6], pane, reveal (where
// a gamble's reveal plays), primary, secondary (both null in the small layout), leave, worn: [8],
// stash: [12], finds (those that fit), more (the finds not shown), captions ('above' or 'beside'
// SELL's rows), findsAt (where FINDS starts), rowH, cs (SELL's cell side) }.
export function shopLayout(W, H, touch, safe, plates = null, finds = 0) {
  const { x0, sw, sh, mode } = inside(W, H, safe);
  const wide = mode === 'wide', tall = mode === 'tall', small = mode === 'small';
  const pw = wide ? Math.min(sw - 8, 464) : tall ? sw - 8 : sw - 4;
  const px = wide ? x0 + Math.floor((sw - pw) / 2) : tall ? x0 + 4 : x0 + 2;
  // A finger wants taller rows and buttons than a pointer.
  let rowH = touch ? (wide ? 20 : tall ? 24 : 18) : small ? 15 : 18;
  let btnH = touch ? (wide ? 18 : tall ? 22 : 16) : small ? 13 : 14;
  let headH = small ? 12 : 34; // 34 holds his face at twice its size; 12 his name and the purse alone
  const tabH = wide ? 13 : tall ? 16 : 12;
  // pad: from the panel's top to the header; edge: from its sides to what it holds; gap: between
  // two tabs, and between the tabs, the body, the pane and the buttons; foot: under the last button.
  const pad = small ? 2 : 4, edge = small ? 4 : 6, gap = small ? 2 : 3, foot = small ? 3 : 4;
  // From the panel's top down to the body.
  const lead = () => pad + headH + 2 + tabH + gap;
  // A wide screen too low for it all (under 203 px with a finger's rows): lower rows and buttons
  // first, then the header without the face. The pane then has nine lines, not ten, and a ware it
  // cannot show whole is bought on its sheet.
  const wideH = () => lead() + 6 * rowH + gap + btnH + foot;
  if (wide && 2 + wideH() > sh) {
    rowH = 15;
    btnH = 14;
  }
  if (wide && 2 + wideH() > sh) headH = 14;
  // The pane: as high as the list beside it; ten lines under it; or a strip of the height the
  // small screen has to spare over LEAVE, three to seven lines.
  const paneH = wide ? 6 * rowH : tall ? 104 : clamp(sh - 3 - btnH - 2 - (2 + lead() + 6 * rowH + 2), 30, 70);
  const ph = wide ? wideH() : lead() + 6 * rowH + gap + paneH + gap + (tall ? 3 * btnH + 6 : btnH) + foot;
  // At the top, but for the tall layout, which stands just over the HUD's plates (or the screen's
  // foot). On a phone too low for that (under about 500 px with two rows of powers) it would stand
  // on the plates' captions and leave the rest of them showing under its foot: there it goes down
  // to the screen's foot and covers them whole, and the orbs at their sides with them, as the
  // pause panel covers the plates whole rather than half (ui/gamescreen.js).
  const base = plates ? Math.floor(plates.y) : sh; // the row the panel must end above to stand clear
  const py = tall ? Math.max(2, (2 + ph <= base ? base - 4 : sh - 2) - ph) : 2;

  const ty = py + pad + headH + 2, by = ty + tabH + gap;
  const head = [px + edge, py + pad, pw - 2 * edge, headH];
  const face = headH >= 34 ? [px + edge, py + pad + 1, 32, 32] : null;
  // BUY, SELL, GAMBLE, SERVICES: as wide as their words, or four alike across a phone.
  const widths = wide ? [50, 50, 62, 74] : tall ? Array(4).fill(Math.floor((pw - 21) / 4)) : [38, 44, 58, 70];
  const tabs = [];
  let tx = px + edge;
  for (const tw of widths) {
    tabs.push([tx, ty, tw, tabH]);
    tx += tw + gap;
  }
  const lw = wide ? Math.floor((pw - 16) * 0.52) : pw - 2 * edge; // the list's width
  const rows = Array.from({ length: 6 }, (_, i) => [px + edge, by + i * rowH, lw, rowH]);
  const pane = wide ? [px + 10 + lw, by, pw - 16 - lw, paneH] : [px + edge, by + 6 * rowH + gap, pw - 2 * edge, paneH];
  // A reveal plays over the pane; a strip is too low for a name and four stamped lines, so in the
  // small layout it takes the rows and the strip together.
  const reveal = small ? [px + edge, by, pw - 2 * edge, 6 * rowH + gap + paneH] : pane;
  const ay = wide ? by + 6 * rowH + gap : pane[1] + paneH + gap;
  let primary = null, secondary = null, leave;
  if (wide) {
    primary = [px + 6, ay, 150, btnH];
    secondary = [px + 160, ay, 80, btnH];
    leave = [px + pw - 96, ay, 90, btnH];
  } else if (tall) {
    primary = [px + 6, ay, pw - 12, btnH];
    secondary = [px + 6, ay + btnH + 3, pw - 12, btnH];
    leave = [px + 6, ay + 2 * (btnH + 3), pw - 12, btnH];
  } else leave = [px + pw - 94, ay, 90, btnH];
  // SELL: what he wears, the stash and the night's undecided finds, in the body's room.
  const sell = sellCells(mode, touch, by, rowH, rows[0][0], lw, finds);
  return { mode, panel: [px, py, pw, ph], face, head, tabs, rows, pane, reveal, primary, secondary, leave, ...sell, rowH };
}

// The inventory: a title line (INVENTORY and the purse), four rows of cells (WORN; STASH, two rows
// of six; BELT with the FINDS after it), the pane and BACK. counts: how many cells each row has to
// show, { worn: 8, stash: 12, belt, finds }.
// Returns { mode, panel, title, worn, stash, belt, finds (those that fit), more (the finds not
// shown), pane, back, cs }.
// Captions are the screen's to draw. In the wide and tall layouts a row's caption is 10 px above
// its first cell (the second STASH row has none: its line stays empty, so every row stands the
// same pitch apart); in the small one it stands in the 38 px left of the first cell (FINDS
// likewise, left of the first find).
export function bagLayout(W, H, touch, safe, counts) {
  const { x0, sw, sh, mode } = inside(W, H, safe);
  const wide = mode === 'wide', tall = mode === 'tall', small = mode === 'small';
  const cs = wide ? (touch ? 24 : 20) : tall ? 24 : 18;
  const pw = wide ? Math.min(sw - 16, 420) : tall ? sw - 8 : sw - 4;
  const px = wide ? x0 + Math.floor((sw - pw) / 2) : tall ? x0 + 4 : x0 + 2;
  const titleH = small ? 12 : 14, pad = small ? 2 : 4, edge = small ? 4 : 8;
  const btnH = wide ? (touch ? 18 : 14) : tall ? 22 : 13;
  const lead = pad + titleH + 2; // from the panel's top down to the first row
  // step: from one cell to the next; pitch: from one row to the next, a caption's line and 4 px
  // over each row but in the small layout, whose captions stand beside their rows.
  const step = small ? 20 : cs + 2;
  const height = (pitch) => (wide ? lead + 4 * pitch + 3 + btnH + 3
    : tall ? lead + 4 * pitch + 3 + 96 + 3 + btnH + 4
      : lead + 4 * pitch + 40 + 2 + btnH + 3);
  let pitch = small ? cs + 3 : cs + 14;
  // A wide screen too low for four such rows (a phone on its side with a finger's cells, or a
  // short one inside its insets): each caption sits right on the row under it.
  if (wide && 14 + height(pitch) > sh) pitch = cs + 10;
  const paneH = wide ? 4 * pitch : tall ? 96 : 40; // beside the cells; nine lines under them; a strip of four
  const ph = height(pitch);
  const py = small ? 2 : Math.max(14, Math.floor((sh - ph) / 2));
  const top = py + lead;
  const cx = small ? px + 42 : px + 8;
  const rowY = (r) => top + r * pitch + (small ? 0 : 10);
  // WORN: his eight slots, and in the small layout no more than stand beside the caption.
  const worn = Math.min(counts.worn, 8, small ? Math.floor((pw - 44) / 20) : 8);
  const stash = Math.min(counts.stash, 12);
  // The finds share the belt's row: four cells in (wide, tall), or after the belt and their own
  // caption (small), as far as the cells' room goes: to the pane beside them in the wide layout,
  // to the panel's edge in the others.
  const sx = small ? cx + counts.belt * step + 40 : cx + 4 * step;
  const end = wide ? cx + 8 * step - 2 : px + pw - edge;
  const fit = findsFit(counts.finds, sx, end, cs, step);
  const pane = wide ? [px + 14 + 8 * step, top, pw - 22 - 8 * step, paneH]
    : [px + edge, top + 4 * pitch + (small ? 0 : 3), pw - 2 * edge, paneH];
  const backY = wide ? top + 4 * pitch + 3 : pane[1] + paneH + (small ? 2 : 3);
  const back = wide ? [px + Math.floor((pw - 90) / 2), backY, 90, btnH]
    : tall ? [px + edge, backY, pw - 2 * edge, btnH]
      : [px + pw - 64, backY, 60, btnH];
  return {
    mode, panel: [px, py, pw, ph], title: [px + edge, py + pad, pw - 2 * edge, titleH],
    worn: cellRow(worn, cx, rowY(0), cs, step),
    stash: [...cellRow(Math.min(stash, 6), cx, rowY(1), cs, step), ...cellRow(stash - 6, cx, rowY(2), cs, step)],
    belt: cellRow(counts.belt, cx, rowY(3), cs, step), finds: cellRow(fit, sx, rowY(3), cs, step),
    more: counts.finds - fit, pane, back, cs,
  };
}
