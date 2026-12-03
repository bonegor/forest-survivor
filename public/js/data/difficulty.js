import { DIFF_GOLD, NIGHTMARE_GOLD } from '../shared/profile.js';
import { POPULATION, NIGHTMARE_MORE } from '../shared/population.js';
export { CROWD, VETERAN_CROWD, ELITE_CROWD } from '../shared/population.js';

// How much tougher than the old Hard monsters are, round on round of tuning:
// their numbers (+10%, +10%, +20%), health (+10%, +10%, +10%, +20%) and
// damage (+10%, +10%, +20%, +10%, +20%), then BUMPS more rounds of +10% to
// both health and damage, then HARDER: the owner's (20 October 2026) "difficulty is too easy.
// Increase monster health and damage by 20%", every monster on both difficulties (Normal is
// Veteran's with its cuts on top): the horde, champions, the thief, bosses and Dungeon Run floors
// through hp and every blow through dmg, and the crypts' lords, whose health is their own, through
// health (below).
const BUMPS = 2;
export const HARDER = 1.2;
// The owner's, the same day after another test (20 October 2026): "the thing is even a bit too easy.
// Double the amount of monsters". The steady horde and the timed swarms, rings and packs, on both
// difficulties and a Dungeon Run's floors; a Nightmare multiplies that again (hordeMore). The crypts'
// sleeping packs, champions, thieves, bosses and their summons come as they did.
// Then, once more (20 October 2026): "double the number of monsters on all difficulties": 4.
// The owner's (21 October 2026): "Reduce the numbers of monsters on normal by 3 times what it is rn.
// Then veteran is double, nightmare is tripple veteran". Normal sends a third of what both sent
// (NORMAL_CROWD), Veteran twice Normal's (VETERAN_CROWD: two thirds), a Nightmare three times
// Veteran's (NIGHTMARE.more). The steady horde and the timed swarms, rings and packs alike.
// Then, the same day: "Double the amount of monsters on all difficulties": both twice that.
// (Since 23 October 2026 that Normal is Veteran and that Veteran Elite: the names below.)
const TOUGHER = 1.1 * 1.1 * 1.1 * 1.2 * 1.1 ** BUMPS * HARDER;
const DEADLIER = 1.1 * 1.1 * 1.2 * 1.1 * 1.2 * 1.1 ** BUMPS * HARDER;

// Normal pays the base monster experience. The old sixfold compensation for its sparse horde
// made even opening rats and bats drop green gems (5+ XP). With the steady spawn rate tripled,
// restore blue opening drops and reserve richer gems for stronger monsters (30 October 2026).
export const NORMAL_XP = 1;

// Elite (Veteran until 23 October 2026, the owner's: "the veteran difficulty will become elite"):
// the old Hard, made harder as above. Multipliers on the base monster
// stats, the rate of the steady horde (spawn; spawner.js Spawner.rate, its size until 26 October
// 2026) and the size of the timed swarms, rings and
// packs (horde). hurt scales every blow the hero takes, after his armor, and few
// how many of the monsters that shoot or lunge come (spawner.js isFew). health is
// what this difficulty does to a monster whose health is its own, a crypt's lord (hp has
// it in already): the last round's +20% (HARDER), and on Veteran and Normal 70% less on top. late
// sends more of the night's monsters from a minute of it on (spawner.js lateMore). The id
// stays 'hard' so saves and run reports keep their shape. xp multiplies the experience of the
// horde the Spawner sends (Spawner.update and fire: the steady horde, swarms, rings, packs and
// jolts, and the slimelets its slimes split into: Enemy xpMul), never a champion's, the thief's, a
// boss's or a crypt's; Veteran has Elite's 1.
// The gold a run brings home is the profile's to weigh (shared/profile.js DIFF_GOLD).
export const ELITE = {
  id: 'hard',
  name: 'Elite',
  hp: 1.9 * TOUGHER,
  dmg: 1.65 * DEADLIER,
  spawn: POPULATION.hard.spawn,
  horde: POPULATION.hard.horde,
  speed: 1.12,
  elite: 1.35,
  hurt: 1,
  few: 1,
  health: HARDER,
  late: null,
  xp: 1,
  // Each line says how it differs from the button before it, NORMAL, VETERAN, ELITE (FH-9 of the 22
  // November 2026 review: Veteran's, written against Elite's, read as easier than Normal's).
  desc: `The night at full strength: a bigger, faster horde that hits twice as hard and has over three times the health. Gold x${DIFF_GOLD.hard}.`,
};

// Veteran (Normal until 23 October 2026, the owner's: "the current normal difficulty will actually
// be veteran"). Its monsters, the user's (16 October 2026): "monster health -70%", and "in the last 6
// minutes 30% more of the same monsters, but they each have 70% less health". From minute 9 of
// the night (a Dungeon Run floor's own clock maps onto it: waves.js minuteOf) the steady horde
// and the timed swarms, rings and packs are 30% bigger.
const VETERAN_HEALTH = 0.3;

// Veteran (the user's, of it as Normal: "all the monsters have their damage cause reduced by 50% and
// the number of ranged monsters spawn + wolver + any other monsters that lunges is reduced to 1/3"):
// Elite with every blow the hero takes halved, and a third as many monsters that shoot or lunge. It
// pays gold as the old Medium did. The id is the old Medium's, which the saves already know.
// Every monster has 70% less health, and late in the night 30% more come (above).
export const VETERAN = {
  ...ELITE,
  id: 'medium',
  name: 'Veteran',
  hp: ELITE.hp * VETERAN_HEALTH,
  hurt: 0.5,
  few: 1 / 3,
  health: ELITE.health * VETERAN_HEALTH,
  late: POPULATION.medium.late,
  // Half Elite's numbers: a third of what both difficulties sent before (VETERAN_CROWD).
  spawn: POPULATION.medium.spawn,
  horde: POPULATION.medium.horde,
  // The owner's (21 October 2026): "reduce the speed on normal by 20%". On Veteran the hero and the
  // monsters move at 0.8 of the game's speed (GAME_SPEED, moveFor); the clock is real time anyway.
  pace: 0.8,
  // "on normal, reduce the speed of monsters by 10%" (21 October 2026): every monster, bosses too,
  // walks 10% slower on Veteran (Enemy.update); the hero as before.
  foePace: 0.9,
  desc: `Normal's monsters in a much bigger horde, and everyone moves faster. Gold x${DIFF_GOLD.medium}.`,
};

// Normal, the easiest, the owner's (23 October 2026): "there's going to be an easier difficulty
// that's going to be normal. And it's going to have half as many monsters as we do right now. And
// additionally, it's going to be running 30% slower". Veteran with half its steady horde and timed
// swarms, rings and packs, and the hero and the monsters moving 30% slower (pace; the clock keeps
// real time). The id is the old Easy's, which the saves already know; it pays gold as that did.
// Then, the same day: "on the easy (normal and normal only), reduce the number of monsters by half
// and slow down the monsters slightly more, by 10%": a quarter of Veteran's horde, and every
// monster 10% slower again than Veteran's (foePace; the hero as before).
// The owner's (26 October 2026): "On the normal difficulty, drop the number of monsters by half
// again": an eighth of Veteran's horde. Then (29 October 2026): remove the opening burst and
// triple the steady spawn rate, keeping that boost throughout the run. Apply steadyMore after
// the rate's soft cap so it remains exactly threefold late too. Timed event sizes stay as before.
export const NORMAL = {
  ...VETERAN,
  id: 'easy',
  name: 'Normal',
  spawn: POPULATION.easy.spawn,
  horde: POPULATION.easy.horde,
  steadyMore: POPULATION.easy.steadyMore,
  headStart: POPULATION.easy.headStart, // seconds of steady spawns sent at once; also zero on a new dungeon floor
  // The owner's (29 November 2026): Normal's walk may rise, as the review's J4-01 asked: at 0.56 a hero
  // took about 10 s to cross the screen. 15% slower than Veteran (0.68), not 30%.
  pace: VETERAN.pace * 0.85,
  foePace: VETERAN.foePace * 0.9,
  contactGrace: 0.34, // time to step clear after an ordinary horde enemy touches the hero
  gasWarning: 0.65, // enough time to walk from a newly bursting Bloater to the edge of its cloud
  xp: NORMAL_XP, // its horde's experience (above)
  desc: `A steady stream with smaller swarms; everyone moves 15% slower, the monsters slower still. Gold x${DIFF_GOLD.easy}.`,
};

// A new save's first nights on Normal open under the caravan's blessing (FH-11 of the 22 November
// 2026 review): a Protection shrine's buff (half damage, regeneration) for the first `seconds`, on
// a Survival night among the save's first `runs` runs (its profile runs). The hero without an
// Armory still falls (the grind is by design); he just doesn't fall before he has played. runs: 0
// switches it off.
export const BLESSING = { runs: 3, seconds: 60 };
// Its seconds for a run (0: none): Survival on Normal only, as the save stands (runs ended so far).
export const blessingFor = (runs, diffId, mode) => (diffId === 'easy' && mode === 's15' && runs < BLESSING.runs ? BLESSING.seconds : 0);

// By id, as a run report and the profile's wins keep it.
export const DIFFS = { easy: NORMAL, medium: VETERAN, hard: ELITE };

// Ranked keeps one best time per hero, so it is always Elite; a run without a choice (bots,
// tests, older saves) plays it too: the game as it was tuned.
export const diffFor = (mode, id) => (mode === 'ranked' ? ELITE : DIFFS[id] || ELITE);

// Nightmare starts with triple Elite's horde and doubles that budget at 1:00. The steady horde
// and timed groups both use this modifier (spawner.js). The profile sets its gold multiplier.
export const NIGHTMARE = {
  name: 'Nightmare',
  more: NIGHTMARE_MORE,
  doubleAt: 60,
  desc: `3x monsters, 6x from 1:00. Gold x${NIGHTMARE_GOLD} over Elite.`,
};

// Whether a run is a Nightmare: only as chosen, only on Elite (the owner's, 21 October 2026: a
// modifier of what is now Elite, not a difficulty of its own), and never on Ranked.
export const nightmareFor = (mode, on, diff) => mode !== 'ranked' && diff === ELITE.id && on === true;

// The hero and the monsters move this much faster than they were drawn to: 1.1, then 20% up (16
// October 2026), then the owner's "let the game be 15% faster" (20 October). Only how fast they
// walk (Player.moveSpeed, Enemy.update): the night's clock and all else keep real time, the
// owner's (21 October 2026): "the clock was never to have been sped up ... 15 minutes should be 15
// minutes". The bots move at it too, so they play the game as people do.
export const GAME_SPEED = 1.1 * 1.2 * 1.15;

// How fast the hero and the monsters move in a run of this mode and difficulty: GAME_SPEED, times
// the difficulty's own pace (Veteran's 0.8, Normal's 0.68; Elite and Ranked as they are).
export const moveFor = (mode, id) => GAME_SPEED * (diffFor(mode, id).pace ?? 1);

// The walk the heroes' sheets were drawn for: Normal's old pace, 0.56 (Veteran's 0.8 x 0.7). A walk
// plays by distance at this rate (game/hero-animation.js normalWalkRate), so a planted foot stays put
// at any pace; Normal's 0.68 since 29 November 2026 only steps a little quicker, as Veteran's does.
export const WALK_ART_MOVE = GAME_SPEED * (VETERAN.pace * 0.7);

export const MODES = {
  // Survival's night is spent on one of the maps since 28 October 2026 (data/maps.js), each telling
  // its own under the trials (ui/screens.js ModeScreen); the mode's own words name none of them.
  s15: { id: 's15', name: 'Survival', sub: '15 minutes', minutes: 15, desc: 'Survive fifteen minutes and defeat the final boss.' },
  dungeon: { id: 'dungeon', name: 'Dungeon Run', sub: '3 floors', desc: 'Slay each floor\'s guardian and descend. Defeat the Lord of Cinders.' },
  // Ranked, as the owner named it: shown as Endless for a day (the 27 October 2026 review, D10, as a
  // player reading "Ranked" might look for a leaderboard), its name back on 28 October 2026. Its
  // records say they are personal, not a shared leaderboard (RecordsScreen), and its first choosing
  // says once that it is always Elite (ModeScreen, rankedNote).
  ranked: { id: 'ranked', name: 'Ranked', sub: 'Endless', desc: 'No dawn. The night grows deadlier forever. How long can you last?' },
};
