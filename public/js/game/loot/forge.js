// Nanni's forge (the loot layer of 27 November 2026; every number and table is in data/loot.js).
// An item is a run weapon with a quality: plain, Magic (one or two affixes), Rare (three, under a
// forged name), Unique (three strong ones and one power). This file rolls one item, turns a craft
// (an item's quality and affixes) into the figures its weapon fights with, prices what the stall
// sells and buys, and names and lists an item for the screens. Its only dice are the rng handed to
// rollLoot, the visit's private stream (game/loot/stock.js): it never reads the game's own, so a
// night without shopping rolls as ever. Nothing here is saved.

import { LOOT, ODDS, QUALITY, AFFIX_IDS, AFFIXES, POWERS, FORGED, TIER_MARK, legalAffixes, legalPowers } from '../../data/loot.js';
import { WEAPONS } from '../../data/weapons.js';

// Every new price is a whole five.
export const round5 = (x) => Math.round(x / 5) * 5;

// The colour of an affix's line wherever an item is listed; a Unique's power line is its gold.
const AFFIX_LINE = '#9ee562';
// Affixes are kept, rolled for their tiers and listed in the table's order (AFFIX_IDS).
const inOrder = (a, b) => AFFIX_IDS.indexOf(a) - AFFIX_IDS.indexOf(b);

// One draw against a row of shares that add up to 100 (ODDS): the index it falls in. A row that
// falls short of 100 gives its first entry, the humblest.
function rowDraw(rng, row) {
  const x = rng() * 100;
  let sum = 0;
  for (let i = 0; i < row.length; i++) {
    sum += row[i];
    if (x < sum) return i;
  }
  return 0;
}
// One of a list that is not empty, evenly: one draw.
const oneOf = (rng, list) => list[Math.floor(rng() * list.length)];
// Up to n different ones of a list, evenly: a draw for each, from those still left.
function someOf(rng, list, n) {
  const left = [...list], out = [];
  while (out.length < n && left.length) out.push(left.splice(Math.floor(rng() * left.length), 1)[0]);
  return out;
}
// A Magic item's affixes: a prefix and a suffix on an even coin where the weapon has both sides,
// the prefix drawn first; else one affix, its side on an even coin first where there are two (the
// lower half is the prefixes).
function magicAffixes(rng, legal) {
  const pre = legal.filter((a) => AFFIXES[a].fix === 'pre'), suf = legal.filter((a) => AFFIXES[a].fix === 'suf');
  const both = pre.length > 0 && suf.length > 0;
  if (both && rng() < 0.5) return [oneOf(rng, pre), oneOf(rng, suf)];
  const side = both ? (rng() < 0.5 ? pre : suf) : pre.length ? pre : suf;
  return side.length ? [oneOf(rng, side)] : [];
}
// A Rare's name: one word from each list (FORGED), the first word drawn first.
const forgedName = (rng) => oneOf(rng, FORGED.first) + ' ' + oneOf(rng, FORGED.second);

// A plain item of a weapon at a level: what a slot of the stall holds when no quality is rolled.
// The last four fields are a weapon's own figures, carried only by one put away from the hand.
export function plainItem(id, lvl) {
  return { id, lvl, q: 0, affixes: [], power: null, name: null, worth: 0, over: 0, dealt: 0, kills: 0, since: null };
}

// One item of the weapon `id`, every die from rng and in this order, which tests replay:
// 1. the quality, one draw against ODDS[odds] at the stall's tier (a shelf row starts at plain, a
//    gamble row at Magic), never under minQ;
// 2. a Unique's power, then the affixes: a Magic's one or two (magicAffixes), a Rare's or a
//    Unique's three, each from those still left;
// 3. a tier for each affix, the affixes in the table's order by then (a Unique's is never I);
// 4. a Rare's two words, drawn again (eight times at most) while the name is in `taken`: the names
//    already on the stall, in the pack and in hand. `taken` is only read, never added to.
// Luck plays no part. The item's worth stays 0 until Nanni is paid for it.
export function rollLoot(rng, { id, lvl = 1, tier, odds = 'shelf', minQ = 0, taken = [] }) {
  const legal = legalAffixes(id), powers = legalPowers(id);
  let q = Math.max(rowDraw(rng, ODDS[odds][tier - 1]) + (odds === 'gamble' ? 1 : 0), minQ);
  // Guards, for a table that changes: neither happens with today's FIT.
  if (q === 3 && !powers.length) q = 2;
  if (q === 2 && legal.length < 3) q = 1;
  if (q === 0) return plainItem(id, lvl);

  // A power shuts out the affix that writes the same figure (POWERS[id].not): one key, one source.
  const power = q === 3 ? oneOf(rng, powers) : null;
  const shut = power ? POWERS[power].not : null;
  const ids = q === 1 ? magicAffixes(rng, legal) : someOf(rng, legal.filter((a) => a !== shut), 3);

  const least = q === 3 ? 2 : 1;
  const affixes = ids.sort(inOrder).map((a) => ({ a, t: Math.max(least, rowDraw(rng, ODDS.tier[tier - 1]) + 1) }));

  let name = null;
  if (q === 2) {
    name = forgedName(rng);
    for (let i = 0; i < 8 && taken.includes(name); i++) name = forgedName(rng);
  }
  return { ...plainItem(id, lvl), q, affixes, power, name };
}

// What a craft adds to its weapon, as the figures Weapon.recompute and Game.hitEnemy read
// (game/loot/mods.js): each affix's value at its tier, then the power's. Null for a weapon without a
// craft, so that it computes exactly what it always did. The item layer never takes more than
// LOOT.cdMost off one weapon's cooldown.
export function modsOf(craft) {
  if (!craft || !craft.q) return null;
  const m = { dmg: 0, bane: 0, crit: 0, cull: 0, first: 0, area: 0, cd: 0, speed: 0, dur: 0, amount: 0 };
  for (const f of craft.affixes) m[f.a] += AFFIXES[f.a].v[f.t - 1];
  if (craft.power) for (const [k, v] of Object.entries(POWERS[craft.power].mods)) m[k] += v;
  m.cd = Math.min(LOOT.cdMost, m.cd);
  return m;
}

// Puts an item's craft on a weapon in hand (a reforge, or a crafted item into a free slot): the old
// craft and its worth are gone. A plain item has none to give and leaves the weapon as it is.
export function setCraft(w, item) {
  if (!item.q) return;
  const { q, affixes, power, name, worth } = item;
  w.loot = { q, affixes, power, name, worth };
  w.mods = modsOf(w.loot);
  w.recompute();
}

// A weapon's quality for its mark and its colour: its craft's, a fusion's the better of its two
// parts' (it has none of its own), 0 for a weapon as made.
export function craftQ(w) {
  if (w.loot) return w.loot.q;
  return w.parts ? Math.max(0, ...w.parts.map((part) => craftQ(part))) : 0;
}

// An item's or a craft's affix points: tier I is 1, II is 2, III is 3.
export function points(x) {
  return x.affixes.reduce((n, f) => n + f.t, 0);
}

// Prices in dusk gold (before m, the night's multiplier, taken once as the shop opens). The craft
// costs by its points and its power, half again as much on the hero's own signature (sig); the
// body by its level.
export function craftGold(x, sig) {
  return (LOOT.point * points(x) + (x.power ? LOOT.power : 0)) * (sig ? LOOT.sig : 1);
}
export function bodyGold(lvl) {
  return LOOT.body + LOOT.level * (lvl - 1);
}
// What a ware costs on the shelf.
export function listPrice(item, m, sig) {
  return round5(m * LOOT.scale * (bodyGold(item.lvl) + craftGold(item, sig)));
}
// What a wrapped bundle costs: the body at its level and the tier's price for a craft unseen.
export function bundlePrice(tier, m, sig, lvl = 1) {
  return round5(m * LOOT.scale * (bodyGold(lvl) + LOOT.gamble[tier - 1] * (sig ? LOOT.sig : 1)));
}
export function potionPrice(m) {
  return round5(m * LOOT.scale * LOOT.potion.price);
}
export function pouchPrice(m) {
  return round5(m * LOOT.scale * LOOT.pouch);
}
// What Nanni pays for a thing (x: its level and what was paid for it): a share of its worth, and
// scrap by the level for what never was bought. Never scaled by m at the sale, so nothing bought
// early sells for more late.
export function sellPrice(x) {
  return Math.max(LOOT.scrap * x.lvl, Math.floor((x.worth || 0) * LOOT.sell));
}

// The quality row of an item, a craft or nothing at all (plain).
export function qualityOf(x) {
  return QUALITY[x?.q || 0];
}

// An item's or a craft's name. A Unique reads its power's and a Rare its forged one; a Magic's is
// put together each time it is asked for, round the weapon's name as its def is now, so an evolved
// one reads "Mighty Excalibur of Tempo"; a plain one is the weapon's own. A craft has no id: give
// its weapon's def.
export function lootName(x, def = WEAPONS[x.id]) {
  if (x.power) return POWERS[x.power].name;
  if (x.name) return x.name;
  const word = (fix) => {
    const f = x.affixes.find((h) => AFFIXES[h.a].fix === fix);
    return f ? AFFIXES[f.a].word : null;
  };
  return [word('pre'), def.name, word('suf')].filter(Boolean).join(' ');
}
// The name behind its quality's mark, as lists and panes show it. The mark is a glyph of the
// normal font alone: never in a panel's title.
export function lootTitle(x, def = WEAPONS[x.id]) {
  const mark = qualityOf(x).mark, name = lootName(x, def);
  return mark ? mark + ' ' + name : name;
}
// The line under the name: the quality, the weapon where the name does not say it (a Rare's and a
// Unique's), and the level, an item's own unless its weapon's is given.
export function lootSub(x, def = WEAPONS[x.id], lvl = x.lvl) {
  const q = x.q || 0, lv = `LV ${lvl}`;
  if (q === 0) return lv;
  return q === 1 ? `${QUALITY[q].name} · ${lv}` : `${QUALITY[q].name} ${def.name} · ${lv}`;
}
// An item's or a craft's lines for a pane or a sheet: the affixes in the table's order, each with
// its tier's numeral, then a Unique's power, flagged and in gold.
export function lootLines(x) {
  const lines = [...x.affixes].sort((f, h) => inOrder(f.a, h.a)).map((f) => (
    { text: AFFIXES[f.a].text(AFFIXES[f.a].v[f.t - 1]), tier: TIER_MARK[f.t - 1], color: AFFIX_LINE }
  ));
  if (x.power) lines.push({ text: POWERS[x.power].text, tier: null, color: QUALITY[3].color, power: true });
  return lines;
}
