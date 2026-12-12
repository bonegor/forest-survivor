import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { VILLAGE, Village } from '../public/js/game/village.js';
import { birdPose, catPose, drawVillageLife, drawVillageSparks } from '../public/js/game/village-life.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const camera = { x: 0.5, y: 1.5, S: 2, W: 480, H: 270 };

test('the tabby turns and greets a nearby visitor, then walks its full stride both ways', () => {
  const left = catPose(0, 195, 188), right = catPose(0, 238, 188);
  assert.ok(left.greeting && left.flip);
  assert.ok(right.greeting && !right.flip);
  assert.equal(catPose(0, 178, 184).greeting, false);
  const outbound = new Set(), home = new Set();
  for (let i = 0; i < 720; i++) {
    const pose = catPose(i / 60, 178, 184);
    if (pose.pose >= 4) (pose.flip ? home : outbound).add(pose.pose);
  }
  assert.equal(outbound.size, 8);
  assert.deepEqual(outbound, home);
  assert.deepEqual(catPose(0, 178, 184), catPose(12, 178, 184));
});

test('animal paths stay on open ground with every camp visitor, clear of the stops and each other', () => {
  const v = new Village({ heroes: HERO_ORDER, hero: 'knight' });
  const sample = t => [catPose(t, 178, 184), birdPose(t, 0), birdPose(t, 1), birdPose(t, 2)];
  let prev = sample(0);
  const hen = new Set();
  for (let i = 1; i <= 16 * 60; i++) {
    const next = sample(i / 60);
    for (const [j, p] of next.entries()) {
      const x = VILLAGE.mx + p.x, y = VILLAGE.my + p.y;
      assert.ok(v.open(x, y, 4));
      assert.equal(v.zoneAt(x, y), null);
      assert.ok(distance(p, prev[j]) < 0.15, 'no skips or loop jump');
    }
    assert.ok(distance(next[1], next[2]) > 11 && distance(next[1], next[3]) > 11);
    assert.ok(distance(next[2], next[3]) > 8);
    hen.add(next[1].pose);
    prev = next;
  }
  assert.equal(hen.size, 6, 'every step and both stages of the peck');
});

test('smoke and sparks respect effects settings while the village keeps its animals', () => {
  const hero = Object.freeze({ x: VILLAGE.mx + 178, y: VILLAGE.my + 184 });
  const draw = settings => {
    let images = 0, sparks = 0;
    const ctx = {
      globalAlpha: 1,
      drawImage(img, ...coords) {
        assert.ok(img && coords.every(Number.isInteger));
        images++;
      },
      fillRect(...coords) {
        assert.ok(coords.every(Number.isInteger));
        sparks++;
      },
    };
    drawVillageLife(ctx, camera, 1.25, hero, VILLAGE, settings);
    drawVillageSparks(ctx, camera, 1.25, VILLAGE, settings);
    assert.equal(ctx.globalAlpha, 1);
    return { images, sparks };
  };
  const normal = draw({}), quiet = draw({ weather: false }), soft = draw({ softFlash: true });
  assert.ok(normal.images > quiet.images && normal.sparks > 0);
  assert.equal(quiet.images, 8, 'four animals with their shadows');
  assert.equal(quiet.sparks, 0);
  assert.equal(soft.sparks, 0);
});
