// What a level-up card tells (ui/levelup.js), and what a chest's screen takes of it (ui/chest.js):
// its name, icon, text, tag and colour, its evolution, its change in numbers as this hero has it,
// and a line on its synergy, reaction or fusion. Read from the game; nothing drawn.
import { evolvedFrom } from '../game/chests.js';
import { heroStats } from '../game/weapons.js';
import { WEAPONS, MAX_WEAPON_LEVEL, RANDOM_EVOLUTION } from '../data/weapons.js';
import { PASSIVES, FILLERS, BLESSING, OVERCHARGE, overDamage } from '../data/passives.js';
import { cardReaction } from '../data/reactions.js';
import { SIGNATURES } from '../expansion/signatures.js';
import { guardSeconds, wardSeconds, triplineSeconds, shadeSeconds } from '../expansion/weapons/limits.js';
import { weaponCount } from './weapon-count.js';
import { displacedPartner, relicNeed } from './build-guide.js';

// The starting weapon teaches evolution. Other recipes stay unknown until
// discovered. Stacked cards use name and word, tall cards use two lines.
function evoHint(g, id) {
  const s = g.evoState(id);
  if (!s) return null;
  if (s.state === 'unknown') return { unknown: true, name: `Rank ${MAX_WEAPON_LEVEL} + matching relic + chest`, icon: null, line1: `Evolve at rank ${MAX_WEAPON_LEVEL}`, line2: 'Matching relic + chest', short: 'Pair + chest', color: '#a8b7ce' };
  const r = PASSIVES[s.relic], need = s.state === 'locked' ? relicNeed(s.relic, g.player.id) : '';
  const [word, line2, color, short] = {
    owned: ['held', 'Relic held', '#feae34'],
    open: ['needed to evolve', 'Needed to evolve', '#fee761'],
    locked: [need ? `locked: ${need[0].toLowerCase()}${need.slice(1)}` : 'locked', need ? `Locked: ${need}` : 'Partner locked', '#f6757a', 'Partner locked'],
    banished: ['banished', 'Partner banished', '#f6757a'],
    full: ['no relic slot', 'No relic slot free', '#f6757a'],
  }[s.state];
  return { name: r.name, icon: r.icon, owned: s.state === 'owned', word, line2, short, color };
}

// A gold card can advertise a first evolution without spoiling its name.
// No gold back on a new relic if the pairing itself is still secret.
export const UNTOLD = '???';
export const toldCompletes = (g, c) => {
  const into = g.completesEvolution(c);
  if (into === RANDOM_EVOLUTION) return into;
  if (!into || g.evoKnown(evolvedFrom(into))) return into;
  return c.type === 'passive' && !PASSIVES[c.id].evolvesAny && !g.partnerVisible(evolvedFrom(into)) ? null : UNTOLD;
};
export const completesLine = (into) => into === UNTOLD ? 'EVOLVE AT A CHEST'
  : `COMPLETES ${into === RANDOM_EVOLUTION ? 'RANDOM EVOLUTION' : WEAPONS[into].name.toUpperCase()}`;

// Use the same 100% baseline for multipliers as hero selection and the Armory.
// Chance and bonus stats have a zero baseline.
const pct = v => `${Number((v * 100).toFixed(1))}%`, flat = v => `${Math.round(v)}`;
const seconds = v => Number(v.toFixed(2)) + 's';
const decimal = v => String(Number(v.toFixed(1)));
const timed = {
  [SIGNATURES.praetorian.id]: ['Guard', guardSeconds],
  [SIGNATURES.templar.id]: ['Ward', wardSeconds],
  [SIGNATURES.trailblazer.id]: ['Tripline', triplineSeconds],
  [SIGNATURES.wraith.id]: ['Shade', shadeSeconds],
  raise: ['Summons', (s, p) => s.dur * p.summonDur],
};
// A weapon level's main stat, the first of these the level changes: [key, label, as this hero has
// it, shown as]. Damage takes his might (Game.hitEnemy); the rest are his already (heroStats).
export const WEAPON_LINE = [
  ['dmg', 'Damage', (v, p) => v * p.might, flat],
  ['amount', 'Count', (v) => v, flat],
  ['cd', 'Cooldown', (v) => v, (v) => `${v.toFixed(2)}s`],
  ['area', 'Area', (v) => v, (v) => `${Math.round(v * 100)}%`],
  ['pierce', 'Pierce', (v) => v, flat],
  ['dur', 'Lasts', (v) => v, seconds],
  ['speed', 'Speed', (v) => v, (v) => `${Math.round(v * 100)}%`],
  // Ranks that change only a secondary effect. A spore roll takes luck,
  // a leech heals a fraction of max life, and a gust covers both sides of aim.
  ['len', 'Spikes per line', v => v, flat],
  ['chains', 'Chain jumps', v => v, flat],
  ['freeze', 'Freeze', v => v, v => v ? pct(v) : 'every 10th'],
  ['heal', 'Heal per tick', (v, p) => v * p.healMul, v => Number((v * 100).toFixed(2)) + '%'],
  ['chance', 'Spore chance', (v, p) => Math.min(1, v * p.luck), pct],
  ['share', 'Curse damage', v => v, pct],
  ['arc', 'Arc', (v, p, id) => v * (id === 'gale' ? 360 : 180) / Math.PI, v => flat(v) + ' deg'],
  ['bleed', 'Bleed/sec', (v, p) => v * p.might, decimal],
  ['pull', 'Pull strength', v => v, flat],
  ['fear', 'Fear', v => v, seconds],
  ['exec', 'Reap below', v => v, pct],
  ['dot', 'Poison/sec', (v, p) => v * p.might, decimal],
  ['tick', 'Hit interval', v => v, seconds],
  ['hold', 'Root time', (v, p) => v * p.duration, seconds],
  ['crank', 'Per pierce', v => v, pct],
  ['stride', 'Momentum', v => v, pct],
];
// A relic's stat (the first of its PASSIVES stat) as the hero's own total: [label, from
// Player.derived, shown as]. His own multipliers are in it: the Knight's and the Paladin's
// regeneration, the Ranger's might, the Witch Hunter's Inquisition, the Paladin's healing.
export const RELIC_LINE = {
  might: ['Damage', (s) => s.might, pct],
  armor: ['Armor', (s) => s.armor, decimal],
  maxHp: ['Max health', (s) => s.maxHp, flat],
  regen: ['HP/sec', (s) => s.regen, (v) => String(Number(v.toFixed(2)))],
  cooldown: ['Cooldowns', (s) => s.cooldown, pct],
  area: ['Area', (s) => s.area, pct],
  projSpeed: ['Projectile speed', (s) => s.projSpeed, pct],
  duration: ['Effects last', (s) => s.duration, pct],
  speed: ['Move speed', (s) => s.speedMul, pct],
  magnet: ['Pickup range', (s) => s.magnet, flat],
  luck: ['Luck', (s) => s.luck, pct],
  bane: ['Damage to the strong', (s, p) => (1 + (p.hero.stats.bane || 0)) * (1 + s.huntBane), pct],
  torc: ['Low-health damage', (s) => s.torc, pct],
  thorns: ['Damage back', (s) => s.thorns, flat],
  dodge: ['Dodge', (s) => s.dodge, pct],
  ember: ['Burn chance', (s) => s.ember, pct],
  knock: ['Knockback', (s) => s.knock, pct],
  fang: ['Heals', (s) => s.fang * s.healMul, (v) => `${(v * 100).toFixed(1)}%`],
  amount: ['Extra hits or shots', (s) => s.amount, flat],
  growth: ['Experience', (s) => s.growth, pct],
  wardReduction: ['Heavy hit guarded', (s) => s.wardReduction, pct],
  battleFury: ['Combat Fury', (s) => 1 + s.battleFury, pct],
  marchHeal: ['Walking heal', (s) => s.marchHeal, (v) => `${(v * 100).toFixed(1)}%`],
};
// The ranks a weapon card takes its weapon from and to as it fights: a worn grant of +1 rank (gear)
// fights each one rank above its learned level, up to 8, so the card's words and numbers are those of
// the rank it brings into play, not of the learned level.
function cardRanks(g, c) {
  const weapon = g.player.weapons?.find(w => w.id === c.id);
  return { from: weapon?.effectiveRank(c.level - 1) ?? c.level - 1, to: weapon?.effectiveRank(c.level) ?? c.level };
}

// Chests can award several ranks together. Compare their endpoints with the
// same units and limits as a level-up card, including a recruit's real volley.
export function weaponChange(p, id, from, to, rich = false) {
  if (to <= from) return null;
  const def = WEAPONS[id], start = heroStats(def, from, p), end = heroStats(def, to, p);
  const mark = value => rich ? `{${value}}` : value;
  let capped = null;
  for (const [k, label, as, fmt] of WEAPON_LINE) {
    if (start[k] == null || end[k] == null || Math.abs(start[k] - end[k]) < 1e-9) continue;
    if (k === 'amount' && weaponCount[id]) {
      const [unit, count] = weaponCount[id];
      const a = count(start), b = count(end);
      if (a === b) { capped = { text: unit + ' at cap', pct: '' };continue; }
      return { text: `${unit} ${a} → ${mark(b)}`, pct: '' };
    }
    if (k === 'amount' && (VOLLEY[id] || id === 'leech' || id === 'hex')) {
      const word = VOLLEY[id] || 'target';
      const unit = word[0].toUpperCase() + word.slice(1) + 's';
      return { text: `${unit} ${start.amount} → ${mark(end.amount)}`, pct: '' };
    }
    const time = k === 'dur' && timed[id];
    const a = time ? time[1](start, p) : as(start[k], p, id);
    const b = time ? time[1](end, p) : as(end[k], p, id);
    const unit = time ? time[0] : label;
    if (a === b) { capped = { text: unit + ' at cap', pct: '' }; continue; }
    const pct = k === 'dmg' && a > 0 ? ` (+${Math.round((b / a - 1) * 100)}%)` : '';
    return { text: `${unit} ${fmt(a)} → ${mark(fmt(b))}`, pct };
  }
  return capped;
}

// One before → after line on an upgrade card, as this hero has it ("Damage 46 → 48 (+4%)",
// "HP/sec 0.3 → 0.75"); null for a NEW weapon, a filler, or a relic with nothing to measure
// (the Phoenix Heart, Rimeheart).
export function cardChange(g, c) {
  const p = g.player;
  if (c.type === 'weapon') {
    if (c.isNew) return null;
    const { from, to } = cardRanks(g, c);
    // Learned rank 8 under a grant changes no number: what it brings is the evolution.
    if (to === from && p.noEvolve) return 'Hollow Crown blocks evolution';
    if (to === from) return c.level >= MAX_WEAPON_LEVEL ? `Learned rank ${MAX_WEAPON_LEVEL}: evolves with its relic` : null;
    const delta = weaponChange(p, c.id, from, to, true);
    return delta ? delta.text + delta.pct : null;
  }
  if (c.type === 'passive') {
    if (c.id === 'armor' && g.oath.iron) return null;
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

// Only teach a fusion the player has discovered. On a first encounter use
// the space for how the weapon actually plays at its starting rank.
export function cardFusionLine(g, c) {
  if (c.type !== 'weapon') return null;
  const s = g.fuseState(c.id);
  if (!s || s.state === 'unknown') return null;
  return { text: `Fuses: ${s.name}`, color: s.held ? '#fee761' : '#8b9bb4' };
}

// Each of these actually uses amount. Auras tick continuously, and Guardian
// Blades go on cooldown only after their orbit finishes.
const VOLLEY = {
  axe: 'axe', glaive: 'blade', blades: 'blade', lightning: 'bolt', chain: 'bolt',
  thorns: 'line', wisps: 'light', frost: 'shard', arcane: 'ray', flask: 'pool',
  caltrops: 'trap', spores: 'cap', hook: 'hook', runestone: 'stone', starfall: 'star',
};
function firstEffect(p, def, id) {
  const s = heroStats(def, p.gearRanks?.allWeapons ? 2 : 1, p);
  const count = noun => `${s.amount} ${noun}${s.amount === 1 ? '' : 's'}`;
  if (id === 'aura' || id === 'lantern') return `Burns every ${seconds(s.tick)}`;
  if (id === 'blades') return `${count('blade')} · ${seconds(s.dur)} orbit`;
  if (id === 'leech' || id === 'hex') return `Up to ${count('foe')} · ${seconds(s.dur)}`;
  if (id === 'scythe') return `Reaps below ${pct(s.exec)} health`;
  if (id === 'bell') return `Fear lasts ${seconds(s.fear)}`;
  if (id === 'hollow') return `Pull lasts ${seconds(s.dur)}`;
  if (id === 'gale') return `Cooldown ${seconds(s.cd)}`;
  return VOLLEY[id] ? `${count(VOLLEY[id])} · ${seconds(s.cd)} cooldown` : null;
}

// An effect at its limit may still gain damage or width. Keep those
// benefits visible without promising more time than combat allows.
function weaponDescription(p, c, from, to) {
  const def = WEAPONS[c.id];
  if (c.isNew) return def.desc;
  if (to === from) return p.noEvolve ? `Keep rank ${c.level} even if you change gear.`
    : `Your gear already fights it at rank ${c.level}. Learning this rank lets it evolve.`;
  const step = def.levels[to - 2];
  if (!step?.dur || !timed[c.id]) return step?.text || def.desc;
  const [label, duration] = timed[c.id];
  const a = duration(heroStats(def, from, p), p), b = duration(heroStats(def, to, p), p);
  const extra = step.dmg ? `Damage {+${step.dmg}}. ` : step.width ? 'A {wider} lane. ' : '';
  const speed = step.speed ? ` Speed {+${pct(step.speed)}}.` : '';
  return `${extra}${label} · {${seconds(b)}}${a === b ? ' (at cap)' : ''}.${speed}`;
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
    const desc = weaponDescription(p, c, from, to);
    const hint = def.evo ? evoHint(g, c.id) : null;
    const change = c.isNew ? firstEffect(p, def, c.id) : cardChange(g, c);
    return { name: def.name, icon: def.icon, desc, isNew: !!c.isNew, tag: last ? 'LAST WEAPON SLOT' : c.isNew ? 'NEW WEAPON' : `RANK ${c.level}`, short: last ? 'LAST SLOT' : null, last: !!last, color: c.isNew ? '#0099db' : '#c0cbdc', hint, change, synergy: cardReactionLine(g, c) || cardFusionLine(g, c), max: MAX_WEAPON_LEVEL };
  }
  if (c.type === 'passive') {
    const def = PASSIVES[c.id];
    const desc = c.id === 'armor' && g.oath.iron ? 'No armor under {Oath of Iron}. Only for evolving a matching weapon.' : def.desc;
    let hint = null;
    for (const w of p.weapons) {
      if (p.noEvolve || w.evolved || w.def.evo?.with !== c.id || !g.partnerVisible(w.id)) continue;
      if (!w.maxed && g.banished.has('weapon:' + w.id)) continue;
      hint = { name: w.def.name, icon: w.def.icon, owned: true, word: 'evolution relic', line2: 'Evolution relic', color: '#fee761' };
      break;
    }
    const lost = displacedPartner(g, c);
    if (lost && !hint) hint = { name: lost.relic.name, icon: lost.relic.icon, warning: true, line1: 'No room for', line2: lost.relic.name, color: '#f6757a' };
    return { name: def.name, icon: def.icon, desc, isNew: !!c.isNew, tag: last ? 'LAST RELIC SLOT' : c.isNew ? 'NEW RELIC' : `RANK ${c.level}`, short: last ? 'LAST SLOT' : null, last: !!last, color: c.isNew ? '#63c74d' : '#9ee562', hint, change: cardChange(g, c), synergy: cardSynergy(g, c) || cardReactionLine(g, c), max: g.relicLimit(c.id) };
  }
  const { name, icon } = FILLERS[c.type], B = BLESSING;
  // An Overcharge: its weapon's icon and what it will have in all, rank by rank.
  if (c.type === 'over') {
    const w = p.weapons.find((x) => x.id === c.id) || g.overTarget(), r = (w?.over || 0) + 1;
    const area = Math.round(Math.min(OVERCHARGE.areaMost, OVERCHARGE.area * r) * 100);
    const desc = `${w ? w.def.name : 'Best weapon'} total bonus · Damage {+${Math.round(overDamage(r) * 100)}%}, area {+${area}%}.`;
    return { name, icon: w ? w.def.icon : icon, desc, brief: `+${Math.round(overDamage(r) * 100)}% · ${w?.def.name || name}`, tag: `x${r}`, color: '#f77622', synergy: g.overRiderLine(w), max: 0 };
  }
  // The three Blessings, each counted on its tag.
  if (c.type === 'bless') return { name, icon, brief: `+${B.might * 100}% DMG +${B.maxHp * 100}% HP`, desc: `Might {+${B.might * 100}%}, health {+${B.maxHp * 100}%}. Stacks.`, tag: `x${p.blessings + 1}`, color: '#fee761', max: 0 };
  if (c.type === 'haste') {
    // At the floor it says so, as Reach at its most (a capped one isn't offered: Game.blessingCapped).
    const desc = g.blessingCapped('haste') ? 'Cooldowns at their floor: {no more}.' : `Cooldowns {${B.cooldown * 100}%}. Stacks.`;
    return { name, icon, desc, brief: `${B.cooldown * 100}% cooldowns`, tag: `x${p.hastes + 1}`, color: '#fee761', max: 0 };
  }
  if (c.type === 'reach') {
    const desc = p.reaches < B.reachMost ? `Area {+${B.area * 100}%}. Stacks to {+${Math.round(B.area * B.reachMost * 100)}%}.` : 'Area at its most: {no more}.';
    return { name, icon, desc, brief: `+${B.area * 100}% area`, tag: `x${p.reaches + 1}`, color: '#fee761', max: 0 };
  }
  if (c.type === 'gold') return { name, icon, brief: `+${c.value} gold`, desc: `Gain {${c.value}} gold.`, tag: '', color: '#feae34', max: 0 };
  // The heal as this hero has it (Player.heal: the Paladin's Devotion, x1.5), full health at most.
  const share = c.value * p.healMul;
  const hp = Math.ceil(Math.min(p.maxHp, p.hp + p.maxHp * share)) - Math.ceil(p.hp);
  const desc = hp > 0
    ? `Restore {${hp} HP} now. Full HP gives {Valor}.`
    : `Full HP · Gain {Valor} now. Heal {${Math.round(share * 100)}%} when hurt.`;
  return { name, icon, desc, brief: hp > 0 ? `Heal ${hp} HP` : 'Full HP · Valor', tag: '', color: '#e43b44', synergy: cardSynergy(g, c), max: 0 };
}
