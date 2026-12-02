import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELD_HERO_PICKS } from '../public/js/art/field-picks.js';
import { ART } from '../public/js/art/defs.js';
import { HERO_ART } from '../public/js/art/heroes.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { buildSprite } from '../public/js/engine/sprites.js';
import { idlePose } from '../public/js/art/idle-pose.js';
import { proposalSprite } from '../public/field-studio/runtime.js';
import sheets from '../public/assets/field-heroes/index.js';

test('only the adopted hero sheets and their animated poses replace the existing game art', () => {
  assert.deepEqual(Object.keys(sheets).sort(), Object.keys(FIELD_HERO_PICKS).sort());
  for (const id of HERO_ORDER) {
    if (FIELD_HERO_PICKS[id]) {
      assert.equal(sheets[id].look, FIELD_HERO_PICKS[id]);
    } else {
      assert.equal(ART[id], HERO_ART[id], id);
      assert.equal(ART[id + '_pose'], HERO_ART[id + '_pose'], id + ' pose');
    }
  }
});

for (const [id, look] of Object.entries(FIELD_HERO_PICKS)) {
  test(id + ' reproduces its selected Field Studio poses, gear and motion clocks in the game', () => {
    const expected = proposalSprite(id, look, buildSprite(id, HERO_ART[id]));
    const actual = buildSprite(id, ART[id]);
    const sameFrames = (a, b, label) => {
      assert.equal(a.frames.length, b.frames.length, label);
      for (let i = 0; i < a.frames.length; i++) {
        assert.deepEqual(a.frames[i].buf, b.frames[i].buf, label + ' frame ' + i);
      }
    };
    sameFrames(actual, expected, 'field');
    sameFrames(actual.fall, expected.fall, 'fall');
    sameFrames(actual.fall.wisp, expected.fall.wisp, 'soul');
    for (const key of ['walk','idle','attack','attackWalk','attackStart','attackRelease','attackFps',
      'motionRate','idleRate','anchorY','hires','selfBob','floating','bashFrames','whipDrawReach']) {
      assert.deepEqual(actual[key], expected[key], key);
    }
    assert.equal(actual.fall.frameAt, expected.fall.frameAt);
    for (const key of ['frameAt','offsetX','offsetY','release','duration','sinks','walkOff']) {
      assert.equal(actual.fall.wisp[key], expected.fall.wisp[key], 'soul ' + key);
    }
    const poseKey = id + '_pose';
    const expectedPose = idlePose({ idle: expected.idle, idleRate: expected.idleRate, hires: expected.hires,
      gen: () => expected.frames.map(frame => frame.buf) });
    const pose = buildSprite(poseKey, ART[poseKey]);
    assert.equal(pose.fps, expectedPose.fps);
    sameFrames(pose, buildSprite(poseKey, expectedPose), 'menu');
  });
}
