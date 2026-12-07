import { DIFF_GOLD, NIGHTMARE_GOLD } from '../shared/profile.js';
import { POPULATION, NIGHTMARE_MORE } from '../shared/population.js';

// How much tougher and deadlier than their base stats the night's monsters are: rounds of tuning on
// their health (+10%, +10%, +10%, +20%) and damage (+10%, +10%, +20%, +10%, +20%), then BUMPS
// rounds of +10% to both, then HARDER, +20% to both. On every difficulty (Veteran and Normal are
// Elite's with their cuts on top), every monster: the horde, champions, the thief, bosses and
// Dungeon Run floors through hp, every blow through dmg, and the crypts' lords, whose health is
// their own, through health (below).
const BUMPS = 2;
export const HARDER = 1.2;
const TOUGHER = 1.1 * 1.1 * 1.1 * 1.2 * 1.1 ** BUMPS * HARDER;
const DEADLIER = 1.1 * 1.1 * 1.2 * 1.1 * 1.2 * 1.1 ** BUMPS * HARDER;
// How many monsters a difficulty sends is shared/population.js's (POPULATION): Elite twice
// Veteran's horde, Normal an eighth of Veteran's with a threefold steady stream, and a Nightmare a
// multiple of Elite's (NIGHTMARE). The crypts' sleeping packs, champions, thieves, bosses and their
// summons come alike on every difficulty.

// How much faster than its own speed a monster outside the horde's pace classes (game/enemies.js
// PACE_OF) walks: a boss, the Butcher's charge too, and the thief (Enemy.update). The same on every
// difficulty.
export const FOE_SPEED = 1.12;
// How fast the champions' timer runs down (Spawner.update), the same on every difficulty.
export const CHAMPION_RATE = 1.35;

// Elite: the night at full strength, the monsters made harder as above. Veteran and Normal take its
// fields where they name none of their own:
// - hp, dmg: multipliers on the base monster stats.
// - spawn: the rate of the steady horde (spawner.js Spawner.rate); horde: the size of the timed
//   swarms, rings and packs.
// - elite: CHAMPION_RATE, for tools/pressure.mjs, which reads the champions' rate off the difficulty.
// - hurt: scales every blow the hero takes, after his armor; few: how many of the monsters that
//   shoot or lunge come (spawner.js isFew).
// - health: what the difficulty does to a monster whose health is its own, a crypt's lord (hp has it
//   in already): HARDER, and on Veteran and Normal 70% less on top.
// - late: more of the night's monsters from a minute of it on (shared/population.js lateMore).
// Its id is 'hard', as saves and run reports know it. The gold a run brings home is the profile's to
// weigh (shared/profile.js DIFF_GOLD).
export const ELITE = {
  id: 'hard',
  name: 'Elite',
  hp: 1.9 * TOUGHER,
  dmg: 1.65 * DEADLIER,
  spawn: POPULATION.hard.spawn,
  horde: POPULATION.hard.horde,
  elite: CHAMPION_RATE,
  hurt: 1,
  few: 1,
  health: HARDER,
  late: null,
  // Each line says how it differs from the button before it: NORMAL, VETERAN, ELITE.
  desc: `The night at full strength. Bring Armory ranks. A faster horde with over 3x health hits twice as hard. Gold x${DIFF_GOLD.hard}.`,
};

// The share of Elite's health a Veteran monster keeps.
const VETERAN_HEALTH = 0.3;

// Veteran: Elite with every monster 70% less healthy, every blow the hero takes halved, a third as
// many monsters that shoot or lunge, and half Elite's horde, its steady horde and timed swarms,
// rings and packs 30% bigger from minute 9 of the night (late; a Dungeon Run floor's own clock maps
// onto it: waves.js minuteOf). Its id is 'medium', as saves and run reports know it.
export const VETERAN = {
  ...ELITE,
  id: 'medium',
  name: 'Veteran',
  hp: ELITE.hp * VETERAN_HEALTH,
  hurt: 0.5,
  few: 1 / 3,
  health: ELITE.health * VETERAN_HEALTH,
  late: POPULATION.medium.late,
  spawn: POPULATION.medium.spawn,
  horde: POPULATION.medium.horde,
  // The hero and the monsters move at 0.8 of the game's speed (GAME_SPEED, moveFor); the clock keeps
  // real time.
  pace: 0.8,
  // Every monster, bosses too, walks 10% slower again (Enemy.update); the hero does not.
  foePace: 0.9,
  desc: `Normal's monsters in a much bigger horde, and everyone moves faster. Gold x${DIFF_GOLD.medium}.`,
};

// Normal, the easiest: Veteran with an eighth of its horde, no opening burst (headStart 0) and its
// steady stream tripled throughout the run (steadyMore, applied after the rate's soft cap so it stays
// exactly threefold late too), the hero and the monsters moving 15% slower than on Veteran (pace;
// the clock keeps real time) and every monster 10% slower again (foePace; the hero does not). Its id
// is 'easy', as saves and run reports know it.
export const NORMAL = {
  ...VETERAN,
  id: 'easy',
  name: 'Normal',
  spawn: POPULATION.easy.spawn,
  horde: POPULATION.easy.horde,
  steadyMore: POPULATION.easy.steadyMore,
  headStart: POPULATION.easy.headStart, // seconds of steady spawns sent at once; also zero on a new dungeon floor
  // 15% slower than Veteran (0.68); at 0.56 a hero would take about 10 s to cross the screen.
  pace: VETERAN.pace * 0.85,
  foePace: VETERAN.foePace * 0.9,
  contactGrace: 0.34, // time to step clear after an ordinary horde enemy touches the hero
  gasWarning: 0.65, // enough time to walk from a newly bursting Bloater to the edge of its cloud
  desc: `A steady stream with smaller swarms; everyone moves 15% slower, the monsters slower still. Gold x${DIFF_GOLD.easy}.`,
};

// A new save's first nights on Normal open under the caravan's blessing: a Protection shrine's buff
// (half damage, regeneration) for the first `seconds`, on a Survival night among the save's first
// `runs` runs (its profile runs). The hero without an Armory still falls (the grind is by design);
// he just doesn't fall before he has played. runs: 0 switches it off.
export const BLESSING = { runs: 3, seconds: 60 };
// Its seconds for a run (0: none): Survival on Normal only, as the save stands (runs ended so far).
export const blessingFor = (runs, diffId, mode) => (diffId === 'easy' && mode === 's15' && runs < BLESSING.runs ? BLESSING.seconds : 0);

// By id, as a run report and the profile's wins keep it.
export const DIFFS = { easy: NORMAL, medium: VETERAN, hard: ELITE };

// Ranked keeps one best time per hero, so it is always Elite; a run without a choice (bots,
// tests, older saves) plays it too: the game as it was tuned.
export const diffFor = (mode, id) => (mode === 'ranked' ? ELITE : DIFFS[id] || ELITE);

// Nightmare starts with triple Elite's horde and doubles that at 1:00 (shared/population.js
// nightmareMore), the steady horde and the timed groups alike (spawner.js runMore). The profile sets
// its gold multiplier (NIGHTMARE_GOLD).
export const NIGHTMARE = {
  name: 'Nightmare',
  more: NIGHTMARE_MORE,
  desc: `3x monsters, 6x from 1:00. Gold x${NIGHTMARE_GOLD} over Elite.`,
};

// Whether a run is a Nightmare: only as chosen, only on Elite (a modifier of Elite, not a difficulty
// of its own), and never on Ranked.
export const nightmareFor = (mode, on, diff) => mode !== 'ranked' && diff === ELITE.id && on === true;

// The hero and the monsters move this much faster than they were drawn to: 1.1, 20% up, then 15% up.
// Only how fast they walk (Player.moveSpeed, Enemy.update): the night's clock and all else keep real
// time, so 15 minutes on the clock are 15 real minutes. The bots move at it too, so they play the
// game as people do.
export const GAME_SPEED = 1.1 * 1.2 * 1.15;

// How fast the hero and the monsters move in a run of this mode and difficulty: GAME_SPEED, times
// the difficulty's own pace (Veteran's 0.8, Normal's 0.68; Elite and Ranked as they are).
export const moveFor = (mode, id) => GAME_SPEED * (diffFor(mode, id).pace ?? 1);

// The walk the heroes' sheets were drawn for: a pace of 0.56 (Veteran's 0.8 x 0.7). A walk plays by
// distance at this rate (game/hero-animation.js normalWalkRate), so a planted foot stays put at any
// pace; Normal's 0.68 only steps a little quicker, as Veteran's does.
export const WALK_ART_MOVE = GAME_SPEED * (VETERAN.pace * 0.7);

export const MODES = {
  // Survival's night is spent on one of the maps (data/maps.js), each telling its own under the
  // trials (ui/screens.js ModeScreen); the mode's own words name none of them.
  s15: { id: 's15', name: 'Survival', sub: '15 minutes', minutes: 15, desc: 'Survive fifteen minutes and defeat the final boss.' },
  dungeon: { id: 'dungeon', name: 'Dungeon Run', sub: '3 floors', desc: 'Slay each floor\'s guardian and descend. Defeat the Lord of Cinders.' },
  // Ranked: its records say they are personal, not a shared leaderboard (RecordsScreen), and its
  // first choosing says once that it is always Elite (ModeScreen, rankedNote).
  ranked: { id: 'ranked', name: 'Ranked', sub: 'Endless', desc: 'No dawn. The night grows deadlier forever. How long can you last?' },
};
