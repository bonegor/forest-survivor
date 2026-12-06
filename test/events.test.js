// The night's events announced (events.js): each scripted swarm, ring and pack is
// told about two seconds before it comes, in its own words and from its side, and comes from that
// side; a record passed mid-run is told once, never in the first minute, and the kill record shows
// beside the count once a run nears it.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { EVENTS, SWARM_BATCH, LAST_STAND, kindsBy, kindWeightsBy, SURVIVAL_BOSSES } from '../public/js/data/waves.js';
import { minuteMore, RING, JOLT_NOT, Spawner, WAVE, waveAt } from '../public/js/game/spawner.js';
import { MAPS } from '../public/js/data/maps.js';
import { ELITE } from '../public/js/data/difficulty.js';
import { ENEMIES } from '../public/js/data/enemies.js';
import { WARN, sideWord, eventWords, LOCK_GAP } from '../public/js/game/events.js';
import { HEROES } from '../public/js/data/heroes.js';
import { killBest } from '../public/js/game/hud.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(fn, o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(o.seed ?? 31);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.update(1 / 60);
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// The night's events up to 15:00, each watched from 4 s before its time: when it was told, when it
// came, and where its monsters stood relative to the hero against the side it was told from.
test('every event of the night is told about 2 s before it comes, and comes from the side it was told', () => {
  const night = EVENTS.filter((e) => e.at <= 21);
  for (const ev of night) {
    game((g, p) => {
      const t = (ev.at / 1.4) * 60;
      g.setTime(t - 4 * g.pace);
      // Its place in the run's own list, every swarm a batch (data/waves.js batchEvents): its first.
      const idx = g.spawner.events.findIndex((e) => e.at === ev.at && e.type === ev.type && e.enemy === ev.enemy);
      for (const e of g.enemies) e.dead = true;
      let toldAt = null, cameAt = null, told = null;
      const titles = [], banner = g.banner.bind(g);
      g.banner = (title, ...rest) => {
        titles.push(title);
        return banner(title, ...rest);
      };
      const before = new Set();
      for (let f = 0; f < 6 * 60 && cameAt === null; f++) {
        for (const e of g.enemies) before.add(e);
        g.update(1 / 60);
        if (toldAt === null && g.warnings.length) {
          toldAt = g.time;
          told = g.warnings[0];
        }
        if (g.spawner.eventIdx > idx) cameAt = g.time;
      }
      assert.ok(toldAt !== null && cameAt !== null, `${ev.type} of ${ev.enemy}: told and came`);
      const lead = (cameAt - toldAt) / g.pace;
      assert.ok(lead >= WARN.lead - 0.15 && lead <= WARN.lead + 0.15, `${ev.type} of ${ev.enemy}: told ${lead.toFixed(2)} s before`);
      const [title] = eventWords(told.ev, told.from ? sideWord(told.from) : '');
      assert.ok(titles.includes(title), `its banner: ${title}`);
      if (ev.type === 'ring') return;
      // Where they came from: the newcomers' mean offset points the way it was told.
      const fresh = g.enemies.filter((e) => !before.has(e) && e.type === ev.enemy && !e.dead);
      assert.ok(fresh.length > 0, `${ev.enemy}s came`);
      const mx = fresh.reduce((s, e) => s + e.x - p.x, 0) / fresh.length, my = fresh.reduce((s, e) => s + e.y - p.y, 0) / fresh.length;
      const [fx, fy] = told.from;
      const cos = (mx * fx + my * fy) / (Math.hypot(mx, my) * Math.hypot(fx, fy));
      assert.ok(cos > 0.7, `${ev.type} of ${ev.enemy} came from the side it was told (cos ${cos.toFixed(2)})`);
    });
  }
});

test('the side words', () => {
  assert.equal(sideWord([0, 100]), 'south');
  assert.equal(sideWord([-100, 0]), 'west');
  assert.equal(sideWord([70, -70]), 'north-east');
  assert.deepEqual(eventWords({ type: 'swarm', enemy: 'imp' }, 'south'), ['Imps from the south!', '']);
  assert.deepEqual(eventWords({ type: 'ring', enemy: 'skeleton' }), ['The dead rise around you!', '']);
});

test('a record passed mid-run is told once each, never in the first minute', () =>
  game((g, p) => {
    g.spawner.update = () => {};
    const told = [], banner = g.banner.bind(g);
    g.banner = (title, ...rest) => {
      if (title.startsWith('NEW RECORD')) told.push(title);
      return banner(title, ...rest);
    };
    const said = () => [...told];
    g.kills = 50;
    g.update(1 / 60);
    assert.deepEqual(said(), [], 'not in the first minute');
    g.setTime(61);
    g.update(1 / 60);
    assert.deepEqual(said(), ['NEW RECORD · KILLS']);
    g.kills = 500;
    g.update(1 / 60);
    assert.equal(said().length, 1, 'once');
    p.level = 6;
    g.update(1 / 60);
    g.setTime(100);
    g.update(1 / 60);
    assert.deepEqual(said().sort(), ['NEW RECORD · KILLS', 'NEW RECORD · LEVEL', 'NEW RECORD · TIME'].sort());
  }, { records: { kills: 40, level: 5, time: 90 } }));

test('no record to beat (a fresh profile): nothing told', () =>
  game((g) => {
    g.spawner.update = () => {};
    g.kills = 999;
    g.setTime(200);
    g.update(1 / 60);
    assert.equal(g.banners.filter((b) => b.title.startsWith('NEW RECORD')).length, 0);
  }, { records: { kills: 0, level: 0, time: 0 } }));

// The 27 October 2026 review, C12 (28 October 2026): a lock of the Codex the run reaches is told as it
// is reached, "yours when this run ends", once each and one at a time; never in the first minute, and
// never over a big beat (a boss's fall, a revive), which it waits out.
test('a lock reached mid-run is told once each, one at a time, never in the first minute nor over a big beat', () =>
  game((g, p) => {
    g.spawner.update = () => {};
    const told = [], banner = g.banner.bind(g);
    g.banner = (title, ...rest) => {
      if (title === 'Frost Nova' || title === 'Belt') told.push([title, rest[0]]);
      return banner(title, ...rest);
    };
    p.level = 15;
    g.update(1 / 60);
    assert.deepEqual(told, [], 'not in the first minute');
    g.setTime(61);
    g.banners.length = 0;
    g.momentT = 5;
    g.update(1 / 60);
    assert.deepEqual(told, [], 'not over a big beat');
    g.momentT = 0;
    g.update(1 / 60);
    assert.equal(told.length, 1, 'the first of them');
    assert.match(told[0][1], /yours when this run ends/);
    for (let f = 0; f < 10; f++) g.update(1 / 60);
    assert.equal(told.length, 1, 'one at a time');
    for (let f = 0; f < 5 * 60 && told.length < 2; f++) g.update(1 / 60);
    assert.deepEqual(told.map(([t]) => t).sort(), ['Belt', 'Frost Nova'], 'the next in its turn, each once');
    assert.equal(g.locks.length, 0, 'none left to tell');
  }, { locks: [{ type: 'weapon', id: 'frost', need: 'time', at: 60, from: 0, after: 0, name: 'Frost Nova' }, { type: 'relic', id: 'area', need: 'level', at: 15, from: 0, after: 0, name: 'Belt' }] }));

// 28 October 2026: a lock's banner ran out unseen under the level-up's cards that opened the frame
// after it (a level's lock comes with its level's screen queued). It waits while a level-up, a chest
// or a find is about to open, and one told before a screen opens over it waits under it, whole.
test('a lock waits while a screen is about to open, and stays whole under one opened over it', () =>
  game((g) => {
    g.spawner.update = () => {};
    g.setTime(61);
    g.banners.length = 0;
    const told = () => g.banners.filter((b) => b.title === 'Frost Nova');
    g.pendingLevels = 1;
    g.update(1 / 60);
    assert.equal(told().length, 0, 'not with a level-up waiting');
    g.pendingLevels = 0;
    g.chestQueue.push('elite');
    g.update(1 / 60);
    assert.equal(told().length, 0, 'not with a chest waiting');
    g.chestQueue.length = 0;
    g.update(1 / 60);
    const [b] = told();
    assert.ok(b, 'told once nothing waits');
    const t = b.t;
    g.state = 'levelup';
    g.fadeReal(5);
    assert.ok(g.banners.includes(b), 'still there under the cards');
    assert.equal(b.t, t, 'not run down under them');
    g.state = 'play';
    g.fadeReal(5);
    assert.ok(!g.banners.includes(b), 'and runs out once play is back');
  }, { locks: [{ type: 'weapon', id: 'frost', need: 'time', at: 60, from: 0, after: 0, name: 'Frost Nova' }] }));

// 28 October 2026: Ram's Horn is reached at 5:00, as the next hero is; his banner and sting come first,
// and the lock's LOCK_GAP after, with its own sting.
test("a lock reached with the next hero's unlock comes LOCK_GAP after his banner", () =>
  game((g) => {
    g.spawner.update = () => {};
    const told = [], banner = g.banner.bind(g), hero = `${HEROES.archer.title} unlocked!`;
    g.banner = (title, ...rest) => {
      if (title === hero || title === "Ram's Horn") told.push(title);
      return banner(title, ...rest);
    };
    g.setTime(5 * 60);
    g.update(1 / 60);
    assert.deepEqual(told, [hero], 'the next hero first, alone');
    for (let f = 0; f < (LOCK_GAP - 0.5) * 60; f++) g.update(1 / 60);
    assert.deepEqual(told, [hero], 'the lock not yet');
    for (let f = 0; f < 2 * 60 && told.length < 2; f++) g.update(1 / 60);
    assert.deepEqual(told, [hero, "Ram's Horn"]);
  }, { unlocks: 'archer', locks: [{ type: 'relic', id: 'ramhorn', need: 'time', at: 5 * 60, from: 0, after: 0, name: "Ram's Horn" }] }));

// The review's C8(c) (28 October 2026): past 85% of the most kills a run has made, the HUD shows
// that record, dim, beside the count, and NEW BEST once the banner has told it passed; never in the
// first minute, nor before there is a record.
test('the kill record shows beside the count once near, NEW BEST once beaten', () => {
  const g = (o = {}) => ({ records: { kills: 100 }, time: 61, kills: 90, recordsBroken: new Set(), ...o });
  assert.equal(killBest(g()).text, 'BEST 100');
  assert.equal(killBest(g({ kills: 80 })), null, 'not yet near');
  assert.equal(killBest(g({ time: 30 })), null, 'never in the first minute');
  assert.equal(killBest(g({ records: { kills: 0 } })), null, 'no record yet');
  assert.equal(killBest(g({ kills: 120, recordsBroken: new Set(['kills']) })).text, 'NEW BEST');
});

test('every swarm comes as a batch of 2 to 5, each three times as big, 7 s apart, each told before it which of the batch it is', () => {
  const sizes = new Set();
  game((g) => {
    // The run's own batches, then forty more nights' rolls of the same list by the run's spawner
    // (Spawner.batch, as its events are rolled once a run).
    for (let k = 0; k <= 40; k++) {
      const swarms = (k ? g.spawner.batch(EVENTS) : g.spawner.events).filter((e) => e.type === 'swarm');
      for (const ev of EVENTS.filter((e) => e.type === 'swarm')) {
        const batch = swarms.filter((e) => e.enemy === ev.enemy && e.at >= ev.at && e.at < ev.at + 1);
        sizes.add(batch.length);
        assert.ok(batch.length >= SWARM_BATCH.min && batch.length <= SWARM_BATCH.max);
        batch.forEach((e, i) => {
          assert.equal(e.count, ev.count * 3);
          assert.equal(e.batch, i);
          assert.equal(e.of, batch.length);
          // 7 real seconds apart on the 15-minute night's clock (1.4 phase a minute).
          assert.ok(Math.abs(e.at - (ev.at + (i * 7 * 1.4) / 60)) < 1e-9);
        });
      }
    }
  });
  assert.deepEqual([...sizes].sort(), [2, 3, 4, 5], 'every size comes');
  // In play: a batch's swarms each told about 2 s before they come. The field is cleared every
  // frame: the hero has no weapons, and a horde nobody thins only slows the frames.
  game((g) => {
    const ev = EVENTS.find((e) => e.type === 'swarm');
    g.setTime((ev.at / 1.4) * 60 - 4 * g.pace);
    const n = g.spawner.events.filter((e) => e.type === 'swarm' && e.at >= ev.at && e.at < ev.at + 1).length;
    let told = 0, came = 0, last = g.spawner.eventIdx;
    const seen = new Set();
    for (let f = 0; f < (4 + n * 7) * 60; f++) {
      g.update(1 / 60);
      for (const e of g.enemies) e.dead = true;
      for (const w of g.warnings) {
        if (seen.has(w.ev)) continue;
        seen.add(w.ev);
        told++;
        assert.ok(g.banners.some((b) => b.sub.endsWith(`${w.ev.batch + 1} of ${n}`)), 'its banner says which of the batch it is');
      }
      if (g.spawner.eventIdx > last) { came += g.spawner.eventIdx - last; last = g.spawner.eventIdx; }
    }
    assert.ok(told >= n && came >= n, `${n} swarms told (${told}) and come (${came})`);
  });
});

// The 27 October 2026 review (D14): the imp batch landed on the Butcher's heels (9:39) and the Wraith
// ring nine seconds before the Lich (12:51). They moved; the horde still comes at its rate under a
// boss (the owner's of 26 October 2026). The wolves at 5:00 are the closest, 30 s after the Bone King
// (PD-4, 22 November 2026: they changed places with the bat batch, which came in his fight).
test('no timed event of the night comes less than 30 s from a night boss\'s arrival', () => {
  for (let seed = 1; seed <= 5; seed++) {
    game((g) => {
      for (const e of g.spawner.events.filter((x) => x.at <= 21)) {
        for (const b of SURVIVAL_BOSSES.s15) {
          const secs = (e.at / 1.4) * 60;
          assert.ok(Math.abs(secs - b.at) >= 30 - 1e-9, `${e.type} of ${e.enemy} at ${secs.toFixed(0)} s, ${b.id} at ${b.at} s`);
        }
      }
    }, { seed });
  }
});

// The 27 October 2026 review (D15): after 11:00 the night brought nothing new, and dawn came flat.
test('Survival\'s night has its last stand at 14:00; Ranked and the Dungeon don\'t', () => {
  game((g) => {
    const stands = g.spawner.events.filter((e) => e.type === 'stand');
    assert.equal(stands.length, 1);
    assert.equal(stands[0].at, LAST_STAND.at);
    assert.ok(Math.abs((LAST_STAND.at / 1.4) * 60 - 14 * 60) < 1e-9, 'at 14:00');
  });
  for (const mode of ['ranked', 'dungeon']) game((g) => assert.equal(g.spawner.events.filter((e) => e.type === 'stand').length, 0, mode), { mode });
});

test('the last stand: every kind of the night in a ring, and a pack of champions, told in its own words', () => {
  game((g) => {
    const sp = g.spawner;
    g.setTime((LAST_STAND.at / 1.4) * 60 - 4 * g.pace);
    sp.bossIdx = g.map.bosses.length; // isolate the ring; a clock jump now preserves the required final arrival
    for (const e of g.enemies) e.dead = true;
    // Only the event comes meanwhile: no steady horde, jolt, champion or thief.
    sp.acc = Infinity;
    sp.joltT = Infinity;
    sp.eliteT = Infinity;
    sp.thiefT = Infinity;
    const titles = [], subs = [], banner = g.banner.bind(g);
    g.banner = (title, sub, ...rest) => {
      titles.push(title);
      subs.push(sub);
      return banner(title, sub, ...rest);
    };
    const asked = [], spawn = g.spawnEnemy.bind(g);
    g.spawnEnemy = (type, x, y, o = {}) => {
      if (!ENEMIES[type].prop) asked.push({ type, elite: !!o.elite });
      return spawn(type, x, y, o);
    };
    const idx = sp.events.findIndex((e) => e.type === 'stand');
    let warned = false;
    for (let f = 0; f < 6 * 60 && sp.eventIdx <= idx; f++) {
      g.update(1 / 60);
      if (g.warnings.some((w) => w.ev.type === 'stand')) warned = true;
    }
    assert.ok(sp.eventIdx > idx, 'it came');
    assert.ok(titles.includes('The last stand!'), 'in its own words');
    assert.ok(warned, 'told before, its ring on the ground (Hud.drawRingWarnings)');
    // On Elite (few 1) every kind comes, the shooters and chargers too.
    const ring = asked.filter((a) => !a.elite);
    assert.deepEqual(new Set(ring.map((a) => a.type)), new Set(kindsBy(14)), 'every kind the night has brought');
    assert.equal(kindsBy(14).length, 19, 'the fifteen and, since 21 November 2026, the four pressure kinds (game/pressure.js)');
    // Each as much of the ring as the night weighs it, the Cultists as few as anywhere (27 October
    // 2026: an even share made them a fifteenth of it, some 95 at once on Elite).
    const weights = kindWeightsBy(14), total = weights.reduce((s, [, w]) => s + w, 0);
    assert.deepEqual(weights.map(([k]) => k), kindsBy(14));
    for (const [k, w] of weights) {
      const n = ring.filter((a) => a.type === k).length;
      assert.ok(Math.abs(n - (ring.length * w) / total) < 1, `${k}: ${n} of ${ring.length}, its weight ${w} of ${total}`);
    }
    assert.equal(Math.min(...weights.map(([, w]) => w)), weights.find(([k]) => k === 'cultist')[1], 'the Cultist the least weighed');
    assert.equal(ring.length, Math.round(LAST_STAND.count * ELITE.horde * minuteMore(LAST_STAND.at)) * RING.more, 'as many as a ring of its count');
    assert.equal(asked.filter((a) => a.elite).length, LAST_STAND.champions, 'and its champions');
    assert.ok(!subs.some((s) => s && s.endsWith('champion')), 'without their names\' banners');
  });
});

test('the night\'s last batch is in before 14:50, none of it lost to dawn', () => {
  for (let seed = 1; seed <= 20; seed++) {
    game((g) => {
      for (const e of g.spawner.events) if (e.at <= 21) assert.ok(e.at < (14 + 50 / 60) * 1.4, `${e.type} of ${e.enemy} at phase ${e.at}`);
    }, { seed });
  }
});

test('the timer never burns away the final boss; victory waits for its actual defeat', () => {
  game((g, p) => {
    const lich = g.spawnBoss('lich', p.x + 80, p.y, { sleeping: true });
    g.setTime(g.duration - 0.01);
    for (let f = 0; f < 4 * 60; f++) g.update(1 / 60);
    assert.equal(g.state, 'play');
    assert.ok(!lich.dead && !g.levelComplete, 'the final boss must be fought');
    g.killEnemy(lich);
    g.update(1 / 60);
    assert.equal(g.state, 'dawn');
    assert.equal(g.finalBossDefeated, true);
    assert.ok(g.pickups.some(pk => pk.kind === 'chest'), 'the boss leaves its real loot');
  });
});

// BW-9 (22 November 2026): a jolt of the quick Gem Eater was a silent stream of dozens hoovering the
// field's gems; the pressure kinds (game/pressure.js) come a few at a time and are never a jolt.
test('a jolt is never one of the pressure kinds, on any map, at any minute', () => {
  const pressure = Object.keys(ENEMIES).filter((k) => ENEMIES[k].eats || ENEMIES[k].rally || ENEMIES[k].burst || ENEMIES[k].shield);
  assert.ok(pressure.includes('gemeater') && pressure.length >= 4);
  for (const k of pressure) assert.ok(JOLT_NOT.includes(k), `${k} is no jolt`);
  for (const map of Object.values(MAPS)) {
    for (const few of [1, ELITE.few, 0.34]) {
      const sp = new Spawner({ mode: 's15', map, diff: { few } });
      for (let m = 0; m < 15; m += 0.5) {
        for (let i = 0; i < 30; i++) assert.ok(!pressure.includes(sp.pickType(m * 1.4, JOLT_NOT)), `${map.id} ${m} min`);
      }
    }
  }
});

// PD-4 (22 November 2026): on the night's clock a wave landed in the first bat batch, on the first
// boss's arrival, in the imp batch and on the Wraith ring. The waves run on a clock of their own
// (Spawner.waveClock) that stands while a set piece is on, so each comes in a lull.
test('a wave never starts while a swarm, ring or pack is told or just come, nor about a boss\'s arrival', () => {
  game((g) => {
    const sp = g.spawner;
    g.spawnEnemy = () => ({ spd: 1, xp: 1 });
    g.spawnBoss = () => ({});
    sp.eliteT = sp.thiefT = sp.joltT = Infinity;
    const starts = [], came = [];
    let was = 1, idx = sp.eventIdx;
    for (let t = 1; t < 14.5 * 60; t += 0.25) {
      g.time = t;
      sp.update(0.25);
      for (; idx < sp.eventIdx; idx++) came.push(t);
      const w = waveAt(sp.waveClock);
      if (w > 1 && was <= 1) starts.push(t);
      was = w;
    }
    assert.ok(came.length >= EVENTS.filter((e) => e.at < 20.3).length, `${came.length} events came`);
    for (const t of starts) {
      for (const at of came) assert.ok(t < at - WARN.lead * g.pace - 0.25 || t >= at + WAVE.after, `a wave at ${t} s, an event at ${at} s`);
      for (const b of g.map.bosses) assert.ok(t < b.at - 2 || t >= b.at + WAVE.boss, `a wave at ${t} s, ${b.id} at ${b.at} s`);
    }
    assert.ok(Math.abs(starts[0] - WAVE.first) <= 1, 'the first at 0:45, before any');
    assert.ok(starts.length >= 7 && starts.length <= 10, `${starts.length} waves: ${starts.join(', ')}`);
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= WAVE.every, 'never closer than WAVE.every');
  });
});
