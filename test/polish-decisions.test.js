// Decisions of the 24 December polish pass that stand on small rules: the clock's reading, overtime,
// and the fusion recipes a save file carries.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { clockShown, inOvertime, SHRINE_INFO } from '../public/js/game/hud.js';
import { store } from '../public/js/engine/storage.js';
import * as P from '../public/js/shared/profile.js';
import { FUSION_IDS } from '../public/js/data/fusions.js';
import { keepFusions, knownFusions, clearFusions } from '../public/js/shared/history.js';

test('a countdown reads 00:00 only when the time is up, and overtime is told apart from it', () => {
  const g = { mode: 's15', duration: 900, time: 899.4, finalBossDefeated: false, levelComplete: false };
  assert.equal(clockShown(g), 1, 'the last second reads 00:01');
  assert.equal(clockShown({ ...g, time: 0 }), 900);
  assert.equal(clockShown({ ...g, time: 900 }), 0);
  assert.equal(clockShown({ ...g, mode: 'ranked', time: 12.7 }), 12.7, 'a clock counting up is left as it is');
  assert.equal(inOvertime(g), false);
  assert.equal(inOvertime({ ...g, time: 900 }), true, 'time up, the final boss still to fall');
  assert.equal(inOvertime({ ...g, time: 950, finalBossDefeated: true }), false);
  assert.equal(inOvertime({ ...g, time: 950, levelComplete: true }), false);
  assert.equal(inOvertime({ ...g, mode: 'ranked', time: 950 }), false);
  assert.equal(SHRINE_INFO.fury[0], 'Shrine of Might', 'the damage shrine is not named for the ultimate\'s charge');
});

test('a save file lists the fusion recipes learned, and a loaded one knows them again', () => {
  const packed = P.packProfile(P.defaultProfile()), id = FUSION_IDS[0];
  assert.ok(id, 'the game has fusions');
  assert.deepEqual(store.saveFileFusions(P.encodeState({ ...packed, edition: 'full' })), [], 'an older file lists none');
  assert.deepEqual(store.saveFileFusions(P.encodeState({ ...packed, edition: 'full', fusions: [id, 'no-such-fusion', 7] })), [id, 'no-such-fusion']);
  assert.deepEqual(store.saveFileFusions('not a save!'), []);
  assert.deepEqual(store.saveFileFusions(null), []);
  try {
    assert.deepEqual(keepFusions([id, 'no-such-fusion']), [id], 'only recipes the game knows');
    assert.deepEqual(knownFusions(), [id]);
    assert.deepEqual(keepFusions([]), []);
    assert.deepEqual(knownFusions(), []);
  } finally { clearFusions(); }
});
