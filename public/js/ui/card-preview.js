// What a pick would do for this build. Only public information belongs here:
// use the card's disclosed completion and Game.evoState, never an unseen recipe.
import { displacedPartner, relicNeed, returnHint } from './build-guide.js';
import { isStarter } from '../data/heroes.js';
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
  const lost = displacedPartner(g, c);
  if (lost) return { text: `This leaves no room for ${lost.relic.name}`, color: '#feae34' };
  if (c.isNew && (c.type === 'weapon' || c.type === 'passive')) {
    for (const id of [...p.weapons.map(w => w.id), ...p.passives.keys()]) {
      const kind = reactionOf(c.id, id);
      if (kind) return { text: `${REACT_WORD[kind].name} · ${payoff[kind]}`, color: REACT_WORD[kind].color };
    }
  }
  if (info.hint?.owned && (c.type === 'weapon' || c.isNew)) {
    const weapon = c.type === 'weapon' ? info.name : p.weapons.find(w =>
      !w.evolved && w.def.evo?.with === c.id && g.partnerVisible(w.id) && !g.banished.has('weapon:' + w.id))?.def.name;
    if (!weapon) return null;
    return { text: `Raise ${weapon} to rank ${MAX_WEAPON_LEVEL}, then open a chest`, color: '#fee761' };
  }
  if (c.type === 'weapon' && isStarter(p.hero, c.id)) {
    const s = g.evoState(c.id);
    const wait = s?.state === 'open' && returnHint(g, s.relic);
    if (wait) return { text: wait, color: '#feae34' };
    if (s?.state === 'open') return { text: `Rank ${MAX_WEAPON_LEVEL} + ${info.hint.name} + chest to evolve`, color: '#fee761' };
    if (s?.state === 'locked') return { text: `Unlock ${info.hint.name} · ${relicNeed(s.relic, p.id)}`, color: '#feae34' };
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
