// Where the loot layer's two screens stand (27 November 2026): Nanni's shop (ui/shop.js) and the
// inventory (ui/bag.js). Arithmetic alone: no canvas, no import, nothing read but the numbers
// handed in, so a test can walk every size a screen comes in. A rect is [x, y, w, h], whole pixels.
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
function inside(W, H, safe) {
  const sw = W - safe.left - safe.right, sh = H - safe.bottom;
  return { x0: safe.left, sw, sh, mode: sw >= 400 ? 'wide' : sh >= 400 ? 'tall' : 'small' };
}

// n square cells in a row from (x, y), each cs a side and step from one's left edge to the next's.
const cellRow = (n, x, y, cs, step) => Array.from({ length: Math.max(0, n) }, (_, i) => [x + i * step, y, cs, cs]);

// Nanni's shop. Top to bottom: the header (his face where there is room, his name, his words, the
// gold), the four tabs, the body (six rows, or SELL's cells in the same room) with the pane beside
// or under it, and the action bar: PRIMARY, SECONDARY and LEAVE (LEAVE alone in the small layout,
// where every row's press opens its sheet). plates: the HUD's WEAPONS and POWERS plates
// (Hud.loadout; only their top, y, is read); the tall layout stands on top of them, or over them
// where the screen is too low for both.
// Returns { mode, panel, face (null without one), head, tabs: [4], rows: [6], pane, reveal (where
// a bundle's reveal plays), primary, secondary (both null in the small layout), leave, hand: [6],
// pack: [6] (SELL's cells), rowH, cs (a cell's side) }.
export function shopLayout(W, H, touch, safe, plates = null) {
  const { x0, sw, sh, mode } = inside(W, H, safe);
  const wide = mode === 'wide', tall = mode === 'tall', small = mode === 'small';
  const pw = wide ? Math.min(sw - 8, 464) : tall ? sw - 8 : sw - 4;
  const px = wide ? x0 + Math.floor((sw - pw) / 2) : tall ? x0 + 4 : x0 + 2;
  // A finger wants taller rows and buttons than a pointer.
  let rowH = touch ? (wide ? 20 : tall ? 24 : 18) : small ? 15 : 18;
  let btnH = touch ? (wide ? 18 : tall ? 22 : 16) : small ? 13 : 14;
  let headH = small ? 12 : 34; // 34 holds his face at twice its size; 12 his name and the gold alone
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
  // SELL: his hands over his pack in the body's room, a caption (IN HAND, PACK) 10 px above each row.
  const cs = wide ? (touch ? 24 : 20) : tall ? 24 : 18;
  const handY = by + (small ? 11 : 12), packY = handY + cs + (small ? 12 : 14);
  return {
    mode, panel: [px, py, pw, ph], face, head, tabs, rows, pane, reveal, primary, secondary, leave,
    hand: cellRow(6, rows[0][0] + 4, handY, cs, cs + 2), pack: cellRow(6, rows[0][0] + 4, packY, cs, cs + 2),
    rowH, cs,
  };
}

// The inventory: a title line (INVENTORY and the gold), three rows of cells (IN HAND; PACK; BELT
// with the SEALED FINDS after it), the pane and BACK. counts: how many cells each row has to show,
// { hand, pack: 6, belt, sealed }.
// Returns { mode, panel, title, hand (at most 8), pack, belt, sealed (those that fit), more (the
// sealed finds not shown), pane, back, cs }.
// Captions are the screen's to draw. In the wide and tall layouts a row's caption is 10 px above
// its first cell; in the small one it stands in the 38 px left of the first cell (SEALED likewise,
// left of the first sealed cell).
export function bagLayout(W, H, touch, safe, counts) {
  const { x0, sw, sh, mode } = inside(W, H, safe);
  const wide = mode === 'wide', tall = mode === 'tall', small = mode === 'small';
  const cs = wide ? (touch ? 24 : 20) : tall ? 24 : 18;
  const pw = wide ? Math.min(sw - 16, 420) : tall ? sw - 8 : sw - 4;
  const px = wide ? x0 + Math.floor((sw - pw) / 2) : tall ? x0 + 4 : x0 + 2;
  const titleH = small ? 12 : 14, pad = small ? 2 : 4, edge = small ? 4 : 8;
  const btnH = wide ? (touch ? 18 : 14) : tall ? 22 : 13;
  // step: from one cell to the next; pitch: from one row to the next, a caption's line over each
  // row but in the small layout, whose captions stand beside their rows.
  const step = small ? 20 : cs + 2, pitch = small ? cs + 3 : cs + 14;
  const paneH = wide ? 3 * pitch : tall ? 96 : 40; // beside the cells; nine lines under them; a strip of four
  const lead = pad + titleH + 2; // from the panel's top down to the first row
  const ph = wide ? lead + 3 * pitch + 3 + btnH + 3
    : tall ? lead + 3 * pitch + 3 + paneH + 3 + btnH + 4
      : lead + 3 * pitch + paneH + 2 + btnH + 3;
  const py = small ? 2 : Math.max(14, Math.floor((sh - ph) / 2));
  const top = py + lead;
  const cx = small ? px + 42 : px + 8;
  const rowY = (r) => top + r * pitch + (small ? 0 : 10);
  // IN HAND: his weapons and free slots, then what his gear grants: eight at most, and in the
  // small layout no more than stand beside the caption.
  const shown = Math.min(counts.hand, 8, small ? Math.floor((pw - 44) / 20) : 8);
  // The sealed finds share the belt's row: four cells in (wide, tall), or after the belt and
  // their own caption (small), as far as the cells' room goes: to the pane beside them in the
  // wide layout, to the panel's edge in the others. Where they do not all fit, the last place is
  // left free for the count of the rest (+N).
  const sx = small ? cx + counts.belt * step + 40 : cx + 4 * step;
  const end = wide ? cx + 8 * step - 2 : px + pw - edge;
  const places = Math.max(0, Math.floor((end - sx - cs) / step) + 1);
  const fit = counts.sealed <= places ? counts.sealed : Math.max(0, places - 1);
  const pane = wide ? [px + 14 + 8 * step, top, pw - 22 - 8 * step, paneH]
    : [px + edge, top + 3 * pitch + (small ? 0 : 3), pw - 2 * edge, paneH];
  const backY = wide ? top + 3 * pitch + 3 : pane[1] + paneH + (small ? 2 : 3);
  const back = wide ? [px + Math.floor((pw - 90) / 2), backY, 90, btnH]
    : tall ? [px + edge, backY, pw - 2 * edge, btnH]
      : [px + pw - 64, backY, 60, btnH];
  return {
    mode, panel: [px, py, pw, ph], title: [px + edge, py + pad, pw - 2 * edge, titleH],
    hand: cellRow(shown, cx, rowY(0), cs, step), pack: cellRow(6, cx, rowY(1), cs, step),
    belt: cellRow(counts.belt, cx, rowY(2), cs, step), sealed: cellRow(fit, sx, rowY(2), cs, step),
    more: counts.sealed - fit, pane, back, cs,
  };
}
