// How far a save has come, as one number (ME-12 of the 22 November 2026 review): its Journey, the
// mean of seven parts, an equal share each: the heroes recruited, the lands won (on any difficulty;
// the difficulties are in the stars), the weapons, relics and ultimates open, the evolutions a run
// has made, and the win stars (ui/ladder.js featStars: a night and a Dungeon won, then each on
// Veteran, on Elite and in a Nightmare, for every hero). Every part is something a save never loses:
// the Armory's ranks are left out (REFUND ALL would lower the number), and a relic for sale counts
// once its milestone is reached, bought or not. Floored, so 100 shows only once all of it is done.
// Derived from the profile alone: nothing saved, no dice. progressList sanitizes the profile, so a
// caller works it out once a screen's visit, never a frame.
import { HERO_ORDER, FEAT, hasFeat, mapWon, knownEvos, progressList, sanitizeProfile } from './profile.js';
import { PROGRESS } from './progress.js';

// A hero's eight win stars, as featStars counts them.
const STARS = [FEAT.survivalHard, FEAT.nightVeteran, FEAT.nightElite, FEAT.nightNightmare, FEAT.dungeon, FEAT.dungeonVeteran, FEAT.dungeonElite, FEAT.dungeonNightmare];

// { parts: [{ id, label, have, of }], pct }
export function journey(profile) {
  const p = sanitizeProfile(profile), list = progressList(p);
  const count = (type) => {
    const of = list.filter((e) => e.type === type);
    return [of.filter((e) => e.open || e.forSale).length, of.length];
  };
  const part = (id, label, [have, of]) => ({ id, label, have, of });
  const parts = [
    part('heroes', 'Heroes', [HERO_ORDER.filter((h) => p.heroes.includes(h)).length, HERO_ORDER.length]),
    part('lands', 'Lands won', [PROGRESS.maps.filter((m) => mapWon(p, m)).length, PROGRESS.maps.length]),
    part('weapons', 'Weapons', count('weapon')),
    part('relics', 'Relics', count('relic')),
    part('ults', 'Ultimates', count('ult')),
    part('evos', 'Evolutions', [knownEvos(p).length, PROGRESS.evolutions.length]),
    part('stars', 'Win stars', [HERO_ORDER.reduce((n, h) => n + STARS.filter((b) => hasFeat(p, h, b)).length, 0), HERO_ORDER.length * STARS.length]),
  ];
  const pct = Math.floor((100 * parts.reduce((s, q) => s + Math.min(1, q.have / q.of), 0)) / parts.length + 1e-9);
  return { parts, pct };
}

// The parts two to a row, for the Records' OVERVIEW: [[label, 'have/of', label, 'have/of'], ...], the
// last row's right half empty where the parts are odd.
export function journeyRows(j) {
  const rows = [];
  for (let i = 0; i < j.parts.length; i += 2) {
    const [a, b] = [j.parts[i], j.parts[i + 1]];
    rows.push([a.label, `${a.have}/${a.of}`, b ? b.label : '', b ? `${b.have}/${b.of}` : '']);
  }
  return rows;
}
