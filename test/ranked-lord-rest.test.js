// Ranked's lords come in their rotation, one at a time (Spawner.rankedLord). One that outstays its
// turn holds the next back; when it falls, the next waits RANKED_LORD_REST s of the clock more, so
// the fall keeps its slow motion, its chest and its trophy, and the music eases back before the next
// name card. A lord slain in its turn delays nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, RANKED_LORD_REST } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { RANKED_BOSSES, RANKED_BOSS_EVERY } from '../public/js/data/waves.js';

function ranked(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(5);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 'ranked', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.spawner);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const lords = (g) => g.enemies.filter((e) => e.boss && !e.dead);

test('a Ranked lord that outstayed its turn falls, and the next waits its breather', () => ranked((g, s) => {
  g.time = RANKED_BOSS_EVERY;
  s.rankedLord();
  assert.equal(lords(g).length, 1, 'the first lord comes in its turn');
  assert.equal(lords(g)[0].type, RANKED_BOSSES[0]);
  g.time = 2 * RANKED_BOSS_EVERY + 20; // the second was due 20 s ago
  s.rankedLord();
  assert.equal(lords(g).length, 1, 'one lord at a time');
  g.killEnemy(lords(g)[0]);
  const fell = g.time;
  s.rankedLord();
  assert.equal(lords(g).length, 0, 'not over its fall');
  g.time = fell + RANKED_LORD_REST - 0.1;
  s.rankedLord();
  assert.equal(lords(g).length, 0, 'nor through its breather');
  g.time = fell + RANKED_LORD_REST + 0.1;
  s.rankedLord();
  assert.equal(lords(g).length, 1, 'then the next comes');
  assert.equal(lords(g)[0].type, RANKED_BOSSES[1]);
}));

test('a Ranked lord slain in its turn delays the next not at all', () => ranked((g, s) => {
  g.time = RANKED_BOSS_EVERY;
  s.rankedLord();
  g.time = RANKED_BOSS_EVERY + 60;
  g.killEnemy(lords(g)[0]);
  g.time = 2 * RANKED_BOSS_EVERY;
  s.rankedLord();
  assert.equal(lords(g).length, 1, 'the next on the stroke of its time');
}));
