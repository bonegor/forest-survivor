import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../tools/headless.mjs';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { ART } from '../public/js/art/defs.js';
import { POLISHED_HERO_ART } from '../public/js/art/heroes-v1/index.js';
import { SPR } from '../public/js/engine/sprites.js';
import { bounds } from '../public/js/engine/pixels.js';
import { Village } from '../public/js/game/village.js';
import { figures } from '../tools/hero-restoration/studio.mjs';

const hash = (data) => createHash('sha256').update(data).digest('hex');

test('restored heroes retain the original timing, foot line, strides and drop cues', () => {
  for (const id of HERO_ORDER) {
    const source = ART[id],
      s = POLISHED_HERO_ART[id];
    for (const key of [
      'idle',
      'walk',
      'attack',
      'anchorY',
      'motionRate',
      'idleRate',
      'attackRelease',
      'attackTimes',
      'bashFrames',
    ])
      assert.deepEqual(s[key], source[key], id + ' ' + key);
    assert.deepEqual(s.fall.cues, source.fall.cues);
    assert.equal(s.fall.frameAt, source.fall.frameAt);
    const idle = s.drawFrame(s.idle[0]);
    assert.deepEqual(SPR[id].frames[s.idle[0]].buf.d, idle.d, id + ' is restored by default');
    const fall = s.fall.drawFrame(0);
    const offset = (s.fall.anchorY - s.anchorY) * fall.w + (fall.w - idle.w) / 2;
    const visible = new Uint32Array(fall.d.length);
    for (let i = 0; i < idle.d.length; i++)
      if (idle.d[i]) visible[offset + Math.floor(i / idle.w) * fall.w + (i % idle.w)] = idle.d[i];
    assert.equal(hash(visible), hash(fall.d), id + ' starts falling in the same costume');
    assert.ok(new Set(s.idle.map((i) => hash(s.drawFrame(i).d))).size >= 3, id + ' breathes');
    const steps = new Set();
    for (const i of s.walk) {
      const b = s.drawFrame(i);
      steps.add(hash(b.d));
      const sole = bounds(b).y1 - s.anchorY;
      if (s.floating) assert.ok(sole <= -2, id + ' hovers');
      else assert.ok(sole === 0 || sole === -1, id + ' plants a foot at step ' + i);
    }
    assert.equal(steps.size, s.walk.length, id + ' full gait');
    const actions = new Set([
      ...s.idle,
      ...s.walk,
      ...s.attack,
      ...s.attackWalk.flat(),
      ...Object.values(s.aimFrames || {}).flat(),
      ...Object.values(s.bashFrames || {}),
    ]);
    const colours = new Set();
    for (const i of actions) {
      const buf = s.drawFrame(i),
        { x0, y0, x1, y1 } = bounds(buf);
      assert.ok(
        x0 > 0 && y0 > 0 && x1 < buf.w - 1 && y1 < buf.h - 1 && x1 > x0 && y1 > y0,
        id + ' clipped pose ' + i
      );
      for (const pixel of buf.d) if (pixel) colours.add(pixel);
    }
    assert.ok(colours.size <= 64, id + ' has a limited palette');
    for (const c of colours) assert.equal(c >>> 24, 255, id + ' has no translucent fringe');
  }
});

test('the shipping atlas reproduces each authored pose including every aimed, moving, bash and fall frame', () => {
  for (const id of HERO_ORDER) {
    const sheet = POLISHED_HERO_ART[id],
      art = figures(id);
    assert.equal(sheet.frameCount, art.frameCount, id);
    assert.deepEqual(sheet.aimFrames, art.aimFrames, id);
    assert.deepEqual(sheet.shotOrigin, art.shotOrigin, id);
    const check = (def, i, expected) => {
      const buf = def.drawFrame(i);
      const message = id + (def === sheet ? ' pose ' : ' fall ') + i + ' needs a fresh bake';
      assert.equal(hash(buf.d), hash(expected.d), message);
      assert.deepEqual(buf.bashLight, expected.bashLight, message);
    };
    for (let i = 0; i < art.frameCount; i++) check(sheet, i, art.draw(i));
    const fallen = art.fallen();
    assert.equal(sheet.fall.frameCount, fallen.length, id);
    fallen.forEach((f, i) => check(sheet.fall, i, f));
  }
});

test('every seat fits any restored recruit, both entrance positions and every breath of the idle loop', () => {
  const camp = new Village({ heroes: HERO_ORDER, hero: 'knight' });
  // Union of all the possible outfits at a seat, in both directions.
  // This includes early recruits taller than the usual first row.
  const masks = [new Set(), new Set()];
  for (const id of HERO_ORDER) {
    const s = SPR[id];
    for (const i of s.idle) {
      const { buf } = s.frames[i];
      buf.d.forEach((c, j) => {
        if (!c) return;
        const x = (j % buf.w) - buf.w / 2,
          y = Math.floor(j / buf.w) - s.anchorY;
        masks[0].add(y * camp.W + x);
        masks[1].add(y * camp.W - x - 1);
      });
    }
  }
  const pixels = new Map();
  function check(spot, name, seat) {
    const mask = masks[Number(spot.flip ?? spot.face < 0)];
    for (const offset of mask) {
      const key = spot.y * camp.W + spot.x + offset;
      if (pixels.has(key)) assert.fail(name + ' overlaps ' + pixels.get(key));
      if (seat) pixels.set(key, name);
    }
  }
  const seats = camp.npcs.filter((n) => n.hero);
  assert.equal(seats.length, HERO_ORDER.length - 1);
  seats.forEach((s, i) => check(s, 'seat ' + i, true));
  for (const gate of [true, false]) check(camp.spawn(gate), 'arrival', false);
});
