// What a level-up card tells (ui/levelup.js), and what a chest's screen takes of it (ui/chest.js):
// its name, icon, text, tag and colour, its evolution, its change in numbers as this hero has it,
// and a line on its synergy, reaction or fusion. Read from the game; nothing drawn.
import { evolvedFrom } from '../game/chests.js';
import { heroStats } from '../game/weapons.js';
import { WEAPONS, MAX_WEAPON_LEVEL, RANDOM_EVOLUTION } from '../data/weapons.js';
import { PASSIVES, FILLERS, BLESSING, OVERCHARGE, overDamage } from '../data/passives.js';
import { cardReaction } from '../data/reactions.js';
import { PROGRESS, needText } from '../shared/profile.js';

// What a relic's lock asks, in words ('Survive 4:00 in one run'), or ''.
const relicNeed = (id) => {
  const l = PROGRESS.locks.find((x) => x.type === 'relic' && x.id === id);
  return l ? needText(l) : '';
};

// What a weapon card says of its evolution (Game.evoState), or null for one with none. Until a run
// before has made that evolution its relic is never named ("Evolves with a relic yet unknown");
// once known, whether the relic is owned, may still come (missing), or is blocked this run: still
// locked (and what opens it), banished, or no relic slot free. name and word: the stacked card's
// one line; line1 and line2: the tall card's two (short: line2 where it doesn't fit).
function evoHint(g, id) {
  const s = g.evoState(id);
  if (!s) return null;
  if (s.state === 'unknown') return { unknown: true, name: `Rank ${MAX_WEAPON_LEVEL} + pair + chest`, icon: null, word: 'unknown', line1: `Evolve at rank ${MAX_WEAPON_LEVEL}`, line2: 'Matching relic + chest', short: 'Pair + chest', color: '#8b9bb4' };
  const r = PASSIVES[s.relic], need = s.state === 'locked' ? relicNeed(s.relic) : '';
  const [word, line2, color, short] = {
    owned: ['owned', 'Partner owned', '#feae34'],
    open: ['missing', 'Partner missing', '#8b9bb4'],
    locked: [need ? `locked: ${need[0].toLowerCase()}${need.slice(1)}` : 'locked', need ? `Locked: ${need}` : 'Partner locked', '#f6757a', 'Partner locked'],
    banished: ['banished', 'Partner banished', '#f6757a'],
    full: ['no relic slot', 'No relic slot free', '#f6757a'],
  }[s.state];
  return { name: r.name, icon: r.icon, owned: s.state === 'owned', word, line2, short, color };
}

// What a card tells of the evolution it completes (Game.completesEvolution), as its gold back and
// its COMPLETES line: the evolution once a run before has made it (Game.evoKnown), else UNTOLD, as
// its name beside "Evolves with a relic yet unknown" would give away what the relic held is for. A
// weapon brought to the top with its relic held, or a Phoenix Heart, which evolves any, still has
// the gold back while the evolution is unknown (the next chest evolves it, and the HUD says EVOLVE
// READY once it is at hand), but its line says "COMPLETES ???". A new relic whose own pairing is
// the secret tells nothing, for a gold back would name it.
export const UNTOLD = '???';
export const toldCompletes = (g, c) => {
  const into = g.completesEvolution(c);
  if (into === RANDOM_EVOLUTION) return into;
  if (!into || g.evoKnown(evolvedFrom(into))) return into;
  return c.type === 'passive' && !PASSIVES[c.id].evolvesAny ? null : UNTOLD;
};
// The gold line of a card that completes an evolution (toldCompletes): its name, or ??? untold.
export const completesLine = (into) => `COMPLETES ${into === RANDOM_EVOLUTION ? 'RANDOM EVOLUTION' : into === UNTOLD ? UNTOLD : WEAPONS[into].name.toUpperCase()}`;

// A card's change in numbers, as this hero has it (cardChange): signed percent, a multiplier as
// percent, a whole number.
const pct = (v) => `${v < 0 ? '-' : '+'}${Math.round(Math.abs(v) * 100)}%`, mul = (v) => pct(v - 1), flat = (v) => `${Math.round(v)}`;
// A weapon level's main stat, the first of these the level changes: [key, label, as this hero has
// it, shown as]. Damage takes his might (Game.hitEnemy); the rest are his already (heroStats).
export const WEAPON_LINE = [
  ['dmg', 'Damage', (v, p) => v * p.might, flat],
  ['amount', 'Count', (v) => v, flat],
  ['cd', 'Cooldown', (v) => v, (v) => `${v.toFixed(2)}s`],
  ['area', 'Area', (v) => v, (v) => `${Math.round(v * 100)}%`],
  ['pierce', 'Pierce', (v) => v, flat],
  ['dur', 'Lasts', (v) => v, (v) => `${v.toFixed(1)}s`],
  ['speed', 'Speed', (v) => v, (v) => `${Math.round(v * 100)}%`],
];
// A relic's stat (the first of its PASSIVES stat) as the hero's own total: [label, from
// Player.derived, shown as]. His own multipliers are in it: the Knight's and the Paladin's
// regeneration, the Ranger's might, the Witch Hunter's Inquisition, the Paladin's healing.
export const RELIC_LINE = {
  might: ['Damage', (s) => s.might, mul],
  armor: ['Armor', (s) => s.armor, flat],
  maxHp: ['Max health', (s) => s.maxHp, flat],
  regen: ['Health a second', (s) => s.regen, (v) => v.toFixed(1)],
  cooldown: ['Cooldowns', (s) => s.cooldown, mul],
  area: ['Area', (s) => s.area, mul],
  projSpeed: ['Projectile speed', (s) => s.projSpeed, mul],
  duration: ['Effects last', (s) => s.duration, mul],
  speed: ['Move speed', (s) => s.speedMul, mul],
  magnet: ['Pickup range', (s) => s.magnet, flat],
  luck: ['Luck', (s) => s.luck, mul],
  bane: ['Damage to the strong', (s, p) => (1 + (p.hero.stats.bane || 0)) * (1 + s.huntBane), mul],
  torc: ['Low-health damage', (s) => s.torc, pct],
  thorns: ['Damage back', (s) => s.thorns, flat],
  dodge: ['Dodge', (s) => s.dodge, pct],
  ember: ['Burn chance', (s) => s.ember, pct],
  knock: ['Knockback', (s) => s.knock, pct],
  fang: ['Heals', (s) => s.fang * s.healMul, (v) => `${(v * 100).toFixed(1)}%`],
  amount: ['Extra projectiles', (s) => s.amount, flat],
  growth: ['Experience', (s) => s.growth, mul],
  wardReduction: ['Heavy hit guarded', (s) => s.wardReduction, pct],
  battleFury: ['Combat Fury', (s) => 1 + s.battleFury, mul],
  marchHeal: ['Walking heal', (s) => s.marchHeal, (v) => `${(v * 100).toFixed(1)}%`],
};
// The ranks a weapon card takes its weapon from and to as it fights: a worn grant of +1 rank (gear)
// fights each one rank above its learned level, up to 8, so the card's words and numbers are those of
// the rank it brings into play, not of the learned level.
function cardRanks(g, c) {
  const weapon = g.player.weapons?.find(w => w.id === c.id);
  return { from: weapon?.effectiveRank(c.level - 1) ?? c.level - 1, to: weapon?.effectiveRank(c.level) ?? c.level };
}

// One before → after line on an upgrade card, as this hero has it ("Damage 46 → 48 (+4%)",
// "Health a second 0.3 → 0.9"); null for a NEW weapon, a filler, or a relic with nothing to measure
// (the Phoenix Heart, Rimeheart).
export function cardChange(g, c) {
  const p = g.player;
  if (c.type === 'weapon') {
    const def = WEAPONS[c.id];
    if (c.isNew) return null;
    const { from, to } = cardRanks(g, c);
    // Learned rank 8 under a grant changes no number: what it brings is the evolution.
    if (to === from) return c.level >= MAX_WEAPON_LEVEL ? `Learned rank ${MAX_WEAPON_LEVEL}: evolves with its relic` : null;
    const lv = def.levels?.[to - 2];
    const row = lv && WEAPON_LINE.find(([k]) => k in lv);
    if (!row) return null;
    const [k, label, as, fmt] = row;
    const a = as(heroStats(def, from, p)[k], p);
    const b = as(heroStats(def, to, p)[k], p);
    return `${label} ${fmt(a)} → {${fmt(b)}}${k === 'dmg' && a > 0 ? ` (+${Math.round((b / a - 1) * 100)}%)` : ''}`;
  }
  if (c.type === 'passive') {
    const row = RELIC_LINE[Object.keys(PASSIVES[c.id].stat)[0]];
    if (!row) return null;
    const [label, of, fmt] = row;
    const next = new Map(p.passives).set(c.id, (p.passives.get(c.id) || 0) + 1);
    return `${label} ${fmt(of(p.derived(), p))} → {${fmt(of(p.derived(next), p))}}`;
  }
  return null;
}

// A card the hero's own perk makes count for more says so, "Synergy: Bulwark" in his colour (the
// perk's name before its colon). Only where the perk multiplies what the card gives: regeneration
// under a perk that multiplies it (the Knight's Bulwark, the Paladin's Devotion); a heal under one
// that multiplies every heal (the Paladin's Devotion: the Vampire Fang, the Roast Chicken); Hunter's
// Mark under the Witch Hunter's Inquisition, whose bane it multiplies (Game.hitEnemy); the
// Berserker's Torc under the Berserker's Bloodrage, both rising as his health falls. A hero's plain
// stat (the Ranger's might, the Sorcerer's cooldowns) only starts higher, so a relic of it is no
// synergy. Null for any other.
export function cardSynergy(g, c) {
  const h = g.player.hero, s = h.stats;
  const key = c.type === 'passive' ? Object.keys(PASSIVES[c.id].stat)[0] : c.type;
  const on = key === 'regen' ? (s.regenMul || 1) > 1 : key === 'fang' || key === 'heal' ? (s.healMul || 1) > 1 : key === 'bane' ? !!s.bane : key === 'torc' ? !!s.rage : false;
  return on && h.perk ? { text: `Synergy: ${h.perk.split(':')[0]}`, color: h.color } : null;
}

// A new weapon or relic that reacts with one the hero holds (data/reactions.js) says so on the same
// free line, "Shatter: Longsword" in the reaction's colour; the perk's synergy goes first where a
// relic has both.
export function cardReactionLine(g, c) {
  if (!c.isNew || (c.type !== 'weapon' && c.type !== 'passive')) return null;
  const p = g.player, held = p.weapons.map((w) => ({ id: w.id, name: WEAPONS[w.id].name }));
  for (const id of p.passives.keys()) held.push({ id, name: PASSIVES[id].name });
  return cardReaction(c.id, held);
}

// A weapon card of one that can fuse says so on the same free line (after a reaction's): "Fuses:
// ???" until a run in this browser has made that fusion (Game.fuseState, held or not, so nothing is
// given away), then its partner, bright while he holds it.
export function cardFusionLine(g, c) {
  if (c.type !== 'weapon') return null;
  const s = g.fuseState(c.id);
  return s && { text: `Fuses: ${s.state === 'unknown' ? UNTOLD : s.name}`, color: s.held ? '#fee761' : '#8b9bb4' };
}

// Whether a card would take the build's last free slot: 'weapon' or 'relic' for a new weapon or relic
// that fills the last of Game.maxWeapons or Game.maxRelics, else null: a new save's three relic slots
// can go on whatever is new and leave its first evolution's partner no room.
export function lastSlot(g, c) {
  if (!c.isNew) return null;
  const p = g.player;
  if (c.type === 'weapon') return p.weapons.length === g.maxWeapons - 1 ? 'weapon' : null;
  if (c.type === 'passive') return p.passives.size === g.maxRelics - 1 ? 'relic' : null;
  return null;
}

// What a card shows: its name, icon and text; its tag (a NEW weapon or relic, the last free slot it
// takes, or the level it brings) and colour; what it evolves with (evoHint); its change in numbers
// (cardChange); its synergy with the hero's perk (cardSynergy), a reaction with what he holds
// (cardReactionLine) or a fusion (cardFusionLine); and how many levels it has, for its pips (max: 0
// for a filler).
export function choiceInfo(g, c) {
  const p = g.player, last = lastSlot(g, c);
  if (c.type === 'weapon') {
    const def = WEAPONS[c.id];
    const { from, to } = cardRanks(g, c);
    const desc = c.isNew ? def.desc : to === from ? `Your gear already fights it at rank ${c.level}. Learning this rank lets it evolve.` : def.levels[to - 2]?.text || def.desc;
    const hint = def.evo ? evoHint(g, c.id) : null;
    return { name: def.name, icon: def.icon, desc, isNew: !!c.isNew, tag: last ? 'LAST WEAPON SLOT' : c.isNew ? 'NEW WEAPON' : `LV ${c.level}`, short: last ? 'LAST SLOT' : null, last: !!last, color: c.isNew ? '#0099db' : '#c0cbdc', hint, change: cardChange(g, c), synergy: cardReactionLine(g, c) || cardFusionLine(g, c), max: MAX_WEAPON_LEVEL };
  }
  if (c.type === 'passive') {
    const def = PASSIVES[c.id];
    let hint = null;
    // The weapon it evolves, only once that evolution is known (Game.evoKnown).
    for (const w of p.weapons) if (!p.noEvolve && !w.evolved && w.def.evo && w.def.evo.with === c.id && g.evoKnown(w.id)) hint = { name: w.def.name, icon: w.def.icon, owned: true, word: 'evolves', line2: 'Evolves it', color: '#feae34' };
    return { name: def.name, icon: def.icon, desc: def.desc, isNew: !!c.isNew, tag: last ? 'LAST RELIC SLOT' : c.isNew ? 'NEW RELIC' : `LV ${c.level}`, short: last ? 'LAST SLOT' : null, last: !!last, color: c.isNew ? '#63c74d' : '#9ee562', hint, change: cardChange(g, c), synergy: cardSynergy(g, c) || cardReactionLine(g, c), max: def.max };
  }
  const { name, icon } = FILLERS[c.type], B = BLESSING;
  // An Overcharge: its weapon's icon and what it will have in all, rank by rank.
  if (c.type === 'over') {
    const w = p.weapons.find((x) => x.id === c.id) || g.overTarget(), r = (w?.over || 0) + 1;
    const area = Math.round(Math.min(OVERCHARGE.areaMost, OVERCHARGE.area * r) * 100);
    return { name, icon: w ? w.def.icon : icon, desc: `${w ? w.def.name : 'Your best weapon'}: damage {+${Math.round(overDamage(r) * 100)}%}, area {+${area}%} in all.`, tag: `x${r}`, color: '#f77622', synergy: g.overRiderLine(w), max: 0 };
  }
  // The three Blessings, each counted on its tag.
  if (c.type === 'bless') return { name, icon, desc: `Might {+${B.might * 100}%}, health {+${B.maxHp * 100}%}. Stacks.`, tag: `x${p.blessings + 1}`, color: '#fee761', max: 0 };
  if (c.type === 'haste') {
    // At the floor it says so, as Reach at its most (a capped one isn't offered: Game.blessingCapped).
    const desc = g.blessingCapped('haste') ? 'Cooldowns at their floor: {no more}.' : `Cooldowns {${B.cooldown * 100}%}. Stacks.`;
    return { name, icon, desc, tag: `x${p.hastes + 1}`, color: '#fee761', max: 0 };
  }
  if (c.type === 'reach') {
    const desc = p.reaches < B.reachMost ? `Area {+${B.area * 100}%}. Stacks to {+${Math.round(B.area * B.reachMost * 100)}%}.` : 'Area at its most: {no more}.';
    return { name, icon, desc, tag: `x${p.reaches + 1}`, color: '#fee761', max: 0 };
  }
  if (c.type === 'gold') return { name, icon, desc: `Gain {${c.value}} gold.`, tag: '', color: '#feae34', max: 0 };
  // The heal as this hero has it (Player.heal: the Paladin's Devotion, x1.5), full health at most.
  return { name, icon, desc: `Restore {${Math.min(100, Math.round(c.value * p.healMul * 100))}%} health.`, tag: '', color: '#e43b44', synergy: cardSynergy(g, c), max: 0 };
}
