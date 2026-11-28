// The loot layer's numbers and tables (the owner's "a bit of Diablo loot like feel atop of vampire
// survivor", 27 November 2026). A weapon bought or won at Nanni's stall may carry a craft: a
// quality, its affixes and, on a Unique, one power. All of it is for one run: nothing here is
// saved, and nothing here rolls a die (the only dice are the stall's own stream,
// game/loot/stock.js). What a craft does to a weapon is in game/loot/mods.js; how one is rolled,
// named and priced, in game/loot/forge.js.

import { WEAPONS } from './weapons.js';
import { SIGNATURES } from '../expansion/signatures.js';

// The shop's levers. A price here is in dusk gold: what the thing costs before the night's own
// multiplier, 1 + phase / 10, the stall's (game/stall.js price).
export const LOOT = {
  scale: 1, // every new price times this: the one lever for the whole shop (not Nanni's four old services)
  pack: 6, // cells in the pack
  hold: 0.6, // s the shop holds input after it opens by itself in the middle of a fight
  // The belt: its places at first and at most (the Belt Pouch's), the share of his health a potion
  // heals, the seconds between two drinks, a potion's dusk gold, how many Nanni sells a visit, and
  // whether the run's first visit gives one for nothing.
  potion: { base: 2, most: 3, heal: 0.3, wait: 3, price: 30, visit: 2, sample: true },
  pouch: 120, // dusk gold; one a run, the belt's third place
  body: 40, level: 50, // dusk gold for an item at level 1, and for each level more
  point: 30, power: 150, // for each affix point (tier I is 1, II is 2, III is 3), and for a Unique's power
  sig: 1.5, // a craft's price on the hero's own signature
  gamble: [50, 70, 100, 120, 135], // a wrapped bundle's craft price by the stall's tier
  bundles: 5, // a visit
  sell: 0.25, scrap: 5, // what a bought thing sells for, of its price; gold a learned level for what never was bought
  sellShut: 60, // Survival: Nanni buys nothing in the night's last 60 s (the 14:30 stall)
  services: 1, // of his four old wares (game/stall.js WARES), a visit
  stockTop: 7, // no item above this level: the eighth is the hero's to learn, so nothing bought evolves by itself
  cdMost: 0.15, // the most one craft takes off its weapon's cooldown, affix and power together
  cryptBag: false, // equip, swap and drop only above ground
  grossGold: true, // the gold milestones read gold found, not gold held, so shopping costs no unlock
};

// Odds in whole percent, a row for each of the stall's five tiers (its ordinal by the clock,
// capped at 5); each row adds up to 100.
export const ODDS = {
  // A ware's quality: plain, Magic, Rare, Unique.
  shelf: [[70, 30, 0, 0], [45, 45, 10, 0], [30, 45, 22, 3], [20, 45, 30, 5], [15, 42, 35, 8]],
  // A bundle's: Magic, Rare, Unique (never plain: the index drawn plus 1 is its quality).
  gamble: [[85, 15, 0], [78, 20, 2], [75, 21, 4], [72, 23, 5], [70, 24, 6]],
  // An affix's tier: I, II, III.
  tier: [[100, 0, 0], [70, 30, 0], [40, 45, 15], [25, 45, 30], [15, 45, 40]],
};

// The four qualities, by an item's q. `color` is its rim, stripe and frame; `ink` what its name
// is written in (a Unique's three run down the letters, engine/font.js); `mark` is drawn before
// the name in the same colour, and is what tells a yellow Rare weapon from a yellow Legendary
// sealed find and a gold Unique from a price (gear never carries a mark; a plain weapon's is
// empty). The marks are glyphs of the normal 5x7 font alone (engine/fontdata.js): never put one
// in a panel's title, whose blackletter face prints `?` for them.
export const QUALITY = [
  { id: 'plain', name: 'Plain', color: '#c0cbdc', ink: '#c0cbdc', mark: '' },
  { id: 'magic', name: 'Magic', color: '#0099db', ink: '#0099db', mark: '□' },
  { id: 'rare', name: 'Rare', color: '#fee761', ink: '#fee761', mark: '△' },
  { id: 'unique', name: 'Unique', color: '#feae34', ink: ['#fff6c2', '#feae34', '#be4a2f'], mark: '★' },
];

// The seven affixes. A prefix (`pre`) changes the blow (Game.hitEnemy), a suffix (`suf`) the
// weapon's shape (Weapon.recompute); a Magic item's name wears the `word`. `v`: its value at
// tiers I, II and III, summed into the key of the same name in the weapon's mods. `flag`: what a
// weapon's FIT row must hold for it to roll. `text`: its line, from a value. An affix appears once
// on an item. AFFIX_IDS is the order of every roll and every list.
// Left out on purpose: critical damage (worth about 2% at the base crit), pierce, a projectile
// more (a Unique's power alone), and anything that gives health, armor or healing, so no oath
// about survival can be bought around.
const pct = (v) => Math.round(v * 100);
export const AFFIX_IDS = ['dmg', 'bane', 'crit', 'cd', 'area', 'speed', 'dur'];
export const AFFIXES = {
  dmg: { fix: 'pre', word: 'Mighty', v: [0.08, 0.12, 0.16], flag: 'dmg', text: (v) => `+${pct(v)}% damage` },
  bane: {
    fix: 'pre', word: 'Lordsbane', v: [0.12, 0.2, 0.28], flag: 'dmg',
    text: (v) => `+${pct(v)}% damage to champions, lords and bosses`,
  },
  // Points of chance, added to the one crit roll a blow already makes.
  crit: { fix: 'pre', word: 'Keen', v: [0.04, 0.07, 0.1], flag: 'crit', text: (v) => `+${pct(v)}% critical chance` },
  cd: { fix: 'suf', word: 'of Tempo', v: [0.05, 0.08, 0.11], flag: 'cd', text: (v) => `-${pct(v)}% cooldown` },
  area: { fix: 'suf', word: 'of Reach', v: [0.08, 0.14, 0.2], flag: 'area', text: (v) => `+${pct(v)}% area` },
  speed: { fix: 'suf', word: 'of Velocity', v: [0.1, 0.18, 0.25], flag: 'speed', text: (v) => `+${pct(v)}% speed` },
  dur: { fix: 'suf', word: 'of Lingering', v: [0.1, 0.18, 0.25], flag: 'dur', text: (v) => `+${pct(v)}% duration` },
};

// A Unique's power, one an item: a figure more in the weapon's mods, so no counter, no status
// and no die. The names are from Nanni's own tablet: a complaint, a messenger sent twice, the long
// road, a debt, the right to reject, copper "of fine quality". `flag`: what the weapon's FIT row
// must hold (legalPowers has the rest of each one's terms). `not`: the affix that writes the same
// key of the mods, which an item with this power never rolls: one key, one source. Without it
// Lordsbane III under Nanni's Complaint would be 68% more on a boss from one line of the table.
// Two powers carry one: Without Delay (the cooldown affix) and Nanni's Complaint (Lordsbane). The
// Long Road and The Unpaid Debt may stand beside the affix of their own stat.
export const POWER_IDS = ['echo', 'road', 'delay', 'debt', 'complaint', 'reject', 'first'];
export const POWERS = {
  echo: { name: 'The Second Messenger', text: '+1 projectile or strike', flag: 'echo', mods: { amount: 1 }, not: null },
  road: { name: 'The Long Road', text: '+25% area', flag: 'area', mods: { area: 0.25 }, not: null },
  delay: { name: 'Without Delay', text: '-15% cooldown', flag: 'cd', mods: { cd: 0.15 }, not: 'cd' },
  debt: { name: 'The Unpaid Debt', text: '+40% duration', flag: 'dur', mods: { dur: 0.4 }, not: null },
  complaint: {
    name: "Nanni's Complaint", text: '+40% damage to champions, lords and bosses', flag: 'dmg',
    mods: { bane: 0.4 }, not: 'bane',
  },
  reject: {
    name: 'Right of Rejection', text: '+50% damage to foes under 30% health', flag: 'dmg',
    mods: { cull: 0.5 }, not: null,
  },
  first: {
    name: 'First Quality', text: '+40% damage to foes at full health', flag: 'dmg',
    mods: { first: 0.4 }, not: null,
  },
};
// The weapons whose damage is ticks on the same foes (an aura, a beam, a cloud and its trail, a
// drain and two pools): a foe is at full health for the first tick alone, so First Quality on one
// of them would be the gold jackpot that does nothing. Puffcap Spores stay out of the list: a
// mushroom's puff is one blow, on foes that walk into it fresh.
export const NO_FIRST = ['aura', 'lantern', 'miasma', 'leech', 'flask', 'caltrops'];

// Which affixes and powers a weapon may roll, by its id: a row of flags. A flag is in a row only
// if the weapon's kind reads that stat and its evolution's kind still does, for the craft rides
// through Weapon.evolve; a stat that is declared but never read (Meteor Storm's speed) would be an
// affix that does nothing. dmg: its blows reach Game.hitEnemy as the weapon's own, not raw (it
// makes Lordsbane legal too). crit: those blows may crit (left out as well where much of what it
// deals is a bleed or a poison, whose ticks never do). cd, area, speed, dur: read where it fires.
// echo: the kind honours amount and the weapon holds 3 or more at level 8, so the projectile a
// power adds is a third more at most.
// Only a weapon with a row can be an item (itemisable): a new weapon has none until someone has
// read its kind and its evolution's and decided.
export const FIT = {
  sword: 'dmg crit cd area echo', // the slash's reach, and a slash more; Excalibur is the same kind
  axe: 'dmg crit cd area echo', // an axe's size; Whirlwind's too, and how many
  blades: 'dmg crit area speed echo', // the orbit's reach and spin; no cd, no dur: Aegis is eternal
  aura: 'dmg crit area', // it only ticks (no cd), and the hero's amount passes it by
  bow: 'dmg crit cd speed echo', // no area: an arrow's size is fixed
  glaive: 'dmg crit cd area speed echo', // its speed is its range too
  thorns: 'dmg crit cd area echo',
  wisps: 'dmg crit cd speed echo', // no area: a wisp's size is fixed
  fireball: 'dmg crit cd area', // no speed: Meteor Storm reads none; two at level 8, so no echo
  lightning: 'dmg crit cd area echo',
  chain: 'dmg crit cd area echo',
  frost: 'dmg crit cd speed echo', // no area: it only sizes the ring that is drawn
  arcane: 'dmg crit cd area echo',
  daggers: 'dmg crit cd speed echo',
  flask: 'dmg crit cd area dur echo',
  caltrops: 'dmg crit cd area dur echo',
  leech: 'dmg cd area dur echo', // no crit: its drain never crits
  spores: 'dmg cd area dur echo', // dur is the confusion; no crit: a puff never crits
  hex: 'cd area dur echo', // no dmg: it has none of its own, and its payoff is dealt raw
  gale: 'dmg crit cd area',
  hook: 'dmg cd area dur', // dur is the bleed; no crit by choice: the cut can, the bleed's ticks never do
  hollow: 'dmg crit cd area', // no dur: it only puts the cave-in off
  bell: 'dmg crit cd area',
  lantern: 'dmg crit area speed', // it only ticks (no cd); speed is the beam's turn
  runestone: 'dmg crit cd speed dur', // no area: a stone's size is fixed
  scythe: 'dmg crit cd area', // no speed: it only shortens the sweep
  starfall: 'dmg crit cd area echo',
  raise: 'dmg crit cd speed dur echo', // the skeletons take all three, and their blows are the weapon's
  miasma: 'dmg area dur', // it only ticks; dur is the trail; no crit by choice: its cloud can, its poison never does
  smite: 'dmg crit cd area echo',
  roots: 'dmg crit cd area', // no dur (the grip reads hold), no speed (it only tunnels faster)
  twinaxes: 'dmg crit cd area',
  crossbow: 'dmg crit cd speed', // no area: a bolt's size is fixed
};
// The 13 recruits' signatures. SIGNATURES is keyed by the hero's id (footman); the weapon's id is
// the value's .id (footman_linebreaker), and FIT is keyed by weapon ids. No area: seven of them
// cap their reach, so an area affix could do nothing.
for (const s of Object.values(SIGNATURES)) FIT[s.id] = 'dmg crit cd';

// A Rare's forged name: one word from each list. Any first may meet any second, so no pair of the
// 256 may be a name another game already owns: 'Pledge' stands where 'Vigil' did, which beside
// 'Dusk' was one.
export const FORGED = {
  first: ['Dusk', 'Ember', 'Briar', 'Hollow', 'Marsh', 'Sworn', 'Pale', 'Tallow', 'Umber', 'Cinder', 'Reed', 'Clay',
    'Cedar', 'Fen', 'Thistle', 'Vesper'],
  second: ['Vow', 'Tithe', 'Verdict', 'Lament', 'Promise', 'Reckoning', 'Pledge', 'Seal', 'Ledger', 'Tally', 'Bargain',
    'Witness', 'Errand', 'Remnant', 'Omen', 'Answer'],
};
// An affix's tier as it is shown after its line (`+12% damage  II`).
export const TIER_MARK = ['I', 'II', 'III'];

// A weapon's row as a set of its flags; null for one that has no row.
export function fitOf(id) {
  const row = FIT[id];
  return typeof row === 'string' ? new Set(row.split(' ')) : null;
}

// Whether a weapon can be an item at all: a base weapon with a row. So never an evolution or a
// fusion, never cursed copper, and neither of Ea-nāṣir's own (the Whip, Good Copper: `special`).
export function itemisable(id) {
  const def = WEAPONS[id];
  return !!def && !def.evolved && !def.special && fitOf(id) !== null;
}

// The affixes a weapon may roll, in AFFIX_IDS' order (none for a weapon without a row).
export function legalAffixes(id) {
  const fit = fitOf(id);
  return fit ? AFFIX_IDS.filter((a) => fit.has(AFFIXES[a].flag)) : [];
}

// The powers a Unique of a weapon may carry, in POWER_IDS' order: those whose flag its row holds;
// never First Quality on a weapon of NO_FIRST; and one that shuts an affix out (`not`) only where
// three legal affixes are left without it, for a Unique carries three.
export function legalPowers(id) {
  const fit = fitOf(id);
  if (!fit) return [];
  const affixes = legalAffixes(id);
  return POWER_IDS.filter((pid) => {
    const power = POWERS[pid];
    if (!fit.has(power.flag)) return false;
    if (pid === 'first' && NO_FIRST.includes(id)) return false;
    return !power.not || affixes.filter((a) => a !== power.not).length >= 3;
  });
}
