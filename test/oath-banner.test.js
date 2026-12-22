// A night sworn under oaths names them as it starts, beside the map's own banner, with the gold they
// raise; a Daily Night names its day (Game's constructor). Unlimited Survival shows the time to full strength.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function opening(o) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(17);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    return g.banners.map((b) => ({ title: b.title, sub: b.sub }));
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

test('a sworn night names its oaths and their gold, the map still told', () => {
  const b = opening({ oaths: ['iron', 'horde'] });
  assert.equal(b.length, 2);
  assert.equal(b[0].sub, 'Survive 15 minutes and defeat the final boss', "the map's banner stays");
  assert.deepEqual(b[1], { title: 'Oaths sworn · heat 3', sub: 'Iron · the Horde · gold +30%' });
});

test('a Daily Night names its day', () => {
  const b = opening({ oaths: ['glass', 'famine'], daily: '2026-11-21', seed: 5 });
  assert.deepEqual(b[1], { title: 'Daily Night · 21 Nov 2026', sub: 'Glass · Famine · gold +120%' });
});

test('more than three oaths are counted, not named', () => {
  const b = opening({ oaths: ['iron', 'glass', 'horde', 'dark'] });
  assert.deepEqual(b[1], { title: 'Oaths sworn · heat 6', sub: '4 oaths · gold +60%' });
});

test('an ordinary night has one banner and Unlimited Survival explains the opening without taking oaths', () => {
  assert.equal(opening({}).length, 1);
  const ranked = opening({ mode: 'ranked', oaths: ['iron'] });
  assert.equal(ranked.length, 1);
  assert.deepEqual(ranked[0], { title: 'Unlimited Survival', sub: 'Collect gems early. Full horde at 2:00.' });
});
