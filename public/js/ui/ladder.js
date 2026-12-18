// Wording for the unlock ladder: what to do next, why something is locked,
// and what a finished run just opened up. The rules themselves live in
// shared/profile.js.

import { HEROES } from '../data/heroes.js';
import { WEAPONS } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { HERO_ORDER, FEAT, hasFeat, modeUnlocked, progressList, exclusionEntry } from '../shared/profile.js';
import { PROGRESS } from '../shared/progress.js';
import { MAPS } from '../data/maps.js';
import { SPR } from '../engine/sprites.js';
import { fmtTime, fmtNum } from '../engine/util.js';
import { heroCrop } from './scenes.js';
import { padlock } from './ui.js';
import { DEMO } from '../engine/build.js';
import { demoMapAllowed, demoModeAllowed } from '../shared/demo.js';

const title = (id) => `the ${HEROES[id].title}`;
const prevHero = (id) => HERO_ORDER[HERO_ORDER.indexOf(id) - 1];
// A Survival map's name within a sentence: 'the Sunscorch' (data/maps.js).
const land = (id) => MAPS[id].name.replace(/^The /, 'the ');

// One line describing the player's next goal (shared/profile.js nextGoal). A survive goal and the
// night that opens the Dungeon are any hero's; a Dungeon clear is the named hero's. A survive goal
// the save's longest run has met already is the next run's, as one recruit joins a run.
export function goalText(goal) {
  if (!goal) return 'Every gate is open. Set a new best in Unlimited Survival!';
  switch (goal.type) {
    case 'demo':
      return goal.complete ? 'Demo mastered! Try new builds and hunt rare crypt gear.' : 'Survive the Sunscorch with each of the three demo heroes';
    case 'survive':
      return goal.met
        ? `Survive ${goal.minutes} minutes in your next run with any hero to unlock ${title(goal.unlocks)} (one recruit joins per run)`
        : `Survive ${goal.minutes} minutes in one run with any hero to unlock ${title(goal.unlocks)}`;
    case 'survivalHard':
      return 'Win a night with any hero to open the Dungeon';
    case 'dungeon':
      return goal.unlocks === 'ranked'
        ? `Beat the Dungeon with ${title(goal.hero)} to open the west gate to Unlimited Survival`
        : `Beat the Dungeon with ${title(goal.hero)} to bring ${title(goal.unlocks)} into it`;
    case 'elite':
      return 'Win a night on Elite to prepare for Unlimited Survival';
    default:
      return '';
  }
}

// Why a hero can't enter a mode yet (short enough for a mode card); for Survival, why a map of it is
// still shut: the night before it on the ladder (shared/progress.js mapLadder) is not yet won.
export function lockReason(p, mode, hero, map) {
  if (DEMO && (!demoModeAllowed(mode) || (map && !demoMapAllowed(map)))) return 'Available in the full game';
  if (mode === 'dungeon') {
    if (!modeUnlocked(p, 'dungeon')) return 'Win a night with any hero';
    return `Beat the Dungeon with ${title(prevHero(hero))}`;
  }
  if (mode === 'ranked') return 'Beat the Dungeon with the Necromancer';
  const i = PROGRESS.mapLadder.indexOf(map);
  if (i > 0) return `Survive the night in ${land(PROGRESS.mapLadder[i - 1])}`;
  return '';
}

// Announcements for keys returned in reward.unlocks.
export function unlockText(key) {
  if (key === 'achievement:quartermaster') return 'Quartermaster earned · gear transfers in one step!';
  const [kind, id] = key.split(':');
  if (kind === 'hero') return `${cap(title(id))} is unlocked!`;
  if (kind === 'dungeon') return `${cap(title(id))} may now enter the Dungeon!`;
  // A Survival map opened by the night won on the one before it (shared/profile.js openings).
  if (kind === 'map') return Object.hasOwn(MAPS, id) ? `${MAPS[id].name} is open!` : '';
  if (key === 'mode:dungeon') return 'North gate open · Dungeon Run starts with the Knight!';
  if (key === 'mode:ranked') return 'West gate open · Unlimited Survival (Ranked)!';
  return '';
}

// Achievement stars for a hero: [label, colour, earned, mode]. For each mode a star for any win,
// then bronze, silver and red marks for a win on Veteran, on Elite and in a Nightmare
// (shared/profile.js FEAT).
export function featStars(p, hero) {
  return [
    ['Night survived', '#fee761', hasFeat(p, hero, FEAT.survivalHard), 's15'],
    ['Night won on Veteran', '#c28569', hasFeat(p, hero, FEAT.nightVeteran), 's15'],
    ['Night won on Elite', '#c0cbdc', hasFeat(p, hero, FEAT.nightElite), 's15'],
    ['Night won in a Nightmare', '#e43b44', hasFeat(p, hero, FEAT.nightNightmare), 's15'],
    ['Dungeon', '#9ee562', hasFeat(p, hero, FEAT.dungeon), 'dungeon'],
    ['Dungeon won on Veteran', '#c28569', hasFeat(p, hero, FEAT.dungeonVeteran), 'dungeon'],
    ['Dungeon won on Elite', '#c0cbdc', hasFeat(p, hero, FEAT.dungeonElite), 'dungeon'],
    ['Dungeon won in a Nightmare', '#e43b44', hasFeat(p, hero, FEAT.dungeonNightmare), 'dungeon'],
  ];
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ------------------------------------------------------------ the codex --
// The weapons, relics and ultimates a profile has opened or has yet to (shared/profile.js
// progressList, shared/progress.js), as the Codex and the results screen show them.

// What an entry is called: the weapon's or relic's name, the hero's ultimate's.
export function codexName(e) {
  if (e.type === 'feature') return 'Weapon Exclusions';
  if (e.hidden) return '???';
  if (e.type === 'weapon') return WEAPONS[e.id]?.name || e.id;
  if (e.type === 'relic') return PASSIVES[e.id]?.name || e.id;
  return HEROES[e.id]?.ultName || e.id;
}

// How far the records have come toward a lock still shut, in its own measure ('2:14 best',
// '412 slain'); '' where there is nothing to tell. An ultimate's is his longest run (profile bt),
// so none is told until there is one.
export function codexRecord(e) {
  if (e.type === 'feature') return `${e.level} exclusion slot${e.level === 1 ? '' : 's'} unlocked`;
  if (e.open || e.start) return '';
  const lock = e.type === 'ult' ? { need: 'time', at: PROGRESS.ultTime } : PROGRESS.locks.find((l) => l.type === e.type && l.id === e.id);
  if (!lock) return '';
  const v = Math.floor(e.progress * lock.at + 1e-6);
  if (e.type === 'ult' && !v) return '';
  switch (lock.need) {
    case 'time': return `${fmtTime(v)} best`;
    case 'kills': return `${fmtNum(v)} counted`; // as Veteran's (shared/progress.js effort)
    case 'level': return `level ${v} best`;
    case 'gold': return `${fmtNum(v)} best`;
    case 'bosses': return `${v} best`;
    case 'wins': return `${v} won`;
    case 'deaths': return `${v} fallen`;
    default: return '';
  }
}

// An entry's 16 x 16 icon at (x, y): the weapon's or relic's, or for an ultimate the hero himself
// from the shoulders up. Shut: a ghost of it under a padlock.
export function codexIcon(ctx, e, x, y, shut = !e.open) {
  if (e.hidden) return; // one of the second circle, not yet to be seen
  if (shut) ctx.globalAlpha = 0.28;
  if (e.type === 'ult') {
    const spr = SPR[HEROES[e.id]?.sprite];
    if (spr) {
      const crop = heroCrop(spr), fr = crop.list[0];
      const density = spr.hires || 1;
      // A weapon can take up half the idle box. Centre the small icon
      // on the eyes so a long staff or tall crest never hides the face.
      const sx = Math.max(0, Math.round((spr.portrait?.cx ?? crop.x + crop.w / 2) - 8 * density));
      const sy = spr.portrait ? spr.portrait.eyes - 9 : Math.max(0, crop.y - density);
      const w = Math.min(16 * density, fr.w - sx), h = Math.min(16 * density, fr.h - sy);
      ctx.drawImage(fr.c, sx, sy, w, h, x + Math.floor((16 - w / density) / 2), y, w / density, h / density);
    }
  } else {
    const icon = e.type === 'feature' ? 'i_reroll' : (e.type === 'weapon' ? WEAPONS : PASSIVES)[e.id]?.icon;
    if (SPR[icon]) ctx.drawImage(SPR[icon].frames[0].c, x, y);
  }
  ctx.globalAlpha = 1;
  if (shut) padlock(ctx, x + 8, y + 8, 1, '#5a6988', '#8b9bb4');
}

// The Codex's entries for this profile: every weapon and relic, and the ultimates of the heroes
// it has (a hero still to come shows his in time). Those of CODEX_SOON come right after the ones
// open from the start: Consecration first on the weapons' second line, whatever its place in the
// lock table (whose order the saves' bits keep).
export const CODEX_SOON = ['aura'];
export function codexEntries(p) {
  const all = [exclusionEntry(p), ...progressList(p).filter((e) => e.type !== 'ult' || p.heroes?.includes(e.id))];
  const soon = all.filter((e) => !e.start && CODEX_SOON.includes(e.id));
  const rest = all.filter((e) => !soon.includes(e));
  for (const e of soon) {
    const at = rest.findLastIndex((x) => x.type === e.type && x.start) + 1;
    rest.splice(at, 0, e);
  }
  return rest;
}

// The n locks nearest to opening, the furthest along first.
export const nearestLocks = (p, n = 2) => codexEntries(p).filter((e) => !e.open).sort((a, b) => b.progress - a.progress).slice(0, n);

// ------------------------------------------------------------ NEW marks --
// engine/storage.js seenBox keeps them. An entry's key in the seen list: its kind's letter and id,
// '?' after it while only revealed (a second-circle weapon still shut after the first night won), so
// it is new again once it opens; the exclusion slots by how many are open.
export const seenKey = (e) => (e.type === 'feature' ? `x:${e.level}` : `${e.type[0]}:${e.id}`) + (e.open ? '' : '?');
// Whether an entry is new to this browser: opened (or, of the second circle, revealed) since the seen
// list began, not open from the start, and not yet looked at in the Codex. Never without a seen list.
export const isNewEntry = (e, seen) => !!seen && !e.start && !e.hidden && (e.open || !!e.deep) && !seen.codex.has(seenKey(e));
// What a profile has open (and revealed) now, as keys: the seen list's first fill. Its weapons and
// relics are offered already too, as far as FIRST FIND goes (ui/levelup.js firstFind).
export function seenKeys(p) {
  const codex = codexEntries(p).filter((e) => !e.start && !e.hidden && (e.open || e.deep)).map(seenKey);
  return { codex, offered: codex.filter((k) => /^[wr]:[^?]*$/.test(k)) };
}
