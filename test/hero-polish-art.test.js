import test from 'node:test';
import assert from 'node:assert/strict';
import approved from '../public/assets/heroes-approved/index.js';
import { unpack } from '../tools/animation-round/build.mjs';
import { packedPalette } from '../public/js/art/palette.js';
import { APPROVED_HERO_ART } from '../public/js/art/approved-heroes.js';
import { ylvaGrips } from '../tools/berserker-vikings/ylva-grips.js';
import trail from '../tools/animation-round/baseline/trailblazer.js';
const master = new Set([0, ...Object.values(packedPalette())]);
const donor = new Set(trail.palette);

test('the playable Berserker carries the chosen Low ready grip through every motion', () => {
  const chosen = ylvaGrips.find(grip => grip.id === 'low');
  const live = APPROVED_HERO_ART.berserker;
  assert.equal(approved.berserker.design, 'ylva-wolf-tooth-low-ready');
  for (const key of ['anchorY', 'hires', 'idle', 'walk', 'attack', 'attackWalk', 'attackRelease', 'attackFps', 'idleRate'])
    assert.deepEqual(live[key], chosen[key], key);
  assert.ok(Math.abs(live.motionRate - chosen.motionRate) < 1e-10);
  const expected = chosen.gen(), frames = live.gen();
  assert.equal(frames.length, expected.length);
  for (const [i, frame] of expected.entries())
    assert.deepEqual(frames[i], frame, 'approved Low ready pose ' + i);
});

// The Ranger keeps Trailblazer's own skin, ear and eye colours on her face; the rest of her is in
// the roster's opaque palette.
test("the Ranger is drawn in the roster palette, with Trail's colours only on her face", () => {
  const ranger = approved.archer;
  assert.equal(ranger.hires || 1, 1);
  assert.equal(ranger.clarityRevision, 'trailblazer-head-2026-11-18');
  assert.ok(ranger.palette.filter((c) => !donor.has(c)).length <= 32, 'restrained body palette');
  for (const [i, packed] of ranger.frames.entries()) {
    const { w, d } = unpack(ranger, packed);
    for (const [pixel, color] of d.entries()) {
      const x = pixel % w, y = Math.floor(pixel / w);
      const onFace = x >= 35 && x <= 43 && y >= 28 && y <= 39;
      assert.ok(master.has(color) || (onFace && donor.has(color)), `pose ${i}: intended color at ${x},${y}`);
    }
  }
});
