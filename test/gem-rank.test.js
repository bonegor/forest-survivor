// A soul gem's rank by its worth (art/soul-gems.js gemRank): blue below 5 XP, green from 5, red from
// 25, gold from 100, the same rank a dropped gem takes (game/pickups.js), drawn as defaultGem(rank).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { GEM_WORTH, gemRank, defaultGem } from '../public/js/art/soul-gems.js';
import { Pickup } from '../public/js/game/pickups.js';

test('a soul gem ranks by the least worth of each colour', () => {
  assert.deepEqual(GEM_WORTH, [0, 5, 25, 100]);
  const ranks = [[0, 0], [1, 0], [4, 0], [5, 1], [24, 1], [25, 2], [99, 2], [100, 3], [5000, 3]];
  for (const [worth, rank] of ranks) assert.equal(gemRank(worth), rank, `${worth} XP: rank ${rank}`);
});

test('a dropped gem takes the rank of its worth and is drawn as that rank', () => {
  for (const worth of [1, 3, 5, 12, 25, 30, 99, 100, 250]) {
    const gem = new Pickup({}, 'gem', 0, 0, worth, { pop: false, t: 0 });
    assert.equal(gem.rank, gemRank(worth), `${worth} XP`);
    assert.equal(gem.art, defaultGem(gemRank(worth)), `${worth} XP: its art`);
  }
});
