// What the loot layer's screens are made of: Nanni's shop (ui/shop.js), the inventory (ui/bag.js)
// and the village's panels (ui/village-shop.js). A list's row and a grid's cell, the pane that
// tells of the thing chosen and the well it stands in, the speaker's header, the step between
// tabs, the reveal of a gamble, and the item's sheet, the one dialog every act on a piece of gear
// is made from. It draws what the models say (game/loot/loot.js in a run, ui/village-trade.js
// between runs: a Row, a Cell, a Pane, a Sheet) and holds no rule of its own; where a thing
// stands is ui/loot-layout.js.
//
// Three habits of the screens live here, because the run's two open in the middle of a fight:
// - select, then act (press): a first press on a row or cell only shows it, the second takes it;
// - whole, or the sheet (itemPane): it answers whether every line that matters was drawn uncut,
//   and a screen moves gold straight from a row only then;
// - a sheet opens with the focus on BACK under a lock, and what cannot be undone asks twice.
// Nothing here rolls a die or reads a clock: the reveal runs on the frame's dt.

import { sfx } from '../engine/audio.js';
import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { drawText, drawRich, wrapText, textWidth, fitText, fitRich } from '../engine/font.js';
import { RARITIES, LEGENDARY, POWERS, itemName, itemLines, itemIcon } from '../shared/items.js';
import { MAX_STASH } from '../shared/profile.js';
import { raritySlot, kindName } from '../game/loot/loot.js';
import { MenuDialog } from './menu-dialog.js';
import { itemMount } from './item-mount.js';
import { button } from './ui.js';

const DIM = '#8b9bb4', GOLD = '#fee761', AMBER = '#feae34', RED = '#e43b44', WHITE = '#ffffff', TEXT = '#c0cbdc';
const WELL = '#101321', INK = '#0d0b14', CHOSEN = '#30364e', RIM = '#46516e', FAINT = '#8b9bb4';
const VEIL = 'rgba(8,6,16,0.45)';
const LINE = 10; // a line of text and the room under it

// A sprite's first frame by its name, or nothing for a name the art does not hold.
const iconOf = (name) => SPR[name]?.frames[0].c || null;

// A price: the coin and the number, in gold, or red where he has not the gold for it. Right-aligned
// to x (align 'right'), from x on ('left'), or centred on it. Returns its width, for what stands
// beside it.
export function priceTag(ctx, n, x, y, poor, align) {
  const s = String(n), w = 10 + textWidth(s);
  const left = align === 'right' ? x - w : align === 'left' ? x : Math.round(x - w / 2);
  const coin = iconOf('h_coin');
  if (coin) ctx.drawImage(coin, left, y);
  drawText(ctx, s, left + 10, y, { color: poor ? RED : GOLD });
  return w;
}

// A frame n px thick just inside a rect.
function frame(ctx, x, y, w, h, color, n = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, n);
  ctx.fillRect(x, y + h - n, w, n);
  ctx.fillRect(x, y + n, n, h - 2 * n);
  ctx.fillRect(x + w - n, y + n, n, h - 2 * n);
}
// The rim of the row or cell in focus: gold, blinking white as a button's does.
const focusRim = (ui) => (Math.sin(ui.t * 6) > 0 ? WHITE : GOLD);

// "Select, then act": a row or cell that is not the chosen one is registered held, so the kit
// gives it the focus and drops the press (ui.js item), and that dropped press is what chooses it.
// 'act': the kit activated it (it was the chosen one). 'select': a press landed on it and the kit
// dropped it (ui.fired turned true inside the call and the item did not fire). So a first click
// or tap only shows a thing, with a mouse as on touch, and Enter acts at once only on a row the
// keys walked to (the screen makes that row the chosen one). While the screen holds its input
// (held: the shop's first moments, a reveal) every press is dropped; the screen ignores the
// 'select' those give. Nothing is told while the kit's own lock runs.
function press(ui, id, x, y, w, h, held, group) {
  const fired = ui.fired;
  if (ui.item(id, x, y, w, h, { held, group })) return 'act';
  return ui.fired && !fired ? 'select' : null;
}

// Keep left/right on the finds row even when the last page has just one
// item, far from the page button. Browsing never opens an item's sheet.
export function findPager(ctx, ui, id, finds, page, beside, held = false) {
  const [x, y, size] = finds[0], count = `${page.page + 1}/${page.pages}`;
  if (beside) {
    const top = y + ((size - 16) >> 1);
    drawText(ctx, 'FINDS', x - 38, top, { color: DIM });
    drawText(ctx, count, x - 38, top + 9, { color: GOLD });
  } else {
    drawText(ctx, 'FINDS', x, y - 10, { color: DIM });
    drawText(ctx, count, x + 34, y - 10, { color: GOLD });
  }
  const last = page.page === page.pages - 1;
  const help = last ? 'Return to your {first page} of finds.'
    : `Show the {next page} of finds. You have ${page.total} to review.`;
  return button(ctx, ui, id, ...page.button, last ? '<<' : '>', { group: 'finds', held, help, color: GOLD, pointer: false });
}

// The step to the tab before or after that the keys ask for this frame, -1 or 1, or 0 for none:
// a pad's shoulders and PageUp / PageDown from anywhere, Left and Right while a tab's button has the
// focus (onTab). Not Q and E: those are the ultimate's. The screen does not wrap it.
export function tabStep(onTab) {
  const by = (next, prev) => (input.pressed(next) ? 1 : 0) - (input.pressed(prev) ? 1 : 0);
  return by('tabR', 'tabL') || by('pageDown', 'pageUp') || (onTab ? by('right', 'left') : 0);
}

// A button armed by its first press: SURE? before its label, or SURE? alone where the two do not
// fit a face w wide.
export const armedLabel = (label, w) => (textWidth('SURE? ' + label) <= w ? 'SURE? ' + label : 'SURE?');

// A row's icon in its 16 px place from x: centred there (a flask is 9 x 11) and on the row's
// height. A row lower than the icon (the small layout's 15 px under a 16 px icon) shows it without
// the rows that would stand out of it, so it never prints on the row above and its rim.
function rowIcon(ctx, img, x, y, h) {
  const dx = x + ((16 - img.width) >> 1), cut = Math.max(0, img.height - h);
  if (cut) ctx.drawImage(img, 0, (cut + 1) >> 1, img.width, h, dx, y, img.width, h);
  else ctx.drawImage(img, dx, y + ((h - img.height) >> 1));
}

// A row of BUY, GAMBLE or SERVICES, from the model's Row: its icon (a gamble's slot with the
// wrapping drawn over half of it), the name in its ink, cut to fit; the row's dim line where the
// name leaves room for it; the price at the right. Once sold the row reads SOLD (a service: DONE)
// where its price and line were. o: { selected: it is the chosen row; held: the screen holds its
// input; armed: its purchase was pressed once and asks again, so its line reads SURE?; purse: the
// gold there is to pay with, which reddens a price above it }.
// Returns null, 'select' or 'act' (press). A row he cannot take is veiled, not refused here: it
// is still chosen and pressed, for its reason is in the pane and on its sheet, and the model's
// act is what refuses. The veil of the hold is the screen's own, over the whole panel.
export function drawRow(ctx, ui, id, rect, row, o = {}) {
  const [x, y, w, h] = rect;
  const got = press(ui, id, x, y, w, h, !!o.held || !o.selected);
  if (o.selected || o.preview) {
    ctx.fillStyle = o.selected ? CHOSEN : '#222a41';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = row.color || RARITIES[row.q || 0].color;
    ctx.fillRect(x, y, 2, h);
  }
  const ty = y + Math.floor((h - 8) / 2);
  let tx = x + 4;
  const icon = iconOf(row.icon);
  if (icon) rowIcon(ctx, icon, tx, y, h);
  tx += 18;
  if (row.cover) {
    const wrap = iconOf('i_bundle');
    if (wrap) rowIcon(ctx, wrap, tx - 8, y, h);
    tx += 10;
  }
  let right = x + w - 4;
  if (row.sold) right -= drawText(ctx, row.kind === 'service' ? 'DONE' : 'SOLD', right, ty, { align: 'right', color: DIM }) + 6;
  else if (row.price != null) right -= priceTag(ctx, row.price, right, ty, o.purse != null && row.price > o.purse, 'right') + 6;
  const title = row.title || row.pane.title;
  if (o.armed) right -= drawText(ctx, 'SURE?', right, ty, { align: 'right', color: AMBER }) + 6;
  else if (row.line && !row.sold) {
    // The name comes first: the line takes only what the whole name leaves, and none below 24 px.
    const room = right - tx - textWidth(title) - 6;
    if (room >= 24) right -= drawText(ctx, fitText(row.line, room), right, ty, { align: 'right', color: DIM }) + 6;
  }
  drawText(ctx, fitText(title, right - tx), tx, ty, { color: row.pane.color || TEXT });
  if (row.disabled || row.sold) {
    ctx.fillStyle = VEIL;
    ctx.fillRect(x, y, w, h);
  }
  if (ui.focused(id)) frame(ctx, x, y, w, h, o.armed ? AMBER : focusRim(ui));
  return got;
}

// A cell of SELL, of the inventory or of a village panel, from the model's Cell: a dark well in a
// rim of the rarity's colour, the icon (a gamble's slot under its wrapping, as a gamble's row
// covers it), a dot in the top corner while the piece is unidentified, and its price along the
// foot where it carries one (a shelf's, or what Nanni pays at the shop), or SOLD once sold (the
// price struck through where a cell is too narrow for the word). An empty slot, cell or belt place
// is a dim rim, the belt's round the ghost of a potion, as the HUD draws an empty place of it; it
// is chosen and pressed as any other, and the screen opens no sheet for it.
// o: { selected, held }, as a row's. Returns null, 'select' or 'act' (press).
export function itemCell(ctx, ui, id, rect, cell, o = {}) {
  const [x, y, w, h] = rect;
  const got = press(ui, id, x, y, w, h, !!o.held || !o.selected, o.group);
  ctx.fillStyle = cell.empty ? RIM : cell.color || RARITIES[cell.q || 0].color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = o.selected ? '#45283c' : WELL;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  const icon = iconOf(cell.empty && cell.kind === 'potion' ? 'potion' : cell.icon);
  if (icon) {
    if (cell.empty || cell.cover) ctx.globalAlpha = cell.empty ? 0.25 : 0.7;
    const scale = w >= 34 && h >= 34 && icon.width * 2 <= w - 2 && icon.height * 2 <= h - 2 ? 2 : 1;
    const iw = icon.width * scale, ih = icon.height * scale;
    ctx.drawImage(icon, x + ((w - iw) >> 1), y + ((h - ih) >> 1), iw, ih);
    ctx.globalAlpha = 1;
  }
  if (!cell.empty) {
    // The wrapping's top rows are clear, so the slot's icon shows over the cloth.
    const wrap = cell.cover ? iconOf('i_bundle') : null;
    if (wrap) ctx.drawImage(wrap, x + ((w - wrap.width) >> 1), y + h - wrap.height);
    if (cell.unidentified) {
      ctx.fillStyle = INK;
      ctx.fillRect(x + 2, y + 2, 4, 4);
      ctx.fillStyle = '#cdb3ee';
      ctx.fillRect(x + 3, y + 3, 2, 2);
    }
    if (cell.sold) {
      ctx.fillStyle = VEIL;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
    // The field merchant quotes the selected piece in the pane. On the small
    // SELL cells a three-digit price would cover most of the icon.
    if (cell.price != null && !o.priceInPane) {
      const s = String(cell.price), py = y + h - 9;
      if (cell.sold && textWidth('SOLD') + 2 <= w) drawText(ctx, 'SOLD', x + (w >> 1), py, { align: 'center', color: DIM });
      else {
        drawText(ctx, s, x + (w >> 1), py, { align: 'center', color: cell.sold ? DIM : GOLD });
        if (cell.sold) {
          const sw = textWidth(s);
          ctx.fillStyle = RED;
          ctx.fillRect(x + ((w - sw) >> 1), py + 3, sw, 1);
        }
      }
    }
  }
  if (ui.focused(id)) frame(ctx, x - 1, y - 1, w + 2, h + 2, focusRim(ui));
  return got;
}

// The pane's ground: a dark well in a thin rim, there whether or not a thing is chosen, so the
// panel does not change shape as the choice comes and goes.
export function paneWell(ctx, [x, y, w, h]) {
  ctx.fillStyle = RIM;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = WELL;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

// The same sprite as the row. A wrapped item shows the bundle over its slot
// symbol here too. This display only spends space left over after the text.
function showItem(ctx, cx, cy, w, h, row) {
  const icon = iconOf(row.icon), wrap = row.cover && iconOf('i_bundle');
  if (!icon) return;
  const large = h >= 62 && w >= 80;
  const scale = large && !wrap && row.icon !== 'i_pouch' ? 3 : 2;
  const width = icon.width + (wrap ? 7 : 0);
  if (width * scale > w - 8 || Math.max(icon.height, wrap?.height || 0) * scale > h - 4) return;
  itemMount(ctx, cx, cy, large ? 28 : 18, w - 12, row.color || AMBER);
  const left = Math.round(cx - scale * width / 2);
  ctx.drawImage(icon, left, cy - ((icon.height * scale) >> 1), icon.width * scale, icon.height * scale);
  if (wrap) ctx.drawImage(wrap, left + 7 * scale, cy - ((wrap.height * scale) >> 1), wrap.width * scale, wrap.height * scale);
}

// Empty slots keep a quiet note. The first visit gets a centred trading hint
// under the purse where there is room for it.
export function paneNote(ctx, [x, y, w, h], text) {
  const rows = Math.max(1, Math.floor((h - 6) / LINE));
  const lines = wrapText(text, w - 8).slice(0, rows), spare = h - lines.length * LINE - 12;
  if (text !== 'Empty.' && spare >= 42 && w >= 76) {
    const cx = x + (w >> 1);
    showItem(ctx, cx, y + 3 + (spare >> 1), w, spare, { icon: 'i_pouch' });
    lines.forEach((line, i) => drawText(ctx, line, cx, y + spare + 6 + i * LINE, { align: 'center', color: TEXT }));
  } else lines.forEach((line, i) => drawText(ctx, line, x + 4, y + 4 + i * LINE, { color: FAINT }));
}

// One entry of a pane as the rows it takes at a width: { text, color, hi (what {marks} are in) }.
const wrapRows = (text, color, tw, hi = GOLD) => wrapText(text, tw).map((t) => ({ text: t, color, hi }));
// A pane's line as text and ink: a model may give a line as its text alone (shared/items.js
// itemLines), drawn in the plain ink, or as { text, color }. A power likewise, in the legendary ink.
const lineOf = (l, color) => (typeof l === 'string' ? { text: l, color } : { text: l.text, color: l.color || color });
const POWER_INK = RARITIES[LEGENDARY].color;

// The pane: the chosen thing, from the model's Pane ({ title, color, sub, lines, why, power, worn
// }), as text in a rect whose ground is the caller's (a well, or nothing). In this order: the name
// (two lines at most), the sub-line, why it cannot be taken, a legendary's power, the item's
// lines, then the piece worn in that slot, dimmed, to compare. The rect holds a line for every 10
// px of its height. Where that is too few the compare gives way first, whole, then the sub-line,
// line by line; all the rest must be seen.
// Returns whether every one of those must-see lines was drawn uncut ("whole, or the sheet": only
// then is gold moved straight from a row; otherwise the row's sheet is opened, where the dialog
// scrolls). The lines stand 10 apart, or 9 in a rect with no height to spare, so that the first
// and the last clear a well's rim.
export function itemPane(ctx, rect, pane, row = null) {
  const [x, y, w, h] = rect, tw = w - 8, room = Math.floor(h / LINE);
  if (!pane) return true;
  if (room < 1) return false;
  let whole = true;
  const name = wrapRows(pane.title, pane.color || TEXT, tw);
  if (name.length > 2) {
    whole = false;
    name[1].text = fitRich(name.slice(1).map((r) => r.text).join(' '), tw);
    name.length = 2;
  }
  const rest = [];
  if (pane.why) rest.push(...wrapRows(pane.why, RED, tw));
  if (pane.power) {
    const p = lineOf(pane.power, POWER_INK);
    rest.push(...wrapRows(p.text, p.color, tw));
  }
  for (const l of pane.lines || []) {
    const t = lineOf(l, TEXT);
    rest.push(...wrapRows(t.text, t.color, tw, DIM));
  }
  // What the must-see lines leave: the sub-line's first, then the compare's if it fits whole.
  const spare = Math.max(0, room - name.length - rest.length);
  let sub = pane.sub ? wrapRows(pane.sub, DIM, tw) : [];
  if (sub.length > spare) {
    sub = sub.slice(0, spare);
    if (sub.length) sub[sub.length - 1].text = fitRich(sub[sub.length - 1].text + '…', tw);
  }
  let worn = pane.worn ? wrapRows(pane.worn, DIM, tw) : [];
  if (worn.length > spare - sub.length) worn = [];
  const rows = [...name, ...sub, ...rest, ...worn];
  if (rows.length > room) {
    whole = false;
    rows.length = room;
    rows[room - 1].text = fitRich(rows[room - 1].text + '…', tw);
  }
  const pitch = h - room * LINE >= 2 ? LINE : LINE - 1;
  const top = y + Math.floor((h - room * pitch) / 2) + 1;
  rows.forEach((r, i) => drawRich(ctx, r.text, x + 4, top + i * pitch, { color: r.color, hi: r.hi }));
  const base = top + rows.length * pitch + 2, free = y + h - 3 - base;
  if (row?.icon && !row.sold && free >= 42) showItem(ctx, x + (w >> 1), base + (free >> 1), w, free, row);
  return whole;
}

// The same Pane as the lines of a sheet, in the pane's order: the dialog wraps them and scrolls
// what does not fit, so nothing gives way here. Why and the power stand before the item's lines,
// so they show without scrolling on the smallest screen.
export function paneLines(pane) {
  const out = [{ text: pane.title, color: pane.color || TEXT }];
  if (pane.sub) out.push({ text: pane.sub, color: DIM });
  if (pane.why) out.push({ text: pane.why, color: RED });
  if (pane.power) out.push(lineOf(pane.power, POWER_INK));
  out.push(...(pane.lines || []).map((l) => lineOf(l, TEXT)));
  if (pane.worn) out.push({ text: pane.worn, color: DIM });
  return out;
}

// The gold the header shows: after a purchase or a sale it runs to the purse over a few frames, a
// sixth of what is left each time it is drawn, and does not jump. Kept by the object the screen
// hands in (the run's visit, a village panel), so it dies with it; nothing reads it but the
// header. With no such object the purse is shown as it is.
const counted = new WeakMap();
function goldShown(key, gold) {
  if (!key || typeof key !== 'object') return gold;
  const was = counted.get(key);
  const now = was === undefined ? gold : was + Math.sign(gold - was) * Math.ceil(Math.abs(gold - was) / 6);
  counted.set(key, now);
  return now;
}

// A panel's header in the layout's head (lay: ui/loot-layout.js shopLayout, or ui/village-layout.js
// villageLayout, of the same shape), for Nanni's shop in a run and for each of the village's
// panels: the speaker's face, at up to twice its size and centred in its place, where the layout
// has one; the name, the purse with its coin at the right, how full the stash (and in a run the
// belt) is, and the speaker's words. With the face there are three lines: the words take two when
// the counts fit beside the purse, one when they must stand under them. Without it one line, and
// the small layout's has no room for words.
// o: { face (a sprite's name), name, words, purse, stash (how many pieces it holds), belt
// ([potions, places], in a run), key (the object the purse's count-up is kept by: the run's
// visit, or the village's panel), capacity (show room left in the shared chest) }.
export function panelHead(ctx, lay, o) {
  const [hx, hy, hw, hh] = lay.head, [px, py, pw] = lay.panel;
  // One line: centred in the header, but never less than 3 px under its top. The small layout's
  // header starts 2 px under the panel's, and a line 4 px down has its outline on the panel's row
  // 3, where the frame's corner brackets run inward to column 12: it would cut a row out of each.
  const lines = hh >= 30, y1 = lines ? hy + 2 : hy + Math.max(3, Math.floor((hh - 8) / 2));
  // A line that starts in the rows of the frame's corner brackets (the small layout's header,
  // 5 px under the panel's top) keeps its ends 8 px inside the frame, as the inventory's title does.
  const snug = y1 - py < 6, right = snug ? Math.min(hx + hw, px + pw - 8) : hx + hw;
  let tx = snug ? Math.max(hx, px + 8) : hx;
  if (lay.face) {
    const [fx, fy, fw, fh] = lay.face, face = iconOf(o.face);
    if (face) {
      const w = Math.min(fw, face.width * 2), h = Math.min(fh, face.height * 2);
      ctx.drawImage(face, fx + ((fw - w) >> 1), fy + ((fh - h) >> 1), w, h);
    }
    tx = fx + fw + 4;
  }
  const said = o.words || '', words = { color: '#ead4aa', hi: GOLD };
  const free = MAX_STASH - o.stash;
  const counts = o.capacity ? (free <= 0 ? 'FULL' : `${free} SLOT${free === 1 ? '' : 'S'} FREE`) :
    `INVENTORY ${o.stash}/${MAX_STASH}` + (o.belt ? ` · BELT ${o.belt[0]}/${o.belt[1]}` : '');
  const countColor = o.capacity && o.stash >= MAX_STASH ? RED : DIM;
  const purse = o.purse;
  const nw = drawText(ctx, o.name, tx, y1, { color: AMBER });
  const shown = goldShown(o.key, purse);
  priceTag(ctx, shown, right, y1, false, 'right');
  // The counts stand left of the purse's place, and that place is as wide as the figure's digits
  // at their widest, not as the figure drawn: a 1 is two pixels narrower than any other digit, so
  // the counts would step sideways and back while the purse runs to its sum.
  const gw = 10 + textWidth('0'.repeat(String(Math.max(shown, purse)).length));
  const cw = textWidth(counts), cx = right - gw - 8 - cw, beside = cx >= tx + nw + 8;
  if (beside) drawText(ctx, counts, cx, y1, { color: countColor });
  if (lines && beside) {
    const rows = wrapText(said, right - tx);
    if (rows.length > 2) rows[1] = fitRich(rows.slice(1).join(' '), right - tx);
    rows.slice(0, 2).forEach((row, i) => drawRich(ctx, row, tx, hy + 13 + i * 11, words));
  } else if (lines) {
    drawRich(ctx, fitRich(said, right - tx), tx, hy + 13, words);
    drawText(ctx, counts, tx, hy + 24, { color: countColor });
  } else if (beside && lay.mode !== 'small' && cx - tx - nw - 16 >= 60) {
    drawRich(ctx, fitRich(said, cx - tx - nw - 16), tx + nw + 8, y1, words);
  }
}

// A gamble's reveal. The piece is paid for and in the stash already, rolled as it was bought: this
// only tells it, on fixed times and with no dice. The wrapping shakes twice in a grey frame; the
// frame climbs a rarity every `step` seconds, Common, then Enchanted, then Legendary, as far as
// the piece's goes; then the wrapping is the piece, its name types in its ink `type` letters a
// second, each of its lines stamps in `stamp` apart, and `rest` after the last line it is done. A
// press after `skip` seconds goes straight to the end; `flash`: how long a step's frame and a
// stamped line stand white (not at all under FLASHES: SOFT).
const REVEAL = { step: 0.45, skip: 0.3, type: 40, stamp: 0.18, rest: 0.25, flash: 0.12 };
const WRAPPED = FAINT;
const CLIMB = [0, 2, LEGENDARY]; // the rarities the frame climbs through, in turn

export class Reveal {
  // item: the gamble's piece (shared/items.js, identified); soft: settings.softFlash.
  constructor(item, soft) {
    this.item = item;
    this.soft = !!soft;
    this.t = 0;
    this.asked = false; // skip was asked for since the last frame
    // The steps the frame climbs: one for a Common, two for an Enchanted, three for a Legendary.
    const q = Math.max(1, CLIMB.filter((r) => r <= item.rarity).length);
    this.q = q;
    this.ink = RARITIES[item.rarity].color;
    this.title = itemName(item);
    // Its rarity and slot, and while it is wrapped its kind, as the panes word them (game/loot/loot.js).
    this.sub = raritySlot(item);
    this.wrapped = 'Wrapped ' + kindName(item.slot, item.weaponType);
    // Its lines, a legendary's power in that ink and the rest in the plain one.
    const power = item.power ? POWERS[item.power]?.text : null;
    this.lines = itemLines(item).map((text) => ({ text, color: text === power ? POWER_INK : TEXT }));
    // When the rarity is told: a Common stops at the second step, the others at the third.
    this.told = REVEAL.step * (q === 1 ? 2 : 3);
    this.typed = this.told + this.title.length / REVEAL.type;
    this.end = this.typed + this.lines.length * REVEAL.stamp + REVEAL.rest;
    // The sounds, each at its time: [at, name, options]. `last` is the one that tells the rarity.
    this.cues = [[0, 'wrap', {}], [REVEAL.step, 'tierup', { pitch: 1 }]];
    if (q > 1) this.cues.push([REVEAL.step * 2, 'tierup', { pitch: 1.26 }]);
    this.last = this.cues.length;
    this.cues.push(item.rarity === LEGENDARY ? [this.told, 'legendary', {}] : [this.told, 'gear', { size: item.rarity }]);
    this.lines.forEach((l, i) => this.cues.push([this.stampAt(i), 'stamp', { pitch: 1 + 0.12 * i }]));
    this.cue = 0; // how many of them have sounded
  }

  stampAt(i) {
    return this.typed + (i + 1) * REVEAL.stamp;
  }

  // Enter, a click or a tap (the screen reads them, before its held rows drop the press): straight
  // to the end, with the sound that tells the rarity if it has not sounded. Settled by the next
  // draw, on the clock as that frame leaves it: asked in the reveal's first `skip` seconds it does
  // nothing, and it is not kept.
  skip() {
    this.asked = true;
  }

  // Draws it in rect (the layout's `reveal`: over the pane, or over the rows and the strip of the
  // small layout) and moves it on by dt. 'run' while it plays, 'done' once it has played out or
  // was skipped: the piece's sheet is the screen's to open then.
  draw(ctx, rect, dt) {
    this.t = Math.min(this.end, this.t + dt);
    if (this.asked && this.t >= REVEAL.skip && this.t < this.end) {
      if (this.cue <= this.last) sfx(this.cues[this.last][1], this.cues[this.last][2]);
      this.cue = this.cues.length;
      this.t = this.end;
    }
    this.asked = false;
    while (this.cue < this.cues.length && this.cues[this.cue][0] <= this.t) {
      const [, name, o] = this.cues[this.cue++];
      sfx(name, o);
    }
    const [x, y, w, h] = rect, t = this.t, soft = this.soft;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = WELL;
    ctx.fillRect(x, y, w, h);
    // The frame: grey while wrapped, then a rarity's colour a step, white for a moment as it turns.
    const step = Math.min(this.q, Math.floor(t / REVEAL.step));
    const turned = !soft && step > 0 && t - step * REVEAL.step < REVEAL.flash;
    frame(ctx, x, y, w, h, turned ? WHITE : step ? RARITIES[CLIMB[step - 1]].color : WRAPPED, turned ? 3 : 2);
    // The wrapping at twice its size, shaking twice before the first step; the piece once told.
    const told = t >= this.told, ix = x + 6, iy = y + 5;
    const shake = t < REVEAL.step && t % 0.24 < 0.16 ? Math.round(2 * Math.sin(t * 40)) : 0;
    const icon = iconOf(told ? itemIcon(this.item) : 'i_bundle');
    if (icon) ctx.drawImage(icon, ix + shake, iy, icon.width * 2, icon.height * 2);
    // Beside it: what is known of it, then the name as it types, and its sub-line once it has.
    const nx = ix + 38, nw = x + w - 6 - nx;
    if (!told) drawText(ctx, fitText(this.wrapped, nw), nx, iy + 11, { color: DIM });
    else {
      const rows = wrapText(this.title, nw).slice(0, 3);
      let left = Math.floor((t - this.told) * REVEAL.type);
      rows.forEach((row, i) => {
        if (left > 0) drawText(ctx, row.slice(0, left), nx, iy + 1 + i * LINE, { color: this.ink });
        left -= row.length + 1;
      });
      const typed = t >= this.typed && rows.length < 3;
      if (typed) drawText(ctx, fitText(this.sub, nw), nx, iy + 1 + rows.length * LINE, { color: DIM });
    }
    // Under them the lines, each from its stamp on.
    let ly = iy + 36;
    this.lines.forEach((l, i) => {
      const rows = wrapText(l.text, w - 12), at = this.stampAt(i);
      if (t >= at) {
        const hot = !soft && t - at < REVEAL.flash, ink = { color: hot ? WHITE : l.color, hi: hot ? WHITE : DIM };
        rows.forEach((row, k) => drawRich(ctx, row, x + 6, ly + k * LINE, ink));
      }
      ly += rows.length * LINE;
    });
    ctx.restore();
    return this.t >= this.end ? 'done' : 'run';
  }
}

// An item's sheet: the one dialog for every act on a piece, in the shop, the inventory and the
// village, at every size. A MenuDialog (it wraps and scrolls long text) made anew from the model's
// sheet on every draw, so a price he can no longer pay greys at once: the plate reads the sheet's
// title, the lines are its pane, the buttons its actions and then the dialog's own BACK. The model
// is a run's Loot or the village's VillageTrade: both answer sheet(ref, { shop, sure }) and
// act(ref, id).
// - It opens with the focus on BACK under a lock, so no action is under a stale focus or a mashed
//   key. MenuDialog reads `back` without asking that lock: a 'close' it gives while the lock runs
//   is dropped here.
// - An action marked `confirm` reads SURE? after its first press and acts on the second, a
//   moment's lock between; it is disarmed as soon as the focus leaves it.
// - Opened `sure` (the sheet of a gamble's prize, straight after its reveal), every act asks
//   twice, marked or not, but KEEP, which moves nothing and only closes the sheet. The focus on
//   BACK guards a key and a pad's A, not a pointer: a click or a tap goes to the button under it,
//   and the sheet's WEAR and SELL stand where GAMBLE was pressed a moment ago. So there a press
//   left in place only arms a button, and never sells or wears what was just won.
// The screen under it draws the sheet instead of itself (MenuDialog runs the frame's ui.begin and
// ui.end), drops it on 'close' or once an action is done, and puts the focus back where it was.
export class ItemSheet {
  // ref: a Row's or a Cell's. o: { shop: asked from the shop (SELL is offered), not the
  // inventory; lock: seconds, 0.35 unless given (LOOT.hold after a reveal); sure: every act but
  // KEEP asks twice (after a reveal), and the model offers that sheet's WEAR, SELL and KEEP }.
  constructor(ui, loot, ref, o = {}) {
    this.loot = loot;
    this.ref = ref;
    this.shop = !!o.shop;
    this.sure = !!o.sure;
    this.dialog = new MenuDialog('', [], [], { tight: true });
    this.armed = null; // the action that reads SURE? after its first press
    ui.focus('detail_close');
    ui.lock(o.lock ?? 0.35);
  }

  // null while it is up; 'close' on BACK; or what an action came to, { did (the action's id), ok,
  // said, why, item, pending } from the model's act (item: a gamble's piece, for its reveal;
  // pending: the village's act has gone to the store and answers later).
  draw(ctx, ui, W, H, dt) {
    const sheet = this.loot.sheet(this.ref, { shop: this.shop, sure: this.sure });
    // The kit's lock as this frame will have it (UI.begin takes dt off it).
    const locked = ui.lockT - dt > 0;
    const dialog = this.dialog;
    dialog.title = sheet.title;
    dialog.lines = paneLines(sheet.pane);
    dialog.actions = sheet.actions.map((a) => {
      const sure = this.armed === a.id;
      return { id: a.id, label: sure ? 'SURE? ' + a.label : a.label, disabled: a.disabled, color: sure ? AMBER : undefined };
    });
    const hit = dialog.draw(ctx, ui, W, H, dt);
    if (this.armed && ui.focusId !== 'detail_' + this.armed) this.armed = null;
    if (!hit) return null;
    if (hit === 'close') return locked ? null : 'close';
    const a = sheet.actions.find((x) => x.id === hit);
    if (!a) return null;
    if ((a.confirm || (this.sure && a.id !== 'keep')) && this.armed !== a.id) {
      this.armed = a.id;
      ui.lock(0.35);
      return null;
    }
    this.armed = null;
    const r = this.loot.act(this.ref, a.id);
    return { did: a.id, ok: r.ok, said: r.said, why: r.why, item: r.item, pending: !!r.pending };
  }
}
