// What the loot layer's two screens are made of (27 November 2026): Nanni's shop (ui/shop.js) and
// the inventory (ui/bag.js). A list's row and a grid's cell, the pane that tells of the thing
// chosen, Nanni's header, the reveal of a wrapped bundle, and the item's sheet, the one dialog
// every act on an item is made from. It draws what Loot's models say (game/loot/loot.js: a Row, a
// Cell, a Pane, a Sheet) and holds no rule of its own; where a thing stands is ui/loot-layout.js.
//
// Three habits of the two screens live here, because both open in the middle of a fight:
// - select, then act (press): a first press on a row or cell only shows it, the second takes it;
// - whole, or the sheet (itemPane): it answers whether every line that matters was drawn uncut,
//   and a screen moves gold straight from a row only then;
// - a sheet opens with the focus on BACK under a lock, and what cannot be undone asks twice.
// Nothing here rolls a die or reads a clock: the reveal runs on the frame's dt.

import { sfx } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { drawText, drawRich, wrapText, textWidth } from '../engine/font.js';
import { LOOT, QUALITY } from '../data/loot.js';
import { lootTitle, lootSub, lootLines, qualityOf } from '../game/loot/forge.js';
import { MenuDialog } from './menu-dialog.js';

const DIM = '#8b9bb4', GOLD = '#fee761', AMBER = '#feae34', RED = '#e43b44', WHITE = '#ffffff';
const WELL = '#15131f', INK = '#0d0b14', CHOSEN = '#2a1f2d';
const VEIL = 'rgba(8,6,16,0.45)';
const LINE = 10; // a line of text and the room under it

// A sprite's first frame by its name, or nothing for a name the art does not hold.
const iconOf = (name) => SPR[name]?.frames[0].c || null;
// A line without its {highlight} marks, which take no width (engine/font.js wrapText).
const bare = (s) => String(s).replace(/[{}]/g, '');

// Text cut to fit a width, with an ellipsis (the game's two copies, game/hud.js and
// ui/gamescreen.js, are private to their files).
export function fitText(str, w) {
  let s = String(str);
  if (textWidth(s) <= w) return s;
  while (s.length > 1 && textWidth(s + '…') > w) s = s.slice(0, -1);
  return s + '…';
}
// The same for a line that may hold {highlight} marks.
function fitRich(str, w) {
  let s = String(str);
  if (textWidth(bare(s)) <= w) return s;
  while (s.length > 1 && textWidth(bare(s) + '…') > w) s = s.slice(0, -1);
  return s + '…';
}

// A price: the coin and the number, in gold, or red where he has not the gold for it. Right-aligned
// to x (align 'right'), from x on ('left'), or centred on it, as ui/trophy.js sets a ware's. Returns
// its width, for what stands beside it.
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
function press(ui, id, x, y, w, h, held) {
  const fired = ui.fired;
  if (ui.item(id, x, y, w, h, { held })) return 'act';
  return ui.fired && !fired ? 'select' : null;
}

// A row's icon in its 16 px place from x: centred there (a flask is 9 x 11) and on the row's
// height. A row lower than the icon (the small layout's 15 px under a 16 px icon) shows it without
// the rows that would stand out of it, so it never prints on the row above and its rim.
function rowIcon(ctx, img, x, y, h) {
  const dx = x + ((16 - img.width) >> 1), cut = Math.max(0, img.height - h);
  if (cut) ctx.drawImage(img, 0, (cut + 1) >> 1, img.width, h, dx, y, img.width, h);
  else ctx.drawImage(img, dx, y + ((h - img.height) >> 1));
}

// A row of BUY, GAMBLE or SERVICES, from Loot's Row: its icon (a bundle's weapon with the wrapping
// drawn over half of it), the mark and the name in the quality's ink, cut to fit; a dim tag; the
// price at the right. Once sold the row reads SOLD (a service: DONE) where its price and tag
// were. o: { selected: it is the chosen row; held: the screen holds its input; armed: its purchase
// was pressed once and asks again, so its tag reads SURE? }.
// Returns null, 'select' or 'act' (press). A row he cannot take is veiled, not refused here: it
// is still chosen and pressed, for its reason is in the pane and on its sheet, and Loot.act is
// what refuses. The veil of the hold is the screen's own, over the whole panel.
export function drawRow(ctx, ui, id, rect, row, o = {}) {
  const [x, y, w, h] = rect;
  const got = press(ui, id, x, y, w, h, !!o.held || !o.selected);
  if (o.selected) {
    ctx.fillStyle = CHOSEN;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = QUALITY[row.q || 0].color;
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
  else if (row.price != null) right -= priceTag(ctx, row.price, right, ty, row.poor, 'right') + 6;
  const tag = o.armed ? 'SURE?' : row.sold ? '' : row.tag;
  if (tag) right -= drawText(ctx, tag, right, ty, { align: 'right', color: o.armed ? AMBER : DIM }) + 6;
  drawText(ctx, fitText(row.pane.title, right - tx), tx, ty, { color: row.pane.color });
  if (row.disabled || row.sold) {
    ctx.fillStyle = VEIL;
    ctx.fillRect(x, y, w, h);
  }
  if (ui.focused(id)) frame(ctx, x, y, w, h, o.armed ? AMBER : focusRim(ui));
  return got;
}

// A lock for a cell's corner, 5 px a side on a dark ground: a weapon that is bound.
const LOCK = ['.###.', '.#.#.', '#####', '##.##', '#####'];
function cornerLock(ctx, x, y) {
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, 7, 7);
  LOCK.forEach((row, r) => {
    ctx.fillStyle = r < 2 ? DIM : '#c0cbdc';
    for (let c = 0; c < 5; c++) if (row[c] === '#') ctx.fillRect(x + c, y + r, 1, 1);
  });
}

// A cell of SELL or of the inventory, from Loot's Cell: a dark well in a rim of the quality's
// colour (a sealed find's rarity), the icon, the level at the bottom right (E once evolved), a lock
// in the top corner when the weapon is bound, a G where his gear grants it (the row's own caption
// says GEAR where it has one: four letters do not fit a cell beside the lock). An empty slot, cell
// or belt place is a dim rim, the belt's round the ghost of a potion, as the HUD draws an empty
// place of it; it is chosen and pressed as any other, and the screen opens no sheet for it.
// o: { selected, held }, as a row's. Returns null, 'select' or 'act' (press).
export function itemCell(ctx, ui, id, rect, cell, o = {}) {
  const [x, y, w, h] = rect;
  const got = press(ui, id, x, y, w, h, !!o.held || !o.selected);
  ctx.fillStyle = cell.empty ? '#3a4466' : cell.color || QUALITY[cell.q || 0].color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = o.selected ? '#45283c' : WELL;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  const icon = iconOf(cell.empty && cell.kind === 'potion' ? 'potion' : cell.icon);
  if (icon) {
    if (cell.empty) ctx.globalAlpha = 0.25;
    ctx.drawImage(icon, x + ((w - icon.width) >> 1), y + ((h - icon.height) >> 1));
    ctx.globalAlpha = 1;
  }
  if (!cell.empty) {
    if (cell.evolved) drawText(ctx, 'E', x + w - 2, y + h - 9, { align: 'right', color: '#f77622' });
    else if (cell.lvl) drawText(ctx, String(cell.lvl), x + w - 2, y + h - 9, { align: 'right' });
    if (cell.bound) cornerLock(ctx, x + w - 7, y + 2);
    if (cell.extra) drawText(ctx, 'G', x + 2, y + 2, { color: '#cdb3ee' });
  }
  if (ui.focused(id)) frame(ctx, x - 1, y - 1, w + 2, h + 2, focusRim(ui));
  return got;
}

// An affix's line with its tier after it, the tier in {marks} for a pane to dim.
const tiered = (l) => (l.tier ? `${l.text}  {${l.tier}}` : l.text);
// One entry of a pane as the rows it takes at a width: { text, color, hi (what {marks} are in) }.
const wrapRows = (text, color, tw, hi = GOLD) => wrapText(text, tw).map((t) => ({ text: t, color, hi }));
// A craft's rows: a Unique's power, then the affix lines.
function craftRows(power, lines, tw) {
  const rows = power ? wrapRows(power.text, power.color, tw) : [];
  for (const l of lines) rows.push(...wrapRows(tiered(l), l.color, tw, DIM));
  return rows;
}

// The pane: the chosen thing, from Loot's Pane, as text in a rect whose ground is the caller's (a
// well, or nothing). In this order: the mark and the name (two lines at most), the sub-line, what
// will happen, the Dawn line of the night's last stall, why it cannot be taken, a Unique's power,
// the affix lines with their tiers dim after them, then IN HAND and the craft now on that weapon,
// to compare. The rect holds a line for every 10 px of its height. Where that is too few the
// compare gives way first, whole, then the sub-line, line by line; all the rest must be seen.
// Returns whether every one of those must-see lines was drawn uncut ("whole, or the sheet": only
// then is gold moved straight from a row; otherwise the row's sheet is opened, where the dialog
// scrolls). The lines stand 10 apart, or 9 in a rect with no height to spare, so that the first
// and the last clear a well's rim.
export function itemPane(ctx, rect, pane) {
  const [x, y, w, h] = rect, tw = w - 8, room = Math.floor(h / LINE);
  if (!pane) return true;
  if (room < 1) return false;
  let whole = true;
  const name = wrapRows(pane.title, pane.color, tw);
  if (name.length > 2) {
    whole = false;
    name[1].text = fitRich(name.slice(1).map((r) => r.text).join(' '), tw);
    name.length = 2;
  }
  const rest = [];
  if (pane.will) rest.push(...wrapRows(pane.will.text, pane.will.color, tw));
  if (pane.late) rest.push(...wrapRows(pane.late, AMBER, tw));
  if (pane.why) rest.push(...wrapRows(pane.why, RED, tw));
  rest.push(...craftRows(pane.power, pane.lines, tw));
  // What the must-see lines leave: the sub-line's first, then the compare's if it fits whole.
  const spare = Math.max(0, room - name.length - rest.length);
  let sub = pane.sub ? wrapRows(pane.sub, DIM, tw) : [];
  if (sub.length > spare) {
    sub = sub.slice(0, spare);
    if (sub.length) sub[sub.length - 1].text = fitRich(sub[sub.length - 1].text + '…', tw);
  }
  let hand = [];
  if (pane.hand) {
    hand = [
      { text: 'IN HAND', color: DIM, hi: GOLD },
      { text: fitRich(pane.hand.title, tw), color: pane.hand.color, hi: GOLD },
      ...craftRows(pane.hand.power, pane.hand.lines, tw),
    ];
    if (hand.length > spare - sub.length) hand = [];
  }
  const rows = [...name, ...sub, ...rest, ...hand];
  if (rows.length > room) {
    whole = false;
    rows.length = room;
    rows[room - 1].text = fitRich(rows[room - 1].text + '…', tw);
  }
  const pitch = h - room * LINE >= 2 ? LINE : LINE - 1;
  const top = y + Math.floor((h - room * pitch) / 2) + 1;
  rows.forEach((r, i) => drawRich(ctx, r.text, x + 4, top + i * pitch, { color: r.color, hi: r.hi }));
  return whole;
}

// The same Pane as the lines of a sheet, in the pane's order: the dialog wraps them and scrolls
// what does not fit, so nothing gives way here. The consequence and the power stand before the
// affixes, so they show without scrolling on the smallest screen.
export function paneLines(pane) {
  const line = (l) => ({ text: l.tier ? `${l.text}  ${l.tier}` : l.text, color: l.color });
  const out = [{ text: pane.title, color: pane.color }];
  if (pane.sub) out.push({ text: pane.sub, color: DIM });
  if (pane.will) out.push({ text: pane.will.text, color: pane.will.color });
  if (pane.late) out.push({ text: pane.late, color: AMBER });
  if (pane.why) out.push({ text: pane.why, color: RED });
  if (pane.power) out.push({ text: pane.power.text, color: pane.power.color });
  out.push(...pane.lines.map(line));
  if (pane.hand) {
    out.push({ text: 'In hand: ' + pane.hand.title, color: pane.hand.color });
    if (pane.hand.power) out.push({ text: pane.hand.power.text, color: pane.hand.power.color });
    out.push(...pane.hand.lines.map(line));
  }
  return out;
}

// The gold the header shows: after a purchase or a sale it runs to the purse over a few frames, a
// sixth of what is left each time it is drawn, and does not jump. Kept by the visit, so it dies
// with it; nothing reads it but the header.
const counted = new WeakMap();
function goldShown(visit, gold) {
  const was = counted.get(visit);
  const now = was === undefined ? gold : was + Math.sign(gold - was) * Math.ceil(Math.abs(gold - was) / 6);
  counted.set(visit, now);
  return now;
}

// The shop's header in the layout's head (lay: ui/loot-layout.js shopLayout): Nanni's face at
// twice its size where the layout has one, his name, the gold with its coin at the right, how full
// the pack and the belt are, and what he says: his word on the last action while the shop keeps it
// (visit.said, which the shop clears), else his greeting (visit.line). With the face there are
// three lines: his words take two when the counts fit beside the gold, one when they must stand
// under them. Without it one line: the small layout's has no room for his words.
export function nanniHead(ctx, lay, visit, g) {
  const [hx, hy, hw, hh] = lay.head, [px, py, pw] = lay.panel, loot = g.loot;
  // One line: centred in the header, but never less than 3 px under its top. The small layout's
  // header starts 2 px under the panel's, and a line 4 px down has its outline on the panel's row
  // 3, where the frame's corner brackets run inward to column 12: it cut a row out of each.
  const lines = hh >= 30, y1 = lines ? hy + 2 : hy + Math.max(3, Math.floor((hh - 8) / 2));
  // A line that starts in the rows of the frame's corner brackets (the small layout's header,
  // 5 px under the panel's top) keeps its ends 8 px inside the frame, as the inventory's title does.
  const snug = y1 - py < 6, right = snug ? Math.min(hx + hw, px + pw - 8) : hx + hw;
  let tx = snug ? Math.max(hx, px + 8) : hx;
  if (lay.face) {
    const [fx, fy, fw, fh] = lay.face, face = iconOf('i_nanni');
    if (face) ctx.drawImage(face, fx, fy, fw, fh);
    tx = fx + fw + 4;
  }
  const said = visit.said || visit.line || '', words = { color: '#ead4aa', hi: GOLD };
  const counts = `PACK ${loot.pack.length}/${LOOT.pack} · BELT ${loot.potions}/${loot.potionCap}`;
  const nw = drawText(ctx, 'NANNI', tx, y1, { color: AMBER });
  const shown = goldShown(visit, g.gold);
  priceTag(ctx, shown, right, y1, false, 'right');
  // The counts stand left of the gold's place, and that place is as wide as the figure's digits
  // at their widest, not as the figure drawn: a 1 is two pixels narrower than any other digit, so
  // the counts would step sideways and back while the gold runs to the purse.
  const gw = 10 + textWidth('0'.repeat(String(Math.max(shown, g.gold)).length));
  const cw = textWidth(counts), cx = right - gw - 8 - cw, beside = cx >= tx + nw + 8;
  if (beside) drawText(ctx, counts, cx, y1, { color: DIM });
  if (lines && beside) {
    const rows = wrapText(said, right - tx);
    if (rows.length > 2) rows[1] = fitRich(rows.slice(1).join(' '), right - tx);
    rows.slice(0, 2).forEach((row, i) => drawRich(ctx, row, tx, hy + 13 + i * 11, words));
  } else if (lines) {
    drawRich(ctx, fitRich(said, right - tx), tx, hy + 13, words);
    drawText(ctx, counts, tx, hy + 24, { color: DIM });
  } else if (beside && lay.mode !== 'small' && cx - tx - nw - 16 >= 60) {
    drawRich(ctx, fitRich(said, cx - tx - nw - 16), tx + nw + 8, y1, words);
  }
}

// A wrapped bundle's reveal. It is paid for and in the pack already, its result rolled when the
// shop opened: this only tells it, on fixed times and with no dice. The bundle shakes twice in a
// grey frame; the frame climbs a quality every `step` seconds, blue, then yellow, then gold, as
// far as the item's goes; then the bundle is the weapon, its name types in its ink `type` letters
// a second, each affix line stamps in `stamp` apart, a Unique's power last, and `rest` after the
// last line it is done. A press after `skip` seconds goes straight to the end; `flash`: how long a
// step's frame and a stamped line stand white (not at all under FLASHES: SOFT).
const REVEAL = { step: 0.45, skip: 0.3, type: 40, stamp: 0.18, rest: 0.25, flash: 0.12 };
const WRAPPED = '#5a6988';

export class Reveal {
  // item: the bundle's result (an Item, never plain); def: its weapon's def; soft: settings.softFlash.
  constructor(item, def, soft) {
    this.item = item;
    this.def = def;
    this.soft = !!soft;
    this.t = 0;
    this.asked = false; // skip was asked for since the last frame
    const q = Math.max(1, Math.min(3, item.q || 1));
    this.q = q;
    this.ink = qualityOf(item).ink;
    this.title = lootTitle(item, def);
    this.sub = lootSub(item, def);
    this.lines = lootLines(item);
    // When the quality is told: a Magic stops at the second step, a Rare and a Unique at the third.
    this.told = REVEAL.step * (q === 1 ? 2 : 3);
    this.typed = this.told + this.title.length / REVEAL.type;
    this.end = this.typed + this.lines.length * REVEAL.stamp + REVEAL.rest;
    // The sounds, each at its time: [at, name, options]. `last` is the one that tells the quality.
    this.cues = [[0, 'wrap', {}], [REVEAL.step, 'tierup', { pitch: 1 }]];
    if (q > 1) this.cues.push([REVEAL.step * 2, 'tierup', { pitch: 1.26 }]);
    this.last = this.cues.length;
    this.cues.push(q === 1 ? [this.told, 'gear', { size: 2 }] : [this.told, q === 2 ? 'treasure' : 'legendary', {}]);
    this.lines.forEach((l, i) => this.cues.push([this.stampAt(i), 'stamp', { pitch: 1 + 0.12 * i }]));
    this.cue = 0; // how many of them have sounded
  }

  stampAt(i) {
    return this.typed + (i + 1) * REVEAL.stamp;
  }

  // Enter, a click or a tap (the screen reads them, before its held rows drop the press): straight
  // to the end, with the sound that tells the quality if it has not sounded. Settled by the next
  // draw, on the clock as that frame leaves it: asked in the reveal's first `skip` seconds it does
  // nothing, and it is not kept.
  skip() {
    this.asked = true;
  }

  // Draws it in rect (the layout's `reveal`: over the pane, or over the rows and the strip of the
  // small layout) and moves it on by dt. 'run' while it plays, 'done' once it has played out or
  // was skipped: the item's sheet is the screen's to open then.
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
    // The frame: grey while wrapped, then a quality's colour a step, white for a moment as it turns.
    const step = Math.min(this.q, Math.floor(t / REVEAL.step));
    const turned = !soft && step > 0 && t - step * REVEAL.step < REVEAL.flash;
    frame(ctx, x, y, w, h, turned ? WHITE : step ? QUALITY[step].color : WRAPPED, turned ? 3 : 2);
    // The bundle at twice its size, shaking twice before the first step; the weapon once it is told.
    const told = t >= this.told, ix = x + 6, iy = y + 5;
    const shake = t < REVEAL.step && t % 0.24 < 0.16 ? Math.round(2 * Math.sin(t * 40)) : 0;
    const icon = iconOf(told ? this.def.icon : 'i_bundle');
    if (icon) ctx.drawImage(icon, ix + shake, iy, icon.width * 2, icon.height * 2);
    // Beside it: what is known of it, then the name as it types, and its sub-line once it has.
    const nx = ix + 38, nw = x + w - 6 - nx;
    if (!told) drawText(ctx, fitText('Unknown ' + this.def.name, nw), nx, iy + 11, { color: DIM });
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
      const rows = wrapText(tiered(l), w - 12), at = this.stampAt(i);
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

// An item's sheet: the one dialog for every act on an item, in the shop and in the inventory, at
// every size. A MenuDialog (it wraps and scrolls long text) made anew from Loot.sheet on every
// draw, so a price he can no longer pay greys at once: the plate reads the kind's word, the lines
// are the item's pane, the buttons its actions and then the dialog's own BACK.
// - It opens with the focus on BACK under a lock, so no action is under a stale focus or a mashed
//   key. MenuDialog reads `back` without asking that lock: a 'close' it gives while the lock runs
//   is dropped here.
// - An action marked `confirm` reads SURE? after its first press and acts on the second, a
//   moment's lock between; it is disarmed as soon as the focus leaves it.
// - An action with `choices` (SWAP FOR...) opens a second dialog, a button for each weapon in hand
//   that may go to the pack; its BACK returns to the sheet.
// - Opened `sure` (the sheet of a bundle's prize, straight after its reveal), every act asks
//   twice, marked or not (SWAP FOR... still only opens its list: each weapon picked there is the
//   act). The focus on BACK guards a key and a pad's A, not a pointer: a click or a tap goes to
//   the button under it, and the sheet's EQUIP and SELL stand where GAMBLE was pressed a moment
//   ago. So there a press left in place only arms a button, and never sells, drops or equips
//   what was just won.
// The screen under it draws the sheet instead of itself (MenuDialog runs the frame's ui.begin and
// ui.end), drops it on 'close' or once an action is done, and puts the focus back where it was.
export class ItemSheet {
  // ref: a Row's or a Cell's. o: { shop: asked from the shop (SELL n), not the inventory (DROP);
  // lock: seconds, 0.35 unless given (LOOT.hold after a reveal); sure: every act asks twice (after
  // a reveal) }.
  constructor(ui, loot, ref, o = {}) {
    this.loot = loot;
    this.ref = ref;
    this.shop = !!o.shop;
    this.sure = !!o.sure;
    this.dialog = new MenuDialog('', [], [], { tight: true });
    this.swap = null; // the SWAP dialog while it is up
    this.armed = null; // the action that reads SURE? after its first press
    ui.focus('detail_close');
    ui.lock(o.lock ?? 0.35);
  }

  // null while it is up; 'close' on BACK; or what an action came to, { did (the action's id), ok,
  // said, why, item } from Loot.act (item: a bundle's result, for its reveal).
  draw(ctx, ui, W, H, dt) {
    const sheet = this.loot.sheet(this.ref, { shop: this.shop });
    // The kit's lock as this frame will have it (UI.begin takes dt off it).
    const locked = ui.lockT - dt > 0;
    const swap = this.swap ? sheet.actions.find((a) => a.choices?.length) : null;
    if (!swap) this.swap = null; // nothing in hand to swap for any more: the sheet itself
    const dialog = swap ? this.swap : this.dialog;
    // The buttons: the sheet's actions, or under SWAP FOR... one for each weapon that may go.
    const entries = !swap ? sheet.actions
      : swap.choices.map((c, i) => ({ id: 'pick' + i, label: c.label, confirm: swap.confirm, disabled: false }));
    dialog.title = swap ? 'Swap for' : sheet.title;
    dialog.lines = swap
      ? [{ text: sheet.pane.title, color: sheet.pane.color }, 'The weapon you choose goes to your pack.']
      : paneLines(sheet.pane);
    dialog.actions = entries.map((a) => {
      const sure = this.armed === a.id;
      return { id: a.id, label: sure ? 'SURE? ' + a.label : a.label, disabled: a.disabled, color: sure ? AMBER : undefined };
    });
    const hit = dialog.draw(ctx, ui, W, H, dt);
    if (this.armed && ui.focusId !== 'detail_' + this.armed) this.armed = null;
    if (!hit) return null;
    if (hit === 'close') {
      if (locked) return null;
      if (!swap) return 'close';
      this.swap = null;
      this.armed = null;
      ui.focus('detail_' + swap.id);
      ui.lock(0.2);
      return null;
    }
    const i = entries.findIndex((a) => a.id === hit), a = entries[i];
    // SWAP FOR... is no act: it only opens the list of weapons, and every pick in that list is one.
    const opens = !swap && a.choices?.length > 0;
    if ((a.confirm || (this.sure && !opens)) && this.armed !== a.id) {
      this.armed = a.id;
      ui.lock(0.35);
      return null;
    }
    this.armed = null;
    if (opens) {
      this.swap = new MenuDialog('Swap for', [], [], { tight: true });
      ui.focus('detail_close');
      ui.lock(0.35);
      return null;
    }
    const r = swap ? this.loot.act(this.ref, swap.id, swap.choices[i].arg) : this.loot.act(this.ref, a.id);
    return { did: swap ? swap.id : a.id, ok: r.ok, said: r.said, why: r.why, item: r.item };
  }
}
