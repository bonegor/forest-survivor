// The horde-moving weapons' pictures and side blows (crowdfx.js): Death Knell's echoes strike with
// the bell's dark blow (never fire, so they never Scald nor Combust) and throw the same dice as the
// pool they are drawn over; a gust's streaks go on as one path a colour a front, not a fillRect an
// art px.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { toll, gust } from '../public/js/game/crowdfx.js';
import { Pool } from '../public/js/game/effects.js';

// A world of one foe for a weapon's effects to strike, every blow written down.
function stand(foe) {
  const hits = [];
  const g = {
    player: { x: 0, y: 0, aim: 0 },
    effects: [],
    clock: 10,
    particles: { emit() {}, burst() {} },
    grid: { foes: () => (foe ? [foe] : []) },
    hitEnemy: (e, d, o) => hits.push(o),
    light() {},
  };
  return { g, hits };
}
const foe = () => ({ id: 1, x: 6, y: 0, hr: 4, dead: false, prop: false, spawnT: 0, fearT: 0, hitT: {}, scare(t) { this.fearT = t; return true; } });

test("Death Knell's echoes cut with the bell's dark blow, in its numbers, and never as fire", () => {
  const e = foe(), { g, hits } = stand(e);
  const w = { src: 'knell', s: { area: 1, dmg: 10, fear: 2, echo: true } };
  toll(g, w, [e]);
  assert.equal(hits[0].type, 'dark', 'the toll');
  const echoes = g.effects.find((fx) => fx.foes);
  echoes.update(0.01);
  const pool = g.effects.at(-1);
  assert.ok(pool instanceof Pool, 'an echo left where the foe fled');
  hits.length = 0;
  pool.update(0.01);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].type, 'dark');
  assert.equal(hits[0].numType, 'dark');
});

test('an echo throws the same dice as the Hellfire pool whose sparks it once borrowed', () => {
  const count = (style) => {
    const { g } = stand(null), w = { src: 'knell', s: {} };
    const random = Math.random;
    let n = 0;
    Math.random = () => (n++, random());
    try {
      const pool = new Pool(g, w, 0, 0, 10, 0.8, 5, 0.3, style, false, { decay: true, sparse: true, kb: 0 });
      while (pool.update(1 / 60));
    } finally {
      Math.random = random;
    }
    return n;
  };
  assert.equal(count('echo'), count('hell'));
});

test("a gust's streaks are one path a colour for each front: six fills, no fillRect", () => {
  const { g } = stand(null);
  const w = { s: { area: 1, arc: 3.14, push: 1, dmg: 1, slow: 0, bump: 0 } };
  gust(g, w, []);
  const wave = g.effects.at(-1);
  wave.update(0.1);
  const calls = { fill: [], fillRect: 0, rect: 0 };
  const ctx = {
    globalAlpha: 1,
    fillStyle: null,
    beginPath() {},
    rect: () => calls.rect++,
    fill() { calls.fill.push(this.fillStyle); },
    fillRect: () => calls.fillRect++,
  };
  wave.draw(ctx, { x: -100, y: -100, S: 3 });
  assert.equal(calls.fillRect, 0);
  assert.deepEqual(calls.fill, ['#2ce8f5', '#c0f0ff', '#ffffff', '#2ce8f5', '#c0f0ff', '#ffffff'], 'each front: cyan, pale cyan, the white edge last');
  assert.ok(calls.rect > 200, `Tempest's streaks all round: ${calls.rect} art px`);
});
