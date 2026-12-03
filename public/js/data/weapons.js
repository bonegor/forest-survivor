// Weapons. `base` holds level-1 stats; `levels[i]` is what level i+2 adds.
// Stats: dmg, cd (seconds), amount, area (x), speed (x), dur (s; eternal: lasts for good),
// pierce, kb (knockback), plus a few kind-specific extras.
//
// Each hero class has signature weapons of its own (Necromancer and Ea-nāṣir have two), no other hero's to
// find; every other weapon is shared by all (`unique`, SHARED_WEAPONS in data/heroes.js). Below,
// each class's signature comes first in its section, then shared weapons. An evolution is better
// than its weapon at level 8 on every stat it has (test/signature-weapons.test.js).

import { EXPANSION_WEAPONS } from '../expansion/signatures.js';
import { COPPER_WEAPONS } from './copper.js';
import { FUSION_WEAPONS } from './fusions.js';

export const MAX_WEAPON_LEVEL = 8;
export const RANDOM_EVOLUTION = 'random_evolution';
// How many weapons and how many relics a hero carries at most (Game.upgradePool, the HUD's slots).
export const MAX_WEAPONS = 6, MAX_RELICS = 6;

// A weapon's stats at a level: its base, and what each level up to it adds (an evolution has no
// levels; its base is all there is). Stats it doesn't have start from `from` (Weapon.recompute's
// defaults), or are left out.
export function statsAt(def, level, from = {}) {
  const s = { ...from, ...def.base };
  if (def.evolved) return s;
  for (const lv of def.levels.slice(0, level - 1)) {
    for (const [k, v] of Object.entries(lv)) if (k !== 'text') s[k] = (s[k] || 0) + v;
  }
  return s;
}

// The sprites the newer weapons throw (art/items.js): each name here is the one place to swap.
export const WEAPON_SPRITES = {
  shadowblade: 'shadowblade', // Shadow Blade and Shadowstrike, spun as they fly
  caltrop: 'caltrop', // a scatter of Caltrops in the air, and each one on the ground
  // The four of 20 October 2026 (until their art is in, art/fallbacks.js stands in for it):
  brand: 'brand', // Smite's sigil over a branded foe (7x7)
  root: 'root', // a root of Snaring Roots bursting up, 4 frames rising to withering (10x14)
  silverbolt: 'silverbolt', // the Silver Crossbow's bolt, pointing right (11x3)
};

// How long a foe Smite or Judgement struck stays Branded, in seconds (Enemy.brandT).
export const BRAND_TIME = 3;
// A Hex curse's burst (Game.hexBurst; Hex Hourglass and Doom's `spill`): on the foes within R px of
// the cursed one, `most` at most, and no more than `cap` bursts in any `per` s of the game's clock,
// their damage too (Doom's spreading curses could run away else).
export const HEX_BURST = { R: 34, most: 8, per: 1, cap: 5 };

export const WEAPONS = {
  ...EXPANSION_WEAPONS,
  ...COPPER_WEAPONS,
  // ------------------------------- the Knight's signature, then shared weapons
  sword: {
    name: 'Longsword',
    icon: 'i_sword',
    kind: 'sword',
    desc: 'A quick, short steel cut at everything in front of you.',
    base: { dmg: 42, cd: 0.9, amount: 1, area: 1, kb: 1.3 },
    levels: [
      { amount: 1, text: 'Also slashes {behind} you.' },
      { dmg: 2, text: 'Damage {+2}.' },
      { area: 0.2, text: 'Area {+20%}.' },
      { cd: -0.18, text: 'Swings {faster}.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { amount: 1, area: 0.15, text: '{+1} slash, area {+15%}.' },
      { dmg: 4, text: 'Damage {+4}.' },
    ],
    evo: { into: 'excalibur', with: 'might' },
  },
  axe: {
    name: 'Throwing Axe',
    icon: 'i_axe',
    kind: 'axe',
    desc: 'Heavy axes arc high and crash down.',
    base: { dmg: 28, cd: 1.3, amount: 1, area: 1, pierce: 3, kb: 1 },
    levels: [
      { amount: 1, text: '{+1} axe.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { pierce: 2, area: 0.1, text: 'Pierce {+2}, area {+10%}.' },
      { amount: 1, text: '{+1} axe.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { pierce: 3, area: 0.15, text: 'Pierce {+3}, area {+15%}.' },
      { dmg: 4, text: 'Damage {+4}.' },
    ],
    evo: { into: 'whirlwind', with: 'area' },
  },
  blades: {
    name: 'Guardian Blades',
    icon: 'i_blades',
    kind: 'blades',
    desc: 'Spectral swords orbit around you.',
    base: { dmg: 10, cd: 4, amount: 2, area: 1, speed: 1, dur: 3.2, kb: 1.2, tick: 0.45 },
    levels: [
      { amount: 1, text: '{+1} blade.' },
      { speed: 0.25, area: 0.1, text: 'Spin {+25%} faster, area {+10%}.' },
      { dur: 0.6, dmg: 3, text: 'Last {+0.6s} longer, damage {+3}.' },
      { amount: 1, text: '{+1} blade.' },
      { speed: 0.25, area: 0.1, text: 'Spin {+25%} faster, area {+10%}.' },
      { dur: 0.6, dmg: 4, text: 'Last {+0.6s} longer, damage {+4}.' },
      { amount: 1, text: '{+1} blade.' },
    ],
    evo: { into: 'aegis', with: 'armor' },
  },
  aura: {
    name: 'Consecration',
    icon: 'i_aura',
    kind: 'aura',
    desc: 'Holy ground burns foes that come close.',
    base: { dmg: 3, area: 1, tick: 0.5, kb: 0.5 },
    levels: [
      { area: 0.1, dmg: 1, text: 'Area {+10%}, damage {+1}.' },
      { dmg: 2, tick: -0.05, text: 'Damage {+2}, pulses faster.' },
      { area: 0.15, text: 'Area {+15%}.' },
      { dmg: 2, text: 'Damage {+2}.' },
      { area: 0.1, tick: -0.05, text: 'Area {+10%}, pulses faster.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { area: 0.15, dmg: 2, text: 'Area {+15%}, damage {+2}.' },
    ],
    evo: { into: 'sanctuary', with: 'regen' },
  },

  // ------------------------------- the Ranger's signature, then shared weapons
  bow: {
    name: 'Hunting Bow',
    icon: 'i_bow',
    kind: 'bow',
    desc: 'Looses arrows straight ahead.',
    // WB-3 (22 November 2026): two arrows from the start and the damage of a signature; it was
    // the weakest signature by far (0.63 / 0.66 / 0.67 of the anchors). Still straight ahead.
    // Every 0.8 s since the balance round (23 November 2026; 0.7 before): with it the Ranger led
    // all three bot settings (1.4-1.9 times the roster's median), and it still sits in the band.
    base: { dmg: 56, cd: 0.8, amount: 2, speed: 1.3, pierce: 6, kb: 0.6 },
    levels: [
      { amount: 1, text: '{+1} arrow.' },
      { dmg: 14, text: 'Damage {+14}.' },
      { pierce: 1, text: 'Arrows pierce {+1} foe.' },
      { amount: 1, text: '{+1} arrow.' },
      { cd: -0.2, text: 'Fires {faster}.' },
      { pierce: 1, dmg: 16, text: 'Pierce {+1}, damage {+16}.' },
      { amount: 1, dmg: 24, text: '{+1} arrow, damage {+24}.' },
    ],
    evo: { into: 'stormstring', with: 'projspeed' },
  },
  glaive: {
    name: 'Moonglaive',
    icon: 'i_glaive',
    kind: 'glaive',
    desc: 'A crescent blade flies out and returns, cutting both ways.',
    base: { dmg: 6, cd: 1.6, amount: 1, area: 1, speed: 1, kb: 0.8 },
    levels: [
      { amount: 1, text: '{+1} glaive.' },
      { dmg: 2, text: 'Damage {+2}.' },
      { speed: 0.2, area: 0.15, text: 'Flies {+20%} farther, area {+15%}.' },
      { amount: 1, text: '{+1} glaive.' },
      { dmg: 2, cd: -0.2, text: 'Damage {+2}, thrown faster.' },
      { area: 0.2, text: 'Area {+20%}.' },
      { amount: 1, dmg: 3, text: '{+1} glaive, damage {+3}.' },
    ],
    evo: { into: 'lodestar', with: 'magnet' },
  },
  thorns: {
    name: 'Bramble',
    icon: 'i_thorns',
    kind: 'thorns',
    desc: 'Thorns burst from the ground in a line, snaring all they pierce.',
    base: { dmg: 14, cd: 2.2, amount: 1, area: 1, len: 7, slow: 0.35, kb: 0.3 },
    levels: [
      { amount: 1, text: '{+1} line of thorns.' },
      { dmg: 6, text: 'Damage {+6}.' },
      { len: 3, text: 'Thorns reach {farther}.' },
      { area: 0.2, slow: 0.1, text: 'Area {+20%}, snares harder.' },
      { amount: 1, dmg: 5, text: '{+1} line, damage {+5}.' },
      { cd: -0.4, text: 'Erupts {faster}.' },
      { len: 3, dmg: 8, text: 'Reach {farther}, damage {+8}.' },
    ],
    evo: { into: 'briarheart', with: 'armor' },
  },
  wisps: {
    name: "Will-o'-Wisps",
    icon: 'i_wisps',
    kind: 'wisp',
    desc: 'Ghostly lights drift out and hunt down foes.',
    base: { dmg: 14, cd: 1.4, amount: 2, speed: 1, pierce: 3, kb: 0.5 },
    levels: [
      { amount: 1, text: '{+1} wisp.' },
      { dmg: 4, text: 'Damage {+4}.' },
      { speed: 0.25, text: 'Wisps fly {+25%} faster.' },
      { amount: 1, text: '{+1} wisp.' },
      { pierce: 2, text: 'Pass through {+2} foes.' },
      { cd: -0.3, text: 'Summoned {faster}.' },
      { amount: 2, text: '{+2} wisps.' },
    ],
    evo: { into: 'faelights', with: 'luck' },
  },

  // ----------------------------- the Sorcerer's signature, then shared weapons
  fireball: {
    name: 'Fireball',
    icon: 'i_fireball',
    kind: 'fireball',
    desc: 'Hurls a fireball that explodes on impact.',
    base: { dmg: 16, cd: 1.45, amount: 1, area: 1, speed: 1, kb: 1.4 },
    levels: [
      { dmg: 6, text: 'Damage {+6}.' },
      { amount: 1, text: '{+1} fireball.' },
      { area: 0.25, text: 'Explosion {+25%} larger.' },
      { dmg: 8, text: 'Damage {+8}.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { cd: -0.25, text: 'Casts {faster}.' },
      { area: 0.25, dmg: 8, text: 'Explosion {+25%}, damage {+8}.' },
    ],
    evo: { into: 'meteor', with: 'cooldown' },
  },
  lightning: {
    name: 'Lightning Strike',
    icon: 'i_lightning',
    kind: 'lightning',
    desc: 'Bolts fall from the sky on the toughest foes near you, stunning them.',
    base: { dmg: 15, cd: 2, amount: 1, area: 1, kb: 0.4, stun: 0.4 },
    levels: [
      { amount: 1, text: '{+1} bolt.' },
      { dmg: 6, text: 'Damage {+6}.' },
      { area: 0.25, text: 'Splash {+25%} wider.' },
      { amount: 1, text: '{+1} bolt.' },
      { dmg: 8, text: 'Damage {+8}.' },
      { cd: -0.35, text: 'Strikes {faster}.' },
      { stun: 0.3, area: 0.25, text: 'Stun {+0.3s}, splash {+25%}.' },
    ],
    evo: { into: 'thunderstorm', with: 'amount' },
  },
  chain: {
    name: 'Chain Lightning',
    icon: 'i_chain',
    kind: 'chain',
    desc: 'Sparks leap from you to the nearest foe and arc on from foe to foe.',
    base: { dmg: 24, cd: 1.3, amount: 1, chains: 3, area: 1, kb: 0.4 },
    levels: [
      { chains: 1, text: 'Arcs to {+1} more foe.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { amount: 1, text: '{+1} chain.' },
      { chains: 2, text: 'Arcs to {+2} more foes.' },
      { dmg: 7, text: 'Damage {+7}.' },
      { cd: -0.3, text: 'Sparks {faster}.' },
      { amount: 1, chains: 1, text: '{+1} chain, {+1} arc.' },
    ],
    evo: { into: 'stormlash', with: 'cooldown' },
  },
  frost: {
    name: 'Frost Nova',
    icon: 'i_frost',
    kind: 'frost',
    desc: 'Ice shards burst outward and chill foes. Every tenth shard freezes solid.',
    // freeze: the chance a shard freezes what it strikes; until it has one, every tenth shard
    // freezes for sure (game/weapons.js KINDS.frost; WB-5, 22 November 2026).
    base: { dmg: 15, cd: 2.6, amount: 6, speed: 1, pierce: 1, slow: 0.45, freeze: 0, kb: 0.5 },
    levels: [
      { amount: 2, text: '{+2} shards.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { pierce: 1, text: 'Pierce {+1}.' },
      { amount: 2, text: '{+2} shards.' },
      { freeze: 0.12, text: 'Every shard: {12%} chance to freeze solid.' },
      { dmg: 6, cd: -0.3, text: 'Damage {+6}, bursts faster.' },
      { amount: 3, freeze: 0.08, text: '{+3} shards, freeze {+8%}.' },
    ],
    evo: { into: 'frozenheart', with: 'vitality' },
  },
  arcane: {
    name: 'Arcane Ray',
    icon: 'i_arcane',
    kind: 'arcane',
    desc: 'A ray of pure force sears through every foe in its line.',
    base: { dmg: 14, cd: 1.8, amount: 1, area: 1, kb: 0.5 },
    levels: [
      { dmg: 4, text: 'Damage {+4}.' },
      { amount: 1, text: '{+1} ray.' },
      { area: 0.2, text: 'Rays reach {+20%} farther.' },
      { dmg: 4, text: 'Damage {+4}.' },
      { cd: -0.3, text: 'Casts {faster}.' },
      { amount: 1, area: 0.15, text: '{+1} ray, reach {+15%}.' },
      { dmg: 5, cd: -0.15, text: 'Damage {+5}, casts faster.' },
    ],
    evo: { into: 'prismatic', with: 'area' },
  },

  // ------------------------------- the Shadow's signature, then shared weapons
  daggers: {
    name: 'Shadow Blade',
    icon: 'i_shadowblade',
    kind: 'daggers',
    desc: 'Spinning blades seek the nearest foe and cut through all in their path.',
    base: { dmg: 8, cd: 0.6, amount: 1, speed: 1, pierce: 99, kb: 0.4 },
    levels: [
      { amount: 1, text: '{+1} blade.' },
      { dmg: 2, text: 'Damage {+2}.' },
      { speed: 0.2, text: 'Blades fly {+20%} faster and farther.' },
      { amount: 1, text: '{+1} blade.' },
      { dmg: 3, cd: -0.08, text: 'Damage {+3}, thrown faster.' },
      { amount: 1, speed: 0.15, text: '{+1} blade, fly {+15%} faster.' },
      { dmg: 2, text: 'Damage {+2}.' },
    ],
    evo: { into: 'shadowstrike', with: 'movespeed' },
  },
  flask: {
    name: 'Firebomb Flask',
    icon: 'i_flask',
    kind: 'flask',
    desc: 'Shatters into a pool of burning oil.',
    base: { dmg: 7, cd: 3, amount: 1, area: 1, dur: 2.5, tick: 0.35 },
    levels: [
      { amount: 1, text: '{+1} flask.' },
      { area: 0.2, text: 'Pools {+20%} larger.' },
      { dur: 0.5, dmg: 2, text: 'Burns {+0.5s} longer, damage {+2}.' },
      { amount: 1, text: '{+1} flask.' },
      { area: 0.2, text: 'Pools {+20%} larger.' },
      { dmg: 3, cd: -0.4, text: 'Damage {+3}, thrown faster.' },
      { amount: 1, dur: 0.5, text: '{+1} flask, burns {+0.5s} longer.' },
    ],
    evo: { into: 'hellfire', with: 'duration' },
  },
  caltrops: {
    name: 'Caltrops',
    icon: 'i_caltrops',
    kind: 'caltrops',
    desc: 'Iron spikes scattered behind you cut and slow whatever follows.',
    base: { dmg: 9, cd: 2.2, amount: 1, area: 1, dur: 4, tick: 0.5, slow: 0.4, kb: 0 },
    levels: [
      { dmg: 3, text: 'Damage {+3}.' },
      { amount: 1, text: '{+1} scatter.' },
      { area: 0.2, text: 'Scatter {+20%} wider.' },
      { dur: 1, slow: 0.05, text: 'Lie {+1s} longer, slow harder.' },
      { amount: 1, dmg: 3, text: '{+1} scatter, damage {+3}.' },
      { cd: -0.4, text: 'Thrown {faster}.' },
      { dmg: 4, text: 'Damage {+4}.' },
    ],
    evo: { into: 'razorfield', with: 'luck' },
  },

  leech: {
    name: 'Leech Chains',
    icon: 'i_leech',
    kind: 'leech',
    desc: 'Chains latch onto the nearest foes and drain them, mending you a little with every tick.',
    // dur: how long a chain holds; area: its reach; heal: the share of your health a tick mends.
    base: { dmg: 10, cd: 1.5, amount: 4, area: 1, dur: 3, tick: 0.4, heal: 0.003 },
    levels: [
      { dmg: 4, text: 'Damage {+4}.' },
      { area: 0.15, text: 'Chains reach {+15%} farther.' },
      { amount: 1, dur: 0.5, text: '{+1} chain, chains hold {+0.5s} longer.' },
      { dmg: 6, cd: -0.3, text: 'Damage {+6}, cast faster.' },
      { heal: 0.0005, text: 'Each tick mends {a little more}.' },
      { area: 0.15, dur: 0.5, text: 'Reach {+15%}, hold {+0.5s} longer.' },
      { dmg: 8, tick: -0.05, text: 'Damage {+8}, drain faster.' },
    ],
    evo: { into: 'tether', with: 'regen' },
  },
  spores: {
    name: 'Puffcap Spores',
    icon: 'i_spores',
    kind: 'spores',
    desc: 'Mushrooms sprout where foes fall. A foe that treads on one is confused and poisoned in its spores.',
    // chance: of a mushroom where a foe dies; cap: most on the map at once; dur: the confusion.
    base: { dmg: 8, cd: 5, amount: 2, area: 1, dur: 2, chance: 0.1, cap: 8 },
    levels: [
      { chance: 0.03, text: 'Foes leave mushrooms {more often}.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { area: 0.2, text: 'Puffs {+20%} larger.' },
      { amount: 1, cap: 2, text: '{+1} mushroom per cast, {+2} on the map.' },
      { dur: 0.5, text: 'Confused {+0.5s} longer.' },
      { dmg: 7, chance: 0.03, text: 'Damage {+7}, mushrooms {more often}.' },
      { amount: 1, cap: 2, area: 0.15, text: '{+1} mushroom, {+2} on the map, puffs {+15%} larger.' },
    ],
    evo: { into: 'fairyring', with: 'luck' },
  },
  hex: {
    name: 'Hex Hourglass',
    icon: 'i_hex',
    kind: 'hex',
    desc: 'Curses the toughest foes near you. When the curse ends they take a share of all they suffered, and as it ends or they fall, part of that bursts on those about them.',
    // dur: how long a curse records; share: of the damage recorded, struck again as one blow when it
    // ends; spill: how much of that share bursts on the foes about it as it ends or the foe falls
    // (HEX_BURST, Game.hexBurst; the review of 22 November 2026: in a horde its foes fell first and
    // it paid nothing). Measured on tools/dps.mjs beside the Arcane Ray, the wall's uplift: about 28%
    // at level 8 (5% before) and Doom's 88% (16%); the boss's as it was (no neighbours).
    base: { cd: 5, amount: 2, area: 1, dur: 3, share: 0.4, spill: 0.6 },
    levels: [
      { share: 0.05, text: 'Struck again for {+5%} more.' },
      { amount: 1, text: '{+1} curse per cast.' },
      { cd: -0.5, text: 'Cast {faster}.' },
      { share: 0.05, dur: 0.5, text: 'Share {+5%}, curses last {+0.5s}.' },
      { amount: 1, text: '{+1} curse per cast.' },
      { area: 0.25, cd: -0.4, text: 'Reach {+25%}, cast faster.' },
      { share: 0.1, text: 'Struck again for {+10%} more.' },
    ],
    evo: { into: 'doom', with: 'duration' },
  },

  gale: {
    name: 'Gale Horn',
    icon: 'i_gale',
    kind: 'gale',
    desc: 'A blast of the horn blows the horde far back; the strong stand firm.',
    base: { dmg: 50, cd: 3.8, area: 1, arc: 0.8, push: 700, bump: 8 },
    levels: [
      { dmg: 40, text: 'Damage {+40}.' },
      { area: 0.2, text: 'The gust reaches {+20%} farther.' },
      { arc: 0.15, text: 'The gust spreads {wider}.' },
      { cd: -0.6, text: 'Sounds {faster}.' },
      { push: 250, bump: 6, dmg: 30, text: 'Blows foes {farther}, collisions {+6}, damage {+30}.' },
      { dmg: 60, text: 'Damage {+60}.' },
      { cd: -0.6, arc: 0.15, text: 'Sounds faster, the gust spreads wider.' },
    ],
    evo: { into: 'tempest', with: 'movespeed' },
  },
  hook: {
    name: 'Grappling Hook',
    icon: 'i_hook',
    kind: 'hook',
    desc: 'A barbed hook flies at the farthest foe, then rips back through all on its line.',
    base: { dmg: 7, cd: 3.2, amount: 1, area: 1, bleed: 3, dur: 3 },
    levels: [
      { dmg: 4, text: 'Damage {+4}.' },
      { area: 0.2, text: 'The hook flies {+20%} farther.' },
      { bleed: 2, text: 'Bleeds {+2} a second.' },
      { cd: -0.4, text: 'Thrown {faster}.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { dur: 1, bleed: 2, text: 'Bleeds {+1s} longer, {+2} a second.' },
      { amount: 1, dmg: 4, text: '{+1} hook, damage {+4}.' },
    ],
    evo: { into: 'kraken', with: 'armor' },
  },
  hollow: {
    name: 'Grave Hollow',
    icon: 'i_hollow',
    kind: 'hollow',
    desc: 'A pit opens in the thick of the horde, draws it in, then caves in.',
    base: { dmg: 15, cd: 5, area: 1, dur: 2, pull: 70 },
    levels: [
      { dmg: 12, text: 'Damage {+12}.' },
      { area: 0.2, text: 'The pit {widens} {20%}.' },
      { pull: 20, text: 'Pulls {harder}.' },
      { cd: -0.6, text: 'Opens {faster}.' },
      { dmg: 16, text: 'Damage {+16}.' },
      { dur: 0.5, text: 'Holds {+0.5s} longer.' },
      { area: 0.15, dmg: 18, text: 'The pit widens {15%}, damage {+18}.' },
    ],
    evo: { into: 'abyss', with: 'magnet' },
  },
  bell: {
    name: 'Banshee Bell',
    icon: 'i_bell',
    kind: 'bell',
    desc: 'A toll rings out and sends the horde running from you.',
    base: { dmg: 10, cd: 4, area: 1, fear: 1.5 },
    levels: [
      { dmg: 14, text: 'Damage {+14}.' },
      { area: 0.2, text: 'The toll carries {+20%} farther.' },
      { fear: 0.3, text: 'Foes flee {0.3s} longer.' },
      { cd: -0.5, text: 'Tolls {faster}.' },
      { dmg: 20, text: 'Damage {+20}.' },
      { area: 0.15, text: 'The toll carries {+15%} farther.' },
      { fear: 0.3, cd: -0.3, text: 'Foes flee {0.3s} longer, tolls faster.' },
    ],
    evo: { into: 'knell', with: 'vitality' },
  },

  // Four shared weapons of 22 October 2026 (game/weapons-light.js).
  // The Lantern: dmg a tick, tick, speed (the beam's turn), area (its reach); amount: its beams.
  lantern: {
    name: 'Lighthouse Lantern',
    icon: 'i_lantern',
    kind: 'lantern',
    desc: 'A beam of lantern light sweeps slowly round you, burning all it touches.',
    base: { dmg: 5, amount: 1, area: 1, speed: 1, tick: 0.3 },
    levels: [
      { dmg: 4, text: 'Damage {+4}.' },
      { area: 0.15, text: 'Beam {+15%} longer and wider.' },
      { speed: 0.2, text: 'Sweeps {+20%} faster.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { tick: -0.05, text: 'Burns {faster}.' },
      { area: 0.15, text: 'Beam {+15%} longer and wider.' },
      { dmg: 7, text: 'Damage {+7}.' },
    ],
    evo: { into: 'beacon', with: 'cooldown' },
  },
  // The Runestone: dur, how long a stone bounces; pierce 99, through everything.
  runestone: {
    name: 'Runestone',
    icon: 'i_runestone',
    kind: 'runestone',
    desc: 'A glowing stone flies at a foe and bounces off the edges of the screen, piercing all.',
    base: { dmg: 12, cd: 3.2, amount: 1, speed: 1, dur: 3.5, pierce: 99, kb: 0.4 },
    levels: [
      { dmg: 4, text: 'Damage {+4}.' },
      { dur: 0.8, text: 'Bounces {+0.8s} longer.' },
      { speed: 0.2, text: 'Flies {+20%} faster.' },
      { amount: 1, text: '{+1} stone.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { dur: 0.8, cd: -0.4, text: 'Bounces {+0.8s} longer, cast faster.' },
      { dmg: 6, text: 'Damage {+6}.' },
    ],
    evo: { into: 'runestorm', with: 'projspeed' },
  },
  // The Scythe: exec, the share of health under which a mortal foe (no boss, champion or lord) is
  // taken outright. Slow and wide where the Longsword is quick and short (SCYTHE in weapons-light.js).
  scythe: {
    name: "Reaper's Scythe",
    icon: 'i_scythe',
    kind: 'scythe',
    desc: "A reaper's slow, wide sweep all the way round you; foes it leaves under 15% health are reaped outright.",
    base: { dmg: 16, cd: 5, area: 1, speed: 1, kb: 0.4, exec: 0.15 },
    levels: [
      { dmg: 10, text: 'Damage {+10}.' },
      { area: 0.15, text: 'Area {+15%}.' },
      { exec: 0.02, text: 'Reaps foes under {17%} health.' },
      { cd: -0.8, text: 'Sweeps {faster}.' },
      { dmg: 14, text: 'Damage {+14}.' },
      { exec: 0.03, text: 'Reaps foes under {20%} health.' },
      { dmg: 18, area: 0.15, text: 'Damage {+18}, area {+15%}.' },
    ],
    evo: { into: 'harvest', with: 'growth' },
  },
  starfall: {
    name: 'Starfall',
    icon: 'i_starfall',
    kind: 'starfall',
    desc: 'Small stars fall on foes in sight, each a small blow where it lands.',
    base: { dmg: 8, cd: 1.6, amount: 2, area: 1, kb: 0.3 },
    levels: [
      { dmg: 3, text: 'Damage {+3}.' },
      { amount: 1, text: '{+1} star.' },
      { area: 0.15, text: 'Area {+15%}.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { amount: 1, text: '{+1} star.' },
      { cd: -0.3, text: 'Falls {faster}.' },
      { amount: 1, dmg: 4, text: '{+1} star, damage {+4}.' },
    ],
    evo: { into: 'comet', with: 'amount' },
  },

  // -------------------------------------------- the Necromancer's two signatures
  raise: {
    name: 'Raise Dead',
    icon: 'i_raise',
    kind: 'summon',
    desc: 'Skeletons claw out of the earth to fight for you, the foes at your feet first.',
    // HB-9 (22 November 2026): skeletons that hold the line early (22 damage at level 1, was 16;
    // two thirds of his Veteran nights ended at the second wave, Miasma clearing the horde alone).
    // Level 8 stays 28: Legion of the Damned must beat it on every stat and sits at the top of its
    // band already. So two damage cards of +3 and a last level of a skeleton alone, not three
    // cards of a dull +2. Since the second balance round (23 November 2026) the raised dead take a
    // foe at his feet first, and a skeleton's swing strikes one more foe for half its blow
    // (game/minions.js GUARD, SKELETON_CLEAVE): the horde was half the anchors' (band L1 2.08 to
    // 2.43, L8 1.53 to 1.80, the horde 0.67 / 0.59 to 0.85 / 0.80), and on Elite with the full
    // Armory piles of Bog Slimes reached him (0.63 of the roster's median over 24 seeds; 0.85).
    base: { dmg: 22, cd: 3.4, amount: 2, dur: 9, speed: 1, kb: 0.6 },
    levels: [
      { amount: 1, text: '{+1} skeleton per call.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { dur: 2, text: 'Skeletons last {+2s}.' },
      { amount: 1, text: '{+1} skeleton per call.' },
      { dmg: 3, cd: -0.5, text: 'Damage {+3}, raised faster.' },
      { dur: 2, speed: 0.2, text: 'Last {+2s}, move {+20%} faster.' },
      { amount: 1, text: '{+1} skeleton per call.' },
    ],
    evo: { into: 'legion', with: 'growth' },
  },
  miasma: {
    name: 'Miasma',
    icon: 'i_miasma',
    kind: 'miasma',
    desc: 'A poison cloud hangs about you, slowing foes in it, and seeps from your steps.',
    // dmg and tick: the cloud's; the trail's pools do three quarters of it, a little faster.
    // dur: how long the trail lingers; dot: poison a second, for a moment after each touch.
    // The balance round (23 November 2026): a cloud 35% wider and harder poison at every level (it
    // was dmg 3, area 1, dot 1; level 8 dmg 9, dot 8), as the Necromancer fell to the opening bats
    // and slimes on Elite at 0.54 of the roster's median, and only more damage moved him. Its second
    // round: slow, foes in the cloud walk that much slower (effects.js Aura), as piles of Bog Slimes
    // still reached him on Elite before the poison or his skeletons could kill them (0.63).
    base: { dmg: 3.5, area: 1.35, tick: 0.55, kb: 0, dur: 2.5, dot: 1.5, slow: 0.3 },
    levels: [
      { area: 0.15, text: 'Cloud {+15%} wider.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { dur: 1, text: 'Trail lingers {+1s} longer.' },
      { tick: -0.08, text: 'Poison ticks {faster}.' },
      { dot: 8, text: 'Poison {+8} damage a second.' },
      { area: 0.15, dmg: 5, text: 'Cloud {+15%} wider, damage {+5}.' },
      { dot: 7, tick: -0.07, text: 'Poison {+7} a second, ticks faster.' },
    ],
    evo: { into: 'pestilence', with: 'regen' },
  },

  // ---------------------------------- the four of 20 October 2026: one signature each
  // The Paladin's. A pillar of light on the mightiest foe in reach (a boss, a crypt's lord, a
  // champion, else the one with the most health), a splash round it; all it burns is Branded for
  // BRAND_TIME s: every blow on it, anyone's, does `brand` more (Game.hitEnemy).
  smite: {
    name: 'Smite',
    icon: 'i_smite',
    kind: 'smite',
    desc: 'Pillars of holy light strike the mightiest foes near and brand all they burn: +15% damage from every blow for 3s.',
    // HB-4 (22 November 2026): two pillars from the start, each lighter, so the opening crowd
    // thins before it reaches her (she fell before 1:15 in 13 of 24 Veteran runs with one). Level
    // 8 is as it was: 56 damage, three pillars.
    base: { dmg: 18, cd: 1.35, amount: 2, area: 1, kb: 0.6, brand: 0.15 },
    levels: [
      { dmg: 8, text: 'Damage {+8}.' },
      { area: 0.25, text: 'Splash {+25%} wider.' },
      { dmg: 8, text: 'Damage {+8}.' },
      { dmg: 10, text: 'Damage {+10}.' },
      { cd: -0.25, text: 'Strikes {faster}.' },
      { amount: 1, area: 0.2, text: '{+1} pillar, splash {+20%}.' },
      { dmg: 12, text: 'Damage {+12}.' },
    ],
    evo: { into: 'judgement', with: 'vitality' },
  },
  // The Druid's. Not Bramble's line of thorns from the hero, piercing all on its way: a root
  // tunnels unseen under the ground to the nearest foe, striking nothing on its way, and bursts up
  // round it, holding (rooting) every foe in its grip for `hold` s; a boss or a crypt's lord is
  // only slowed. `speed`: how fast it tunnels.
  roots: {
    name: 'Snaring Roots',
    icon: 'i_roots',
    kind: 'roots',
    desc: 'A root tunnels to the nearest foe and bursts up round it, holding fast all it grips.',
    base: { dmg: 28, cd: 1.6, amount: 1, area: 1, hold: 1, speed: 1, kb: 0 },
    levels: [
      { dmg: 12, text: 'Damage {+12}.' },
      { area: 0.2, text: 'Grip {+20%} wider.' },
      { amount: 1, text: '{+1} root.' },
      { hold: 0.3, text: 'Holds {+0.3s} longer.' },
      { dmg: 16, cd: -0.25, text: 'Damage {+16}, grows faster.' },
      { area: 0.2, hold: 0.2, text: 'Grip {+20%}, holds longer.' },
      { dmg: 24, text: 'Damage {+24}.' },
    ],
    evo: { into: 'worldroot', with: 'duration' },
  },
  // The Berserker's. He leaps on a foe ahead of him (a short, quick hop that never crosses a wall
  // or a trunk: weapons.js KINDS.leap) and chops all round where he lands; with no foe ahead in
  // reach he chops round his feet. `amount`: chops a landing.
  twinaxes: {
    name: 'Twin Axes',
    icon: 'i_twinaxes',
    kind: 'leap',
    desc: 'Ylva leaps at a foe ahead and swings both axes around her landing spot.',
    base: { dmg: 15, cd: 1.1, amount: 1, area: 1, kb: 1.2 },
    levels: [
      { dmg: 9, text: 'Damage {+9}.' },
      { area: 0.2, text: 'Chops {+20%} wider.' },
      { cd: -0.15, text: 'Leaps {faster}.' },
      { dmg: 10, text: 'Damage {+10}.' },
      { area: 0.15, text: 'Chops {+15%} wider.' },
      { dmg: 8, cd: -0.15, text: 'Damage {+8}, leaps faster.' },
      { dmg: 11, area: 0.15, text: 'Damage {+11}, chops wider.' },
    ],
    evo: { into: 'bloodstorm', with: 'might' },
  },
  // The Witch Hunter's. Not the Ranger's bow, which looses along her facing, nor the Shadow's
  // blades, which seek the nearest foe and cut through all: a heavy, aimed bolt at the nearest
  // of the wicked in reach (a boss, a lord, a champion, a cultist), else the nearest foe;
  // through `pierce` more, `bane` more on the wicked.
  crossbow: {
    name: 'Silver Crossbow',
    icon: 'i_crossbow',
    kind: 'crossbow',
    desc: 'Heavy silver bolts at the wicked first; they pierce, and bite deeper into the strong.',
    base: { dmg: 32, cd: 1, amount: 1, speed: 1, pierce: 6, kb: 1, bane: 0.25 },
    levels: [
      { dmg: 5, text: 'Damage {+5}.' },
      { pierce: 1, text: 'Bolts pierce {+1} foe.' },
      { dmg: 4, text: 'Damage {+4}.' },
      { amount: 1, text: '{+1} bolt.' },
      { dmg: 5, text: 'Damage {+5}.' },
      { cd: -0.15, speed: 0.25, text: 'Reloads faster, bolts {+25%} faster.' },
      { dmg: 6, text: 'Damage {+6}.' },
    ],
    evo: { into: 'purifier', with: 'projspeed' },
  },

  // ------------------------------------------------------------- evolutions
  excalibur: {
    name: 'Excalibur',
    icon: 'i_excalibur',
    kind: 'sword',
    evolved: true,
    desc: 'Holy blade. Every swing hurls a wave of light.',
    // 52 a blow since the second balance round (23 November 2026; 58): with it the Knight won 19
    // of 24 Veteran nights with half the Armory, the most of anyone (band 2.63 to 2.45).
    base: { dmg: 52, cd: 0.7, amount: 4, area: 1.55, kb: 1.8, wave: 1 },
  },
  whirlwind: {
    name: 'Whirlwind',
    icon: 'i_whirlwind',
    kind: 'spiral',
    evolved: true,
    desc: 'A storm of axes spirals out from you.',
    base: { dmg: 56, cd: 1.25, amount: 8, area: 1.4, pierce: 99, kb: 1.4 },
  },
  aegis: {
    name: 'Aegis',
    icon: 'i_aegis',
    kind: 'blades',
    evolved: true,
    desc: 'Six eternal golden blades cut through enemies as they circle you.',
    base: { dmg: 24, cd: 0.1, amount: 6, area: 1.35, speed: 1.6, eternal: 1, kb: 1.6, tick: 0.35, golden: 1 },
  },
  sanctuary: {
    name: 'Sanctuary',
    icon: 'i_sanctuary',
    kind: 'aura',
    evolved: true,
    desc: 'Sacred ground that heals you and slows the wicked.',
    base: { dmg: 30, area: 1.75, tick: 0.35, kb: 0.9, heal: 1, slow: 0.35 },
  },
  stormstring: {
    name: 'Stormstring',
    icon: 'i_stormstring',
    kind: 'bow',
    evolved: true,
    desc: 'Arrows of wind fly straight and pierce all.',
    base: { dmg: 160, cd: 0.45, amount: 8, speed: 1.5, pierce: 99, kb: 1.2 },
  },
  lodestar: {
    name: 'Lodestar',
    icon: 'i_lodestar',
    kind: 'glaive',
    evolved: true,
    desc: 'Star-glaives sweep out in every direction and drag gems home with them.',
    base: { dmg: 40, cd: 1.3, amount: 6, area: 1.5, speed: 1.25, kb: 1.2, ring: 1, pull: 1 },
  },
  briarheart: {
    name: 'Briarheart',
    icon: 'i_briarheart',
    kind: 'thorns',
    evolved: true,
    desc: 'Iron thorns erupt in every direction and slow all they pierce.',
    base: { dmg: 70, cd: 1.3, amount: 6, area: 1.35, len: 14, slow: 0.75, kb: 0.4, ring: 1 },
  },
  faelights: {
    name: 'Fae Lanterns',
    icon: 'i_faelights',
    kind: 'wisp',
    evolved: true,
    desc: 'Lucky fae lights hunt without rest and strike weak points.',
    base: { dmg: 22, cd: 0.9, amount: 7, speed: 1.4, pierce: 9, kb: 0.8, critBonus: 0.3, fae: 1 },
  },
  meteor: {
    name: 'Meteor Storm',
    icon: 'i_meteor',
    kind: 'meteor',
    evolved: true,
    desc: 'Meteors crash from the sky, leaving burning craters.',
    base: { dmg: 55, cd: 1.1, amount: 4, area: 1.6, speed: 1.2, kb: 2, dur: 2, tick: 0.35 },
  },
  thunderstorm: {
    name: 'Thunderstorm',
    icon: 'i_thunderstorm',
    kind: 'lightning',
    evolved: true,
    desc: 'A storm of strikes: the sky hammers many foes at once, stunning them.',
    base: { dmg: 30, cd: 1.1, amount: 6, area: 1.9, kb: 0.8, stun: 1 },
  },
  stormlash: {
    name: 'Storm Lash',
    icon: 'i_stormlash',
    kind: 'chain',
    evolved: true,
    desc: 'The sparks fork into two chains that arc far and wide.',
    base: { dmg: 55, cd: 0.8, amount: 4, chains: 9, area: 1.4, kb: 0.7, fork: 1 },
  },
  frozenheart: {
    name: 'Frozen Heart',
    icon: 'i_frozenheart',
    kind: 'frost',
    evolved: true,
    desc: 'Shards freeze foes solid; the frozen shatter violently.',
    base: { dmg: 32, cd: 1.8, amount: 16, speed: 1.15, pierce: 3, slow: 0.6, freeze: 1, kb: 0.6, shatter: 1 },
  },
  prismatic: {
    name: 'Prismatic Ray',
    icon: 'i_prismatic',
    kind: 'arcane',
    evolved: true,
    desc: 'Rays split on the first foe they strike and leap to the next.',
    base: { dmg: 36, cd: 1.1, amount: 5, area: 1.6, kb: 0.7, split: 1 },
  },
  shadowstrike: {
    name: 'Shadowstrike',
    icon: 'i_shadowstrike',
    kind: 'daggers',
    evolved: true,
    desc: 'Spinning blades fly in every direction, through all, seeking weak points.',
    base: { dmg: 20, cd: 0.32, amount: 8, speed: 1.45, pierce: 99, kb: 0.6, radial: 1, critBonus: 0.25 },
  },
  hellfire: {
    name: 'Hellfire',
    icon: 'i_hellfire',
    kind: 'flask',
    evolved: true,
    desc: 'Blue flames that creep after your foes.',
    base: { dmg: 19, cd: 2.4, amount: 5, area: 1.8, dur: 5, tick: 0.3, creep: 1 },
  },
  razorfield: {
    name: 'Razor Field',
    icon: 'i_razorfield',
    kind: 'caltrops',
    evolved: true,
    desc: 'A wide field of razors cuts the slowed horde; its crits cut deeper.',
    base: { dmg: 24, cd: 1.5, amount: 4, area: 1.5, dur: 6, tick: 0.35, slow: 0.6, kb: 0, critDmg: 0.75 },
  },
  legion: {
    name: 'Legion of the Damned',
    icon: 'i_legion',
    kind: 'summon',
    evolved: true,
    desc: 'Death knights rise to cleave your foes, bursting in soul-fire as they fall.',
    base: { dmg: 29, cd: 2.8, amount: 6, dur: 14, speed: 1.25, kb: 1, knights: 1, burst: 1 },
  },
  pestilence: {
    name: 'Pestilence',
    icon: 'i_pestilence',
    kind: 'miasma',
    evolved: true,
    desc: 'A great plague cloud that slows foes in it; foes it kills burst into poison of their own.',
    base: { dmg: 24, area: 1.9, tick: 0.3, kb: 0, dur: 4, dot: 24, plague: 1, slow: 0.35 },
  },
  beacon: {
    name: 'Beacon',
    icon: 'i_beacon',
    kind: 'lantern',
    evolved: true,
    desc: 'Two opposite beams; foes they light take a quarter more from everything for a moment.',
    base: { dmg: 22, amount: 2, area: 1.5, speed: 1.3, tick: 0.22, mark: 0.25 },
  },
  runestorm: {
    name: 'Runestorm',
    icon: 'i_runestorm',
    kind: 'runestone',
    evolved: true,
    desc: 'Three stones; each breaks in two smaller ones on its first bounce.',
    base: { dmg: 34, cd: 2.2, amount: 3, speed: 1.35, dur: 6, pierce: 99, kb: 0.6, split: 1 },
  },
  harvest: {
    name: 'Harvest Moon',
    icon: 'i_harvest',
    kind: 'scythe',
    evolved: true,
    desc: 'Two moonlit blades reap foes under a quarter of their health, more as the night wears on, and every kill leaves extra XP.',
    base: { dmg: 150, cd: 3.2, area: 1.6, speed: 1.3, kb: 0.6, exec: 0.25, execGrow: 0.01, execMax: 0.4, reap: 0.5, blades: 2 },
  },
  comet: {
    name: 'Comet Shower',
    icon: 'i_comet',
    kind: 'starfall',
    evolved: true,
    desc: 'A steady rain of great stars falls on the horde.',
    base: { dmg: 22, cd: 1, amount: 8, area: 1.4, kb: 0.5, comet: 1 },
  },
  judgement: {
    name: 'Judgement',
    icon: 'i_judgement',
    kind: 'smite',
    evolved: true,
    desc: 'A volley of pillars on the mightiest foes; their brand burns deeper: +25% damage from every blow for 3s.',
    base: { dmg: 64, cd: 0.95, amount: 5, area: 1.7, kb: 0.8, brand: 0.25 },
  },
  worldroot: {
    name: 'World Root',
    icon: 'i_worldroot',
    kind: 'roots',
    evolved: true,
    desc: 'Three great roots burst up under the horde and hold it long.',
    // 155 a root since the second balance round (23 November 2026; 170, band 2.58 to 2.43): the
    // Druid who evolved it on Elite with the full Armory won 8 of 14 nights (heroes.js druid).
    base: { dmg: 155, cd: 1.1, amount: 3, area: 1.6, hold: 2.2, speed: 1.3, kb: 0 },
  },
  bloodstorm: {
    name: 'Bloodstorm',
    icon: 'i_bloodstorm',
    kind: 'leap',
    evolved: true,
    desc: 'Ylva chops twice in a wide circle on landing. Each kill heals her a little, at most 1% of her health a second.',
    base: { dmg: 60, cd: 0.65, amount: 2, area: 1.8, kb: 1.4, heal: 1 },
  },
  tether: {
    name: 'Blood Tether',
    icon: 'i_tether',
    kind: 'leech',
    evolved: true,
    desc: 'Seven chains drink deep; one that snaps or whose foe dies bursts in blood.',
    base: { dmg: 42, cd: 1, amount: 7, area: 1.6, dur: 4.5, tick: 0.3, heal: 0.0045, burst: 1 },
  },
  fairyring: {
    name: 'Fairy Ring',
    icon: 'i_fairyring',
    kind: 'spores',
    evolved: true,
    desc: 'Mushrooms spring up in rings with wide puffs; a confused foe that falls seeds another.',
    base: { dmg: 72, cd: 2.6, amount: 5, area: 1.6, dur: 3.5, chance: 0.26, cap: 16, ring: 1, chain: 1 },
  },
  doom: {
    name: 'Doom',
    icon: 'i_doom',
    kind: 'hex',
    evolved: true,
    desc: 'Many curses, paid again almost in full and bursting on those about them; a cursed foe that falls spreads its curse to two more.',
    base: { cd: 3, amount: 5, area: 1.6, dur: 4, share: 0.85, spread: 2, spill: 0.62 },
  },
  purifier: {
    name: 'Purifier',
    icon: 'i_purifier',
    kind: 'crossbow',
    evolved: true,
    desc: 'A burst of three bolts; each bursts in silver light on every foe it strikes.',
    base: { dmg: 53, cd: 0.84, amount: 3, speed: 1.3, pierce: 8, kb: 1.2, bane: 0.3, nova: 1 },
  },
  tempest: {
    name: 'Tempest',
    icon: 'i_tempest',
    kind: 'gale',
    evolved: true,
    desc: 'A gale in every direction; the horde is hurled back and slowed.',
    base: { dmg: 200, cd: 2.4, area: 1.6, arc: 3.14, push: 1250, bump: 24, slow: 0.5 },
  },
  kraken: {
    name: 'Kraken Chains',
    icon: 'i_kraken',
    kind: 'hook',
    evolved: true,
    desc: 'Three hooks at once; a foe bleeding from two of them bleeds double.',
    base: { dmg: 40, cd: 2.2, amount: 3, area: 1.6, bleed: 12, dur: 5, twin: 1 },
  },
  abyss: {
    name: 'Abyss',
    icon: 'i_abyss',
    kind: 'hollow',
    evolved: true,
    desc: 'A vast pit that drags in the horde and every gem lying near, then caves in.',
    base: { dmg: 175, cd: 3.4, area: 1.9, dur: 3.2, pull: 130, drag: 1 },
  },
  knell: {
    name: 'Death Knell',
    icon: 'i_knell',
    kind: 'bell',
    evolved: true,
    desc: 'A great toll; the fleeing leave echoes that cut whoever follows.',
    base: { dmg: 70, cd: 2.4, area: 1.9, fear: 2.8, echo: 1 },
  },
};
// The fusions (data/fusions.js), each two evolutions as one, after every weapon so nothing before
// them moves.
Object.assign(WEAPONS, FUSION_WEAPONS);
