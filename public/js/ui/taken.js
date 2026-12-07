// A level-up card taken goes into the build where it is seen: its icon lifts off the card, flies to
// its cell on the HUD's WEAPONS or POWERS plate and lands there with a note, the cell lit for a
// moment as a chest's screen lights one (SLOT_LIT, ui/chest.js ChestOverlay.litCell). All of it
// drawn by the game screen over the next cards of a chain or the run resumed, never under another
// screen; no dice, no wait added, nothing written to the run.
import { SPR } from '../engine/sprites.js';
import { sfx } from '../engine/audio.js';
import { clamp } from '../engine/util.js';
import { SLOT_LIT } from '../game/hud.js';
import { loadoutItems, slotAt } from '../game/loadout.js';
import { MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { FILLERS } from '../data/passives.js';

// Seconds: the icon's flight to its cell, and the white edge of the card it leaves (none under
// FLASHES: SOFT). The cell's light after it lasts SLOT_LIT.
export const TAKEN = { fly: 0.22, ghost: 0.1 };
// The icon and the two fading copies behind it: [how far behind (of the flight), alpha].
const TRAIL = [[0.16, 0.15], [0.08, 0.35], [0, 1]];

// The cell a card taken has gone to, read after it is given (Game.applyChoice): { row: 'w' (a
// weapon's, an Overcharge's) or 'r' (a relic's, a Blessing's), i }, or null for one with no cell
// (a Purse of Gold, a Roast Chicken: their coin and heal tell them).
export function takenCell(g, c) {
  const p = g.player;
  if (c.type === 'weapon' || c.type === 'over') {
    let i = p.weapons.findIndex((w) => w.id === c.id);
    if (i < 0 && c.type === 'over') i = p.weapons.indexOf(g.overTarget());
    return i >= 0 ? { row: 'w', i } : null;
  }
  if (c.type === 'passive') {
    // The relics come first on the POWERS plate, in the order he took them (loadoutItems).
    const i = [...p.passives.keys()].indexOf(c.id);
    return i >= 0 ? { row: 'r', i } : null;
  }
  const f = FILLERS[c.type];
  if (!f?.count) return null;
  const i = loadoutItems(g, null).powers.findIndex((x) => x.blessing && x.name === f.name);
  return i >= 0 ? { row: 'r', i } : null;
}

// The flight of a card just taken, for the game screen to draw (drawTaken), or null for a card with
// no cell. rect: the card as drawn (ui/levelup.js LevelUpOverlay.rects: ix, iy its icon's
// middle); info its choiceInfo (ui/card-info.js); gold: its back was gold. Its note on landing, the
// chest's own reveal: higher for a NEW one, highest for one that completes an evolution or brings a
// weapon to its top.
export function takenFlyer(g, c, rect, info, gold) {
  const cell = rect ? takenCell(g, c) : null;
  if (!cell) return null;
  const pitch = gold || (c.type === 'weapon' && c.level >= MAX_WEAPON_LEVEL) ? 1.5 : c.isNew ? 1.26 : 1;
  return { g, cell, rect, icon: info.icon, x: rect.ix ?? rect.x + rect.w / 2, y: rect.iy ?? rect.y + 24, t: 0, landed: false, pitch };
}

// One frame of a flight (k, from takenFlyer): true while it lasts. light: ChestOverlay's litCell,
// called on k (it keeps its own small canvas there). The plates are laid out anew each frame, as a
// new weapon or relic widens them; a cell past a short screen's '+N' lands on that one.
export function drawTaken(ctx, W, H, dt, k, light) {
  k.t += dt;
  const g = k.g, belt = g.hud.loadout(W, H);
  const group = belt.groups.find((gr) => gr.name === (k.cell.row === 'w' ? 'WEAPONS' : 'POWERS'));
  if (!group || !group.slots.length) return false;
  const i = Math.min(k.cell.i, group.slots.length - 1), [x, y] = slotAt(group, i);
  const u = clamp(k.t / TAKEN.fly, 0, 1);
  if (u < 1) {
    // The card it lifts off, its white edge for a moment: only its edge, as a wash over the whole
    // card would lay a grey slab over the hero once play resumes under it.
    if (k.t < TAKEN.ghost && g.settings.softFlash !== true) {
      const r = k.rect;
      ctx.globalAlpha = 0.6 * (1 - k.t / TAKEN.ghost);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(r.x, r.y, r.w, 1);
      ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1);
      ctx.fillRect(r.x, r.y + 1, 1, r.h - 2);
      ctx.fillRect(r.x + r.w - 1, r.y + 1, 1, r.h - 2);
    }
    // Lingering at the card, then whipped to its cell (ease in), at twice its size for the first
    // half and its own after (whole scales only), two fading copies behind it.
    const img = SPR[k.icon].frames[0].c, tx = x + 9, ty = y + 9;
    for (const [lag, a] of TRAIL) {
      const v = u - lag;
      if (v < 0) continue;
      const e = v * v, s = v < 0.5 ? 2 : 1, w = img.width * s, h = img.height * s;
      ctx.globalAlpha = a;
      ctx.drawImage(img, Math.round(k.x + (tx - k.x) * e - w / 2), Math.round(k.y + (ty - k.y) * e - h / 2), w, h);
    }
    ctx.globalAlpha = 1;
    return true;
  }
  if (!k.landed) {
    k.landed = true;
    sfx('reveal', { pitch: k.pitch });
  }
  const v = (k.t - TAKEN.fly) / SLOT_LIT;
  if (v >= 1) return false;
  light.call(k, ctx, belt, { row: k.cell.row, i, k: 1 - v }, g.clock);
  return true;
}
