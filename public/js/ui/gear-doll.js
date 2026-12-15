// The hero's eight gear slots as a row of boxes in the camp's header: each framed in its item's
// colour, an empty one a faint outline of what fits there, an unidentified one marked '?', a
// Legendary's frame walked by a glint. Choosing a box inspects what it holds; an empty one opens the
// inventory, on a stored item that fits it if there is one. Drawn only: nothing here rolls a die or
// writes the profile. The Equipment dialog (ui/hero-selection.js) tells its slots by slotLines too.

import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { SLOTS, SLOT_NAMES, RARITIES, LEGENDARY, WEAR_WHY, itemName, itemLines, itemIcon, slotIcon, itemIdentified, canEquipItem, wearRefusal } from '../shared/items.js';
import { panel, drawText, textWidth, fitText, newDot } from './ui.js';

const DOLL_BOX = 18, DOLL_GAP = 2;
export const DOLL_W = SLOTS.length * (DOLL_BOX + DOLL_GAP) - DOLL_GAP;
// Use the full header on tall touch screens. An icon stays at its native
// size, with a larger area around it for the tap.
const dollSize = L => L.portrait ? Math.min(28, Math.floor((L.header.w - 16 + DOLL_GAP) / SLOTS.length) - DOLL_GAP) : DOLL_BOX;
export const gearDollFoot = L => dollSize(L) + 2;
const RUN = 3, SPEED = 24;
export const gearDollFits = L => L.header.h >= 66 && L.header.w >= DOLL_W + 16;

// The stash's items the hero could put on in a slot now, by their index in the stash.
export const storedFits = (profile, slot, hero) =>
  profile.stash.flatMap((s, i) => (s.slot === slot && !wearRefusal(profile.gear[hero], s, hero) ? [i] : []));

// What a slot tells, as { text, color } lines: the worn item's name and lines, and that it does
// nothing for this hero if it is a weapon of the other fighting style; or that the slot is empty,
// and how many stored items fit it.
export function slotLines(profile, slot, hero) {
  const it = profile.gear[hero]?.[slot];
  if (it) {
    return [{ text: itemName(it), color: RARITIES[it.rarity].color }, ...itemLines(it).map(text => ({ text, color: '#c0cbdc' })),
      ...(canEquipItem(it, hero) ? [] : [{ text: WEAR_WHY.fit, color: '#f6757a' }])];
  }
  const n = storedFits(profile, slot, hero).length;
  return [{ text: `${SLOT_NAMES[slot]} · empty`, color: '#8b9bb4' },
    n ? { text: `${n} stored ${n === 1 ? 'item fits' : 'items fit'} here`, color: '#fee761' } : { text: 'Crypt lords drop gear', color: '#8b9bb4' }];
}

function frame(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, s, 1);
  ctx.fillRect(x, y + s - 1, s, 1);
  ctx.fillRect(x, y + 1, 1, s - 2);
  ctx.fillRect(x + s - 1, y + 1, 1, s - 2);
}

// The point p pixels clockwise round a box's rim from its top-left corner.
function rimAt(x, y, p, size) {
  const e = size - 1, side = Math.floor(p / e), k = p % e;
  return side === 0 ? [x + k, y] : side === 1 ? [x + e, y + k] : side === 2 ? [x + e - k, y + e] : [x, y + e - k];
}

// screen: the HeroScreen (its app, its t, its dialogs). locked: the next recruit, whose row is a faint
// empty promise and takes no focus.
export function drawGearDoll(ctx, ui, screen, L, hero, locked) {
  const profile = screen.app.store.profile, gear = (!locked && profile.gear[hero]) || {};
  const size = dollSize(L), rim = 4 * (size - 1);
  const x0 = L.header.x + 8, y = L.header.y + L.header.h - size - 4;
  let tip = null, tipX = 0;
  if (locked) ctx.globalAlpha = 0.5;
  for (let i = 0; i < SLOTS.length; i++) {
    const slot = SLOTS[i], it = gear[slot], x = x0 + i * (size + DOLL_GAP), id = 'gear_' + slot;
    if (!locked && ui.item(id, x, y, size, size)) open(screen, ui, hero, slot, it);
    // In focus: lit inside as well as rimmed, so it never reads as a Legendary's gold frame.
    const on = !locked && ui.focused(id);
    ctx.fillStyle = on ? '#3a3448' : '#171421';
    ctx.fillRect(x, y, size, size);
    frame(ctx, x, y, size, it ? RARITIES[it.rarity].color : '#3a3448');
    const img = SPR[it ? itemIcon(it) : slotIcon(slot, hero)]?.frames[0].c;
    if (img) {
      const a = ctx.globalAlpha;
      if (!it) ctx.globalAlpha = a * 0.25;
      ctx.drawImage(img, x + Math.floor((size - img.width) / 2), y + Math.floor((size - img.height) / 2));
      ctx.globalAlpha = a;
    }
    if (it && !itemIdentified(it)) drawText(ctx, '?', x + size - 7, y + 2, { color: '#63b8ff' });
    // An empty slot the inventory holds something for: a gold pip in its corner.
    else if (!it && !locked && storedFits(profile, slot, hero).length) newDot(ctx, x + size - 6, y + 1, '#fee761');
    if (it?.rarity === LEGENDARY) {
      ctx.fillStyle = '#ffffff';
      const head = Math.floor(screen.t * SPEED) % rim;
      for (let k = 0; k < RUN; k++) {
        const [gx, gy] = rimAt(x, y, (head + k) % rim, size);
        ctx.fillRect(gx, gy, 1, 1);
      }
    }
    if (on) {
      frame(ctx, x - 1, y - 1, size + 2, Math.sin(ui.t * 6) > 0 ? '#fee761' : '#fff6c2');
      // Its tooltip while the keys or the pad hold it there, or the mouse is over it.
      const m = input.mouse, over = m.x >= x && m.x < x + size && m.y >= y && m.y < y + size;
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
  if (it) screen.inspectOwned(hero, 'gear', { item: it, slot });
  else {
    const at = storedFits(screen.app.store.profile, slot, hero)[0];
    if (at !== undefined) screen.gearAt = at;
    screen.inventory(hero);
  }
  const inner = screen.dialogAction;
  screen.dialogAction = a => a === 'close' ? ui.focus('gear_' + slot) : inner?.(a);
}

function tooltip(ctx, L, profile, hero, slot, it, boxX) {
  const info = L.info, most = info.w - 30;
  const lines = slotLines(profile, slot, hero).map(l => ({ ...l, text: fitText(l.text, most - 16) }));
  const widest = Math.max(...lines.map(l => textWidth(l.text)));
  // Under the row, from the box held, kept clear of the info panel's scroll arrows on the right;
  // framed in the item's colour.
  const w = Math.min(most, widest + 16), h = Math.max(26, lines.length * 9 + 12);
  const x = Math.max(info.x + 4, Math.min(boxX - 4, info.x + info.w - 22 - w)), y = info.y + 4;
  panel(ctx, x, y, w, h, { rivets: false, fill: '#15131f', trim: [it ? RARITIES[it.rarity].color : '#5a6988', '#262b44'] });
  lines.forEach(({ text, color }, i) => drawText(ctx, text, x + 8, y + 6 + i * 9, { color }));
}
