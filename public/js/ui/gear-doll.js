// The hero's eight gear slots as a row of boxes in the camp's header (the review of 22 November 2026,
// DF-3): each framed in its item's colour, an empty one a faint outline of what fits there, an
// unidentified one marked '?', a Legendary's frame walked by a glint. Choosing a box inspects what it
// holds; an empty one opens the inventory, on a stored item that fits it if there is one. Drawn
// only: nothing here rolls a die or writes the profile.

import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { SLOTS, SLOT_NAMES, RARITIES, LEGENDARY, itemName, itemLines, itemIcon, itemIdentified, canEquipItem } from '../shared/items.js';
import { panel, drawText, textWidth, newDot } from './ui.js';

export const DOLL_BOX = 18, DOLL_GAP = 2, DOLL_W = SLOTS.length * (DOLL_BOX + DOLL_GAP) - DOLL_GAP;
// What the row takes off the bottom of the header (HeroScreen.identity lifts the name by it).
export const DOLL_FOOT = 20;
// A Legendary's glint: RUN pixels walking the box's 68-pixel rim at SPEED pixels a second.
const RUN = 3, RIM = 4 * (DOLL_BOX - 1), SPEED = 24;

// The row shows where the header has room for it beside the hero (wide and landscape screens); a
// small or upright one keeps the GEAR button only.
export const gearDollFits = L => !L.stacked && L.header.h >= 66 && L.header.w >= DOLL_W + 16;

// Where the row's first box sits: under the hero's name and title, in line with them.
export const gearDollOrigin = header => ({ x: header.x + 8, y: header.y + header.h - DOLL_BOX - 4 });

function frame(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, s, 1);
  ctx.fillRect(x, y + s - 1, s, 1);
  ctx.fillRect(x, y + 1, 1, s - 2);
  ctx.fillRect(x + s - 1, y + 1, 1, s - 2);
}

// The point p pixels clockwise round a box's rim from its top-left corner.
function rimAt(x, y, p) {
  const e = DOLL_BOX - 1, side = Math.floor(p / e), k = p % e;
  return side === 0 ? [x + k, y] : side === 1 ? [x + e, y + k] : side === 2 ? [x + e - k, y + e] : [x, y + e - k];
}

// Index of the first stored item that fits a slot on this hero, or -1.
const storedFor = (profile, slot, hero) => profile.stash.findIndex(s => s.slot === slot && canEquipItem(s, hero));

// screen: the HeroScreen (its app, its t, its dialogs). locked: the next recruit, whose row is a faint
// empty promise and takes no focus.
export function drawGearDoll(ctx, ui, screen, L, hero, locked) {
  const profile = screen.app.store.profile, gear = (!locked && profile.gear[hero]) || {};
  const { x: x0, y } = gearDollOrigin(L.header);
  let tip = null, tipX = 0;
  if (locked) ctx.globalAlpha = 0.5;
  for (let i = 0; i < SLOTS.length; i++) {
    const slot = SLOTS[i], it = gear[slot], x = x0 + i * (DOLL_BOX + DOLL_GAP), id = 'gear_' + slot;
    if (!locked && ui.item(id, x, y, DOLL_BOX, DOLL_BOX)) open(screen, ui, hero, slot, it);
    // In focus: lit inside as well as rimmed, so it never reads as a Legendary's gold frame.
    const on = !locked && ui.focused(id);
    ctx.fillStyle = on ? '#3a3448' : '#171421';
    ctx.fillRect(x, y, DOLL_BOX, DOLL_BOX);
    frame(ctx, x, y, DOLL_BOX, it ? RARITIES[it.rarity].color : '#3a3448');
    const img = SPR[it ? itemIcon(it) : 'g_' + slot]?.frames[0].c;
    if (img) {
      const a = ctx.globalAlpha;
      if (!it) ctx.globalAlpha = a * 0.25;
      ctx.drawImage(img, x + Math.floor((DOLL_BOX - img.width) / 2), y + Math.floor((DOLL_BOX - img.height) / 2));
      ctx.globalAlpha = a;
    }
    if (it && !itemIdentified(it)) drawText(ctx, '?', x + DOLL_BOX - 7, y + 2, { color: '#63b8ff' });
    // An empty slot the inventory holds something for: a gold pip in its corner.
    else if (!it && !locked && storedFor(profile, slot, hero) >= 0) newDot(ctx, x + DOLL_BOX - 6, y + 1, '#fee761');
    if (it?.rarity === LEGENDARY) {
      ctx.fillStyle = '#ffffff';
      const head = Math.floor(screen.t * SPEED) % RIM;
      for (let k = 0; k < RUN; k++) {
        const [gx, gy] = rimAt(x, y, (head + k) % RIM);
        ctx.fillRect(gx, gy, 1, 1);
      }
    }
    if (on) {
      frame(ctx, x - 1, y - 1, DOLL_BOX + 2, Math.sin(ui.t * 6) > 0 ? '#fee761' : '#fff6c2');
      // Its tooltip while the keys or the pad hold it there, or the mouse is over it.
      const m = input.mouse, over = m.x >= x && m.x < x + DOLL_BOX && m.y >= y && m.y < y + DOLL_BOX;
      if (ui.focusSource !== 'pointer' || over) {
        tip = { slot, it };
        tipX = x;
      }
    }
  }
  ctx.globalAlpha = 1;
  if (tip) tooltip(ctx, L, profile, hero, tip.slot, tip.it, tipX);
}

// The box chosen: its item's inspection, or the inventory for an empty one. BACK from there comes
// straight back to the box, not through the Equipment dialog.
function open(screen, ui, hero, slot, it) {
  if (it) screen.inspectOwned(hero, 'gear', { item: it, slot }, 0);
  else {
    const at = storedFor(screen.app.store.profile, slot, hero);
    if (at >= 0) screen.gearAt = at;
    screen.inventory(hero);
  }
  const inner = screen.dialogAction;
  screen.dialogAction = a => a === 'close' ? ui.focus('gear_' + slot) : inner?.(a);
}

function tooltip(ctx, L, profile, hero, slot, it, boxX) {
  const lines = [];
  if (it) {
    lines.push([itemName(it), RARITIES[it.rarity].color]);
    for (const line of itemLines(it)) lines.push([line, '#c0cbdc']);
    if (!canEquipItem(it, hero)) lines.push(['Inactive on this hero', '#f6757a']);
  } else {
    lines.push([`${SLOT_NAMES[slot]} · empty`, '#8b9bb4']);
    const n = profile.stash.filter(s => s.slot === slot && canEquipItem(s, hero)).length;
    lines.push(n ? [`${n} stored ${n === 1 ? 'item fits' : 'items fit'} here`, '#fee761'] : ['Crypt lords drop gear', '#8b9bb4']);
  }
  const info = L.info, most = info.w - 30;
  const fit = s => {
    if (textWidth(s) <= most - 16) return s;
    while (s.length && textWidth(s + '…') > most - 16) s = s.slice(0, -1);
    return s + '…';
  };
  let widest = 0;
  for (const l of lines) {
    l[0] = fit(l[0]);
    widest = Math.max(widest, textWidth(l[0]));
  }
  // Under the row, from the box held, kept clear of the info panel's scroll arrows on the right;
  // framed in the item's colour.
  const w = Math.min(most, widest + 16), h = Math.max(26, lines.length * 9 + 12);
  const x = Math.max(info.x + 4, Math.min(boxX - 4, info.x + info.w - 22 - w)), y = info.y + 4;
  panel(ctx, x, y, w, h, { rivets: false, fill: '#15131f', trim: [it ? RARITIES[it.rarity].color : '#5a6988', '#262b44'] });
  lines.forEach(([text, color], i) => drawText(ctx, text, x + 8, y + 6 + i * 9, { color }));
}
