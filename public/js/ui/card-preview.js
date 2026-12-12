// What a pick would do for this build. Only public information belongs here:
// use the card's disclosed completion and Game.evoState, never an unseen recipe.
import { PASSIVES } from '../data/passives.js';
import { MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { REACT, REACT_WORD, reactionOf } from '../data/reactions.js';
import { RIME } from '../game/player.js';

const payoff = {
  shatter: `Heavy hits deal ×${REACT.shatter.mul} to frozen foes`,
  scald: `Fire melts ice for ×${REACT.scald.mul} damage + splash`,
  combust: `Burst for ×${REACT.combust.poison} remaining poison`,
};

// Match the partner order of cardReactionLine. Reactions are public, even
// when the two weapons also have an undiscovered fusion.
export function cardPreview(g, c, info, completes) {
  const p = g.player;
  if (completes) return { text: 'Open a chest to evolve', color: '#fee761' };
  if (c.type === 'passive' && info.last && !PASSIVES[c.id].evolvesAny) {
    for (const w of p.weapons) {
      if (!w.maxed && g.banished.has('weapon:' + w.id)) continue;
      const state = g.evoState(w.id);
      if (state?.state === 'open' && state.relic !== c.id) {
        return { text: `This leaves no room for ${PASSIVES[state.relic].name}`, color: '#feae34' };
      }
    }
  }
  if (c.isNew && (c.type === 'weapon' || c.type === 'passive')) {
    for (const id of [...p.weapons.map(w => w.id), ...p.passives.keys()]) {
      const kind = reactionOf(c.id, id);
      if (kind) return { text: `${REACT_WORD[kind].name} · ${payoff[kind]}`, color: REACT_WORD[kind].color };
    }
  }
  if (info.hint?.owned && (c.type === 'weapon' || c.isNew)) {
    const weapon = c.type === 'weapon' ? info.name : p.weapons.find(w =>
      !w.evolved && w.def.evo?.with === c.id && g.evoKnown(w.id) && !g.banished.has('weapon:' + w.id))?.def.name;
    if (!weapon) return null;
    return { text: `Raise ${weapon} to rank ${MAX_WEAPON_LEVEL}, then open a chest`, color: '#fee761' };
  }
  return null;
}

// The general description lists Rimeheart's two starting values and both
// increments. Show the freeze and rest this particular rank actually gives.
export function cardDescription(g, c, info) {
  if (c.type !== 'passive' || c.id !== 'rime') return info.desc;
  const n = g.player.effectivePassiveRank(c.id, c.level) - 1;
  const freeze = RIME.base + RIME.per * n, rest = Math.max(2, RIME.rest - RIME.cut * n);
  return `When hit, freeze nearby foes for {${+freeze.toFixed(1)}s}. Bosses, lords and champions only slow. {${+rest.toFixed(1)}s} rest.`;
}
