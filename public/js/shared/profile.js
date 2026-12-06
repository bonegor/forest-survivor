// Profile rules shared by the Node server and the browser.
//
// Everything a player owns lives in a cookie, so the profile is deliberately
// tiny: gold, wins, a few records, per-hero achievements, the ranks bought
// in the Armory, the gear each hero wears (shared/items.js; heroes don't
// share it) and the stash, which every hero shares. Gold is one purse: the
// bank here, spent and paid into in the village (villageTrade) and at the
// night's stall, whose trades the run's report carries and applyRun settles
// (settleTrades; the stock is rolled by shared/trade.js). Every function here
// is pure and treats its input as untrusted.
//
// The ladder:
//  1. Everyone starts with the Knight in 15-minute Survival.
//  2. Five minutes on the clock with a hero unlock the next hero, all nine in turn
//     (HERO_ORDER): the Necromancer's bring in the Paladin, and so on.
//  3. Surviving the night with the Necromancer opens the Dungeon, for the Knight.
//  4. Beating the Dungeon with one of the ladder's five (LADDER) opens it for the next.
//  5. Beating the Dungeon with the Necromancer opens Ranked: endless, any hero,
//     personal bests.
// The four after the Necromancer (20 October 2026) are extras beside the ladder: once the
// Dungeon is open they may go down at once, and nothing waits on their clears.
//
// Three difficulties (data/difficulty.js): Normal is recorded as the old Easy, Veteran as the old
// Medium, Elite as the old Hard, so saves keep their shape (since 23 October 2026, when Normal
// became Veteran and Veteran Elite, old Easy wins count as Normal's).
// A Nightmare (three times the monsters, on Elite) is recorded as its difficulty, and pays a
// little more gold (NIGHTMARE_GOLD).
//
// The Survival maps (the owner's, 28 October 2026; data/maps.js): the night is spent on one of five,
// each opened by a night won on the one before it on the ladder (shared/progress.js mapLadder), the
// desert first (mo, mw; mapsEarned). Everything else counts a run on any of them alike: the next
// hero's five minutes, the ultimates, the wins and their marks, the records and the milestones.

// Progression (21 October 2026, shared/progress.js): weapons, relics and each hero's ultimate open
// by milestones, kept as bits (ul: PROGRESS.locks in order; uu: HERO_ORDER in order); weapon and
// relic slots are Armory ranks (Arsenal, Reliquary), as are all rerolls and banishes.

import { RARITIES, LEGENDARY, MAX_LORDS, SLOTS, POOLS, sanitizeGear, sanitizeItem, packGear, sameItem, itemPrice, powerWorn, statRange, itemIdentified, canEquipItem } from './items.js';
import { FLOORS } from '../data/waves.js';
import { PASSIVES } from '../data/passives.js';
import { MAX_HEAT, OATH_GOLDS, heatOf, oathGold, validOaths } from '../data/oaths.js';
import { PROGRESS, needText } from './progress.js';
import { killCredit } from './population.js';
import { MAX_CLAIMS, packSpoils, partitionRunSpoils, settledSpoils, unpackSpoils, validClaimIndices, validRunId } from './spoils.js';
import { KINDS, GX_MAX, villageShelf, villageGambleItem, gamblePrice, stallVisits, stallWare, stallGambleItem, stallGambleKinds, buyPrice, STALL_SHELF, STALL_GAMBLES, supportsTradeReport } from './trade.js';
import { RECRUITS } from '../expansion/roster.js';
import { COPPER_IDS, COPPER_WEAPONS } from '../data/copper.js';
import { DEMO } from '../engine/build.js';
import { DEMO_HEROES, DEMO_MAPS, DEMO_START_RELICS, demoHeroAllowed, demoMapAllowed, demoModeAllowed } from './demo.js';

export { PROGRESS, needText };

export const MAX_STASH = 12;
export const IDENTIFICATION_STEP = 10;
export const identificationCost = (p) => IDENTIFICATION_STEP * ((p.identifications || 0) + 1);

// The save's format. 5: a crypt arm on packed weapons (shared/items.js). 4: progression (unlocks by
// milestone, slots bought); a save before it keeps all it had (sanitizeProfile, fromBefore). 3: each
// hero's own gear, and heroes unlocked by time (2: one set of gear, heroes bought).
// Raise it with every change to what the save holds that an older build would misread or drop: an
// older build never reads in nor writes over a save with a higher one (fromNewerBuild), as it would
// write the save back without what it could not read.
export const VERSION = 5;
// A save (or a decoded one) written by a newer build of the game than this one.
export const fromNewerBuild = (raw) => !!raw && typeof raw === 'object' && int(raw.v, 0, 1e9) > VERSION;
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const MODES = ['s15', 'dungeon', 'ranked'];
export const WIN_MODES = ['s15', 'dungeon']; // Ranked has no victory, only a time
// Heroes unlock in this order: a run with one that lasts this long on the clock (seconds)
// brings in the next.
const LEGACY_HEROES = ['knight', 'archer', 'mage', 'rogue', 'necromancer', 'paladin', 'druid', 'berserker', 'witchhunter'];
const RECRUIT_ORDER = [...LEGACY_HEROES, ...RECRUITS.map(h => h.id)];
export const HERO_ORDER = [...RECRUIT_ORDER, 'eanasir'];
// The ladder's five, whose Dungeon clears each bring the next one into it and the last opens
// Ranked; the heroes after them are extras (canPlay, nextGoal).
export const LADDER = HERO_ORDER.slice(0, 5);
export const BASE_HEROES = DEMO ? [...DEMO_HEROES] : ['knight'];
export const HERO_UNLOCK_TIME = 5 * 60;
const recruitmentTime = new Map(RECRUITS.map(h => [h.id, h.minutes * 60]));
export const heroUnlockTime = (id) => recruitmentTime.get(id) ?? HERO_UNLOCK_TIME;
// The Survival maps by id, in the order the save keeps their bits (mo, mw), and in the order they
// open in: the first open from the start, each after it once a night is won on the one before it.
// The ids only, from shared/progress.js, which imports nothing: data/maps.js (the maps themselves,
// with their rosters and the waves) stays out of this file, which data/difficulty.js and the server
// import, so their imports never go round in a circle.
const MAP_IDS = PROGRESS.maps, MAP_ORDER = PROGRESS.mapLadder;
// Per-hero achievements, stored as bit flags. survivalHard is any night won
// (once only Hard counted); dungeonHard (4) lingers in old saves, unused.
// evolved: his signature weapon evolved in a run (the Knight's opens the Phoenix Heart, shared/progress.js).
// The rest are the marks of a win by difficulty (27 October 2026), for the hero and trial cards
// only (ui/ladder.js featStars): a night or a Dungeon Run won on Veteran, on Elite, in a Nightmare.
// A Nightmare's win marks Elite too; a Normal one only the any-win bit. They open nothing.
export const FEAT = { survivalHard: 1, dungeon: 2, dungeonHard: 4, evolved: 8, nightVeteran: 16, nightElite: 32, nightNightmare: 64, dungeonVeteran: 128, dungeonElite: 256, dungeonNightmare: 512 };
const ALL_FEATS = Object.values(FEAT).reduce((a, b) => a | b, 0);
// The marks a win sets, by mode and difficulty (applyRun).
const WIN_MARKS = {
  s15: { medium: FEAT.nightVeteran, hard: FEAT.nightElite, nightmare: FEAT.nightNightmare },
  dungeon: { medium: FEAT.dungeonVeteran, hard: FEAT.dungeonElite, nightmare: FEAT.dungeonNightmare },
};
// Ranked titles by minutes survived.
export const RANKS = [
  [0, 'Peasant'], [5, 'Squire'], [10, 'Knight'], [15, 'Champion'], [20, 'Paladin'],
  [25, 'Warlord'], [30, 'Hero'], [40, 'Legend'], [50, 'Mythic'], [60, 'Immortal'],
];

// Permanent upgrades bought with gold. Rank n+1 costs `cost * (n + 1)`, the first rank half that
// (PROGRESS.firstRank, upgradeCost).
export const UPGRADES = [
  // The owner's (21 October 2026): "the player doesn't start with 6 but starts with fewer".
  { id: 'arsenal', name: 'Arsenal', desc: '+1 weapon slot', max: 3, cost: 400 },
  { id: 'reliquary', name: 'Reliquary', desc: '+1 relic slot', max: 3, cost: 300 },
  { id: 'might', name: 'Might', desc: '+5% damage', max: 8, cost: 150 },
  { id: 'armor', name: 'Armor', desc: '+1 armor', max: 6, cost: 250 },
  { id: 'vitality', name: 'Vitality', desc: '+10% max health', max: 7, cost: 180 },
  { id: 'recovery', name: 'Recovery', desc: '+0.1 health per second', max: 10, cost: 120 },
  { id: 'haste', name: 'Haste', desc: '-3% cooldowns', max: 5, cost: 300 },
  { id: 'reach', name: 'Reach', desc: '+5% area', max: 5, cost: 250 },
  { id: 'swiftness', name: 'Swiftness', desc: '+5% move speed', max: 3, cost: 200 },
  { id: 'magnet', name: 'Magnetism', desc: '+20% pickup range', max: 5, cost: 100 },
  { id: 'fortune', name: 'Fortune', desc: '+10% luck', max: 5, cost: 220 },
  { id: 'wisdom', name: 'Wisdom', desc: '+4% experience', max: 8, cost: 160 },
  { id: 'greed', name: 'Greed', desc: '+10% gold', max: 8, cost: 130 },
  { id: 'reroll', name: 'Insight', desc: '+1 level-up reroll', max: 5, cost: 250 },
  { id: 'banish', name: 'Exile', desc: '+1 level-up banish', max: 5, cost: 250 },
  { id: 'endurance', name: 'Endurance', desc: '+6% effect duration', max: 5, cost: 160 },
  { id: 'velocity', name: 'Velocity', desc: '+6% projectile speed', max: 3, cost: 120 },
  { id: 'echo', name: 'Echo', desc: '+1 projectile for every weapon', max: 1, cost: 2500 },
  { id: 'revival', name: 'Second Wind', desc: '+1 revive per run', max: 2, cost: 1800 },
  // A milestone's relic for sale (`lock`: shared/progress.js, a lock with `buy`): shut until it is reached.
  { id: 'phoenix', name: 'Phoenix Heart', desc: 'the Phoenix Heart among the relics, for every hero', max: 1, cost: 1500, lock: 'phoenix' },
];

// What the gold a run found is worth, by difficulty (runReward); the trial screen says so.
export const DIFF_GOLD = { easy: 0.75, medium: 1, hard: 1.5 };
// A Nightmare's gold is worth this much more again, on either difficulty: a modest bonus for the
// harder night. Its victory bonus is the difficulty's.
export const NIGHTMARE_GOLD = 1.5;
const VICTORY_BONUS = { s15: 200, dungeon: 400 };
const DIFF_BONUS = { easy: 1, medium: 1.5, hard: 2.5 };
// The first night won on each Survival map on each difficulty pays this once more (firstWin, ME-6 of
// the 22 November 2026 review): a Nightmare counts as Elite; no oath raises it.
export const FIRST_WIN = { easy: 250, medium: 500, hard: 1000 };
// Upper bounds used to reject absurd run reports.
const MAX_TIME = { s15: 16 * 60, dungeon: 3 * 60 * 60, ranked: 4 * 60 * 60 };
// A run's time played, crypts included (the night's clock stands still in them): the
// 15-minute night with at most an hour and three quarters below ground; the Dungeon has none.
const MAX_REAL_TIME = { s15: 2 * 60 * 60, dungeon: MAX_TIME.dungeon, ranked: MAX_TIME.ranked };
// Each of a crypt's lords drops a piece of gear at most, and a crypt holds MAX_LORDS of them at
// most (shared/items.js LORD_DROPS); one crypt is a step from the start and the next about a
// minute's walk on. So a run finds no more than MAX_LORDS pieces for each crypt it could have
// reached: the one by the start, and one more every SECS_PER_CRYPT of its time.
const SECS_PER_CRYPT = 45;
// A Dungeon Run has no crypts, but each of its three floors' guardians leaves a piece of gear
// (Game.bossDefeated, 27 October 2026).
const DUNGEON_GEAR = 3;
// The gold a run picks up in a second at the night's start with no greed, at most: 12 since the
// first commit. goldCap grows it as a run's gold can grow (27 October 2026: the flat 12 cut real
// gold from greedy builds and long Ranked runs).
const MAX_GOLD_PER_SEC = 12;
// The most the hero's greed (Player.recompute) multiplies it beyond the Armory's: a legendary
// ring's best roll of gold (one may be found and worn mid-run) and the Cursed Skulls, +50% each,
// three at most (game/game.js MAX_SKULLS). A Fortune shrine's doubled coins last moments, well
// inside the cap's room.
const MOST_SKULLS = 3;
const RUN_GREED = (1 + statRange('greed', LEGENDARY)[1] / 100) * (1 + 0.5 * MOST_SKULLS);
// And the most the hero's luck (Player.recompute) multiplies it: luck multiplies the odds of the
// horde's coin (Game.killEnemy) and of a chest's extra cards, gold among them when the run's
// auto-pick is gold and nothing is left to raise (Game.rollChest), so it grows that gold by as much
// as it is (27 October 2026: the cap once said luck weights no coin, and cut a lucky build's). A
// box's coins and gold piles it only makes rarer (PROP_LOOT).
// The most luck: the Rogue's (data/heroes.js, the luckiest hero), the Armory's Fortune at its top
// rank, a full Lucky Clover and a legendary piece's best roll of luck in every slot that rolls it.
const MOST_HERO_LUCK = 1.2;
const RUN_LUCK = MOST_HERO_LUCK * (1 + 0.1 * UPGRADES.find((u) => u.id === 'fortune').max)
  * (1 + PASSIVES.luck.max * PASSIVES.luck.stat.luck
    + SLOTS.filter((s) => POOLS[s].includes('luck')).length * statRange('luck', LEGENDARY)[1] / 100);
// The Armory's Greed at its top rank (metaBonuses), for a run checked without its save.
const TOP_GREED = 1 + 0.1 * UPGRADES.find((u) => u.id === 'greed').max;

// The night's phase at `time` on a run's clock, at most (Game.phase): 1.4 a minute, Ranked 0.9 a
// minute past its fifteenth; below ground the deepest floor's cap.
function phaseAt(mode, time) {
  const m = time / 60;
  if (mode === 'dungeon') return FLOORS[FLOORS.length - 1].cap;
  return mode === 'ranked' && m > 15 ? 21 + (m - 15) * 0.9 : m * 1.4;
}

// How many more monsters a Survival map sends than the Darkwood, where it sends more (data/maps.js
// foe.horde, the Abyss's; 28 October 2026): a night there may slay that many more (sanitizeRun's
// kills, countedKills) and pick up that much more of the horde's gold (goldCap). Their caps were
// set for the Darkwood's horde, and Normal's kills count for more (effort): one
// in the Abyss with every Cursed Skull, slaying all that came, could have come near the counted
// kills' cap. Copied, as this file can't import data/maps.js (MAP_IDS); test/profile.test.js keeps
// each at least what maps.js sends.
const MAP_MORE = { hell: 1.2 };
const mapMore = (id) => (Object.hasOwn(MAP_MORE, id) ? MAP_MORE[id] : 1);

// The most gold a run could pick up (sanitizeRun): MAX_GOLD_PER_SEC for each second played, grown
// as the filler purse grows with the phase (Game.filler, 1 + phase / 10), by the most greed the
// run could have, its Armory's (`armory`, metaBonuses greed) times RUN_GREED, by the most luck
// (RUN_LUCK) and by its map's more monsters (MAP_MORE); and what selling a crypt lord's gear could pay.
export function goldCap(run, armory = TOP_GREED) {
  const rate = MAX_GOLD_PER_SEC * (1 + phaseAt(run.mode, run.time) / 10) * armory * RUN_GREED * RUN_LUCK * mapMore(run.map);
  return Math.floor(100 + run.realTime * rate + run.found * RARITIES[LEGENDARY].price);
}
// A Dungeon win takes three floors and their guardians; 4:00 refused fast real clears as losses
// while the results said VICTORY (the 29 November 2026 review, L9-03), so 1:30.
const MIN_WIN_TIME = { s15: 15 * 60 - 5, dungeon: 90 };
// What a won Dungeon Run was credited on the clock in saves from before version 4 (fromBefore),
// kept at the old 4:00 so those saves keep their lock credit.
const OLD_DUNGEON_WIN_TIME = 4 * 60;
// An evolution reported from a run shorter than this isn't believed (sanitizeRun): it takes eight
// levels and a relic. Game.lockReached waits for it likewise (runLocks after).
const EVO_AFTER = 120;

const int = (v, lo, hi) => {
  v = Math.floor(Number(v));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
};
const isId = (s) => typeof s === 'string' && /^[a-z0-9]{2,16}$/.test(s);

export function defaultProfile() {
  return {
    v: VERSION,
    gold: 0,
    wins: { s15: [0, 0, 0], dungeon: [0, 0, 0] },
    runs: 0,
    kills: 0,
    effort: 0, // kills counted as Veteran's (PROGRESS.effort): the 'kills' milestones and the exclusion slots
    deaths: 0, // runs that ended with the hero fallen (milestones: shared/progress.js deaths)
    // time: the longest run on the clock in any mode; gold: the most gold picked up in a run;
    // bosses: the most bosses (and crypt lords) slain in a run. Milestones read them (earnedBits).
    // combo: the longest kill streak in a run (Game.stats.maxCombo), for the results' NEW BEST
    // (28 October 2026); it opens nothing.
    best: { s15: 0, dungeon: 0, kills: 0, level: 0, time: 0, gold: 0, bosses: 0, combo: 0 },
    up: {},
    // Armory ranks a save from before was given (fromBefore); a refund pays them back as gold too.
    gift: {},
    ul: DEMO ? PROGRESS.locks.reduce((bits, l, i) => bits + (l.type === 'relic' && DEMO_START_RELICS.includes(l.id) ? 2 ** i : 0), 0) : 0,
    uu: 0, // the heroes whose ultimate is open: bit i is SAVE_HEROES[i]
    // The Survival maps open (mo: bit i is PROGRESS.maps[i]; a new save's the ladder's first, the
    // desert) and the nights won on each (mw: bit 3i + d for maps[i] won on DIFFICULTIES[d], a
    // Nightmare's as Elite's): 28 October 2026 (mapsEarned).
    mo: 2 ** MAP_IDS.indexOf(MAP_ORDER[0]),
    mw: 0,
    heroes: [...BASE_HEROES],
    feats: {}, // hero -> FEAT bits
    ranked: {}, // hero -> best Ranked time in seconds
    // hero -> his longest run on the clock in seconds, in any mode (28 October 2026, the review's
    // C4): the hero screen, the results' NEXT bar and the Codex's ultimate bars.
    bt: {},
    // hero -> the most heat of oaths a night he won was sworn under (data/oaths.js, G4 of 21
    // November 2026), kept as bt is.
    oh: {},
    gear: {}, // hero -> slot -> the item that hero wears there (shared/items.js)
    gearRev: {}, // incremented by transfers to reject outdated gear submissions
    stash: [], // shared inventory, including items whose enchantments remain unknown
    identifications: 0, // every successful identification raises the next price by ten gold
    gx: 0, // Kessa's gambles since the last run (the next one's seed key), shared/trade.js
    ev: [], // the evolutions a lock waits on (need 'evolution') that a run has reached
    ek: 0, ek2: 0, // discovered evolutions in save order, up to 53 bits per number
    home: [], // the shared weapons left at home: never offered in a run (setHome, the Codex)
    rr: [], // the last RECENT_RUNS runs banked, by runKey, oldest first: no receipt is paid twice (applyRun)
  };
}

export function sanitizeProfile(raw) {
  const p = defaultProfile();
  if (!raw || typeof raw !== 'object') return p;
  p.gold = int(raw.gold, 0, 1e9);
  p.identifications = int(raw.identifications, 0, 1e7);
  p.gx = int(raw.gx, 0, GX_MAX);
  p.stash = (typeof raw.stash === 'string' ? unpackSpoils(raw.stash, MAX_STASH).map(e => e.item) : Array.isArray(raw.stash) ? raw.stash : [])
    .slice(0, MAX_STASH).map(it => sanitizeItem(it)).filter(Boolean);
  for (const m of WIN_MODES) {
    for (let i = 0; i < 3; i++) p.wins[m][i] = int(raw.wins?.[m]?.[i], 0, 1e6);
  }
  p.runs = int(raw.runs, 0, 1e7);
  p.kills = int(raw.kills, 0, 1e12);
  // A save from before 27 October 2026 starts from its kills (before exclusionState reads it, below).
  p.effort = raw.effort === undefined ? p.kills : int(raw.effort, 0, 1e12);
  p.deaths = int(raw.deaths, 0, 1e7);
  p.best.s15 = int(raw.best?.s15, 0, MAX_TIME.s15);
  p.best.dungeon = int(raw.best?.dungeon, 0, 4);
  p.best.kills = int(raw.best?.kills, 0, 1e7);
  p.best.level = int(raw.best?.level, 0, 999);
  p.best.time = int(raw.best?.time, 0, MAX_TIME.ranked);
  p.best.gold = int(raw.best?.gold, 0, 1e9);
  p.best.bosses = int(raw.best?.bosses, 0, 9999);
  p.best.combo = int(raw.best?.combo, 0, 1e7);
  for (const u of UPGRADES) {
    const r = int(raw.up?.[u.id], 0, u.max);
    if (r) p.up[u.id] = r;
    const g = int(GIFTS.includes(u.id) ? giftOf(raw.gift, u.id) : 0, 0, r);
    if (g) p.gift[u.id] = g;
  }
  p.ul = orBits(p.ul, int(raw.ul, 0, ALL_LOCKS));
  if (Array.isArray(raw.ev)) p.ev = EVO_IDS.filter((id) => raw.ev.includes(id));
  p.ek = int(raw.ek, 0, ALL_EVOS);
  p.ek2 = int(raw.ek2, 0, ALL_EVOS_2);
  if (Array.isArray(raw.home)) p.home = SHARED_IDS.filter((id) => raw.home.includes(id)).slice(0, exclusionState(p).level);
  p.uu = int(raw.uu, 0, ALL_ULTS);
  // A cookie keeps them as bits in SAVE_HEROES order (packProfile); one from before keeps a list.
  const heroes = typeof raw.heroes === 'number' ? HERO_ORDER.filter((h) => (raw.heroes & heroBit(h)) !== 0) : raw.heroes;
  if (Array.isArray(heroes)) {
    for (const h of heroes) if (HERO_ORDER.includes(h) && demoHeroAllowed(h) && !p.heroes.includes(h)) p.heroes.push(h);
  }
  for (const h of HERO_ORDER) {
    // His marks, an object as the cookie keeps them (packProfile), or packed as his times are.
    const f = int(perHero(raw.feats, h), 0, ALL_FEATS);
    if (f) p.feats[h] = f;
    const t = int(perHero(raw.ranked, h), 0, MAX_TIME.ranked);
    if (t) p.ranked[h] = t;
    // His longest run, any mode; a save from before 28 October 2026 has his Ranked best for it.
    const b = Math.max(t, int(perHero(raw.bt, h), 0, MAX_TIME.ranked));
    if (b) p.bt[h] = b;
    const oh = int(perHero(raw.oh, h), 0, MAX_HEAT);
    if (oh) p.oh[h] = oh;
  }
  // The evolutions a save from before 27 October 2026 already tells of are known (SIGNATURE_EVO);
  // taken again every time, which changes nothing once they are in.
  for (const id of p.ev) discoverEvo(p, id);
  for (const [h, id] of Object.entries(SIGNATURE_EVO)) if (hasFeat(p, h, FEAT.evolved)) discoverEvo(p, id);
  // And those a lock waits on are read back from ek, which the cookie keeps in their place (packProfile).
  p.ev = EVO_IDS.filter((id) => hasEvo(p, EVOS.indexOf(id)));
  // A hero who has won a night, or lasted five minutes in Ranked, has brought in the next
  // (saves from when the next hero was bought with gold, after a night survived).
  for (const h of HERO_ORDER) {
    const next = unlocksNext(p, h);
    if (next && p.heroes.includes(h) && (hasFeat(p, h, FEAT.survivalHard) ||
        (p.ranked[h] || 0) >= heroUnlockTime(next) ||
        (recruitmentTime.has(next) && (p.bt[h] || 0) >= heroUnlockTime(next)))) p.heroes.push(next);
  }
  // Each hero's own gear. Saves from before (2) kept one set for every hero: each hero keeps a
  // copy of it.
  if (int(raw.v, 0, 99) >= 3) {
    for (const h of HERO_ORDER) {
      const g = sanitizeGear(raw.gear?.[h]);
      if (Object.keys(g).length) p.gear[h] = g;
    }
  } else if (Object.keys(sanitizeGear(raw.gear)).length) {
    for (const h of p.heroes) p.gear[h] = sanitizeGear(raw.gear);
  }
  for (const h of HERO_ORDER) {
    const rev = int(perHero(raw.gearRev, h), 0, 1e9);
    if (rev) p.gearRev[h] = rev;
  }
  const v = int(raw.v, 0, 99);
  if (v >= 1 && v < 4) fromBefore(p);
  // The Survival maps open and the nights won on each (28 October 2026). A save from before them (no
  // mo) that has played spent all its nights in the Darkwood: it keeps the Darkwood and every map
  // before it on the ladder, and its nights won are the Darkwood's, which opens the Abyss after it.
  // One that never played starts in the desert, as a new save does. Taken from the field, not the
  // version (a save may have none), and only once: the save keeps mo from then on, so a map opened
  // by it is open already when the next run begins and is never told as new (openings).
  p.mo = int(raw.mo, 0, ALL_MAPS);
  p.mw = int(raw.mw, 0, ALL_MAP_WINS);
  if (raw.mo === undefined && p.runs > 0) {
    for (const m of MAP_ORDER.slice(0, MAP_ORDER.indexOf('forest') + 1)) p.mo = withBit(p.mo, mapI(m));
    p.wins.s15.forEach((n, d) => {
      if (n) p.mw = withBit(p.mw, winBit('forest', d));
    });
  }
  // Every map the nights won have earned is open; one open stays open.
  p.mo = mapsEarned(p);
  // Whatever the records have earned is open (a milestone retuned lower opens for all who passed it).
  p.ul = orBits(p.ul, earnedBits(p));
  for (const h of p.heroes) if (ultEarned(p, h)) p.uu |= heroBit(h);
  // The runs banked last: a list, or as packProfile keeps them, one string.
  const rr = typeof raw.rr === 'string' ? raw.rr.slice(0, 9 * RECENT_RUNS).split('.') : Array.isArray(raw.rr) ? raw.rr : [];
  p.rr = rr.filter((k) => typeof k === 'string' && RUN_KEY.test(k)).slice(-RECENT_RUNS);
  const lastRun = sanitizeReceipt(raw.lastRun, p.runs);
  if (lastRun) p.lastRun = lastRun;
  return p;
}

// ------------------------------------------------------------ progression --
// (shared/progress.js holds the numbers.)

const LOCKS = PROGRESS.locks;
const ALL_LOCKS = 2 ** LOCKS.length - 1;
// The order a save keeps each hero's bit (heroes, uu) and list place (packPerHero) in: append-only,
// apart from HERO_ORDER, the order they unlock in. A hero added to the roster lands at its end, so a
// recruit put in ahead of Ea-nāṣir never moves the bits of a save made before (the review of 21
// November 2026).
const SAVE_HEROES = ['knight', 'archer', 'mage', 'rogue', 'necromancer', 'paladin', 'druid', 'berserker', 'witchhunter',
  'footman', 'marksman', 'templar', 'trailblazer', 'thornkeeper', 'wraith', 'gravebinder', 'arcanist', 'praetorian',
  'seraph', 'boltguard', 'swordbearer', 'eanasir', 'sentinel'];
for (const h of HERO_ORDER) if (!SAVE_HEROES.includes(h)) SAVE_HEROES.push(h);
const ALL_ULTS = 2 ** SAVE_HEROES.length - 1;
const heroBit = (h) => 1 << SAVE_HEROES.indexOf(h);
// The locks are more than a 32-bit number's bits, so they are kept with plain arithmetic: a
// number's bit i is 2 ** i, safe up to 53 of them (test/progress.test.js keeps the table to 50).
const hasBit = (n, i) => Math.floor((n || 0) / 2 ** i) % 2 === 1;
const withBit = (n, i) => (hasBit(n, i) ? n : (n || 0) + 2 ** i);
const orBits = (a, b) => LOCKS.reduce((n, _, i) => (hasBit(b, i) ? withBit(n, i) : n), a || 0);
const lockOpen = (p, i) => !LOCKS[i].retired && hasBit(p.ul, i);
const sum = (a) => a.reduce((s, x) => s + x, 0);

// The Survival maps' bits (28 October 2026): mo's bit i is MAP_IDS[i] open, mw's bit 3i + d a night
// won on it on DIFFICULTIES[d].
const mapI = (m) => MAP_IDS.indexOf(m);
const winBit = (m, d) => 3 * mapI(m) + d;
const ALL_MAPS = 2 ** MAP_IDS.length - 1, ALL_MAP_WINS = 2 ** (3 * MAP_IDS.length) - 1;
// Whether a Survival map is open on a profile, and whether a night has been won on it (on any
// difficulty): the trial screen's map row, the run's credit (applyRun).
export const mapOpen = (p, m) => demoMapAllowed(m) && mapI(m) >= 0 && hasBit(p?.mo, mapI(m));
export const mapWon = (p, m) => mapI(m) >= 0 && [0, 1, 2].some((d) => hasBit(p?.mw, winBit(m, d)));
// And on one difficulty (d: DIFFICULTIES' index; a Nightmare is Elite's), and how many of the grid's
// cells (maps times difficulties) are won: the trial screen's pips, the Records (ME-6).
export const mapWonOn = (p, m, d) => mapI(m) >= 0 && d >= 0 && d < 3 && hasBit(p?.mw, winBit(m, d));
export const mapWins = (p) => MAP_ORDER.reduce((n, m) => n + [0, 1, 2].filter((d) => mapWonOn(p, m, d)).length, 0);
// A night won on an open map on a difficulty it was never won on before pays FIRST_WIN once (ME-6),
// flat (no oath or Nightmare raises it), in the reward's bonus: 0 for any other run.
export const firstWin = (p, run) => (run?.victory && run.mode === 's15' && mapOpen(p, run.map) && !mapWonOn(p, run.map, DIFFICULTIES.indexOf(run.diff)) ? FIRST_WIN[run.diff] || 0 : 0);
// The maps a profile's nights have earned, on top of those open: the ladder's first, and every one
// after a map with a night won on it.
const mapsEarned = (p) => DEMO ? 2 ** mapI(DEMO_MAPS[0])
  : MAP_ORDER.reduce((n, m, k) => (k === 0 || mapWon(p, MAP_ORDER[k - 1]) ? withBit(n, mapI(m)) : n), p.mo || 0);

// What the profile's records measure, for each kind of milestone (PROGRESS.locks need).
function measures(p) {
  return {
    time: p.best.time, kills: p.effort, level: p.best.level, gold: p.best.gold, bosses: p.best.bosses, wins: sum(p.wins.s15),
    deaths: p.deaths, veteran: p.wins.s15[DIFFICULTIES.indexOf('hard')], dungeon: sum(p.wins.dungeon),
    heroes: HERO_ORDER.filter((h) => hasFeat(p, h, FEAT.survivalHard)).length,
  };
}
// How far the records have come toward one lock: nothing toward one of the second circle (deep)
// before a night is won.
function measure(p, l, m = measures(p)) {
  if (l.deep && !m.wins) return 0;
  if (l.need === 'evolution') return +p.ev.includes(l.of);
  return l.need === 'evolve' ? +hasFeat(p, l.hero, FEAT.evolved) : m[l.need];
}
// Whether a lock is of the second circle and still hidden: no night won yet (the Codex names none).
const hiddenLock = (l, m) => !!l.deep && !m.wins;
// Every shared weapon the table names, in its order (the ones open from the start, then the locks').
const SHARED_IDS = [...PROGRESS.openWeapons, ...PROGRESS.locks.filter((l) => l.type === 'weapon').map((l) => l.id)];
// The evolutions a lock waits on (need 'evolution'), the only ones a profile keeps (p.ev).
const EVO_IDS = PROGRESS.locks.filter((l) => l.need === 'evolution').map((l) => l.of);
// A JS number keeps exactly 53 bits. Preserve the original word so older saves retain their
// discoveries, and start a second word for the Sentinel and later evolutions.
const EVOS = PROGRESS.evolutions, WORD_BITS = 53;
const ALL_EVOS = 2 ** Math.min(WORD_BITS, EVOS.length) - 1;
const ALL_EVOS_2 = 2 ** Math.max(0, EVOS.length - WORD_BITS) - 1;
const hasEvo = (p, i) => i >= WORD_BITS ? hasBit(p?.ek2, i - WORD_BITS) : hasBit(p?.ek, i);
function discoverEvo(p, id) {
  const i = EVOS.indexOf(id);
  if (i >= WORD_BITS) p.ek2 = withBit(p.ek2, i - WORD_BITS);
  else if (i >= 0) p.ek = withBit(p.ek, i);
}
// A save from before 27 October 2026 kept only that a hero's signature had evolved (FEAT.evolved):
// that evolution is known. The Necromancer's two can't be told apart, so neither is.
const SIGNATURE_EVO = { knight: 'excalibur', archer: 'stormstring', mage: 'meteor', rogue: 'shadowstrike', paladin: 'judgement', druid: 'worldroot', berserker: 'bloodstorm', witchhunter: 'purifier' };
// The evolutions a run before has made, in PROGRESS.evolutions' order. The owner's (27 October
// 2026): "we dont know the evolution relics unless we have already achieved that evolution in the
// past": until then a card, the pause screen and the Codex never name a weapon's relic (Game.evoKnown).
export const knownEvos = (p) => EVOS.filter((id, i) => hasEvo(p, i));
// Whether a lock's weapon or relic may be found: its milestone reached, and, one for sale, bought.
const lockUsable = (p, i) => lockOpen(p, i) && (!LOCKS[i].buy || (p.up?.[LOCKS[i].id] || 0) > 0);

// The bits of every milestone the records have reached.
function earnedBits(p) {
  const m = measures(p);
  let bits = 0;
  LOCKS.forEach((l, i) => {
    if (measure(p, l, m) >= l.at) bits = withBit(bits, i);
  });
  return bits;
}

// Whether a hero's records show a run with him of PROGRESS.ultTime: his longest run that long (bt),
// a Ranked best that long, or a win with him (no win is that short). (A recruit after him no longer
// tells it: since 29 November 2026 any hero's run brings one in. Saves keep the bits it gave: uu.)
function ultEarned(p, h) {
  return (p.bt[h] || 0) >= PROGRESS.ultTime || (p.ranked[h] || 0) >= PROGRESS.ultTime || (p.feats[h] || 0) !== 0;
}

// A save from before progression (version 3 and older) keeps all it had: every milestone its
// records imply is open; a win implies the run-long ones they never kept (gold, bosses, and the
// Phoenix Heart's, which a win opened then: it is for sale to them); every
// hero it owns has his ultimate once any of its runs lasted PROGRESS.ultTime; the Armory's Arsenal
// and Reliquary are full, so no slot is lost; Insight and Exile get two ranks more (to their max),
// for the two free rerolls and banishes every run had. Those ranks are a gift (p.gift), given once;
// Refund All takes them back as gold like the rest (refundUpgrades).
function fromBefore(p) {
  const wins = sum(p.wins.s15) + sum(p.wins.dungeon);
  p.best.time = Math.max(p.best.time, p.best.s15, ...Object.values(p.ranked), sum(p.wins.dungeon) ? OLD_DUNGEON_WIN_TIME : 0, sum(p.wins.s15) ? MIN_WIN_TIME.s15 : 0);
  if (wins) LOCKS.forEach((l, i) => {
    if (l.need === 'gold' || l.need === 'bosses' || l.need === 'evolve') p.ul = withBit(p.ul, i);
  });
  if (p.best.time >= PROGRESS.ultTime) for (const h of p.heroes) p.uu |= heroBit(h);
  const give = (id, n) => {
    const u = UPGRADES.find((x) => x.id === id), had = p.up[id] || 0, add = Math.min(n, u.max - had);
    if (add <= 0) return;
    p.up[id] = had + add;
    p.gift[id] = (p.gift[id] || 0) + add;
  };
  give('arsenal', 3);
  give('reliquary', 3);
  give('reroll', 2);
  give('banish', 2);
}

// Every milestone's weapon and relic, every hero's ultimate and every Survival map open, and the
// Armory's slots full (the debug address, engine/storage.js unlockEverything; the bots,
// tools/headless.mjs). No night is won by it (mw).
export function openEverything(p) {
  p.ul = ALL_LOCKS;
  p.uu = ALL_ULTS;
  p.ek = ALL_EVOS;
  p.ek2 = ALL_EVOS_2;
  p.mo = ALL_MAPS;
  for (const id of ['arsenal', 'reliquary', 'phoenix']) p.up[id] = UPGRADES.find((u) => u.id === id).max;
  return p;
}

// What the hero may find in a run with this profile: the shared weapons and the relics open (his
// own signature weapons always are: the game adds them, Game.weaponOpen), whether his ultimate
// is, and the evolutions a run before has made, whose relics the cards may name (knownEvos). The
// game takes it as its `open` option.
export function openFor(profile, hero) {
  const p = profile || {};
  const weapons = [...PROGRESS.openWeapons], relics = [...PROGRESS.openRelics];
  LOCKS.forEach((l, i) => {
    if (lockUsable(p, i)) (l.type === 'weapon' ? weapons : relics).push(l.id);
  });
  // Those left at home stay there (setHome), but never all of them: a save that would leave every
  // shared weapon at home keeps them all, and setHome refuses the last (27 October 2026).
  const home = Array.isArray(p.home) ? p.home.filter(id => SHARED_IDS.includes(id)).slice(0, exclusionState(p).level) : [];
  const kept = weapons.filter((id) => !home.includes(id));
  return { weapons: kept.length ? kept : weapons, relics, ult: ((p.uu || 0) & heroBit(hero)) !== 0, evos: knownEvos(p) };
}

// Whether a shared weapon is the last a run could offer: that one never stays at home (setHome,
// the Codex). Every hero is offered the same shared weapons.
export function lastInPlay(profile, id) {
  const w = openFor(profile, 'knight').weapons;
  return w.length === 1 && w[0] === id;
}

// Every lock, for a codex: the open-from-the-start ones (start: true), the milestones with how
// far the records have come (progress 0..1), and each hero's ultimate (its progress is his longest
// run's (bt); 1 once open).
// A lock for sale whose milestone is reached is not open until bought: its need says so (forSale).
// A shared weapon left at home is open, and says so (home). One of the second circle before a night
// is won is hidden: the Codex shows neither its name nor its deed; once revealed it is still `deep`.
//   [{ type: 'weapon' | 'relic' | 'ult', id, open, need, progress, start?, forSale?, home?, hidden?, deep? }]
export function progressList(profile) {
  const p = sanitizeProfile(profile), m = measures(p);
  const out = [];
  for (const id of PROGRESS.openWeapons) out.push({ type: 'weapon', id, open: true, need: null, progress: 1, start: true, ...(p.home.includes(id) && { home: true }) });
  for (const id of PROGRESS.openRelics) out.push({ type: 'relic', id, open: true, need: null, progress: 1, start: true });
  LOCKS.forEach((l, i) => {
    if (l.retired) return;
    const reached = lockOpen(p, i), open = lockUsable(p, i), forSale = reached && !open;
    // A goal the demo can't reach (a Dungeon win: Grave Hollow) says where it is reached (L7-05).
    const need = forSale ? 'For sale in the Armory' : DEMO && l.need === 'dungeon' ? 'Available in the full game' : needText(l);
    const e = { type: l.type, id: l.id, open, need, progress: reached ? 1 : Math.min(1, measure(p, l, m) / l.at) };
    if (forSale) e.forSale = true;
    if (l.deep) e.deep = true; // of the second circle: once revealed, the Codex marks it NEW (ui/ladder.js isNewEntry)
    if (hiddenLock(l, m)) Object.assign(e, { hidden: true, need: 'Win a night to learn more' });
    if (l.type === 'weapon' && p.home.includes(l.id)) e.home = true;
    out.push(e);
  });
  for (const h of HERO_ORDER.filter(demoHeroAllowed)) {
    const open = ((p.uu & heroBit(h)) !== 0);
    out.push({ type: 'ult', id: h, open, need: needText({ need: 'time', at: PROGRESS.ultTime }) + ' with this hero', progress: open ? 1 : Math.min(1, (p.bt[h] || 0) / PROGRESS.ultTime) });
  }
  return out;
}

// The needs one run's own numbers can reach as it goes (Game.lockReached): its clock, level, gold
// and bosses, the kills counted on top of the profile's, an evolution. Wins, falls, a Dungeon won
// and the heroes who have won tell only as the run ends (the results).
const RUN_NEEDS = ['time', 'level', 'gold', 'bosses', 'kills', 'evolution', 'evolve'];
// The locks a run with this hero may still open as it goes, for the game to tell the moment it
// reaches one (Game.checkLocks; the 27 October 2026 review, C12: "Reach level 15", "Slay 1 boss"
// or "Pick up 500 gold" crossed mid-run said nothing until the results). These are every milestone
// still shut whose need is one of RUN_NEEDS, leaving out one of the second circle before a night is
// won (hidden, and shut whatever the records say) and another hero's evolution, plus his ultimate
// if it is still shut. One for sale whose milestone is reached but not yet bought is left out too
// (lockOpen, not lockUsable): it has been told. from: the kills counted so far, which the run's add
// to. after: the clock before which sanitizeRun doesn't believe an evolution. Display only:
// applyRun opens them when the run ends.
//   [{ type: 'weapon' | 'relic' | 'ult', id, need, at, from, after, of?, buy? }]
export function runLocks(profile, hero) {
  const p = sanitizeProfile(profile), m = measures(p), out = [];
  LOCKS.forEach((l, i) => {
    if (l.retired || lockOpen(p, i) || !RUN_NEEDS.includes(l.need) || hiddenLock(l, m) || (l.need === 'evolve' && l.hero !== hero)) return;
    const evo = l.need === 'evolution' || l.need === 'evolve';
    out.push({ type: l.type, id: l.id, need: l.need, at: l.at, from: l.need === 'kills' ? p.effort : 0, after: evo ? EVO_AFTER : 0, ...(l.of && { of: l.of }), ...(l.buy && { buy: true }) });
  });
  if ((p.uu & heroBit(hero)) === 0) out.push({ type: 'ult', id: hero, need: 'time', at: PROGRESS.ultTime, from: 0, after: 0 });
  return out;
}

// The profile as its cookie keeps it, compactly: every hero's gear packed into a string (shared/
// items.js packGear; an item kept as an array reads back too, sanitizeGear takes both), the gift
// one number, the heroes one number (a bit each in SAVE_HEROES' order), each hero's Ranked best,
// longest run, heat and gear revision a string (packPerHero), the stash a spoils string, the runs
// banked last one string. The evolutions a lock waits on (ev) are told by ek and stay out, and so do
// these fields while empty or zero: home, stash, oh, gearRev, rr, ek2, identifications and gx.
// sanitizeProfile reads all of it back. The worst case keeps its quarter spare (test/profile.test.js).
// His marks (feats) stay an object, as builds of save version 4 and before read them: such a build
// reads a string as no marks at all.
export function packProfile(p) {
  const { ev, ...rest } = p;
  const out = { ...rest, heroes: p.heroes.reduce((n, h) => n | heroBit(h), 0), gift: packGift(p.gift), ranked: packPerHero(p.ranked), bt: packPerHero(p.bt), gear: Object.fromEntries(Object.entries(p.gear || {}).map(([h, g]) => [h, packGear(g)])) };
  if (p.rr?.length) out.rr = p.rr.join('.');
  else delete out.rr;
  if (!out.home?.length) delete out.home;
  if (!p.ek2) delete out.ek2;
  if (Object.keys(p.oh || {}).length) out.oh = packPerHero(p.oh);
  else delete out.oh;
  if (p.stash?.length) out.stash = packSpoils(p.stash.map(item => ({ item, state: 'found' })));
  else delete out.stash;
  if (!p.identifications) delete out.identifications;
  if (!p.gx) delete out.gx;
  if (Object.keys(p.gearRev || {}).length) out.gearRev = packPerHero(p.gearRev);
  else delete out.gearRev;
  return out;
}

// The Armory ranks a save from before may have been given (fromBefore), two bits each in a cookie.
const GIFTS = ['arsenal', 'reliquary', 'reroll', 'banish'];
const packGift = (gift) => GIFTS.reduce((n, id, i) => n + Math.min(3, gift?.[id] || 0) * 4 ** i, 0);
const giftOf = (raw, id) => (typeof raw === 'number' ? Math.floor(raw / 4 ** GIFTS.indexOf(id)) % 4 : raw?.[id]);
// Each hero's time (ranked, bt) as a cookie keeps it: base 36 in SAVE_HEROES' order, '.' between,
// none after the last kept (28 October 2026: nine heroes' Ranked bests as an object took 146
// characters; packed, both lists take less than that one did). A save from before keeps an
// object; both read back (perHero), and his marks (feats) either way too, though the cookie keeps
// those as an object (packProfile).
const packPerHero = (o) => SAVE_HEROES.map((h) => (o?.[h] ? Math.floor(o[h]).toString(36) : '')).join('.').replace(/\.+$/, '');
const perHero = (raw, h) => (typeof raw === 'string' ? parseInt(raw.slice(0, 200).split('.')[SAVE_HEROES.indexOf(h)] || '', 36) : raw?.[h]);

// ------------------------------------------------------------- the ladder --

export const hasFeat = (p, hero, bit) => ((p.feats?.[hero] || 0) & bit) !== 0;

export const TRANSFER_ACHIEVEMENT = 'Quartermaster · Clear the Dungeon with any hero';
export const transferUnlocked = (p) => HERO_ORDER.some(h => hasFeat(p, h, FEAT.dungeon));
export const gearRevision = (p, hero) => p.gearRev?.[hero] || 0;
// What a transfer costs, in sale prices. Nothing: the shared stash already moves worn gear between
// heroes for free (manageInventory), so a fee here was a trap (the review of 22 November 2026,
// ME-8; 10 until then). Raise it and the transfer dialogs in ui/hero-selection.js must name the
// price again.
export const TRANSFER_FEE = 0;

export function transferQuote(p, from, to, slot) {
  const item = p.gear[from]?.[slot];
  const cost = item && SLOTS.includes(slot) ? TRANSFER_FEE * itemPrice(item) : 0;
  let error = null;
  if (!transferUnlocked(p)) error = 'Earn Quartermaster to transfer gear';
  else if (from === to) error = 'Choose a different hero';
  else if (!p.heroes.includes(from) || !p.heroes.includes(to)) error = 'Both heroes must be recruited';
  else if (!item || !SLOTS.includes(slot)) error = 'There is no item in that slot';
  else if (p.gear[to]?.[slot]) error = 'Recipient already has gear in that slot';
  else if (!canEquipItem(item, to)) error = 'That weapon does not fit this hero';
  else if (itemIdentified(item) && powerWorn(p.gear[to], item.power, slot)) error = 'Recipient already wears that legendary power';
  else if (p.gold < cost) error = 'Insufficient gold';
  return { item, cost, error, ok: !error };
}

export function transferItem(profile, action) {
  const p = sanitizeProfile(profile);
  const { from, to, slot, expected, fromRev, toRev } = action || {};
  const quote = transferQuote(p, from, to, slot);
  if (!quote.ok) return { ...quote, profile: p };
  if (gearRevision(p, from) !== fromRev || gearRevision(p, to) !== toRev ||
      !sameItem(quote.item, sanitizeItem(expected, slot))) {
    return { ok: false, profile: p, error: 'Equipment changed. Review the transfer again.' };
  }
  p.gold -= quote.cost;
  delete p.gear[from][slot];
  if (!Object.keys(p.gear[from]).length) delete p.gear[from];
  (p.gear[to] ??= {})[slot] = quote.item;
  p.gearRev[from] = fromRev + 1;
  p.gearRev[to] = toRev + 1;
  return { ok: true, profile: p, cost: quote.cost };
}
const prevHero = (id) => HERO_ORDER[HERO_ORDER.indexOf(id) - 1] || null;

export function modeUnlocked(p, mode) {
  if (!demoModeAllowed(mode)) return false;
  if (mode === 's15') return true;
  // A night won with any hero opens the Dungeon (the owner's, 29 November 2026, on the review's L7-10;
  // until then only the Necromancer's did). Its ladder of five and Ranked's gate stay.
  if (mode === 'dungeon') return HERO_ORDER.some((h) => hasFeat(p, h, FEAT.survivalHard));
  if (mode === 'ranked') return hasFeat(p, 'necromancer', FEAT.dungeon);
  return false;
}

// Whether a hero may enter a mode right now. In the Dungeon one of the ladder's five waits for
// the one before him to beat it; an extra goes down as soon as it is open.
export function canPlay(p, mode, hero) {
  if (!demoHeroAllowed(hero) || !p.heroes.includes(hero) || !modeUnlocked(p, mode)) return false;
  if (mode !== 'dungeon' || hero === LADDER[0] || !LADDER.includes(hero)) return true;
  return hasFeat(p, prevHero(hero), FEAT.dungeon);
}

// The hero that five minutes with `hero` would bring in, or null.
export function unlocksNext(p, hero) {
  const i = RECRUIT_ORDER.indexOf(hero);
  const next = i >= 0 ? RECRUIT_ORDER[i + 1] : null;
  return next && demoHeroAllowed(next) && !p.heroes.includes(next) ? next : null;
}

// Whether a night of Survival has been won on Elite (a Nightmare's too).
export const wonElite = (p) => (p.wins.s15[DIFFICULTIES.indexOf('hard')] || 0) > 0;

// What the player should aim for next, or null once Ranked is open and a night has been won on Elite.
//   { type: 'survive' | 'survivalHard' | 'dungeon' | 'elite', hero, unlocks, minutes? }
export function nextGoal(p) {
  if (DEMO) return { type: 'demo', complete: DEMO_HEROES.every(h => hasFeat(p, h, FEAT.survivalHard)) };
  const next = nextHeroUnlock(p);
  // hero: null, for a run with any hero brings the next in (applyRun).
  const survive = next && { type: 'survive', hero: null, unlocks: next, minutes: heroUnlockTime(next) / 60 };
  // The ladder's five come first; the extras after them wait until the Dungeon and Ranked are open.
  if (next && LADDER.includes(next)) return survive;
  if (!modeUnlocked(p, 'dungeon')) return { type: 'survivalHard', hero: null, unlocks: 'dungeon' };
  // Each clear of the ladder's five brings the next in; the Necromancer's opens Ranked.
  for (let i = 0; i < LADDER.length; i++) {
    const h = LADDER[i];
    if (!hasFeat(p, h, FEAT.dungeon)) return { type: 'dungeon', hero: h, unlocks: LADDER[i + 1] || 'ranked' };
  }
  // Ranked is always Elite (data/difficulty.js diffFor); before it, one night won on Elite, so the
  // endless night is not a player's first taste of it (the 27 October 2026 review, D10).
  return survive || (wonElite(p) ? null : { type: 'elite' });
}

// Everything currently open, as keys; applyRun diffs these to announce unlocks.
function openings(p) {
  const out = p.heroes.filter((h) => !BASE_HEROES.includes(h)).map((h) => 'hero:' + h);
  if (transferUnlocked(p)) out.push('achievement:quartermaster');
  for (const m of MODES) if (m !== 's15' && modeUnlocked(p, m)) out.push('mode:' + m);
  if (modeUnlocked(p, 'dungeon')) {
    for (const h of LADDER.slice(1)) if (canPlay(p, 'dungeon', h)) out.push('dungeon:' + h);
  }
  // Every Survival map open but the ladder's first, open from the start (28 October 2026; the
  // results say "The Frostfell is open!", ui/ladder.js unlockText). A run without a map opens none,
  // and a save from before the maps has its own open before the run begins (sanitizeProfile), so
  // neither tells one.
  for (const m of MAP_ORDER.slice(1)) if (mapOpen(p, m)) out.push('map:' + m);
  return out;
}

export function rankTitle(seconds) {
  let title = RANKS[0][1];
  for (const [min, name] of RANKS) if (seconds >= min * 60) title = name;
  return title;
}

export function upgradeCost(id, rank) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return Infinity;
  // The first rank at a discount (PROGRESS.firstRank), so a little gold always buys something new.
  return rank === 0 ? Math.round(u.cost * PROGRESS.firstRank) : u.cost * (rank + 1);
}

// Whether an Armory upgrade is for sale: always, but a milestone's relic (`lock`) once reached.
export function upgradeOpen(profile, u) {
  if (!u.lock) return true;
  const i = LOCKS.findIndex((l) => l.id === u.lock);
  return i >= 0 && lockOpen(profile, i);
}

// How many Armory upgrades the gold in hand buys a rank of now: for sale (upgradeOpen) and not at
// their top (the results' armoryLine; the title's coin on UPGRADES, the review's C5, 28 October 2026).
export function affordableRanks(p) {
  return UPGRADES.filter((u) => (p.up?.[u.id] || 0) < u.max && upgradeOpen(p, u) && upgradeCost(u.id, p.up?.[u.id] || 0) <= (p.gold || 0)).length;
}

// A shared weapon left at home (on: true) or taken along again: one left at home is never offered
// in a run, at a level-up or in a chest. A hero's own signature is never one of them.
// The slots open with the kills counted as Veteran's (effort), each at its own total in
// PROGRESS.exclusionAt.
export function exclusionState(profile) {
  const effort = Math.max(0, Number(profile?.effort) || 0), at = PROGRESS.exclusionAt;
  const level = at.filter((n) => effort >= n).length;
  return { level, max: at.length, next: at[level] ?? null };
}

// Repeatable progression is separate from the one-time weapon and relic milestones.
export function exclusionEntry(profile) {
  const p = sanitizeProfile(profile), state = exclusionState(p);
  return {
    type: 'feature', id: 'exclusions', open: state.level > 0,
    // Worded as the kill milestones are (needText): the kills counted as Veteran's.
    need: state.next ? needText({ need: 'kills', at: state.next }) : 'All exclusion slots unlocked',
    progress: state.next ? Math.min(1, p.effort / state.next) : 1,
    ...state,
  };
}

export function setHome(profile, id, on) {
  const p = sanitizeProfile(profile);
  if (!SHARED_IDS.includes(id)) return { ok: false, profile: p, error: 'Unknown weapon' };
  if (on && !p.home.includes(id) && p.home.length >= exclusionState(p).level) {
    return { ok: false, profile: p, error: 'Unlock more exclusion slots by slaying monsters' };
  }
  if (on && !p.home.includes(id) && lastInPlay(p, id)) return { ok: false, profile: p, error: "A run keeps one weapon besides the hero's own" };
  p.home = p.home.filter((x) => x !== id);
  if (on) p.home.push(id);
  return { ok: true, profile: p };
}

export function buyUpgrade(profile, id) {
  const p = sanitizeProfile(profile);
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return { ok: false, profile: p, error: 'Unknown upgrade' };
  const rank = p.up[id] || 0;
  if (rank >= u.max) return { ok: false, profile: p, error: 'Already at max rank' };
  if (!upgradeOpen(p, u)) return { ok: false, profile: p, error: 'Not yet for sale' };
  const cost = upgradeCost(id, rank);
  if (p.gold < cost) return { ok: false, profile: p, error: 'Not enough gold' };
  p.gold -= cost;
  p.up[id] = rank + 1;
  return { ok: true, profile: p };
}

// Every rank goes, and each is paid back at its price. The owner's (22 October 2026): Refund All
// must reset the whole Armory; the ranks given to a save from before (gift) go too, paid back as
// gold like the rest, so they can be bought again.
export function refundUpgrades(profile) {
  const p = sanitizeProfile(profile);
  let refunded = 0;
  for (const [id, rank] of Object.entries(p.up)) for (let r = 0; r < rank; r++) refunded += upgradeCost(id, r);
  p.gold = int(p.gold + refunded, 0, 1e9);
  p.up = {};
  p.gift = {};
  return { ok: true, profile: p, refunded };
}

// The next hero waiting to be unlocked, or null when all are free.
export function nextHeroUnlock(profile) {
  return RECRUIT_ORDER.find((h) => demoHeroAllowed(h) && !profile.heroes.includes(h)) || null;
}

// A finished run as reported by the client. Numbers are clamped to what a
// real run of that length could plausibly produce.
export function sanitizeRun(raw, armoryGreed = TOP_GREED) {
  if (!raw || typeof raw !== 'object') return null;
  if (!MODES.includes(raw.mode)) return null;
  // Normal ('easy'), Veteran ('medium') or Elite ('hard'); Ranked is always Elite. A run that names
  // none of them is Veteran's.
  const diff = raw.mode === 'ranked' ? 'hard' : DIFFICULTIES.includes(raw.diff) ? raw.diff : 'medium';
  const time = int(raw.time, 0, MAX_TIME[raw.mode]);
  // The night's clock stands still in a crypt, so a run can last longer than its time.
  const realTime = int(raw.realTime, time, MAX_REAL_TIME[raw.mode]);
  // At most one item from each crypt's lord, MAX_LORDS to a crypt; in the Dungeon, which has no
  // crypts, one from each of its three guardians.
  const found = raw.mode === 'dungeon' ? int(raw.found, 0, DUNGEON_GEAR) : int(raw.found, 0, MAX_LORDS * (Math.floor(realTime / SECS_PER_CRYPT) + 1));
  // A win only counts if the run lasted long enough to be one. Ranked never ends in victory.
  const victory = raw.mode !== 'ranked' && raw.victory === true && time >= MIN_WIN_TIME[raw.mode];
  // A Nightmare (data/difficulty.js), three times the monsters, only as a run says it was, and never on
  // Ranked. A win still counts as its difficulty's.
  // Elite's modifier (data/difficulty.js nightmareFor): a Normal or Veteran run is never one.
  const nightmare = raw.mode !== 'ranked' && diff === 'hard' && raw.nightmare === true;
  // The oaths it was sworn under (data/oaths.js): known ones, in Survival only. The Horde's quarter
  // more monsters and the Restless's dead risen again may slay more.
  const oaths = validOaths(raw.oaths, raw.mode);
  const oathMore = (oaths.includes('horde') ? 1.25 : 1) * (oaths.includes('restless') ? 1.5 : 1);
  // The Survival map the night was spent on (data/maps.js; 28 October 2026): one of shared/
  // progress.js maps, in Survival only. None in another mode (Ranked and the Dungeon Run keep to the
  // Darkwood) or where a report names none (an older client, the bots, the tools): that night was
  // the Darkwood's, and credits no map (applyRun).
  const map = raw.mode === 's15' && MAP_IDS.includes(raw.map) ? raw.map : null;
  // 240 a second: four times the 60 it was, for the horde doubled twice (difficulty.js CROWD), and
  // kept so with Veteran's now two thirds of that (VETERAN_CROWD); a Nightmare three times that, and
  // a map that sends more its more (MAP_MORE).
  const kills = int(raw.kills, 0, 50 + time * 240 * (nightmare ? 3 : 1) * mapMore(map) * oathMore);
  // The gold it holds at its end, which is what it banks, and the gold it found (Game.runReport's
  // picked, 27 November 2026: the more of the two where some was spent at the night's stall), which
  // the gold record and its milestones read (applyRun). Each within what a run of its length could
  // pick up; a report without the second (an older client, the tools, the tests) found what it holds.
  const cap = goldCap({ mode: raw.mode, time, realTime, found, map }, armoryGreed), gold = int(raw.gold, 0, cap);
  return {
    mode: raw.mode,
    map,
    diff,
    nightmare,
    oaths,
    hero: isId(raw.hero) ? raw.hero : 'knight',
    victory,
    // A complete, distinct copper loadout on a legitimate victory. An evolved disc still
    // belongs to its original slot; duplicates and a bare client boolean prove nothing.
    copperVictory: victory && raw.hero !== 'eanasir' && Array.isArray(raw.copperWeapons) &&
      raw.copperWeapons.length === COPPER_IDS.length && COPPER_IDS.every(id =>
        raw.copperWeapons.includes(id) || raw.copperWeapons.includes(COPPER_WEAPONS[id].evo.into)),
    // Fallen, not quit: never a win.
    died: !victory && raw.died === true,
    time,
    // Selling what the crypts gave pays too; applyRun adds what selling worn gear paid.
    gold,
    picked: int(raw.picked ?? gold + int(raw.spent, 0, 1e9), gold, cap),
    claim: int(raw.gold, 0, 1e9),
    kills,
    effort: countedKills(kills, time, diff, nightmare, map, raw.effort, raw.mode),
    // His longest kill streak (Game.stats.maxCombo), for the record: never more than his kills.
    combo: int(raw.combo, 0, kills),
    level: int(raw.level, 1, 999),
    // Bosses and crypt lords slain (Game.stats.bosses), for the milestones: no more than a boss a
    // minute and a few, and every lord of every crypt the run could have reached (as `found`).
    bosses: int(raw.bosses, 0, 3 + Math.floor(time / 60) + (raw.mode === 'dungeon' ? 0 : MAX_LORDS * (Math.floor(realTime / SECS_PER_CRYPT) + 1))),
    floor: int(raw.floor, 1, 3),
    // His signature evolved (Game.signatureEvolved): it takes eight levels and a relic, so not in
    // the first two minutes.
    evolved: raw.evolved === true && time >= EVO_AFTER,
    // And every evolution held at the end (Game.result evos), likewise: known from then on
    // (knownEvos), and those a lock waits on kept in p.ev too.
    evos: time >= EVO_AFTER && Array.isArray(raw.evos) ? EVOS.filter((id) => raw.evos.includes(id)) : [],
    realTime,
    found,
    // null keeps the gear on record (an older client sends none).
    gear: raw.gear && typeof raw.gear === 'object' ? sanitizeGear(raw.gear) : null,
  };
}

export function runReward(run) {
  // Famine doubles run earnings; other vows add a tenth per heat point.
  const oath = oathGold(run.oaths || []);
  const multiplier = DIFF_GOLD[run.diff] * (run.nightmare ? NIGHTMARE_GOLD : 1) * oath;
  const collected = Math.round(run.gold * multiplier);
  // A wage for the time on the clock (PROGRESS.wage a second), at the same rate as the gold.
  const wage = Math.round(PROGRESS.wage * run.time * multiplier);
  const bonus = run.victory ? Math.round(VICTORY_BONUS[run.mode] * DIFF_BONUS[run.diff] * oath) : 0;
  // `gold`: the gold credited, as picked up after the cap (sanitizeRun) and with any gear sold
  // (applyRun), for the results line to print what was paid for, not what was claimed.
  return { gold: run.gold, collected, wage, bonus, total: collected + wage + bonus, multiplier };
}

// The unlock bounty (PROGRESS.bounty) a settled reward earns: for each milestone it reached (its
// `unlocked`: a weapon, a relic, an ultimate; nothing for a relic only put up for sale) and each
// hero, map and mode it opened (its `unlocks`; nothing for a Dungeon hero or an achievement).
const bountyFor = (type) => (Object.hasOwn(PROGRESS.bounty, type) ? PROGRESS.bounty[type] : 0);
export const unlockGold = (r) =>
  (r.unlocked || []).reduce((n, e) => n + (e.buy ? 0 : bountyFor(e.type)), 0) + (r.unlocks || []).reduce((n, k) => n + bountyFor(k.split(':')[0]), 0);
// What of a settled reward's total is its bounty: all of it past the gold, the wage and the bonus
// (the receipt keeps no field of its own for it). 0 for an older reward.
export const bountyOf = (r) => Math.max(0, (r.total || 0) - (r.collected || 0) - (r.wage || 0) - (r.bonus || 0) - (r.armoryGrant || 0));

// Modern runs accumulate credit at each kill, so a changing rate never takes back progress.
// Older reports without that total use the end-of-run rate. Both are bounded by the nominal
// population ratio and the run's time, as live milestone banners are (Game.lockReached).
export function countedKills(kills, time, diff, nightmare, map, effort, mode = 's15') {
  const most = kills * PROGRESS.effort[diff] * (nightmare ? PROGRESS.nightmareEffort : 1);
  const credit = Number.isFinite(effort) ? Math.max(0, effort) : kills * killCredit(phaseAt(mode, time), diff, nightmare, mode, time);
  return Math.min(Math.round(Math.min(credit, most)), 50 + time * 240 * mapMore(map));
}
const effortFor = (run) => run.effort;

// The runs banked last (the profile's rr), each by a 32-bit hash of its id in 8 hex digits (runKey,
// FNV-1a): a receipt is paid once, and one that started before the runs since (another tab or
// window banked them meanwhile) is still paid as long as they are all on the list (applyRun).
const RECENT_RUNS = 4;
const RUN_KEY = /^[a-f0-9]{8}$/;
function runKey(runId) {
  let h = 0x811c9dc5;
  for (let i = 0; i < runId.length; i++) h = Math.imul(h ^ runId.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}
// Whether a run (its id) is one this save has banked: its last receipt, or one of the runs banked last.
export const runBanked = (profile, runId) =>
  validRunId(runId) && (profile?.lastRun?.id === runId || (Array.isArray(profile?.rr) && profile.rr.includes(runKey(runId))));

// The gold multipliers a run's reward can have (runReward): its difficulty's rate, a Nightmare's,
// and its oaths' heat (data/oaths.js oathGold).
const RECEIPT_MULTIPLIERS = [0.75, 1, 1.5, 2.25].flatMap((m) => OATH_GOLDS.map(g => m * g));

function sanitizeReceipt(raw, runs) {
  if (!validRunId(raw?.id) || !HERO_ORDER.includes(raw.hero) || !Number.isInteger(raw.from) ||
      raw.from < 0 || raw.from >= runs || !raw.reward || typeof raw.reward !== 'object') return null;
  const r = raw.reward;
  const reward = Object.fromEntries(['gold', 'collected', 'wage', 'bonus', 'total'].map(key => [key, int(r[key], 0, 1e9)]));
  if (r.armoryGrant === PROGRESS.armoryGrant) reward.armoryGrant = r.armoryGrant;
  reward.multiplier = RECEIPT_MULTIPLIERS.find((m) => Math.abs(m - r.multiplier) < 1e-9) ?? 1;
  if (r.gearConflict === true) reward.gearConflict = true;
  if (r.heat > 0) {
    reward.heat = int(r.heat, 1, MAX_HEAT);
    reward.heatBest = r.heatBest === true;
  }
  if (r.spoilsGold > 0) reward.spoilsGold = int(r.spoilsGold, 0, 1e9);
  if (r.short > 0) reward.short = int(r.short, 0, 1e9);
  // The night's trades at Nanni's stall, compactly (settleTrades): kept on every receipt, pending or
  // not, so a repeated settlement still returns them (shared/trade.js tradeOf reads them).
  if (Array.isArray(r.t)) {
    const t = [int(r.t[0], 0, 1e9), int(r.t[1], 0, 1e9), int(r.t[2], 0, 999)];
    if (t.some(Boolean)) reward.t = t;
  }
  reward.unlocks = Array.isArray(r.unlocks) ? r.unlocks.slice(0, HERO_ORDER.length + 10).filter(key => {
    if (typeof key !== 'string') return false;
    const [type, id, extra] = key.split(':');
    if (extra !== undefined) return false;
    if (type === 'hero' || type === 'dungeon') return HERO_ORDER.includes(id);
    if (type === 'mode') return MODES.includes(id);
    if (type === 'map') return MAP_IDS.includes(id);
    return (type === 'achievement' || type === 'feature') && /^[a-z0-9_]{2,32}$/.test(id || '');
  }) : [];
  reward.unlocked = [];
  for (const entry of Array.isArray(r.unlocked) ? r.unlocked.slice(0, LOCKS.length + 1) : []) {
    if (entry?.type === 'ult' && entry.id === raw.hero) {
      reward.unlocked.push({ type: 'ult', id: raw.hero, need: needText({ need: 'time', at: PROGRESS.ultTime }) + ' with this hero' });
      continue;
    }
    const lock = LOCKS.find(l => l.type === entry?.type && l.id === entry?.id);
    if (lock && !lock.retired) reward.unlocked.push({ type: lock.type, id: lock.id, need: needText(lock), ...(lock.buy ? { buy: true } : {}) });
  }
  if (r.ranked) {
    const time = int(r.ranked.time, 0, MAX_TIME.ranked), best = int(r.ranked.best, time, MAX_TIME.ranked);
    reward.ranked = { time, best, personalBest: r.ranked.personalBest === true, title: rankTitle(time) };
  }
  const pending = raw.pending === true;
  const claims = pending ? packSpoils(unpackSpoils(raw.claims, MAX_CLAIMS).filter(e => e.state !== 'found')) : '';
  return {
    id: raw.id, from: raw.from, hero: raw.hero, pending, reward,
    spoils: pending ? packSpoils(unpackSpoils(raw.spoils)) : '',
    ...(claims && { claims }),
    ...(pending && validClaimIndices(raw.claimIndices) && { claimIndices: [...raw.claimIndices] }),
    ...(pending && raw.truncated === true ? { truncated: true } : {}),
  };
}

export function acknowledgeReveal(profile, id) {
  const p = sanitizeProfile(profile), receipt = p.lastRun;
  if (!validRunId(id) || receipt?.id !== id) return { ok: false, profile: p, error: 'That run receipt is unavailable' };
  if (unpackSpoils(receipt.claims, MAX_CLAIMS).some(e => e.state === 'sealed')) {
    return { ok: false, profile: p, error: 'Equip, keep in inventory or sell every collected item first' };
  }
  receipt.pending = false;
  receipt.spoils = '';
  delete receipt.truncated;
  delete receipt.claims;
  delete receipt.claimIndices;
  return { ok: true, profile: p };
}

export function resolveSpoil(profile, { id, index, action, expectedGearRev, expectedCost } = {}) {
  const p = sanitizeProfile(profile), receipt = p.lastRun;
  if (!validRunId(id) || receipt?.id !== id) {
    return { ok: false, profile: p, error: 'That run receipt is unavailable' };
  }
  // Keep the remaining finds together, then close the receipt in the same save.
  // A repeated request after its response was lost must never add them twice.
  if (action === 'keep-all') {
    if (!receipt.pending) return { ok: true, profile: p, repeated: true };
    const entries = unpackSpoils(receipt.claims, MAX_CLAIMS), pending = entries.filter(e => e.state === 'sealed');
    const needed = pending.length - (MAX_STASH - p.stash.length);
    if (needed > 0) return { ok: false, profile: p, error: `Inventory needs ${needed} more free ${needed === 1 ? 'slot' : 'slots'} to keep all ${pending.length} ${pending.length === 1 ? 'find' : 'finds'}.` };
    for (const entry of pending) {
      p.stash.push(entry.item);
      entry.state = 'stashed';
    }
    receipt.claims = packSpoils(entries);
    // Completion uses the same compact receipt as individual decisions followed
    // by Continue: resolved history is discarded, while the banked reward stays.
    return acknowledgeReveal(p, id);
  }
  if (!receipt.pending) return { ok: false, profile: p, error: 'That run receipt is unavailable' };
  const entries = unpackSpoils(receipt.claims, MAX_CLAIMS), entry = entries[index];
  if (!Number.isInteger(index) || !entry || !['equip', 'sell', 'stash', 'identify'].includes(action)) {
    return { ok: false, profile: p, error: 'Choose an item and a valid action' };
  }
  const state = action === 'equip' ? 'worn' : action === 'stash' ? 'stashed' : 'sold';
  if (action === 'identify' && itemIdentified(entry.item)) return { ok: true, profile: p, repeated: true };
  if (action !== 'identify' && entry.state === state) return { ok: true, profile: p, repeated: true };
  if (entry.state !== 'sealed') return { ok: false, profile: p, error: 'That item was already settled' };
  const item = entry.item, hero = receipt.hero, gear = p.gear[hero] || {};
  if (action === 'identify') {
    const checked = identifyOwned(p, item, expectedCost);
    if (checked.error) return { ok: false, profile: p, error: checked.error };
    entry.item = checked.item;
    receipt.claims = packSpoils(entries);
    return { ok: true, profile: p, cost: checked.cost };
  }
  if (action === 'stash') {
    if (p.stash.length >= MAX_STASH) return { ok: false, profile: p, error: 'Inventory full. Sell or equip a stored item first.' };
    p.stash.push(item);
    entry.state = state;
    receipt.claims = packSpoils(entries);
    return { ok: true, profile: p };
  }
  let gold = itemPrice(item);
  if (action === 'equip') {
    const revision = gearRevision(p, hero), worn = gear[item.slot];
    if (expectedGearRev !== revision) return { ok: false, profile: p, error: 'Equipment changed. Review this slot again.' };
    if (!canEquipItem(item, hero)) return { ok: false, profile: p, error: 'That weapon does not fit this hero' };
    if (itemIdentified(item) && powerWorn(gear, item.power, item.slot)) return { ok: false, profile: p, error: 'That legendary power is already equipped' };
    // Keep replaced equipment so the player chooses what to sell at camp.
    if (worn && p.stash.length >= MAX_STASH) return { ok: false, profile: p, error: 'Inventory full. Make room for the equipped item first.' };
    if (worn) p.stash.push(worn);
    gold = 0;
    p.gear[hero] = { ...gear, [item.slot]: item };
    p.gearRev[hero] = revision + 1;
  }
  p.gold = int(p.gold + gold, 0, 1e9);
  entry.state = state;
  receipt.claims = packSpoils(entries);
  return { ok: true, profile: p };
}

function identifyOwned(p, item, expectedCost) {
  const cost = identificationCost(p);
  if (itemIdentified(item)) return { error: 'That item is already identified' };
  if (expectedCost !== undefined && expectedCost !== cost) return { error: 'Identification price changed. Review the item again.' };
  if (p.gold < cost) return { error: `Identification costs ${cost} gold` };
  p.gold -= cost;
  p.identifications++;
  return { item: { ...item, identified: true }, cost };
}

// Inventory changes use the exact inspected item to reject stale tabs and duplicate sales.
export function manageInventory(profile, { hero, source, index, slot, expected, action, expectedGearRev, expectedCost, expectedStashSize, claim } = {}) {
  const p = sanitizeProfile(profile);
  if (!p.heroes.includes(hero) || !['stash', 'gear'].includes(source) || !['identify', 'equip', 'sell', 'stash'].includes(action)) {
    return { ok: false, profile: p, error: 'Choose an item and a valid action' };
  }
  if (claim !== undefined) {
    const receipt = p.lastRun;
    if (source !== 'stash' || action !== 'sell' || !receipt?.pending || receipt.id !== claim?.id || receipt.hero !== hero ||
        !Number.isInteger(claim.index) || unpackSpoils(receipt.claims, MAX_CLAIMS)[claim.index]?.state !== 'sealed') {
      return { ok: false, profile: p, error: 'That find is no longer pending.' };
    }
  }
  const gear = p.gear[hero] || {}, revision = gearRevision(p, hero);
  const item = source === 'stash' && Number.isInteger(index) ? p.stash[index] : source === 'gear' ? gear[slot] : null;
  if (!item || !sameItem(item, sanitizeItem(expected)) || expectedGearRev !== revision ||
      source === 'stash' && expectedStashSize !== undefined && expectedStashSize !== p.stash.length) {
    return { ok: false, profile: p, error: 'Inventory changed. Review the item again.' };
  }
  if (action === 'identify') {
    const checked = identifyOwned(p, item, expectedCost);
    if (checked.error) return { ok: false, profile: p, error: checked.error };
    if (source === 'stash') p.stash[index] = checked.item;
    else {
      p.gear[hero] = { ...gear, [slot]: checked.item };
      p.gearRev[hero] = revision + 1;
    }
    return { ok: true, profile: p, cost: checked.cost };
  }
  if (action === 'equip') {
    if (source !== 'stash' || !canEquipItem(item, hero)) return { ok: false, profile: p, error: 'That weapon does not fit this hero' };
    if (itemIdentified(item) && powerWorn(gear, item.power, item.slot)) return { ok: false, profile: p, error: 'That legendary power is already equipped' };
    p.stash.splice(index, 1);
    if (gear[item.slot]) p.stash.push(gear[item.slot]);
    p.gear[hero] = { ...gear, [item.slot]: item };
    p.gearRev[hero] = revision + 1;
  } else {
    if (action === 'stash' && (source !== 'gear' || p.stash.length >= MAX_STASH)) return { ok: false, profile: p, error: 'Inventory full' };
    if (source === 'stash') p.stash.splice(index, 1);
    else {
      delete gear[slot];
      p.gearRev[hero] = revision + 1;
    }
    if (action === 'stash') p.stash.push(item);
    else p.gold = int(p.gold + itemPrice(item), 0, 1e9);
  }
  return { ok: true, profile: p };
}

// A trade in the village, between runs (ui/village-trade.js): a ware of Nanni's shelf bought, worn
// by a recruited hero or put in the stash ({ action: 'buy', hero, cell, to: 'wear' | 'stash',
// expected, expectedCost, expectedGearRev }), or one of Kessa's gambles thrown ({ action: 'gamble',
// kind, expectedCost, expectedGx }). The goods are rolled here from the profile's own numbers
// (shared/trade.js villageShelf, villageGambleItem), so nothing the client says can mint one; the
// expected values only refuse a tab that looked at an older shelf, price or throw. A replayed buy
// finds its ware owned ('Sold.') and a replayed gamble finds gx moved: neither is charged twice.
// Selling in the village is manageInventory's sell.
export function villageTrade(profile, d = {}) {
  const p = sanitizeProfile(profile), no = (error) => ({ ok: false, profile: p, error });
  if (p.lastRun?.pending) return no('Reveal the previous run spoils first');
  const k = d.action === 'buy' ? d.cell : d.kind;
  if (!Number.isInteger(k) || k < 0 || k >= KINDS.length) return no('Choose a ware');
  if (d.action === 'buy') {
    const hero = d.hero, ware = villageShelf(p)[k], it = ware.item;
    if (!p.heroes.includes(hero)) return no('Choose a recruited hero');
    if (!sameItem(it, sanitizeItem(d.expected))) return no("Nanni's shelf changed. Look again.");
    if (ware.sold) return no('Sold.');
    if (d.expectedCost !== ware.price) return no('The price changed. Look again.');
    if (p.gold < ware.price) return no('Not enough gold');
    if (d.to === 'wear') {
      const gear = p.gear[hero] || {}, rev = gearRevision(p, hero), worn = gear[it.slot];
      if (d.expectedGearRev !== rev) return no('Equipment changed. Review this slot again.');
      if (!canEquipItem(it, hero)) return no('That weapon does not fit this hero');
      if (itemIdentified(it) && powerWorn(gear, it.power, it.slot)) return no('That legendary power is already equipped');
      // The piece worn there is never sold silently: it goes to the stash, which needs the room.
      if (worn && p.stash.length >= MAX_STASH) return no('Your inventory is full.');
      if (worn) p.stash.push(worn);
      p.gear[hero] = { ...gear, [it.slot]: it };
      p.gearRev[hero] = rev + 1;
    } else if (d.to === 'stash') {
      if (p.stash.length >= MAX_STASH) return no('Your inventory is full.');
      p.stash.push(it);
    } else return no('Choose where it goes');
    p.gold -= ware.price;
    return { ok: true, profile: p, cost: ware.price, item: it };
  }
  if (d.action === 'gamble') {
    const price = gamblePrice(k);
    if (d.expectedCost !== price) return no('The price changed. Look again.');
    if (d.expectedGx !== p.gx) return no('The bones were thrown elsewhere. Look again.');
    if (p.gx >= GX_MAX) return no('Enough for one night. Come back after the next.');
    if (p.stash.length >= MAX_STASH) return no('Your inventory is full.');
    if (p.gold < price) return no('Not enough gold');
    const item = villageGambleItem(p, k);
    p.gold -= price;
    p.stash.push(item);
    p.gx++;
    return { ok: true, profile: p, cost: price, item };
  }
  return no('Choose a trade');
}

const sameSlot = (a, b) => !a && !b || sameItem(a, b);

function settleRunGear(p, run, raw) {
  const soldOnConflict = [];
  if (!run.gear) return { soldOnConflict };
  const current = p.gear[run.hero] || {};
  const stale = (raw.gearRev ?? 0) !== gearRevision(p, run.hero);
  if (stale && !raw.gearStart) return { gearConflict: true, soldOnConflict };
  const start = stale ? sanitizeGear(raw.gearStart) : current;
  const changed = SLOTS.filter(slot => !sameSlot(start[slot], run.gear[slot]));
  if (changed.filter(slot => run.gear[slot]).length > run.found) return { gearConflict: stale, soldOnConflict };

  const next = { ...current };
  let legitimateSales = 0, disputedSales = 0, gearConflict = false;
  const collected = stale ? unpackSpoils(raw.spoils, run.found) : [];
  for (const slot of changed) {
    const incoming = run.gear[slot], previous = start[slot];
    const conflict = stale && (!sameSlot(current[slot], previous) || (incoming && powerWorn(next, incoming.power, slot)));
    if (conflict) {
      gearConflict = true;
      if (previous) disputedSales += itemPrice(previous);
      if (incoming && collected.some(e => e.state === 'worn' && sameItem(e.item, incoming))) soldOnConflict.push(incoming);
      continue;
    }
    if (previous) legitimateSales += itemPrice(previous);
    if (incoming) next[slot] = incoming;
    else delete next[slot];
  }
  const claim = Math.max(0, run.claim - disputedSales);
  run.gold = Math.min(claim, run.gold + legitimateSales) + soldOnConflict.reduce((n, it) => n + itemPrice(it), 0);
  if (Object.keys(next).length) p.gear[run.hero] = next;
  else delete p.gear[run.hero];
  return { gearConflict, soldOnConflict };
}

// The night's trades (a sealed report's `trade` block, game/loot/kit.js report): the gear bought,
// gambled, worn, stashed and sold at Nanni's stall and from the inventory, and the bank drawn.
// Nothing in it is believed as told. Every purchase is rolled again here from its keys (shared/
// trade.js), only within the stalls the run's own clock reached; every piece held at the end must
// have come from somewhere (the gear worn and the stash at the start, the finds the run decided,
// the purchases kept), and one that did not is dropped; every piece that came in and is gone was
// sold, and its price is worked out here, never read. The gold is proved before anything is
// delivered: while the save's gold, the night's gold (`earned`: the reward and the sale of the finds
// past the claims) and the sales cannot pay the bank drawn, the last purchase is undone. Then the
// plan is applied once, gold included: applyRun adds neither the reward nor that sale again. Never
// multiplied: neither the bank drawn nor the sales pass through a difficulty's, a Nightmare's or the
// oaths' rate. A bank drawn that even then is not covered (another tab spent the save's gold while
// the run spent it on potions and services, which undo nothing) is `short`, which applyRun takes
// from the unlock bounty; the purse never goes below 0.
//   -> { gearConflict, trade: [drawn, sold, bought], short }
function settleTrades(p, run, raw, earned) {
  const hero = run.hero, trade = raw.trade;
  const S0 = sanitizeGear(raw.gearStart);
  const T0 = unpackSpoils(trade.stash0, MAX_STASH).map((e) => e.item);
  const F = unpackSpoils(raw.spoils, run.found).filter((e) => e.state !== 'sealed').map((e) => e.item);
  let drawn = int(trade.drawn, 0, 1e9);

  // 1. The purchases: shelf buys [n, c], each cell once, and gambles [n, j, k], a visit's throws in
  // order from its first (j counts those kept before it), of a kind that stall offered. Only the
  // stalls the surface clock reached. In Survival overtime the results clock stays at dawn.
  // Earlier reports did not record surface overtime separately from time underground.
  const surfaceTime = run.mode === 's15' && run.time >= 15 * 60
    ? int(trade.surfaceTime ?? run.realTime, run.time, run.realTime) : run.time;
  const visits = stallVisits(run.mode, surfaceTime, trade.v);
  const claimed = Array.isArray(trade.deals) ? trade.deals.slice(0, visits * (STALL_SHELF + STALL_GAMBLES)) : [];
  const B = [], shelved = new Set(), thrown = new Map();
  for (const d of claimed) {
    if (!Array.isArray(d) || !d.every((x) => Number.isInteger(x)) || d[0] < 1 || d[0] > visits) continue;
    const n = d[0];
    if (d.length === 2) {
      const c = d[1];
      if (c < 0 || c >= STALL_SHELF || shelved.has(n * STALL_SHELF + c)) continue;
      shelved.add(n * STALL_SHELF + c);
      const item = stallWare(raw.runFrom, n, c, hero);
      B.push({ item, price: buyPrice(item) });
    } else if (d.length === 3) {
      const j = d[1], k = d[2];
      if (j !== (thrown.get(n) || 0) || j >= STALL_GAMBLES || !stallGambleKinds(n, hero).includes(k)) continue;
      thrown.set(n, j + 1);
      const item = stallGambleItem(raw.runFrom, n, j, k, hero);
      B.push({ item, price: gamblePrice(k) });
    }
  }
  // No more bought than the gold spent could pay: the bank drawn and the night's own gold spent.
  const spentTonight = Math.max(0, run.picked - run.gold);
  while (B.length && B.reduce((n, b) => n + b.price, 0) > drawn + spentTonight) B.pop();

  // Whether nothing changed under the run: this hero's gear and the stash as the run found them. A
  // bank spent meanwhile (the Armory) leaves this true; its gold is settled below.
  const current = p.gear[hero] || {};
  const fast = gearRevision(p, hero) === (raw.gearRev ?? 0) && SLOTS.every((s) => sameSlot(current[s], S0[s])) &&
    p.stash.length === T0.length && p.stash.every((it, i) => sameItem(it, T0[i]));

  // 2-5. The plan, on copies (nothing in p changes until it is paid for), from the purchases kept.
  const plan = () => {
    let conflict = false;
    // 2. Worn only what fits him, one of each legendary power; the rest to the stash while it has
    // room, else sold. A report without gear wore what it started with (sanitizeRun's null).
    const worn = { ...(run.gear || S0) };
    const stash = unpackSpoils(trade.stash, MAX_STASH).map((e) => e.item);
    for (const s of SLOTS) {
      const it = worn[s];
      if (!it || (canEquipItem(it, hero) && !(itemIdentified(it) && powerWorn(worn, it.power, s)))) continue;
      delete worn[s];
      if (stash.length < MAX_STASH) stash.push(it);
    }
    // 3. Every piece held at the end against a source, worn first; one with none is minted, dropped.
    const sources = [
      ...SLOTS.filter((s) => S0[s]).map((s) => ({ item: S0[s], before: true })),
      ...T0.map((item) => ({ item, before: true })),
      ...F.map((item) => ({ item, before: false })),
      ...B.map(({ item }) => ({ item, before: false })),
    ];
    const fresh = []; // the pieces held at the end that are new to the save (a find or a purchase)
    const matched = (it) => {
      const src = sources.find((x) => !x.used && sameItem(x.item, it));
      if (!src) {
        conflict = true;
        return false;
      }
      src.used = true;
      if (!src.before) fresh.push(it);
      return true;
    };
    for (const s of SLOTS) if (worn[s] && !matched(worn[s])) delete worn[s];
    const kept = stash.filter((it) => matched(it));
    // 4. Every source not held at the end was sold, at its face value.
    let sales = sources.reduce((n, x) => (x.used ? n : n + itemPrice(x.item)), 0);
    // 5. The holdings: as the run left them, or, when another tab moved this hero's gear or the
    // stash meanwhile, the current ones with only the run's net effect.
    if (fast) return { conflict, sales, gear: worn, stash: kept };
    const gear = { ...current }, held = [...p.stash];
    for (const x of sources) {
      if (x.used || !x.before) continue;
      // A piece the run sold that the save still holds goes; one already gone elsewhere is not paid.
      const i = held.findIndex((it) => sameItem(it, x.item));
      if (i >= 0) held.splice(i, 1);
      else if (sameItem(gear[x.item.slot], x.item)) delete gear[x.item.slot];
      else sales -= itemPrice(x.item);
    }
    for (const it of fresh) {
      if (held.length < MAX_STASH) held.push(it);
      else sales += itemPrice(it);
    }
    return { conflict: true, sales, gear, stash: held };
  };

  // 6. The gold, before delivery: the save's gold as it is now (another tab may have spent some), the
  // night's reward and the sales against the bank drawn. While short, the last purchase is undone and
  // its price refunded through `drawn`; with none left, the bank paid only potions and services.
  let out = plan(), undone = false;
  let net = p.gold + earned - drawn + out.sales;
  while (net < 0 && B.length) {
    drawn = Math.max(0, drawn - B.pop().price);
    undone = true;
    out = plan();
    net = p.gold + earned - drawn + out.sales;
  }
  const conflict = out.conflict || undone || net < 0;

  // 7. The plan applied.
  const moved = SLOTS.some((s) => !sameSlot(out.gear[s], current[s]));
  if (Object.keys(out.gear).length) p.gear[hero] = out.gear;
  else delete p.gear[hero];
  p.stash = out.stash;
  if (moved) p.gearRev[hero] = gearRevision(p, hero) + 1;
  p.gold = int(net, 0, 1e9);
  return { gearConflict: conflict, trade: [drawn, out.sales, B.length], short: Math.max(0, -Math.floor(net)) };
}

export function applyRun(profile, rawRun) {
  const p = sanitizeProfile(profile);
  if (DEMO && (!demoHeroAllowed(rawRun?.hero) || !demoModeAllowed(rawRun?.mode) || !demoMapAllowed(rawRun?.map))) {
    return { ok: false, profile: p, error: 'This adventure is outside the free demo' };
  }
  const modern = rawRun?.runId !== undefined || rawRun?.runFrom !== undefined;
  if (modern) {
    const { runId, runFrom } = rawRun;
    if (!validRunId(runId) || !Number.isSafeInteger(runFrom) || runFrom < 0) return { ok: false, profile: p, error: 'Invalid run receipt' };
    if (p.lastRun?.id === runId && p.lastRun.from === runFrom) return { ok: true, profile: p, reward: p.lastRun.reward, repeated: true };
    // A receipt is paid once. A run that started before others banked (in another tab or window) is
    // paid as long as every run banked since it started is on the list of those banked last (rr),
    // so that one it is not on was never paid; runFrom stays its stall's seed (settleTrades).
    if (runBanked(p, runId)) return { ok: false, profile: p, error: 'Another window of the game already saved this run' };
    if (runFrom > p.runs || p.runs - runFrom > p.rr.length || p.runs >= 1e7) return { ok: false, profile: p, error: 'Progress changed before this run could be saved' };
    // Another run's spoils wait to be revealed: this one is kept to save once they are (wait).
    if (p.lastRun?.pending) return { ok: false, profile: p, wait: true, error: 'Reveal the previous run spoils first' };
  }
  const sealed = modern && rawRun.sealedGear === true;
  if (sealed && rawRun.trade != null && !supportsTradeReport(rawRun.trade.v)) {
    return { ok: false, profile: p, tradeUpdate: true, error: 'Update the game to save this trade.' };
  }
  // The caps at this save's own Armory Greed, and at its map's horde (MAP_MORE) only where that map is
  // open to it: a report from one still shut, which marks no map (below), is held to the Darkwood's,
  // as no night this save could have played sent more (the review of 28 October 2026).
  const run = sanitizeRun(rawRun && typeof rawRun === 'object' && !mapOpen(p, rawRun.map) ? { ...rawRun, map: null } : rawRun, metaBonuses(p).greed);
  if (!run) return { ok: false, profile: p, error: 'Invalid run' };
  if (!canPlay(p, run.mode, run.hero)) return { ok: false, profile: p, error: 'That mode is locked for this hero' };
  const before = new Set(openings(p));
  // The gold found, for the record (best.gold, below): the gold held unless some was spent (sanitizeRun).
  const ul0 = p.ul, uu0 = p.uu, pickedUp = run.picked;
  // The gear the hero wears at the end is theirs to keep, as long as no more of it is new than
  // the run found; whatever they wore coming in that is gone was sold, and its price may be in
  // the gold. Other heroes' gear is theirs alone.
  const sealedSpoils = sealed && partitionRunSpoils(rawRun.spoils, run.found, rawRun.claimIndices, rawRun.selectSpoils === true);
  if (sealed && !sealedSpoils) return { ok: false, profile: p, error: 'Choose which collected items to keep first' };
  const { gearConflict, soldOnConflict } = sealed ? {} : settleRunGear(p, run, rawRun);
  // Five minutes on the clock (each recruit's own bar) bring in the next hero, a run with any hero
  // (the owner's, 29 November 2026, on the review's L4-01 / L7-03: "hero times unlock the next one";
  // until then only a run with the hero just before him counted). One recruit a run.
  const next = nextHeroUnlock(p);
  const reward = runReward(run);
  if (next && run.time >= heroUnlockTime(next)) p.heroes.push(next);
  if (run.copperVictory && demoHeroAllowed('eanasir') && !p.heroes.includes('eanasir')) p.heroes.push('eanasir');
  // A first win on this map and difficulty (firstWin): in the bonus, read before the win marks it.
  const first = firstWin(p, run);
  if (first) {
    reward.bonus += first;
    reward.total += first;
  }
  p.runs = int(p.runs + 1, 0, 1e7);
  p.gx = 0; // the seeds moved with the runs; the count starts again (shared/trade.js villageGambleItem)
  p.kills = int(p.kills + run.kills, 0, 1e12);
  const firstSlot = PROGRESS.exclusionAt[0], effortBefore = p.effort;
  p.effort = int(p.effort + effortFor(run), 0, 1e12);
  if (effortBefore < firstSlot && p.effort >= firstSlot) {
    reward.armoryGrant = PROGRESS.armoryGrant;
    reward.total += reward.armoryGrant;
  }
  // Trade settlement credits the whole reward once, including a newly earned Armory grant
  // and any finds beyond the claim limit. It also reconciles sales and spending against the bank.
  const traded = sealed && rawRun.trade ? settleTrades(p, run, rawRun, reward.total + sealedSpoils.overflowGold) : null;
  if (gearConflict || traded?.gearConflict) reward.gearConflict = true;
  if (traded && traded.trade.some(Boolean)) reward.t = traded.trade;
  if (!traded) p.gold = int(p.gold + reward.total, 0, 1e9);
  if (run.died) p.deaths = int(p.deaths + 1, 0, 1e7);
  let personalBest = false;
  if (run.victory) {
    p.wins[run.mode][DIFFICULTIES.indexOf(run.diff)] += 1;
    // A night won on a Survival map open to this save is its mark there, which opens the next on
    // the ladder (mapsEarned, below). A run is never refused for its map (28 October 2026,
    // test/profile.test.js): one without a map (the tests, the bots, an older client), or on a map
    // still shut, is paid and counted as ever but marks no map.
    if (run.map && mapOpen(p, run.map)) p.mw = withBit(p.mw, winBit(run.map, DIFFICULTIES.indexOf(run.diff)));
    let f = p.feats[run.hero] || 0;
    if (run.mode === 's15') f |= FEAT.survivalHard;
    if (run.mode === 'dungeon') f |= FEAT.dungeon;
    const marks = WIN_MARKS[run.mode];
    f |= (marks[run.diff] || 0) | (run.nightmare ? marks.nightmare : 0);
    if (f) p.feats[run.hero] = f;
  }
  if (run.evolved) p.feats[run.hero] = (p.feats[run.hero] || 0) | FEAT.evolved;
  for (const id of run.evos) {
    discoverEvo(p, id);
    if (EVO_IDS.includes(id) && !p.ev.includes(id)) p.ev.push(id);
  }
  if (run.mode === 'dungeon') {
    const depth = run.victory ? 4 : run.floor;
    p.best.dungeon = Math.max(p.best.dungeon, depth);
  } else if (run.mode === 'ranked') {
    personalBest = run.time > (p.ranked[run.hero] || 0);
    if (personalBest) p.ranked[run.hero] = run.time;
  } else {
    p.best[run.mode] = Math.max(p.best[run.mode], Math.min(run.time, MAX_TIME[run.mode]));
  }
  p.best.kills = Math.max(p.best.kills, run.kills);
  p.best.level = Math.max(p.best.level, run.level);
  p.best.time = Math.max(p.best.time, run.time);
  // His longest run, any mode (the clock that brings in the next hero and opens his ultimate).
  if (run.time > 0) p.bt[run.hero] = Math.max(p.bt[run.hero] || 0, run.time);
  // A night won under oaths: its heat, and whether it beat his best heat won (the results' NEW
  // BEST); a reward without oaths has neither, as it had before them.
  const heat = run.victory ? heatOf(run.oaths || []) : 0;
  if (heat) {
    reward.heat = heat;
    reward.heatBest = heat > (p.oh[run.hero] || 0);
    if (reward.heatBest) p.oh[run.hero] = heat;
  }
  p.best.gold = Math.max(p.best.gold, pickedUp);
  p.best.bosses = Math.max(p.best.bosses, run.bosses);
  p.best.combo = Math.max(p.best.combo, run.combo);
  p.mo = mapsEarned(p); // the map after one with a night won on it, told with the rest (openings)
  reward.unlocks = openings(p).filter((k) => !before.has(k));
  // The milestones this run reached (shared/progress.js), for the results screen to announce:
  //   [{ type: 'weapon' | 'relic' | 'ult', id, need }]
  p.ul = orBits(p.ul, earnedBits(p));
  if (run.time >= PROGRESS.ultTime) p.uu |= heroBit(run.hero);
  reward.unlocked = [];
  LOCKS.forEach((l, i) => {
    if (lockOpen(p, i) && !hasBit(ul0, i)) reward.unlocked.push({ type: l.type, id: l.id, need: needText(l), ...(l.buy ? { buy: true } : {}) }); // buy: only put up for sale (the results say so)
  });
  if ((p.uu & ~uu0) !== 0) reward.unlocked.push({ type: 'ult', id: run.hero, need: needText({ need: 'time', at: PROGRESS.ultTime }) + ' with this hero' });
  // Each opened pays its bounty once (unlockGold): told only as it opens, so nothing pays twice. A
  // bank drawn that the save's gold no longer covered (settleTrades short) is paid from it first.
  const bounty = unlockGold(reward);
  reward.total += bounty;
  if (traded?.short) reward.short = traded.short;
  p.gold = int(p.gold + bounty - Math.min(bounty, traded?.short || 0), 0, 1e9);
  if (run.mode === 'ranked') reward.ranked = { time: run.time, best: p.ranked[run.hero] || 0, personalBest, title: rankTitle(run.time) };
  if (modern) {
    const { claims, history, overflowGold } = sealed
      ? sealedSpoils
      : { history: settledSpoils(rawRun.spoils, run.found, p.gear[run.hero], soldOnConflict) };
    if (overflowGold) {
      if (!traded) p.gold = int(p.gold + overflowGold, 0, 1e9); // settleTrades already paid it (above)
      reward.spoilsGold = overflowGold;
    }
    p.lastRun = { id: rawRun.runId, from: rawRun.runFrom, hero: run.hero, pending: !!(claims || history), spoils: history, reward, ...(claims && { claims }) };
    p.rr = [...p.rr, runKey(rawRun.runId)].slice(-RECENT_RUNS);
    if (sealed && history && rawRun.claimIndices !== undefined) p.lastRun.claimIndices = [...rawRun.claimIndices];
  }
  return { ok: true, profile: p, reward, run };
}

export function totalWins(profile) {
  let n = 0;
  for (const m of WIN_MODES) for (const w of profile.wins[m]) n += w;
  return n;
}

// Multipliers the Armory grants at the start of every run.
export function metaBonuses(profile) {
  const r = (id) => profile?.up?.[id] || 0;
  return {
    might: 1 + 0.05 * r('might'),
    armor: r('armor'),
    maxHp: 1 + 0.1 * r('vitality'),
    regen: 0.1 * r('recovery'),
    cooldown: 1 - 0.03 * r('haste'),
    area: 1 + 0.05 * r('reach'),
    speed: 1 + 0.05 * r('swiftness'),
    magnet: 1 + 0.2 * r('magnet'),
    luck: 1 + 0.1 * r('fortune'),
    growth: 1 + 0.04 * r('wisdom'),
    greed: 1 + 0.1 * r('greed'),
    // All of a run's rerolls and banishes (none without the Armory since 21 October 2026), and
    // its weapon and relic slots (the game keeps to its six at most).
    reroll: PROGRESS.rerolls + r('reroll'),
    banish: PROGRESS.banishes + r('banish'),
    weaponSlots: PROGRESS.weaponSlots + r('arsenal'),
    relicSlots: PROGRESS.relicSlots + r('reliquary'),
    duration: 1 + 0.06 * r('endurance'),
    projSpeed: 1 + 0.06 * r('velocity'),
    amount: r('echo'),
    revival: r('revival'),
  };
}

// Browser storage holds the expanded roster and the last run's compact spoils ledger.
// The server separately bounds and compresses its encrypted cookie.
export const MAX_STATE = 128 * 1024;

// base64url(JSON). Our JSON is plain ASCII, so btoa/atob are safe here and
// exist both in browsers and in Node >= 16.
export function encodeState(obj) {
  return btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeState(str) {
  if (typeof str !== 'string' || str.length > MAX_STATE || !/^[A-Za-z0-9_-]*$/.test(str)) return null;
  try {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return JSON.parse(atob(s));
  } catch {
    return null;
  }
}
