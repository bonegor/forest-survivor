import test from 'node:test';
import assert from 'node:assert/strict';
import { pressureTable } from '../tools/pressure.mjs';
import { Game } from '../public/js/game/game.js';
import { ENEMIES } from '../public/js/data/enemies.js';
import { HORDE_RATE, DAWN_PHASE, kindsBy, minuteOf } from '../public/js/data/waves.js';
import { MAPS } from '../public/js/data/maps.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test('the pressure table and live opening agree, with no invented Normal head start', () => {
  for (const diff of ['easy', 'medium', 'hard']) {
    const table = pressureTable({ diff, map: 'desert' });
    const g = new Game({ hero: 'knight', mode: 's15', map: 'desert', diff, settings: {}, meta: metaBonuses(defaultProfile()) });
    const sp = g.spawner;
    let actual = 0;
    g.spawnEnemy = type => { if (!ENEMIES[type].prop) actual++; return {}; };
    sp.joltT = sp.eliteT = sp.thiefT = Infinity;
    for (let step = 0; step < 3600; step++) {
      g.time = step / 60;
      sp.update(1 / 60);
    }
    const opening = table.rows[0];
    // The table integrates arrivals; the live head start is paid over several frames and whole
    // enemies leave a fractional debt. Three enemies covers that rounding, not an extra burst.
    assert.ok(Math.abs(actual - opening.steady - table.headStart) <= 3, `${diff}: ${actual} live, ${opening.steady + table.headStart} predicted`);
    assert.equal(opening.sent, table.headStart);
    assert.equal(opening.notes.includes('head start'), diff !== 'easy');
    if (diff === 'easy') assert.equal(table.headStart, 0);
    else {
      g.time = HORDE_RATE.delay;
      assert.equal(table.headStart, sp.initialOwed(g.phase));
    }
  }
});

// Survival's clock stops at dawn, so Ranked's later events never come in it. Reckoned from that stopped
// clock, the imp batch at phase 27 was once booked backwards into 2:00, 6:00 and 10:00.
test('a Survival row holds only kinds its pockets or its events up to dawn have brought by then', () => {
  for (const map of Object.keys(MAPS)) {
    const { rows } = pressureTable({ diff: 'medium', map });
    const events = MAPS[map].events.filter((ev) => ev.at <= DAWN_PHASE);
    for (const r of rows) {
      const by = new Set([...kindsBy(r.minute + 1, MAPS[map].pockets), ...events.filter((ev) => minuteOf(ev.at) < r.minute + 1).map((ev) => ev.enemy)]);
      for (const k of Object.keys(r.kinds)) assert.ok(by.has(k), `${map} ${r.minute}:00 holds ${k}, which hasn't come by then`);
    }
  }
  const { rows } = pressureTable({ diff: 'medium', map: 'forest' });
  for (const r of rows.slice(0, 10)) assert.equal(r.kinds.imp, undefined, `an imp in the Darkwood's ${r.minute}:00`);
  assert.ok(rows[10].kinds.imp > 0);
});

test('pressure inputs fail clearly and Ranked reports its actual map and difficulty', () => {
  assert.throws(() => pressureTable({ map: 'constructor' }), /Unknown map/);
  assert.throws(() => pressureTable({ minutes: NaN }), /until/);
  assert.throws(() => pressureTable({ diff: 'easy', nightmare: true }), /Nightmare/);
  const ranked = pressureTable({ mode: 'ranked', diff: 'easy', map: 'desert', minutes: 1 });
  assert.equal(ranked.diff, 'hard');
  assert.equal(ranked.map, 'forest');
});
