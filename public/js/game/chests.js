// Chests by tier (the reward ladder: a champion's < a crypt lord's < a boss's). One sprite, recoloured
// in code: a champion's or a thief's (`elite`) wood and bronze, a lord's iron and silver, a boss's
// gold and half again as big (in the world, drawn at that size: worldChest). Each tier has its own glow and light on the ground and its own room
// light, rays and number of shakes on the chest screen. What a chest holds is drawn as before
// (Game.rollChest); this only says how it is shown.

import { SPR, buildSprite } from '../engine/sprites.js';
import { hexPack } from '../engine/pixels.js';
import { PAL } from '../art/palette.js';
import { WEAPONS, MAX_WEAPON_LEVEL, statsAt } from '../data/weapons.js';
import { FILLER_IDS, PASSIVES } from '../data/passives.js';
import { fusionLines } from '../data/fusions.js';

// The chest sprite's own colours (art/items.js) and what each tier paints them.
const OWN = { dark: PAL.b, wood: PAL.B, band: PAL.y, shine: PAL.Y, lock: PAL.o };
export const CHEST_TIERS = {
  elite: {
    look: { dark: '#733e39', wood: '#b86f50', band: '#be4a2f', shine: '#e4a672', lock: '#d77643' },
    scale: 1, glow: '#d77643', light: 'warm', ray: '#feae34', rays: 12, rayW: 8, room: '255,190,110', shakes: 1, gaps: [0.2, 0.35], hold: 2.5,
  },
  lord: {
    look: { dark: '#262b44', wood: '#3a4466', band: '#8b9bb4', shine: '#ffffff', lock: '#c0cbdc' },
    scale: 1, glow: '#c0cbdc', light: 'cold', ray: '#c0f8ff', rays: 14, rayW: 10, room: '170,200,255', shakes: 2, gaps: [0.25, 0.5], hold: 3.5,
  },
  boss: {
    look: { dark: '#be4a2f', wood: '#feae34', band: '#fee761', shine: '#ffffff', lock: '#e43b44' },
    scale: 1.5, glow: '#fee761', light: 'gold', ray: '#fee761', rays: 18, rayW: 14, room: '255,225,120', shakes: 3, gaps: [0.25, 0.5], hold: 3.5,
  },
};
export const tierOf = (kind) => CHEST_TIERS[kind] || CHEST_TIERS.elite;

// A tier's chest frame (0 shut, 1 open), recoloured once and kept.
export function chestFrame(kind, open = false) {
  return recoloured(SPR.chest.frames[open ? 1 : 0], kind);
}
const recoloured = (fr, kind) => {
  const tier = tierOf(kind);
  return fr.variant('tier-' + kind, (b) => {
    const map = new Map(Object.entries(OWN).map(([k, c]) => [hexPack(c), hexPack(tier.look[k])]));
    return { w: b.w, h: b.h, d: b.d.map((c) => map.get(c) ?? c) };
  });
};

// The shut chest as it lies in the world, drawn a px to an art px as the world is. A boss's, half
// again as big (its tier's scale, 1.5), is the same chest drawn at that size (art/items.js chest,
// 14x10, here 21x15): blown up by 1.5 as it was drawn, its px came out 1 and 2 art px wide side by
// side, chunkier than the champion's and the lord's beside it (the graphics review of 22 November
// 2026). The chest's screen (ui/gamescreen.js) still draws chestFrame at its tier's scale.
const BIG_CHEST = {
  frames: [
    [
      '...bbbbbbbbbbbbbbb...',
      '.bbBBBBBBBBBBBBBBBbb.',
      'bBBBBBBBBBBBBBBBBBBBb',
      'byyyyyyyyyyyyyyyyyyyb',
      'bBBBBBBBBBBBBBBBBBBBb',
      'bBBBBBBBBBBBBBBBBBBBb',
      'bBBBBBBBByyyBBBBBBBBb',
      'yyyyyyyyyYYYyyyyyyyyy',
      'bBBBBBBBByoyBBBBBBBBb',
      'bBBBBBBBByyyBBBBBBBBb',
      'bBBBBBBBBBBBBBBBBBBBb',
      'bBBBBBBBBBBBBBBBBBBBb',
      'byyBBBBBBBBBBBBBBByyb',
      'byyBBBBBBBBBBBBBBByyb',
      'bbbbbbbbbbbbbbbbbbbbb',
    ],
  ],
};
let bigChest = null;
export function worldChest(kind) {
  if (tierOf(kind).scale === 1) return chestFrame(kind);
  bigChest ??= buildSprite('chest_big', BIG_CHEST);
  return recoloured(bigChest.frames[0], kind);
}

// The chest opening on its screen (the review of 22 November 2026, AN-3): ajar with a line of
// light, the lid half up over gold, the lid thrown back over a heap of it, 0.04 s a frame (ui/
// gamescreen.js ChestOverlay). Three rows taller than the shut chest, its body (rows 8-12) the shut
// chest's rows 5-9, so it never jumps. Wood, bands and lock in the tier's keys (b B y Y o), the
// inside and the gold in keys no tier recolours (m, F, f, w): gold on every tier, where the old
// open frame's strip came out tan on a champion's chest and white on a lord's and a boss's.
const OPEN_BODY = ['yyyyyyYYyyyyyy', 'bBBBBByoBBBBBb', 'bBBBBBBBBBBBBb', 'byBBBBBBBBBByb', 'bbbbbbbbbbbbbb'];
export const OPEN_CHEST = {
  emissive: '',
  frames: [
    ['..............', '..............', '..bbbbbbbbbb..', '.bBBBBBBBBBBb.', 'byyyyyyyyyyyyb', 'bBBBBBBBBBBBBb', 'bBBBBByyBBBBBb', 'wfwffwffwffwfw', ...OPEN_BODY],
    ['..............', '..bbbbbbbbbb..', '.bBBBBBBBBBBb.', 'byyyyyyyyyyyyb', 'bBBBBByyBBBBBb', 'bmmmmmmmmmmmmb', 'bmfFfFFfFfFfmb', 'bFfFFfFFfFfFFb', ...OPEN_BODY],
    ['.bbbbbbbbbbbb.', 'bymmmmmmmmmmyb', 'bmmmmmmmmmmmmb', 'bmmmmfFfmmmmmb', 'bmmfFfFwFfFmmb', 'bmFfFwFfFFfFmb', 'bFfFFfFfFwFfFb', 'bfFfFFfFFfFFfb', ...OPEN_BODY],
  ],
};
let openChest = null;
export function chestOpenFrame(kind, i) {
  openChest ??= buildSprite('chest_open', OPEN_CHEST);
  return recoloured(openChest.frames[i < 0 ? 0 : i > 2 ? 2 : i], kind);
}

// The tease, always true: as many beams leak from the crack as the chest holds things, one of them
// orange when it holds an evolution. And how rich the roll was (Game.rollChest draws one, three or
// five, an evolution taking two of them): 0 one draw, 1 three (3 things, or 2 with an evolution), 2
// five (5, or 4 with an evolution), for the screen to open a rich one louder (CB-2: a chime, or a
// sting, more coins and HOARD!; the same timing). Read off the real items, so always true too.
// fused: the evolution is a fusion (Game.fuse), its one orange beam white-hot at the core (a beam
// still for each thing inside).
export function chestTease(items) {
  return { beams: items.length, orange: items.some((it) => it.type === 'evolve'), fused: items.some((it) => it.type === 'evolve' && it.fusion), rich: items.length >= 4 ? 2 : items.length >= 2 ? 1 : 0 };
}

// The order things are shown in, least first: a filler, a relic a rank up, a weapon a level up, a
// NEW relic, a NEW weapon, an evolution (last). What is drawn, and in what order, doesn't change. A
// later draw of a weapon or relic first drawn NEW in the same chest comes right after it.
const RANK = (it) =>
  it.type === 'evolve' ? 5 : it.type === 'weapon' ? (it.isNew ? 4 : 2) : it.type === 'passive' ? (it.isNew ? 3 : 1) : 0;
export function revealOrder(items) {
  const keyed = items.map((it, i) => {
    const first = items.findIndex((o) => o.isNew && o.type === it.type && o.id === it.id);
    const rank = first >= 0 && first < i ? RANK(items[first]) + 0.5 : RANK(it);
    return { it, rank, i };
  });
  return keyed.sort((a, b) => a.rank - b.rank || a.i - b.i).map((k) => k.it);
}

// The places a chest's things take on its screen, in the order shown (revealOrder): things alike
// share one, whose count climbs as each is shown: fillers of one kind (a maxed build's Blessings,
// heals or purses, 28 October 2026), and the draws of one weapon or one relic (the review of 22
// November 2026, CB-1: "Moonglaive LV 5, LV 6, LV 7, LV 8" took four places alike, the row pushed
// down to the small size). An evolution has its own. Each place: the indices in `items` of its
// things. What is drawn, and when each is shown, doesn't change.
export function chestSlots(items) {
  const slots = [], byKey = new Map();
  items.forEach((it, i) => {
    const key = FILLER_IDS.includes(it.type) ? it.type : it.type === 'weapon' || it.type === 'passive' ? `${it.type}:${it.id}` : null;
    const s = key ? byKey.get(key) : null;
    if (s) s.push(i);
    else {
      const ns = [i];
      slots.push(ns);
      if (key) byKey.set(key, ns);
    }
  });
  return slots;
}

// Whether a weapon or relic the chest gave is at its top (MAX! on the chest's screen): a weapon at
// MAX_WEAPON_LEVEL, a relic of more than one rank at its last. A relic of one rank (the Phoenix
// Heart) is never MAX.
export const chestTop = (it) =>
  it.type === 'weapon' ? it.level >= MAX_WEAPON_LEVEL : it.type === 'passive' ? (PASSIVES[it.id].max || 1) > 1 && it.level >= PASSIVES[it.id].max : false;

// Where a weapon's or relic's place stands with its first n draws shown (ix: its indices in
// items): its level before them (0 for a NEW one), after them, its top, and whether that is
// reached. Null for a filler, an evolution or nothing shown yet.
export function slotLevels(items, ix, n) {
  const first = items[ix[0]];
  if (!n || (first.type !== 'weapon' && first.type !== 'passive')) return null;
  const last = items[ix[n - 1]];
  return {
    isNew: !!first.isNew,
    from: first.isNew ? 0 : first.level - 1,
    to: last.level,
    max: first.type === 'weapon' ? MAX_WEAPON_LEVEL : PASSIVES[first.id].max || 1,
    top: chestTop(last),
  };
}

// How a chest's screen runs, in seconds (real time): shake sets, the lid, the things one by one
// with the gaps growing from the tier's first to its last (gaps), then its gold counted. Within the
// tier's hold (the reward ladder's: a champion's 2.5 s, a lord's or a boss's 3.5 s), before an
// evolution's ceremony.
export const CHEST_TIME = { set: 0.26, setGap: 0.05, lid: 0.2, toGold: 0.3, gold: 0.45 };
export function chestTimeline(kind, n) {
  const T = CHEST_TIME, tier = tierOf(kind), [first, last] = tier.gaps, open = tier.shakes * (T.set + T.setGap);
  const at = [];
  let t = open + T.lid;
  for (let i = 0; i < n; i++) {
    at.push(t);
    if (i < n - 1) t += n > 2 ? first + ((last - first) * i) / (n - 2) : first;
  }
  const gold = n ? t + T.toGold : t;
  return { open, at, gold, end: gold + T.gold };
}

// An evolution's ceremony on the chest screen (T4, ≤2 s, then the chest's gold): the old icon
// trembles and cracks for `crack` s, one flash (≤0.6) of `flash` s, then the new icon with rays in
// its colour, its name and what changed, until `dur`.
export const CEREMONY = { crack: 0.6, flash: 0.25, dur: 2 };

// The weapon each evolution grows from, by the evolution's id (WEAPONS' evo.into; an evolution
// picked at random, evo.random, has no one form to map): the chest's reveal, grewFrom and a
// fusion's partner (game.js), a weapon's sound (Weapon.soundId) and the Codex (ui/menu-copy.js).
export const BASE_OF = {};
for (const k in WEAPONS) if (WEAPONS[k].evo?.into && !WEAPONS[k].evo.random) BASE_OF[WEAPONS[k].evo.into] = k;
// The weapon an evolution grew from (its id), or null.
export const evolvedFrom = (id) => BASE_OF[id] || null;

// What an evolution changed, at the weapon's top level: up to three lines, its damage first.
const DELTA = [
  ['dmg', 'Damage', (v) => Math.round(v)],
  ['amount', null, (v) => Math.round(v)], // named by what the weapon throws (COUNT_NOUN)
  ['area', 'Area', (v) => `${Math.round(v * 100)}%`],
  ['cd', 'Cooldown', (v) => `${v.toFixed(2)} s`],
];
const COUNT_NOUN = { sword: 'Slashes', bow: 'Arrows', axe: 'Axes', blades: 'Blades', daggers: 'Blades', fireball: 'Fireballs', meteor: 'Meteors', glaive: 'Glaives', wisp: 'Wisps', flask: 'Flasks', summon: 'Skeletons', lightning: 'Bolts', chain: 'Chains',caltrops: 'Caltrops', hook: 'Hooks', thorns: 'Thorns', spiral: 'Axes', lantern: 'Beams', runestone: 'Stones', starfall: 'Stars', leech: 'Chains', spores: 'Mushrooms', hex: 'Curses' };
export function evolveLines(fromId, toId) {
  // A fusion (data/fusions.js) tells its parents and what each now does instead.
  if (WEAPONS[toId].fusion) return fusionLines(toId, Object.fromEntries(WEAPONS[toId].of.map((id) => [id, WEAPONS[id].name])));
  const a = statsAt(WEAPONS[fromId], MAX_WEAPON_LEVEL), b = statsAt(WEAPONS[toId], MAX_WEAPON_LEVEL);
  const out = [];
  for (const [k, name, fmt] of DELTA) {
    if (a[k] === undefined || b[k] === undefined || Math.abs(a[k] - b[k]) < 1e-9) continue;
    out.push(`${name || COUNT_NOUN[WEAPONS[toId].kind] || 'Count'} ${fmt(a[k])} → ${fmt(b[k])}`);
    if (out.length === 3) break;
  }
  return out;
}

// The colour an icon shows most (its most common bright, saturated pixel): an evolution's rays.
const ICON_COLOR = new Map();
export function iconColor(icon) {
  if (ICON_COLOR.has(icon)) return ICON_COLOR.get(icon);
  const count = new Map();
  for (const c of SPR[icon].frames[0].buf.d) {
    const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
    if (c >>> 24 < 200 || Math.max(r, g, b) < 110 || Math.max(r, g, b) - Math.min(r, g, b) < 60) continue;
    count.set(c, (count.get(c) || 0) + 1);
  }
  let best = 0xff61e7fe, n = 0; // #fee761 if nothing bright
  for (const [c, k] of count) if (k > n) (best = c), (n = k);
  const hex = '#' + [best & 255, (best >>> 8) & 255, (best >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('');
  ICON_COLOR.set(icon, hex);
  return hex;
}
