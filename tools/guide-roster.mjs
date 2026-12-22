// A snapshot for the public handbook. No game boot, save or audio is
// necessary to look up a build on another device. See tools/press-art.mjs.
import { HERO_ORDER, LADDER, heroUnlockTime, defaultProfile, progressList, UPGRADES } from '../public/js/shared/profile.js';
import { runRequirement } from '../public/js/ui/build-guide.js';
import { HEROES, startWeapons } from '../public/js/data/heroes.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../public/js/data/weapons.js';

export function guideRoster() {
  const conditions = new Map(progressList(defaultProfile()).filter(e => e.type === 'relic').map(e => [e.id, e]));
  return HERO_ORDER.map((id, i) => {
    const h = HEROES[id];
    const recipes = startWeapons(h).map(w => {
      const weapon = WEAPONS[w], relic = weapon.evo.with, lock = conditions.get(relic);
      if (!lock || lock.hidden) throw new Error('Review guide unlock for ' + relic);
      const local = runRequirement(relic, h.id);
      return {
        weapon: weapon.name, rank: MAX_WEAPON_LEVEL, partner: PASSIVES[relic].name,
        evolution: WEAPONS[weapon.evo.into].name, need: local || lock.need, buy: !local && UPGRADES.some(u => u.lock === relic),
      };
    });
    const after = i && id !== 'eanasir' ? HEROES[HERO_ORDER[i - 1]].title : null;
    return {
      id, title: h.title, name: h.name, ultimate: h.ultName,
      after, minutes: after ? heroUnlockTime(id) / 60 : null,
      dungeon: i && LADDER.includes(id) ? after : null, recipes,
    };
  });
}
