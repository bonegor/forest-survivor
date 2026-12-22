// One list of recommendations for the debrief, market and forge.
import { UPGRADES, upgradeCost, upgradeOpen, metaBonuses } from '../shared/profile.js';
import { SLOTS, SLOT_NAMES, wearRefusal } from '../shared/items.js';
import { villageShelf } from '../shared/trade.js';
import { fmtNum } from '../engine/util.js';
import { HEROES } from '../data/heroes.js';
import { GOOD_COPPER_ID, WHIP_ID } from '../data/copper.js';
import { openingStats, weaponCount } from './weapon-count.js';
import { HeroStage } from '../game/hero-stage.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// The Armory rank the results name and UPGRADES opens on: the first in this order the gold buys, a
// fall's own ranks first (WOUND_RANKS, the ones its tip names, so the line never names Magnetism
// under a tip for Armor and Vitality); where the gold buys none, the nearest of the first five, and
// how far it is. An upgrade missing from the order is named last.
const ARMORY_ORDER = ['arsenal', 'vitality', 'might', 'armor', 'reroll', 'swiftness', 'reliquary', 'recovery', 'haste', 'reach', 'banish', 'wisdom', 'greed', 'magnet', 'fortune', 'endurance', 'velocity', 'revival', 'echo', 'phoenix'];
export const WOUND_RANKS = { mobs: ['armor', 'vitality', 'recovery'], boss: ['swiftness', 'vitality'], shots: ['swiftness', 'vitality'] };

// Project the actual hero before recommending a purchase for Elite or
// Unlimited Survival. A revive supplied by equipment counts, too.
export function elitePreparation(p, hero, oaths = []) {
  const player = new HeroStage(hero, p.gear?.[hero] || {}, metaBonuses(p)).player;
  const iron = oaths.includes('iron'), armor = iron ? 0 : player.armor, revives = player.revives;
  const defense = ['armor', 'vitality', 'revival', 'echo', 'might'];
  // With the first few hits covered, clearing a path through the opening
  // pack helps more than another point of armor. Iron disables armor.
  if (iron || armor >= 4) defense.unshift('echo');
  if (!revives) defense.unshift('revival');
  const order = [...new Set(defense)].filter(id => {
    const u = UPGRADES.find(u => u.id === id);
    return !(iron && id === 'armor') && (p.up[id] || 0) < u.max && upgradeOpen(p, u);
  });
  const id = order.find(id => upgradeCost(id, p.up[id] || 0) <= p.gold) || order[0];
  if (!id) return { order, armor, revives, gear: iron ? null : gearLine(p, hero) };
  const rank = p.up[id] || 0, cost = upgradeCost(id, rank);
  const name = UPGRADES.find(u => u.id === id).name + ' ' + ROMAN[rank];
  return { order, armor, revives, name, cost };
}

export function recommendedArmoryRank(p, res) {
  const early = res?.died && res.time < 60 && (res.mode === 'ranked' || res.diff === 'hard') && HEROES[res.hero];
  const oaths = res?.oaths || [];
  const front = early ? elitePreparation(p, res.hero, oaths).order : WOUND_RANKS[worstWound(res)] || [];
  const ids = [...front, ...ARMORY_ORDER.filter((id) => !front.includes(id)), ...UPGRADES.map((u) => u.id).filter((id) => !ARMORY_ORDER.includes(id))];
  let near = null, seen = 0;
  for (const id of ids) {
    if (id === 'armor' && oaths.includes('iron')) continue;
    const u = UPGRADES.find((x) => x.id === id), rank = u ? p.up[id] || 0 : 0;
    if (!u || rank >= u.max || !upgradeOpen(p, u)) continue;
    const cost = upgradeCost(id, rank), pick = { id, cost, name: `${u.name} ${ROMAN[rank] || rank + 1}`, desc: u.desc };
    if (cost <= p.gold) return pick;
    if (seen++ < 5 && (!near || cost < near.cost)) near = pick;
  }
  return near;
}

// Fill a vacant slot without replacing a piece. The stash is shared,
// but a weapon for a different class is no help to this hero.
function gearLine(p, hero) {
  if (!HEROES[hero] || p.lastRun?.pending) return null;
  const gear = p.gear?.[hero] || {};
  const filled = SLOTS.filter(slot => gear[slot]).length;
  if (filled === SLOTS.length) return null;
  const fits = item => !gear[item.slot] && !wearRefusal(gear, item, hero);
  const title = `Gear ${filled}/${SLOTS.length} · `;
  const held = p.stash?.find(fits);
  if (held) return title + SLOT_NAMES[held.slot] + ' ready in Inventory';
  let best;
  for (const w of villageShelf(p)) {
    if (!w.sold && fits(w.item) && (!best || w.price < best.price)) best = w;
  }
  return best ? title + `${SLOT_NAMES[best.item.slot]} at Trade · ${fmtNum(best.price)} gold` : null;
}

export function armoryLine(p, next = recommendedArmoryRank(p), hero) {
  // The only remaining purchase may be disabled by this run's oath.
  if (!next && recommendedArmoryRank(p)?.id === 'armor') return 'Only Armor is for sale. The Oath of Iron blocks it.';
  if (!next && !p.up.phoenix) return "Phoenix Heart · Evolve Knight's Longsword";
  if (!next) return gearLine(p, hero) || 'The Armory is complete';
  if (next.cost > p.gold) return `Need ${fmtNum(next.cost - p.gold)} more gold for ${next.name}`;
  return `${next.name} · ${fmtNum(next.cost)} gold · ${next.desc}`;
}

// The kind that dealt a fall most of its wounds ('boss', 'mobs' or 'shots'); null for a win or a quit.
export function worstWound(res) {
  const st = res?.stats;
  if (!res?.died || !st?.damageTaken || !st.wounds) return null;
  return [['boss', st.fromBoss], ['mobs', st.fromMobs], ['shots', st.fromShots]].sort((a, b) => b[1] - a[1])[0][0];
}

// Offer a short shelf of permanent ranks alongside equipment. Keep a given
// visit's order stable so a sale doesn't push a new purchase under the pointer.
export function marketRanks(p, suggested) {
  const first = suggested || recommendedArmoryRank(p)?.id;
  const ids = new Set([first, 'might', 'vitality', 'armor', 'recovery', 'swiftness',
    'magnet', 'arsenal', 'reliquary', ...ARMORY_ORDER]);
  const stock = [...ids].map(id => UPGRADES.find(u => u.id === id)).filter(u => u && upgradeOpen(p, u));
  return [...stock.filter(u => (p.up[u.id] || 0) < u.max), ...stock.filter(u => p.up[u.id] >= u.max)].slice(0, 9);
}

// The numbers tell how much a rank adds. Explain where it helps, too.
export const RANK_USE = {
  might: 'Hit harder with every weapon.',
  haste: 'Shorten the wait between attacks.',
  reach: 'Catch more of a crowd in each sweep.',
  endurance: 'Keep lingering attacks active longer.',
  velocity: 'Speed up shots like arrows and fireballs.',
  echo: 'The benefit depends on your weapon.',
  armor: 'Soften repeated hits from a crowd.',
  vitality: 'Survive heavier hits from bosses.',
  recovery: 'Circle out of danger to heal over time.',
  swiftness: 'Dodge charges and escape tight gaps.',
  revival: 'Get back up after a fatal hit.',
  phoenix: 'Evolve your starter to find it in a run.',
  arsenal: 'Carry another attack alongside your starter.',
  reliquary: 'Make room for another evolution relic.',
  magnet: 'Collect gems and gold from farther away.',
  fortune: 'See a fourth level-up card more often.',
  wisdom: 'Level up with fewer gems.',
  greed: 'Save up for costly gear and ranks.',
  reroll: 'Replace a whole deal at level-up.',
  banish: 'Remove one choice for the rest of the run.',
};

const percent = n => Number((100 * n).toFixed(1)) + '%';
const effects = {
  might: ['Damage', 'might', percent], vitality: ['Health', 'maxHp'], recovery: ['HP/sec', 'regen'],
  swiftness: ['Speed', 'speedMul', percent], armor: ['Armor', 'armor'], magnet: ['Pickup range', 'magnet'],
  haste: ['Cooldown', 'cooldown', percent], reach: ['Area', 'area', percent], wisdom: ['XP', 'growth', percent],
  fortune: ['Luck', 'luck', percent], greed: ['Gold', 'greed', percent], reroll: ['Rerolls', 'rerolls'],
  banish: ['Banishes', 'banishes'], revival: ['Revives', 'revivals'], echo: ['Extra hits or shots', 'amount'],
  endurance: ['Duration', 'duration', percent], velocity: ['Shot speed', 'projSpeed', percent],
  arsenal: ['Weapon slots', 'weaponSlots'], reliquary: ['Relic slots', 'relicSlots'],
};
// Project the chosen hero wearing their actual gear, including class
// multipliers, caps and rounding. No run-only buffs or fresh-save blessing.
export function rankPreview(p, hero, id) {
  if (!HEROES[hero] || !effects[id]) return null;
  const [stat, key, format = n => Number(n.toFixed(2))] = effects[id];
  const starter = HEROES[hero].weapon;
  const weapon = starter === WHIP_ID ? GOOD_COPPER_ID : starter;
  const [label, count] = (id === 'echo' && weaponCount[weapon]) || [stat];
  const value = profile => {
    const meta = metaBonuses(profile);
    const player = new HeroStage(hero, profile.gear?.[hero] || {}, meta).player;
    if (count) return count(openingStats(weapon, player));
    return format(player[key] ?? meta[key]);
  };
  const next = { ...p, up: { ...p.up, [id]: (p.up[id] || 0) + 1 } };
  const from = value(p), to = value(next);
  return from === to ? label + ' at cap' : label + ' ' + from + ' → ' + to;
}
