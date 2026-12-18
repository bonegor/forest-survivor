import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../tools/headless.mjs';
import { ART } from '../public/js/art/defs.js';
import { V2_HERO_ART, gameHeroArt } from '../public/js/art/heroes-v2/index.js';
import { pose } from '../public/js/art/heroes-v2/motion.js';
import { COSTUMES } from '../public/js/art/heroes-v2/costumes.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { strikeClip } from '../public/js/game/hero-animation.js';
import { buildSprites, SPR } from '../public/js/engine/sprites.js';
import { showcaseBounds } from '../public/js/ui/hero-showcase.js';

const hash = f => createHash('sha256').update(f.buf.d).digest('hex');

test('V2 is the default in game and tools, and V1 is still selectable per tab', () => {
  assert.equal(gameHeroArt(), V2_HERO_ART);
  assert.equal(SPR.eanasir.whipDrawReach, 28);
  assert.equal(gameHeroArt('?heroes=v2'), V2_HERO_ART);
  assert.equal(gameHeroArt('?heroes=unknown'), V2_HERO_ART);
  assert.deepEqual(Object.keys(COSTUMES), HERO_ORDER);
  buildSprites();
  const colors = new Map(HERO_ORDER.map(id => [id, hash(SPR[id].frames[SPR[id].idle[0]])]));
  assert.equal(new Set(colors.values()).size, HERO_ORDER.length);
  buildSprites(gameHeroArt('?heroes=v1'));
  for (const id of HERO_ORDER) {
    const s = SPR[id];
    assert.deepEqual(s.idle, ART[id].idle);
    assert.notEqual(hash(s.frames[s.idle[0]]), colors.get(id), id);
  }
  buildSprites(gameHeroArt(''));
  for (const [id, digest] of colors) assert.equal(hash(SPR[id].frames[SPR[id].idle[0]]), digest);
});

test('the hero list, fire and selection stage leave the moving combat clips unallocated', () => {
  buildSprites();
  for (const id of HERO_ORDER) {
    const s = SPR[id];
    const pending = () => !!Object.getOwnPropertyDescriptor(s.frames, s.attackWalk.at(-1).at(-1)).get;
    assert.ok(pending(), id);
    assert.ok(SPR[id + '_pose'].frames.length > 1);
    showcaseBounds(s);
    assert.ok(pending(), id);
  }
});

test('every idle, walk, strike and moving strike has native padding, ground contact or a hover gap', () => {
  for (const id of HERO_ORDER) {
    const s = SPR[id], source = ART[id];
    assert.deepEqual(strikeClip(s), strikeClip(source), id);
    assert.equal(s.attack.length, source.attack.length);
    assert.equal(s.attackFps, source.attackFps);
    assert.equal(s.idle.length, 16);
    assert.equal(new Set(s.idle.map(i => hash(s.frames[i]))).size >= 5, true, id);
    assert.equal(new Set(s.walk.map(i => hash(s.frames[i]))).size, 16, id);
    assert.equal(s.attackWalk.length, s.attack.length);
    const all = [...s.idle, ...s.walk, ...s.attack, ...s.attackWalk.flat()];
    if (source.bashFrames) all.push(...[...s.attack, ...s.attackWalk.flat()].map(i => s.bashFrames[i]));
    if (s.aimFrames) all.push(...Object.values(s.aimFrames).flat());
    assert.equal(new Set(all).size, s.frames.length);
    for (const index of all) {
      const f = s.frames[index];
      const [x0, y0, x1, y1] = f.box;
      assert.ok(x0 > 0 && y0 > 0 && x1 < f.w && y1 < f.h, id + ' padding ' + index);
      assert.ok(s.floating ? y1 <= s.anchorY - 2 : y1 === s.anchorY + 1, id + ' ground ' + index);
      assert.ok(x1 - x0 >= 14 && y1 - y0 >= 20, id + ' silhouette ' + index);
    }
    const fall = s.fall;
    assert.deepEqual(fall.cues, source.fall.cues);
    assert.equal(fall.wisp.release, source.fall.wisp.release);
    assert.deepEqual(fall.wisp.walkOff, source.fall.wisp.walkOff);
    assert.equal(fall.wisp.sinks, source.fall.wisp.sinks);
    assert.equal(hash(fall.frames[0]), hash(s.frames[s.idle[0]]));
    assert.equal(fall.frameAt(20), fall.frames.length - 1);
    const remains = fall.frames.at(-1).buf;
    assert.ok(remains.d.some(c => c));
    if (!fall.wisp.walkOff) {
      // The merchant stands up. Everyone else releases a spirit from
      // their body, clear of the settled gear in both facings.
      const { release, offsetX, offsetY } = fall.wisp;
      const i = (fall.anchorY + offsetY) * remains.w + remains.w / 2 + offsetX;
      const landed = fall.frames[fall.frameAt(release - .01)].buf;
      assert.ok(landed.d[i] && !remains.d[i], id + ' soul leaves the body');
    }
    for (const f of fall.frames) {
      const [x0, y0, x1, y1] = f.box;
      assert.ok(x0 > 0 && y0 > 0 && x1 < f.w && y1 < f.h, id + ' fall padding');
    }
    for (let t = 0; t < 5; t += 1 / 60) assert.ok(fall.wisp.frames[fall.wisp.frameAt(t)], id + ' spirit');
  }
});

test('each planted boot matches ground travel and the return crosses the loop seam', () => {
  for (const [id, hero] of Object.entries(COSTUMES)) {
    if (hero.floating) continue;
    const steps = SPR[id].walk.map((_, step) => pose(id, hero, ART[id], { step }));
    const perStep = 70 / (7 * 1.4 * SPR[id].motionRate);
    for (const side of ['near', 'far']) {
      const ankle = i => steps[(i + (side === 'near' ? 0 : 8)) % 16][side].ankle;
      for (let i = 0; i <= 9; i++) {
        assert.equal(ankle(i)[1], -3, id + ' support height');
        assert.ok(Math.abs(ankle(0)[0] - ankle(i)[0] - i * perStep) <= 1, id + ' support travel');
      }
      for (let i = 10; i < 16; i++) assert.ok(ankle(i)[1] < -3, id + ' recovery');
      assert.ok(Math.abs(ankle(15)[0] - ankle(0)[0]) <= 2, id + ' toe through seam');
    }
  }
});
