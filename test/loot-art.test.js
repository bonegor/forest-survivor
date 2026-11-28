// The loot layer's art and sounds (27 November 2026): Nanni's face, the wrapped bundle, the Belt
// Pouch and the pack are drawn in the house's 14 x 14 icon style from the game's own palette, and
// built they are 16 x 16 with their outline like every other icon; the shop's eight synthesised
// sounds are each held to their LIMITS and none of them ducks the music.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { LOOT_ICONS } from '../public/js/art/icons/loot.js';
import { PAL } from '../public/js/art/palette.js';
import { SPR } from '../public/js/engine/sprites.js';
import { soundNames, limited, DUCKED } from '../public/js/engine/audio.js';

const ICONS = ['i_nanni', 'i_bundle', 'i_pouch', 'i_pack'];
const SOUNDS = ['shopbell', 'buy', 'sell', 'wrap', 'tierup', 'forge', 'gulp', 'tuck'];

test('the four icons: one frame each of 14 rows of 14, every pixel empty or a palette key', () => {
  assert.deepEqual(Object.keys(LOOT_ICONS).sort(), [...ICONS].sort());
  for (const id of ICONS) {
    const { frames } = LOOT_ICONS[id];
    assert.equal(frames.length, 1, `${id}: one frame`);
    const rows = frames[0];
    assert.equal(rows.length, 14, `${id}: 14 rows`);
    rows.forEach((row, i) => {
      assert.equal(row.length, 14, `${id} row ${i}: 14 wide`);
      for (const ch of row) assert.ok(ch === '.' || Object.hasOwn(PAL, ch), `${id} row ${i}: '${ch}' is a palette key`);
    });
  }
});

test('built, each is a 16 x 16 sprite', () => {
  for (const id of ICONS) {
    const s = SPR[id];
    assert.ok(s, `${id} is built`);
    assert.equal(s.frames.length, 1, `${id}: one frame`);
    assert.deepEqual([s.frames[0].w, s.frames[0].h], [16, 16], `${id}: 16 x 16 with its outline`);
    assert.deepEqual([s.frames[0].c.width, s.frames[0].c.height], [16, 16], `${id}: its canvas`);
  }
});

test("the shop's eight sounds are sounds, each limited, none ducking the music", () => {
  const names = soundNames();
  for (const s of SOUNDS) {
    assert.ok(names.includes(s), `${s} is a sound`);
    assert.ok(limited(s), `${s} has its LIMITS`);
    assert.ok(!DUCKED.has(s), `${s} does not duck the music`);
  }
});
