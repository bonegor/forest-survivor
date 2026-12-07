// A coin or a gold pile walked over (Pickup.collect) pays what one swept up does (Game.sweepLoot):
// Player.coinGold, its greed and Fortune's double, into the night's gold and the gold found
// (Game.findGold).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test('a coin walked over pays its greed, twice under Fortune, into the gold found', () => {
  const random = Math.random;
  Math.random = mulberry32(11);
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: {}, crypts: false });
    const p = g.player;
    const take = (kind, value) => {
      const gold = g.gold, found = g.stats.gold;
      g.addPickup(kind, p.x, p.y, value, { pop: false }).collect();
      return [g.gold - gold, g.stats.gold - found];
    };
    assert.deepEqual(take('coin', 10), [p.coinGold(10), p.coinGold(10)]);
    p.addBuff('fortune', 10);
    assert.equal(p.coinGold(10), Math.max(1, Math.round(20 * p.greed)), 'Fortune doubles it');
    assert.deepEqual(take('coin', 10), [p.coinGold(10), p.coinGold(10)], 'a coin under Fortune');
    assert.deepEqual(take('goldpile', 30), [p.coinGold(30), p.coinGold(30)], 'a pile under Fortune');
  } finally {
    Math.random = random;
  }
});
