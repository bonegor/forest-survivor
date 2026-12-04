// Trading persistent gear: what Nanni shelves in the village and at his stall in a run, what
// Kessa Knucklebones throws for a gamble, and what each costs. Every roll here comes from a
// private stream seeded by small numbers the server already knows when it settles (the save's
// run count, a stall's ordinal and cell, the gamble counter `gx`), so the browser and the Node
// server roll the very same wares and the save needs no field for its stock. Every function is
// pure: it reads no screen, no clock and no shared dice.

import { SLOTS, rollItem, itemPrice, weaponClass, sameItem } from './items.js';

// A private copy of engine/util.js mulberry32 (its f() and f.int only), so shared code imports
// no engine module. A test keeps the two streams equal.
function mulberry(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => Math.floor(lo + f() * (hi - lo + 1));
  return f;
}

// Folds one key into the seed. Each step is a bijection of the running hash for a given key, so
// two key lists of one length that differ anywhere give different seeds.
const mix = (h, k) => { h = Math.imul(h ^ (k >>> 0), 0x85ebca6b); h ^= h >>> 13; return Math.imul(h, 0xc2b2ae35) >>> 0; };
export const tradeRng = (...keys) => mulberry(keys.reduce(mix, 0x4e414e49));
// The first key of every stream, so the four kinds of roll never share dice. Append-only.
export const TRADE = { village: 1, villageGamble: 2, stall: 3, stallGamble: 4 };
// The gear report carried by a sealed run. A save server advertises the newest
// version it can settle before the browser sends a run that could spend it.
export const TRADE_REPORT_VERSION = 2;
export const supportsTradeReport = (version, max = TRADE_REPORT_VERSION) =>
  Number.isSafeInteger(version) && version >= 1 && Number.isSafeInteger(max) && version <= max;

// What can be bought or gambled, by kind number. Reports carry the number, so the list is
// append-only. The two weapon kinds fix the weapon type through a hero of that class.
export const KINDS = [
  { id: 'helm', slot: 'helm' }, { id: 'armor', slot: 'armor' }, { id: 'gloves', slot: 'gloves' },
  { id: 'boots', slot: 'boots' }, { id: 'amulet', slot: 'amulet' }, { id: 'ring', slot: 'ring' },
  { id: 'melee', slot: 'weapon', hero: 'knight' }, { id: 'ranged', slot: 'weapon', hero: 'archer' },
  { id: 'shield', slot: 'shield' },
];
// The kind of a hero's own weapon.
export const kindFor = (hero) => (weaponClass(hero) === 'ranged' ? 7 : 6);

// Buying costs four times what the piece sells for (80 a Common, 480 an Enchanted), and a gamble
// costs more than the best expected sale of a gambled piece, so no honest loop makes gold.
export const TRADE_PRICE = { buy: 4 };
export const GAMBLE_PRICE = [400, 450, 400, 400, 600, 550, 500, 500, 400];
export const buyPrice = (it) => TRADE_PRICE.buy * itemPrice(it);
export const gamblePrice = (k) => GAMBLE_PRICE[k];
// The most village gambles between two runs (the counter is a seed key and a save field).
export const GX_MAX = 999;
// A stall visit's gear rows, its gambles and the gamble kinds that rotate beside his weapon's.
export const STALL_SHELF = 3, STALL_GAMBLES = 3, STALL_KINDS = 4;
// When the stall appears in a run: the same numbers as game/stall.js STALL, kept equal by a test.
export const STALL_CLOCK = { first: 150, every: 180, night: [215, 350, 490, 730] };

// The minute each roll is made at, which sets its rarity odds, from numbers the save already has.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// The village shelf grows better with the player's longest run.
export const villageMinute = (p) => clamp((p.best?.time || 0) / 60, 0, 15);
// Kessa's legendary chance grows from 4.7% to 8.1% with the longest run.
export const gambleMinute = (p) => clamp((p.best?.time || 0) / 60, 5, 10);
// Stall n (1 for the first) stands at its own minute of the night: 2.5, 5.5, 8.5 ...
export const stallMinute = (n) => (STALL_CLOCK.first + STALL_CLOCK.every * (n - 1)) / 60;
// The stall's gamble: 4.7% legendary at the first stall, up to 11.1%.
export const stallGambleMinute = (n) => clamp(stallMinute(n), 5, 15);
// How many stalls a run could have reached by `time` (its real seconds, overtime included).
export function stallVisits(mode, time, version = 2) {
  if (mode === 's15' && version >= 2) return STALL_CLOCK.night.filter(at => time >= at).length;
  if (mode !== 's15' && mode !== 'ranked') return 0;
  return time >= STALL_CLOCK.first ? Math.floor((time - STALL_CLOCK.first) / STALL_CLOCK.every) + 1 : 0;
}

// Bought and gambled gear comes identified, and stays a piece sanitizeItem accepts.
const known = (it) => ({ ...it, identified: true });
const KIND_ROLL = (k) => ({ slot: KINDS[k].slot, ...(KINDS[k].hero && { hero: KINDS[k].hero }) });

// The village shelf: nine wares, one per kind, the same for every hero and every visit until the
// next run. A ware is SOLD while the save owns it, so no field records the sale.
export function villageShelf(p) {
  return KINDS.map((kind, k) => {
    const item = known(rollItem(tradeRng(TRADE.village, p.runs, k), { ...KIND_ROLL(k), minute: villageMinute(p), depth: 1, maxRarity: 2 }));
    return { kind: k, item, price: buyPrice(item), sold: owned(p, item) };
  });
}

// Kessa's next gamble of kind k. The seed holds no k: the first draw (the rarity) is the same
// whichever kind is chosen, and the kind only picks the slot and the affix pool, so choosing
// the kind can never choose a legendary.
export const villageGambleItem = (p, k) =>
  known(rollItem(tradeRng(TRADE.villageGamble, p.runs, p.gx || 0), { ...KIND_ROLL(k), minute: gambleMinute(p), depth: 1, minRarity: 2 }));

// Stall n's piece in cell c for this hero: the slot is drawn and his weapon class is fixed.
export const stallWare = (runFrom, n, c, hero) =>
  known(rollItem(tradeRng(TRADE.stall, runFrom, n, c), { minute: stallMinute(n), depth: 1, hero, maxRarity: 2 }));
export const stallShelf = (runFrom, n, hero) => Array.from({ length: STALL_SHELF }, (_, c) => stallWare(runFrom, n, c, hero));

// Stall n's gamble kinds: his weapon's first, then STALL_KINDS of the seven others, rotating with
// n. No dice. The modulo is kept non-negative so an ordinal below 1 still names real kinds.
const OTHERS = [0, 1, 2, 3, 4, 5, 8];
export function stallGambleKinds(n, hero) {
  const s = ((((n - 1) * STALL_KINDS) % OTHERS.length) + OTHERS.length) % OTHERS.length;
  return [kindFor(hero), ...Array.from({ length: STALL_KINDS }, (_, i) => OTHERS[(s + i) % OTHERS.length])];
}
// The stall's gamble j of a visit, of kind k. Seeded by (runFrom, n, j) only, as Kessa's.
export const stallGambleItem = (runFrom, n, j, k, hero) =>
  known(rollItem(tradeRng(TRADE.stallGamble, runFrom, n, j), { slot: KINDS[k].slot, hero: KINDS[k].slot === 'weapon' ? hero : null, minute: stallGambleMinute(n), depth: 1, minRarity: 2 }));

// Whether the save holds an item equal to it, in the stash or worn by any hero.
export const owned = (p, it) => (p.stash || []).some((s) => sameItem(s, it)) ||
  Object.values(p.gear || {}).some((g) => SLOTS.some((s) => sameItem(g?.[s], it)));

// The run receipt's compact trade line `t` = [bank drawn, gold for sales, pieces bought], read
// in one place so the short form stays a detail of this module.
export const tradeOf = (r) => (Array.isArray(r?.t) ? { drawn: r.t[0], sold: r.t[1], bought: r.t[2] } : null);
