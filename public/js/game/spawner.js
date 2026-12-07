// Decides what to spawn and when: the steady horde, timed events, champions,
// treasure thieves, breakables, shrines and survival bosses. None of it inside a
// crypt, where the night stands still; a crypt brings its own packs and lords.

import { DUNGEON_POCKETS, kindWeightsBy, SWARM_BATCH, batchEvents, HORDE_RATE, HORDE_CAP, monsterHp, minuteOf, pocketAt, RANKED_BOSSES, RANKED_BOSS_EVERY, RANKED_EVENT_EVERY, PROP_SITES } from '../data/waves.js';
import { ARRIVAL } from './arrival.js';
import { WARN } from './events.js';
import { ENEMIES, CRYPT_LORD, CHAMPION_PREFIX, CHAMPION_SUFFIX, CHAMPION_MODS } from '../data/enemies.js';
import { rand, randi, pick, weighted, TAU, chance } from '../engine/util.js';
import { sfx } from '../engine/audio.js';
import { foeAt } from '../data/maps.js';
import { steadyRate, minuteMore, lateMore, nightmareMore, NIGHTMARE_DOUBLE_AT } from '../shared/population.js';
import { PACE_OF } from './enemies.js';

// The monsters that shoot (Cultists) or lunge (Dire Wolves, Orc Brutes, Hellhounds), of which
// Normal sends a third as many (difficulty.js few).
export const isFew = (type) => !!(ENEMIES[type]?.shot || ENEMIES[type]?.charge);

// How many times its count the rules send a timed group at a phase: the horde's growth by the
// minute of the night (shared/population.js minuteMore, 1.75 times at 15:00), Normal's and
// Veteran's late horde (lateMore, 30% more from minute 9) and the run's own (runMore), as the steady
// horde grows. Nightmare's doubling uses the run clock because a Dungeon floor's phase does not
// track its elapsed time.
export const hordeMore = (g, phase) => minuteMore(phase) * lateMore(g.diff, phase) * runMore(g);
// Nightmare's doubling alone (2 once NIGHTMARE_DOUBLE_AT s of the run are past, else 1), which
// timedHordeCount rounds before so a doubled group stays an even count.
const nightmareDoubling = (g) => g.nightmare && g.time >= NIGHTMARE_DOUBLE_AT ? 2 : 1;
// Nightmare (x3, x6 once doubled: nightmareMore), Cursed Skulls, the Oath of the Horde (data/oaths.js:
// a quarter more, as a skull's) and the map (as it stands at the night's clock: data/maps.js foeAt)
// multiply the steady rate after its soft cap.
export const runMore = (g) => (g.nightmare ? nightmareMore(g.time) : 1) * (1 + 0.25 * (g.skulls || 0)) * (g.oath?.horde ? 1.25 : 1) * foeAt(g, 'horde');

// "make it more wave like, the generation of monsters ... it is too constant", then "not full on
// waves, just occasionally ... base line, + wave every once in a while" (21 October 2026): the
// steady horde comes at its rate, and every WAVE.every seconds of the night (the first at
// WAVE.first) a wave swells that rate for WAVE.length seconds, up to 1 + WAVE.peak times at its
// height, then lets it go back down. Since the horde comes at a rate (26 October 2026; it kept a
// number standing, a wave 1.6 times it) the peak is 1.5, not 0.6: a wave brings about 14 seconds'
// worth more over its 15, about what the old one poured in at once at minute 5, and what it brings
// stays for the hero to deal with.
// A timed swarm's stream: how wide across its way and how deep along it (the owner's "slightly less
// clumped up", 22 October 2026; it was 120 x 20). A swarm of more than `base` comes wider across its
// way by the square root of how many times base it brings, up to `most` times (27 October 2026: the
// swarms of 2,600-4,300 an Elite Nightmare sends landed almost whole in one 170 x 70 strip, and the
// crowd's work in each crowded cell grows as its count squared). Never deeper: at the start of the
// stream (0.55 screen diagonals off) a longer tail, or a wider stream than `most` times, would lie
// past the forest's tooFar, and Game.relocate would put it back at the screen's edge. Its size
// stays as the rules give it.
export const SWARM_SPREAD = { wide: 170, deep: 70, base: 300, most: 1.8 };

// A ring, "more intense ... 3 times as many monsters in it" (the owner's, 26 October 2026): its
// count RING.more times the rules', in RING.layers circles RING.gap px apart, each turned half a
// step so they don't line up.
export const RING = { more: 3, layers: 3, gap: 26 };

// A pack event is never fewer than PACK_LEAST, whatever the difficulty and its few take off (the
// 27 October 2026 review, D5: Normal's "Wolves on the hunt!" brought two).
export const PACK_LEAST = 6;

export function timedHordeCount(g, ev, phase) {
  const minimum = ev.type === 'pack' ? PACK_LEAST : 1;
  // Jolts already account for rare types when choosing which monster to send.
  const few = isFew(ev.enemy) && !ev.picked ? g.diff.few : 1;
  const doubling = nightmareDoubling(g);
  const beforeDoubling = ev.count * g.diff.horde * few * (hordeMore(g, phase) / doubling);
  return Math.max(minimum, Math.round(beforeDoubling)) * doubling;
}

// Jolts (the owner's, 26 October 2026): "random jolts of monsters ... every 30 - 90 seconds ... the
// computer quickly checks where the hero is currently headed" and sends a stream at him from ahead,
// close to his way but not on it (up to JOLT.spread radians off), JOLT.count of one kind as the
// difficulty and the night weigh it. No warning: that's the jolt. So it comes only of the night's
// swift and quick kinds (JOLT.pace, enemies.js PACE_OF: bats, rats, imps, hellhounds, wolves, spiders,
// goblins, slimelets) and never one that shoots: the night's count of Cultists, Orcs, Ogres or Death
// Knights locked on him unwarned was a wall of the heavy and slow (27 October 2026; Cultists are few,
// big and slow, the owner's). Every pocket of the night has one of them.
export const JOLT = { every: [30, 90], count: 6, spread: 0.45, pace: ['swift', 'quick'] };
// The first champion follows the opening swarm and the arrival of its first eligible kind.
export const CHAMPION = { first: 140, every: [105, 140] };
// What a jolt never is: the shooters (Cultists, Skeleton Archers), any kind not of JOLT.pace, and the
// pressure kinds (game/pressure.js), which come a few at a time: a jolt of the quick Gem Eater was a
// silent stream of dozens hoovering the field's gems (BW-9, 22 November 2026).
const pressureKind = (d) => !!(d.eats || d.rally || d.burst || d.shield);
export const JOLT_NOT = Object.keys(ENEMIES).filter((type) => ENEMIES[type].shot || !JOLT.pace.includes(PACE_OF[type]) || pressureKind(ENEMIES[type]));
// What is never a champion: the small fry (data/enemies.js fry: bats, rats, slimelets and their like
// on the new maps).
const FRY = Object.keys(ENEMIES).filter((type) => ENEMIES[type].fry);
// A pocket's kinds drawn by their weight (the horde's), or a champion's by weight times health
// (PD-8, 22 November 2026): drawn as the horde is, a late champion was as often a Goblin or a
// Skeleton as an Ogre, x13 of 12 or 16 health, and died inside its own name's banner. One die as ever.
const byWeight = (row) => row[1];
export const CHAMPION_BY = ([type, w]) => w * ENEMIES[type].hp;

// A champion's affix and name: three draws of `dice`, the affix (CHAMPION_MODS), then the name's
// prefix and suffix. A lord's affix is never Stoneskin, whose damage cut would take a third off
// every blow, nor Swift, which would outrun the pace it is tuned to.
const LORD_MODS = CHAMPION_MODS.filter((m) => m.id !== 'stone' && m.id !== 'swift');
export function rollChampion(dice = Math.random, lord = false) {
  const at = (list) => list[Math.floor(dice() * list.length)];
  const mod = at(lord ? LORD_MODS : CHAMPION_MODS);
  const name = at(CHAMPION_PREFIX) + at(CHAMPION_SUFFIX);
  return { mod, name };
}

// n kinds by weight ([kind, weight] rows), spread evenly: each slot goes to the kind furthest behind
// its share so far (a smooth weighted round-robin), so each comes within one of n times its share of
// the weight and none in a clump (the last stand's ring, Spawner.fire).
export function spreadKinds(rows, n) {
  const total = rows.reduce((s, [, w]) => s + w, 0), owed = rows.map(() => 0), out = [];
  for (let i = 0; i < n; i++) {
    let best = 0;
    for (let j = 0; j < rows.length; j++) if ((owed[j] += rows[j][1]) > owed[best]) best = j;
    out.push(rows[best][0]);
    owed[best] -= total;
  }
  return out;
}

// The waves run on a clock of the Spawner's own (waveClock, PD-4 of 22 November 2026), which stands
// still while a set piece is on and no wave is already swelling: a swarm, ring or pack told and
// coming (Game.warnings) and `after` s past its coming, or a night boss from his stir to `boss` s past
// his arrival. On the night's clock a wave landed in the first bat batch, on the first boss's arrival,
// in the imp batch and on the Wraith ring, harsher moments made harsher and the stretches between
// them flat; now each comes in a lull, a beat of its own.
export const WAVE = { first: 45, every: 75, length: 15, peak: 1.5, after: 12, boss: 30 };
export function waveAt(t) {
  const s = t - WAVE.first;
  if (s < 0) return 1;
  const into = s % WAVE.every;
  return into < WAVE.length ? 1 + WAVE.peak * Math.sin((into / WAVE.length) * Math.PI) : 1;
}

export class Spawner {
  constructor(g) {
    this.g = g;
    this.acc = HORDE_RATE.delay; // how long yet before the steady horde starts coming
    this.owed = null; // the steady horde's monsters due and not yet come (null: its head start yet to come)
    this.sunwardSentryUntil = 0;
    this.eventIdx = 0;
    this.eliteT = 0;
    this.thiefT = rand(140, 220);
    this.propT = 4;
    this.joltT = null; // the next jolt, rolled at the first update (so a new Game draws no random number for it)
    this.bossIdx = 0;
    // Ranked: no lord before this on the clock, a breather after one that outstayed its turn fell
    // (Game.bossDefeated: RANKED_LORD_REST).
    this.lordRest = 0;
    this.loopAt = 0; // Ranked: next looping event, in phase minutes (put in events when near)
    this.warnIdx = 0; // the next of events to announce (warn)
    this.warned = new Map(); // events index -> the announced copy, its side rolled
    this._events = null;
    this.waveClock = 0; // the waves' own clock (WAVE, waveAt): it stands while a set piece is on
    this.pieceUntil = 0; // the night's clock until which the last event or boss arrival holds it
  }

  // Whether a set piece holds the waves' clock (WAVE): an event told and coming, or come less than
  // WAVE.after s ago, or a night boss stirring or come less than WAVE.boss s ago. No dice.
  setPiece() {
    const g = this.g;
    if (g.warnings.length || g.time < this.pieceUntil) return true;
    const next = g.mode === 's15' ? g.map.bosses?.[this.bossIdx] : null;
    return !!next && g.time >= next.at - ARRIVAL.stir * g.pace;
  }

  get pockets() {
    return this.g.mode === 'dungeon' ? DUNGEON_POCKETS : this.g.map.pockets;
  }

  // The night's timed events, every swarm a batch (data/waves.js batchEvents), rolled once a run
  // the first time they are asked for: by then the mode and the floor are set, and with them how
  // far the phase moves in SWARM_BATCH.gap seconds. They are its map's (data/maps.js events: the
  // Darkwood's are data/waves.js EVENTS, Ranked's and the Dungeon's too). Survival's night has its
  // last stand among them (data/waves.js LAST_STAND), Ranked and the Dungeon only the night's events.
  get events() {
    const m = this.g.map;
    if (!this._events) this._events = this.batch(this.g.mode === 's15' && m.lastStand ? [...m.events, m.lastStand].sort((a, b) => a.at - b.at) : m.events);
    return this._events;
  }

  // Events with every swarm made a batch (data/waves.js batchEvents), its swarms SWARM_BATCH.gap
  // game seconds apart at the pace the phase moves now.
  batch(list) {
    const per = (this.phaseAfter(60) - this.g.phase) / 60;
    return batchEvents(() => randi(SWARM_BATCH.min, SWARM_BATCH.max), SWARM_BATCH.gap * per, list);
  }

  // The phase `s` game seconds from now (the clock and a Dungeon floor's clock alike).
  phaseAfter(s) {
    const g = this.g, t = g.time, f = g.floorTime;
    g.time += s;
    g.floorTime += s;
    const ph = g.phase;
    g.time = t;
    g.floorTime = f;
    return ph;
  }

  // An event about to come (events.js): its side rolled now and kept for its coming, and told.
  warn(ev) {
    const g = this.g, p = g.player;
    if (ev.type === 'swarm') ev.dir = rand(TAU);
    else if (ev.type === 'pack') {
      const pt = g.world.spawnPoint(g, 30);
      if (pt) ev.off = [pt.x - p.x, pt.y - p.y];
    }
    g.eventWarning(ev);
    return ev;
  }

  // Back to a phase (setTime, a new floor): what comes next is announced afresh.
  rewarn() {
    this.warnIdx = this.eventIdx;
    this.warned.clear();
    this.g.warnings = [];
  }

  resetForFloor(phase0) {
    this.eventIdx = this.events.findIndex((e) => e.at >= phase0 + 1.5);
    if (this.eventIdx < 0) this.eventIdx = this.events.length;
    this.loopAt = 0;
    this.eliteT = 60;
    this.thiefT = rand(90, 170);
    this.acc = 1.5;
    this.owed = null; // the difficulty's head start, or HORDE_RATE.head / .headLate
    this.rewarn();
  }

  // One of the monsters the current pocket allows, picked by weight, or the map's fallback
  // when exclusions empty the pocket. Where the
  // rules send fewer of those that shoot or lunge, one picked comes only that often (few); otherwise
  // another kind comes in its place, so the horde is as big and they are that many times fewer.
  // by: what a [kind, weight] row weighs in the draw (a champion's: CHAMPION_BY).
  pickType(phase, exclude, by = byWeight) {
    const rows = Object.entries(pocketAt(minuteOf(phase), this.pockets).spawn).filter(([type]) => !exclude || !exclude.includes(type));
    let r = weighted(rows, by);
    const few = this.g.diff.few;
    if (r && few < 1 && isFew(r[0]) && Math.random() >= few) {
      const rest = rows.filter(([type]) => !isFew(type));
      if (rest.length) r = weighted(rest, by);
    }
    return r ? r[0] : this.g.map.fallback;
  }

  // The horde's health at a phase: the night's growth, the difficulty's and its map's (data/maps.js
  // foe hp, last, as it stands at the night's clock: foeAt; 28 October 2026). Champions and a crypt's
  // packs take it too.
  stats(phase) {
    const d = this.g.diff;
    return { hpMul: monsterHp(phase, this.g.mode) * d.hp * foeAt(this.g, 'hp'), dmgMul: 1 };
  }

  // How many monsters a second the steady horde sends at a phase (data/waves.js hordeRate), however
  // many stand: the rules' rate times the difficulty's spawn, a tenth fewer on a dungeon floor, the
  // minute's growth and Veteran's late horde, bent under HORDE_RATE.knee (x / (1 + x / knee): half
  // the knee asked comes as a third of it, the knee as half, ever closer to it past that; the knee
  // grows with the minute, so Ranked's never stops growing), then Nightmare's multiplier and the
  // Cursed Skulls on top, whole (runMore). Unbent, Veteran asked 115 a second at 10:00 and Elite
  // 330 at 15:00, far past any hero's killing: the cap would have held the field full all night,
  // the standing horde again.
  rate(phase) {
    return steadyRate(phase, this.g.diff, this.g.mode) * runMore(this.g);
  }

  // The rate right now: rate, and more while a wave is on (waveAt, on the waves' own clock).
  waveRate(phase) {
    return this.rate(phase) * waveAt(this.waveClock);
  }

  // What a night or floor opens owing: its difficulty's headStart seconds of the rate (HORDE_RATE's
  // head ones without), at the rate before Nightmare's part of it, so a Nightmare night does not open
  // with three or six times the crowd at once; its tripled stream takes over from the first frame.
  // Used by the live spawner and the pressure calculator, including floors that start late.
  initialOwed(phase) {
    const g = this.g, nightmare = g.nightmare ? nightmareMore(g.time) : 1;
    return this.rate(phase) * (g.diff.headStart ?? (phase < 1 ? HORDE_RATE.head : HORDE_RATE.headLate)) / nightmare;
  }

  // The first Falchion carried into daylight can meet one ordinary Cultist in place
  // of a steady spawn. Try the sword side first, with open ground for the bolt.
  sunwardSentry(stats) {
    const g = this.g, p = g.player;
    if (g.time > this.sunwardSentryUntil || (g.boss && !g.boss.dead) || (g.stir && !g.stir.done)) {
      this.sunwardSentryUntil = 0;
      return false;
    }
    const reach = Math.min(96, g.cam.W / 2 - 16);
    for (const side of [p.face, -p.face]) {
      const spot = g.world.landSpot(p.x + side * reach, p.y, 32);
      if (!spot || Math.abs(spot.x - p.x) < 70 || Math.abs(spot.x - p.x) > reach + 6 ||
          Math.abs(spot.y - p.y) > 24 || !g.world.free((p.x + spot.x) / 2, (p.y + spot.y) / 2)) continue;
      if (g.spawnEnemy('cultist', spot.x, spot.y, stats)) {
        this.sunwardSentryUntil = 0;
        return true;
      }
    }
    return false;
  }

  update(dt) {
    const g = this.g;
    if (g.calm > 0 || g.inCrypt) return; // e.g. dawn, descending, a crypt
    // Once Survival's clock is done, finish the boss fight without an endless fresh horde.
    // A boss whose placement failed still gets retried, so the victory condition stays reachable.
    if (g.mode === 's15' && g.time >= g.duration) {
      this.survivalBosses();
      return;
    }
    const phase = g.phase;
    // The waves' clock runs, unless a set piece holds it before a wave has begun to swell (WAVE).
    if (waveAt(this.waveClock) > 1 || !this.setPiece()) this.waveClock += dt;

    // Steady horde, in waves: waveRate a second, never minding how many stand (the owner's of 26
    // October 2026, data/waves.js HORDE_RATE). Due monsters gather in owed, fractions too; each
    // whole one comes at a spawn point at the screen's edge (a kind that comes in a group with the
    // rest of it, data/enemies.js group: a Goblin with two more, all three counted). The night's or
    // floor's first comes with the difficulty's headStart seconds' worth (zero on Normal), or
    // HORDE_RATE.head / .headLate by default. Its experience is the difficulty's and its map's: more where
    // fewer come (data/maps.js foe xp); Normal now pays base monster XP.
    if (this.acc > 0) this.acc -= dt;
    else {
      const R = HORDE_RATE, rate = this.waveRate(phase);
      if (this.owed === null) this.owed = this.initialOwed(phase);
      // At most `carry` seconds' worth wait (a head start may be more, and only runs down).
      this.owed = Math.min(this.owed + rate * dt, Math.max(this.owed, 1 + rate * R.carry));
      // Room kept for what is sent at the hero (HORDE_RATE.room): what was due doesn't come, unless
      // fewer than HORDE_RATE.thin stand on the screen (shown). Then the field stands full out of
      // sight (a ring's or a swarm's on its way back) and he'd be left alone (the owner's of 27
      // October 2026), so it comes all the same, at the cap in the place of the farthest off the
      // screen (room: Game.recycleFar as for what is sent).
      const full = g.enemies.length - g.propCount >= HORDE_CAP.most - R.room;
      if (full && this.shown() >= R.thin) this.owed = Math.min(this.owed, 0);
      const st = this.owed >= 1 ? { ...this.stats(phase), steady: true, room: full, xpMul: (g.diff.xp ?? 1) * g.map.foe.xp } : null;
      // perFrame a 60th of a second, so the frame rate doesn't set the stream (L2-12): 6 at 60 Hz as
      // ever, 14 at 144 Hz, 12 at the game's slowest step (1/30 s).
      const most = Math.max(1, Math.round(R.perFrame * Math.min(dt, 1 / 30) * 60));
      for (let i = 0; i < most && this.owed >= 1; i++) {
        if (this.sunwardSentryUntil && this.sunwardSentry(st)) {
          this.owed--;
          continue;
        }
        const type = this.pickType(phase);
        const pt = g.world.spawnPoint(g);
        if (!pt) break;
        const pack = ENEMIES[type].group || 1;
        let came = 0;
        for (let k = 0; k < pack; k++) if (g.spawnEnemy(type, pt.x + rand(-8, 8), pt.y + rand(-8, 8), st)) came++;
        // At the cap with no room (Game.recycleFar): what was due now doesn't come at all.
        if (!came) {
          this.owed = 0;
          break;
        }
        this.owed -= pack;
      }
    }

    // Timed events, each announced WARN.lead real seconds before (warn).
    const soon = this.phaseAfter(WARN.lead * g.pace);
    if (this.warnIdx < this.eventIdx) this.warnIdx = this.eventIdx;
    const events = this.events;
    // Ranked, once the night's are spent: one of its later events again every RANKED_EVENT_EVERY,
    // growing past phase 30, put at the end of the list (a swarm as a whole batch), where it is
    // announced and comes like the night's own. The later ones are those from the Wraith ring on,
    // the same six since it moved to 12:00 (data/waves.js EVENTS, 27 October 2026; Ranked's map is
    // the Darkwood's).
    if (g.mode === 'ranked' && this.eventIdx >= events.length) {
      if (!this.loopAt) this.loopAt = phase + RANKED_EVENT_EVERY;
      if (soon >= this.loopAt) {
        const ev = pick(g.map.events.filter((e) => e.at >= 16.8));
        events.push(...this.batch([{ ...ev, at: this.loopAt, count: Math.round(ev.count * (1 + Math.max(0, phase - 30) * 0.04)) }]));
        this.loopAt = 0;
      }
    }
    while (this.warnIdx < events.length && events[this.warnIdx].at <= soon) {
      const i = this.warnIdx++;
      this.warned.set(i, this.warn({ ...events[i] }));
    }
    while (this.eventIdx < events.length && events[this.eventIdx].at <= phase) {
      const i = this.eventIdx++;
      this.fire(this.warned.get(i) || events[i], phase);
      this.warned.delete(i);
      this.pieceUntil = g.time + WAVE.after; // it holds the waves a while (setPiece)
    }

    // Jolts, from where the hero is headed.
    this.joltT ??= rand(...JOLT.every);
    this.joltT -= dt;
    if (this.joltT <= 0) {
      this.joltT = rand(...JOLT.every);
      this.jolt(phase);
    }

    // Champions.
    this.eliteT -= dt * g.diff.elite;
    if (this.eliteT <= 0 && (g.mode === 'dungeon' || g.time >= CHAMPION.first)) {
      // Twice as often under the Oath of the Hunted (data/oaths.js).
      this.eliteT = rand(...CHAMPION.every) / (g.oath?.hunted ? 2 : 1);
      this.spawnElite(phase);
    }

    // Treasure thief.
    this.thiefT -= dt;
    if (this.thiefT <= 0) {
      this.thiefT = rand(170, 260);
      if (chance(0.75)) this.spawnThief(phase);
    }

    // Breakables (data/waves.js PROP_SITES), and shrines where the world doesn't place its own.
    if (g.mode !== 'dungeon') {
      this.propT -= dt;
      if (this.propT <= 0) {
        this.propT = rand(...PROP_SITES.every);
        // At PROP_SITES.most the farthest off the screen make way (letPropsGo), so boxes left
        // standing where he fought never stop new ones coming ahead of him.
        if (g.propCount >= PROP_SITES.most) g.propCount -= this.letPropsGo(g.propCount - PROP_SITES.most + PROP_SITES.boxes[1]);
        if (g.propCount < PROP_SITES.most) this.spawnProps();
      }
      if (g.mode === 'ranked') this.rankedLord();
      // Survival's night brings its map's three (data/maps.js bosses; the Darkwood's are data/waves.js
      // SURVIVAL_BOSSES.s15). Something stirs in the dark ARRIVAL.stir real seconds before each comes.
      this.survivalBosses();
    }
  }

  // Ranked's lords in their rotation, every RANKED_BOSS_EVERY s. One lord at a time; the next waits
  // until the last has fallen, and then its breather (lordRest), so a lord overdue never lands over
  // the last one's fall. A boss that can't be placed this frame is tried again the next, not skipped.
  rankedLord() {
    const g = this.g;
    if (g.time >= (this.bossIdx + 1) * RANKED_BOSS_EVERY && g.time >= this.lordRest && (!g.boss || g.boss.dead)) {
      const pt = g.world.spawnPoint(g, 30);
      if (pt && g.spawnBoss(RANKED_BOSSES[this.bossIdx % RANKED_BOSSES.length], pt.x, pt.y)) {
        this.bossIdx++;
        this.pieceUntil = g.time + WAVE.boss; // he holds the waves a while (setPiece)
      }
    }
  }

  survivalBosses() {
    const g = this.g, bosses = g.mode === 's15' ? g.map.bosses : null;
    if (!bosses || this.bossIdx >= bosses.length) return;
    const next = bosses[this.bossIdx];
    if (g.stirFor !== this.bossIdx && g.time >= next.at - ARRIVAL.stir * g.pace) {
      g.stirFor = this.bossIdx;
      g.bossStir(next.id, this.bossIdx === bosses.length - 1); // the night's last: told as the final one
    }
    if (g.time >= next.at) {
      const pt = g.world.spawnPoint(g, 30);
      if (pt && g.spawnBoss(next.id, pt.x, pt.y)) {
        this.bossIdx++;
        this.pieceUntil = g.time + WAVE.boss; // he holds the waves a while (setPiece)
      }
    }
  }

  // Whether (x, y) is on the screen or within HORDE_CAP.edge px of it.
  inView(x, y) {
    const c = this.g.cam, m = HORDE_CAP.edge;
    return x > c.x - m && x < c.x + c.W + m && y > c.y - m && y < c.y + c.H + m;
  }

  // How many monsters stand on the screen (inView), props aside.
  shown() {
    let n = 0;
    for (const e of this.g.enemies) if (!e.dead && !e.prop && this.inView(e.x, e.y)) n++;
    return n;
  }

  // Up to n unbroken boxes off the screen, the farthest from the hero first, simply vanish, as
  // those left far behind do (Game.relocate): no loot. Returns how many went.
  letPropsGo(n) {
    const p = this.g.player, d2 = (e) => (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    const off = this.g.enemies.filter((e) => e.prop && !e.dead && !this.inView(e.x, e.y));
    off.sort((a, b) => d2(b) - d2(a));
    const gone = off.slice(0, Math.max(0, n));
    for (const e of gone) e.dead = true;
    return gone.length;
  }

  // A timed swarm, ring or pack, or the night's last stand. At the cap of monsters it comes in full
  // all the same (sent: Game.recycleFar), each of them in the place of one off the screen. A pack
  // comes at least PACK_LEAST strong, and the horde it sends pays the difficulty's xp (Normal's
  // NORMAL_XP) and its map's (data/maps.js foe xp; a crypt's packs, which take stats, as ever).
  fire(ev, phase) {
    const g = this.g, p = g.player;
    g.warnings = g.warnings.filter((w) => w.ev !== ev);
    ev = { ...ev, count: timedHordeCount(g, ev, phase) };
    const st = { ...this.stats(phase), xpMul: (g.diff.xp ?? 1) * g.map.foe.xp };
    const cam = g.cam;
    // At the cap a refused spawn means no one is left off the screen to make room (Game.recycleFar),
    // so none of the rest would come this frame either: the event stops asking. Only at the cap, so
    // a refusal for any other reason is passed over as before.
    const shut = (e) => !e && g.enemies.length - g.propCount > HORDE_CAP.most;
    switch (ev.type) {
      case 'ring':
      case 'stand': {
        // The last stand (data/waves.js LAST_STAND) is a ring of every kind the night has brought,
        // its map's (data/maps.js pockets), each as much of it as the night weighs it
        // (kindWeightsBy), spread evenly round it (spreadKinds), those that shoot or lunge as few as
        // anywhere (pickType's few), and a pack of champions together at one spot, without their
        // names' banners.
        const R0 = Math.hypot(cam.W, cam.H) * 0.5 + 10;
        const count = ev.count * RING.more, per = Math.ceil(count / RING.layers);
        const kinds = ev.type === 'stand' ? spreadKinds(kindWeightsBy(minuteOf(phase), this.pockets), count) : null;
        for (let i = 0; i < count; i++) {
          const layer = Math.floor(i / per), R = R0 + layer * RING.gap;
          const a = ((i % per) + (layer % 2) * 0.5) / per * TAU;
          const spot = g.world.freeSpot(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R * 0.85);
          if (!spot) continue;
          const type = kinds ? kinds[i] : ev.enemy;
          if (ev.type === 'stand' && isFew(type) && Math.random() >= g.diff.few) continue;
          if (shut(g.spawnEnemy(type, spot.x, spot.y, { ...st, instant: true, aware: true, sent: true }))) break;
        }
        if (ev.type === 'stand') {
          const pt = g.world.spawnPoint(g, 20);
          for (let k = 0; k < ev.champions; k++) this.spawnElite(phase, pt && { x: pt.x + rand(-16, 16), y: pt.y + rand(-16, 16) }, true);
        }
        // (Its banner came with its warning.)
        break;
      }
      case 'swarm': {
        // A stream crossing the screen, from the side its warning showed: SWARM_SPREAD.wide px
        // across (more for a big one) and up to .deep px deep, so it comes loose rather than as one
        // clump.
        const a = ev.dir ?? rand(TAU);
        const dx = Math.cos(a), dy = Math.sin(a);
        const R = Math.hypot(cam.W, cam.H) * 0.55;
        const sx = p.x - dx * R, sy = p.y - dy * R;
        const wide = SWARM_SPREAD.wide * Math.min(SWARM_SPREAD.most, Math.sqrt(Math.max(1, ev.count / SWARM_SPREAD.base)));
        for (let i = 0; i < ev.count; i++) {
          const off = (i / ev.count - 0.5) * wide + rand(-8, 8), back = rand(SWARM_SPREAD.deep);
          const x = sx - dy * off - dx * back, y = sy + dx * off - dy * back;
          const e = g.spawnEnemy(ev.enemy, x, y, { ...st, instant: true, lock: [dx, dy], lockT: 6, aware: true, sent: true });
          if (shut(e)) break;
          if (e) e.spd *= 1.2; // Swarm streams are 20% faster than the configured base foe.
        }
        sfx('charge');
        break;
      }
      case 'pack': {
        // Where its warning pointed (as far from the hero as then), or a spawn point.
        const pt = ev.off ? g.world.freeSpot(p.x + ev.off[0], p.y + ev.off[1]) || g.world.spawnPoint(g, 30) : g.world.spawnPoint(g, 30);
        if (!pt) break;
        for (let i = 0; i < ev.count; i++) if (shut(g.spawnEnemy(ev.enemy, pt.x + rand(-20, 20), pt.y + rand(-20, 20), { ...st, aware: true, sent: true }))) break;
        break;
      }
      default:
        break;
    }
  }

  // A jolt (JOLT): a swarm of one kind of tonight's swift or quick monsters that doesn't shoot
  // (JOLT_NOT), coming at the hero from the way he is headed (his last step's, Player.aim), a little off it.
  jolt(phase) {
    const g = this.g;
    // dir is the way the swarm moves, so back at him; fire weighs its count as a timed swarm's, but
    // for the few cut pickType already made (picked).
    const dir = g.player.aim + Math.PI + rand(-JOLT.spread, JOLT.spread);
    this.fire({ type: 'swarm', enemy: this.pickType(phase, JOLT_NOT), dir, count: JOLT.count, picked: true }, phase);
  }

  // A champion: at a spot given, and quietly (no banner of its name, no sting) when it comes in a
  // pack (the night's last stand, LAST_STAND).
  spawnElite(phase, at = null, quiet = false) {
    const g = this.g;
    const type = this.pickType(phase, FRY, CHAMPION_BY);
    const pt = at || g.world.spawnPoint(g, 20);
    if (!pt) return null;
    const { mod, name } = rollChampion();
    Math.random(); // unused: keeps the seeded dice in step
    const st = this.stats(phase);
    const e = g.spawnEnemy(type, pt.x, pt.y, {
      hpMul: st.hpMul * 13 * (mod.id === 'stone' ? 1.4 : 1),
      dmgMul: 1.3,
      elite: true,
      mod,
      name,
      sent: true,
    });
    if (e) {
      e.xp *= 8;
      if (!quiet) {
        g.banner(name, '', mod.color, 2.2);
        sfx('champion'); // its own horn call (audio.js), not a charger's dash
      }
    }
    return e;
  }

  // A crypt's lord: a named Skeleton Archer or Mage, or Ea-nāṣir, drawn boss-sized, asleep in a room
  // of its own until the hero comes, at its own health whenever the crypt is entered (data/enemies.js)
  // as the difficulty (difficulty.js health) and its map (data/maps.js foe hp) weigh it. Its affix
  // and name are a lord's (rollChampion); Ea-nāṣir keeps his own name and has no affix.
  spawnLord(x, y, type = 'skeletonarcher') {
    const g = this.g;
    // Rolled for Ea-nāṣir too and dropped, so every lord draws the same dice and the crypt built
    // round it (dungeon.js) replays the same.
    const rolled = rollChampion(Math.random, true);
    const mod = type === 'eanasir' ? null : rolled.mod;
    const name = type === 'eanasir' ? ENEMIES.eanasir.name : rolled.name;
    Math.random(); // unused: keeps the seeded dice in step
    const e = g.spawnEnemy(type, x, y, {
      hpMul: g.diff.health * g.map.foe.hp * CRYPT_LORD.health,
      dmgMul: 1.5 * CRYPT_LORD.damage,
      elite: true,
      lord: true,
      mod,
      name,
      scale: 1,
      instant: true,
      sleeping: true,
    });
    if (e) e.xp *= 20;
    return e;
  }

  spawnThief(phase) {
    const g = this.g, p = g.player;
    const a = rand(TAU);
    // On land a Survival map's ground lets the hero reach (Forest.landSpot, 28 October 2026: the thief is
    // held by walls and gaps as he is, so one never comes in the rock or over the void); none found, no
    // thief this time. The Darkwood's free spot otherwise, the very same point.
    const x = p.x + Math.cos(a) * 120, y = p.y + Math.sin(a) * 100;
    const spot = g.world.landSpot ? g.world.landSpot(x, y) : g.world.freeSpot(x, y);
    if (!spot) return;
    const e = g.spawnEnemy('thief', spot.x, spot.y, { hpMul: monsterHp(phase, g.mode) * g.diff.hp * foeAt(g, 'hp'), instant: true, sent: true });
    if (e) {
      // One with a chest says so (Enemy.init rolls it as it comes; the 27 October 2026 review, C10),
      // for the default 2.4 s as its escape's line has (Game.escape), so the longer line can be read.
      g.banner('A Gilded Thief!', e.chest ? 'It carries a chest! Catch it before it escapes' : 'Catch it before it escapes!', '#feae34', e.chest ? 2.4 : 2);
      sfx('thief'); // a run of coins up to a bell (audio.js), not the one coin of every pickup
    }
  }

  // A site of 2-5 breakables (data/waves.js PROP_SITES): barrels and crates, urns, or a lantern
  // among barrels and crates. Ahead of the hero on the move; anywhere around him while he stands
  // still, never on him.
  spawnProps() {
    const g = this.g, p = g.player;
    const moving = Math.hypot(p.vx, p.vy) > 1;
    const a = moving ? Math.atan2(p.vy, p.vx) + rand(-1, 1) : rand(TAU);
    const r = rand(190, 260);
    const cx = p.x + Math.cos(a) * r, cy = p.y + Math.sin(a) * r;
    const roll = Math.random();
    const kind = roll < 0.3 ? 'lantern' : roll < 0.8 ? 'box' : 'urn';
    const n = randi(...PROP_SITES.boxes), spots = [];
    for (let i = 0; i < n; i++) {
      // Side by side rather than on top of one another: a few tries for a spot clear of the rest.
      let x = cx, y = cy;
      for (let t = 0; t < 6; t++) {
        x = cx + rand(-16, 16);
        y = cy + rand(-11, 11);
        if (spots.every(([sx, sy]) => (sx - x) ** 2 + (sy - y) ** 2 >= 81)) break;
      }
      spots.push([x, y]);
      g.spawnProp(kind === 'urn' ? 'urn' : kind === 'lantern' && i === 0 ? 'lantern' : chance(0.5) ? 'barrel' : 'crate', x, y);
    }
  }
}
