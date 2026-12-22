// The same learned rank and slot checks drive the level cards and the pause
// panel. A bonus rank from a piece of equipment cannot skip the final card.
import { startWeapons } from '../data/heroes.js';
import { GOOD_COPPER_ID, WHIP_ID } from '../data/copper.js';
import { PASSIVES } from '../data/passives.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { PROGRESS, needText } from '../shared/progress.js';

// The Merchant unlocks the Heart afresh in each run, regardless of the
// Knight's discovery or the shared Armory purchase.
export function runRequirement(id, heroId) {
  return heroId === 'eanasir' && id === 'phoenix' ? `Evolve ${WEAPONS[WHIP_ID].name} this run` : '';
}

export function relicNeed(id, heroId) {
  const local = runRequirement(id, heroId);
  if (local) return local;
  const lock = PROGRESS.locks.find(x => x.type === 'relic' && x.id === id);
  return lock ? needText(lock) : '';
}

export function returnHint(g, id) {
  const wait = g.relicDelay(id);
  return wait ? `${PASSIVES[id].name} returns in ${wait} level${wait === 1 ? '' : 's'}` : '';
}

export function starterRecipe(hero, open, player) {
  const weapons = startWeapons(hero), lines = [], notes = [];
  if (weapons.length > 1) lines.push(`Evolve · Rank ${MAX_WEAPON_LEVEL} + relic + chest`);
  for (const id of weapons) {
    const weapon = WEAPONS[id], relic = weapon.evo?.with;
    if (!relic) continue;
    const name = PASSIVES[relic].name;
    // The full name already appears above the recipe. Keep the two
    // halves of the pair together even on a narrow phone.
    const label = id === GOOD_COPPER_ID ? 'Medium Copper' : weapon.name;
    lines.push(weapons.length > 1 ? `${label} + ${name}` : `Evolve · Rank ${MAX_WEAPON_LEVEL} + ${name} + chest`);
    const local = runRequirement(relic, hero.id);
    if (player?.gearRanks.passives.has(relic)) notes.push(`${name} supplied by gear`);
    else if (local) notes.push(`${local} to find it.`);
    else if (!open.relics.includes(relic)) notes.push(`Unlock ${name} · ${relicNeed(relic)}`);
  }
  return lines.concat(notes);
}

// Warn on the card itself, including on touch where the first tap commits.
export function displacedPartner(g, card) {
  const p = g.player;
  if (p.noEvolve || card.type !== 'passive' || !card.isNew || p.passives.size !== g.maxRelics - 1) return null;
  for (const w of p.weapons) {
    if (w.evolved || !w.def.evo || (w.level < MAX_WEAPON_LEVEL && g.banished.has('weapon:' + w.id))) continue;
    if (PASSIVES[card.id].evolvesAny && !w.def.evo.onlyPartner) continue;
    const state = g.evoState(w.id);
    const eventual = state?.state === 'locked' && runRequirement(state.relic, p.id);
    if ((state?.state === 'open' || eventual) && state.relic !== card.id) {
      return { weapon: w.def, relic: PASSIVES[state.relic] };
    }
  }
  return null;
}

// A single next step on the pause button. Read the same queue as a chest,
// and only name a partner that the player is allowed to see.
export function buildTip(g) {
  const p = g.player;
  if (p.noEvolve) return 'Check your stats. The {Hollow Crown} blocks evolutions and fusions this run.';
  const ready = g.evolvable()[0];
  if (ready) return `Open a {chest} to evolve {${ready.def.name}}. Champions drop them.`;
  if (g.fusable()) return 'Open a {chest} to fuse two of your evolved weapons.';
  for (const w of p.weapons) {
    if (w.evolved || !w.def.evo || (w.level < MAX_WEAPON_LEVEL && g.banished.has('weapon:' + w.id))) continue;
    const match = g.evoState(w.id);
    if (match.state === 'owned') return `Raise {${w.def.name}} to rank ${MAX_WEAPON_LEVEL}, then open a {chest} to evolve it.`;
    if (match.state === 'open' && g.relicOffered(match.relic)) {
      return `Take {${PASSIVES[match.relic].name}} to evolve {${w.def.name}} at rank ${MAX_WEAPON_LEVEL} with a chest.`;
    }
  }
  return 'Check your stats, powers and {weapon upgrades} for this run.';
}

export function buildPlan(g) {
  const p = g.player;
  const lines = [
    { text: `This run · ${p.weapons.length}/${g.maxWeapons} weapons · ${p.passives.size}/${g.maxRelics} relics`, color: '#8fb8ff' },
  ];
  if (p.noEvolve) {
    lines.push({ text: 'Hollow Crown prevents evolutions and fusions this run.', color: '#f6757a' });
  } else {
    lines.push({ text: `Raise a weapon to rank ${MAX_WEAPON_LEVEL}, take its relic and open a chest.` });
    const ready = g.evolvable(), pairs = new Set();
    if (ready.length) lines.push({ text: 'Champions drop chests. Each chest evolves one weapon.' });
    for (const w of p.weapons) {
      const match = w.evolved ? g.fuseState(w.id) : g.evoState(w.id);
      if (!match) continue;
      const name = w.def.name;
      if (w.evolved) {
        if (match.state === 'owned' && !pairs.has(match.id)) {
          const action = ready.length ? 'Fuse after evolutions' : 'Open a chest to fuse';
          lines.push({ text: `${name} + ${match.name} · ${action}`, color: '#9ee562' });
          pairs.add(match.id);
        } else if (match.state === 'open') lines.push({ text: `${name} · Evolve ${match.name} for a fusion`, color: '#8fb8ff' });
        continue;
      }
      const rank = `${name} ${w.level}/${MAX_WEAPON_LEVEL}`;
      const partner = PASSIVES[match.relic]?.name, order = ready.indexOf(w);
      let text, color = '#ead4aa';
      if (w.level < MAX_WEAPON_LEVEL && g.banished.has('weapon:' + w.id)) {
        text = 'Further ranks banished';
        color = '#f6757a';
      } else if (order >= 0) {
        // Even an undiscovered pair lights up in the HUD. Show its place
        // without spoiling the matching relic or the name of its evolution.
        text = order ? 'Ready · After ' + ready[order - 1].def.name : 'Ready · Open a chest';
        color = '#9ee562';
      } else if (match.state === 'unknown') {
        text = 'Relic undiscovered';
      } else if (match.state === 'owned') {
        text = `${partner} held · Keep ranking up`;
        color = '#9ee562';
      } else if (match.state === 'open') {
        text = returnHint(g, match.relic) || 'Take ' + partner;
        color = '#fee761';
      } else if (match.state === 'locked') {
        text = `${partner} · ${relicNeed(match.relic, p.id)}`;
        color = '#feae34';
      } else {
        const reason = match.state === 'full' ? 'No relic slot left' : 'Banished this run';
        text = `${partner} · ${reason}`;
        color = '#f6757a';
      }
      lines.push({ text: rank + ' · ' + text, color });
    }
  }
  lines.push({ text: 'Keep your gear · Buy permanent upgrades in the village.', color: '#feae34' });
  return lines;
}
