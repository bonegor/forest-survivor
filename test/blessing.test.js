// A new save's first nights on Normal open under the caravan's blessing (FH-11 of the 22 November
// 2026 review; data/difficulty.js BLESSING): a Protection shrine's buff for the first minute of the
// save's first three Survival nights, said by a banner. Nothing else is given; no die is rolled for
// it; a Game built without it (every bot, tool and test that builds one) is as it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { BLESSING, blessingFor } from '../public/js/data/difficulty.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const make = (o = {}) => new Game({ hero: 'knight', mode: 's15', diff: 'easy', map: 'desert', meta: metaBonuses(defaultProfile()), settings: {}, crypts: false, ...o });
const blessed = (g) => g.banners.find((b) => b.title === "The caravan's blessing");

test("a save's first three Survival nights on Normal are blessed; none after, nor on Veteran, Elite, the Dungeon or Ranked", () => {
  assert.deepEqual(BLESSING, { runs: 3, seconds: 60 });
  for (const runs of [0, 1, 2]) assert.equal(blessingFor(runs, 'easy', 's15'), 60, `run ${runs + 1}`);
  assert.equal(blessingFor(3, 'easy', 's15'), 0);
  for (const diff of ['medium', 'hard']) assert.equal(blessingFor(0, diff, 's15'), 0, diff);
  for (const mode of ['dungeon', 'ranked']) assert.equal(blessingFor(0, 'easy', mode), 0, mode);
});

test('a blessed night opens under the Protection buff with its banner, the map named after it; an unblessed one has neither', () => {
  const oldBot = input.bot;
  input.bot = { x: 0, y: 0 };
  try {
    const g = make({ blessing: 60 }), p = g.player;
    assert.ok(p.buff('protection'));
    assert.equal(p.buffs.get('protection').t, 60);
    assert.equal(blessed(g).sub, 'Half damage for your first 60 seconds');
    assert.equal(g.banners.at(-1).title, g.map.name, "the map's name the newest: a banner after it pushes the blessing's off, not its");
    const plain = make();
    assert.ok(!plain.player.buff('protection'));
    assert.equal(blessed(plain), undefined);
  } finally {
    input.bot = oldBot;
  }
});

test('the blessing rolls no die, and a shrine taken under it never cuts it short', () => {
  const next = [], oldRandom = Math.random, oldBot = input.bot;
  input.bot = { x: 0, y: 0 };
  try {
    for (const blessing of [0, 60]) {
      Math.random = mulberry32(5);
      make({ blessing });
      next.push(Math.random());
    }
  } finally {
    Math.random = oldRandom;
    input.bot = oldBot;
  }
  assert.equal(next[0], next[1]);
  const g = make({ blessing: 60 }), p = g.player;
  p.addBuff('protection', 30);
  assert.equal(p.buffs.get('protection').t, 60, 'the longer stays');
  p.addBuff('protection', 90);
  assert.equal(p.buffs.get('protection').t, 90, 'a longer one takes its place');
});
