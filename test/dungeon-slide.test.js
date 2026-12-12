import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Dungeon, TILE } from '../public/js/game/dungeon.js';

// Dungeon floors and crypts share this grid collision. Leave the layout generator
// out so a whole wall, including the direction it is approached from, is fixed.
function floor(blocked) {
  const W = 18, H = 18;
  const grid = new Uint8Array(W * H).map((_, i) => Number(blocked(i % W, Math.floor(i / W))));
  return Object.assign(Object.create(Dungeon.prototype), { W, H, grid });
}

test('a steep stick angle keeps its sideways travel across every flat dungeon wall seam', () => {
  for (const [normal, along] of [['x', 'y'], ['y', 'x']]) {
    const world = floor((x, y) => (normal === 'x' ? x : y) === 8);
    for (const side of [-1, 1]) for (const direction of [-1, 1]) {
      // Include a long frame that puts the centre just inside the wall.
      for (const step of [1.25, 3.5, 5, 5.5]) {
        const face = (side === -1 ? 8 : 9) * TILE;
        const start = 8.5 * TILE, edge = face + side * 5;
        const p = { r: 5, [normal]: edge, [along]: start };
        for (let frame = 0; frame < 256; frame++) {
          p[normal] -= side * step;
          p[along] += direction * 0.25;
          world.collide(p);
          assert.equal(p[normal], edge, 'the wall still holds');
        }
        assert.equal(p[along], start + direction * 64, 'the wall does not snag or boost a slide');
      }
    }
  }
});

test('an exposed dungeon corner stays round and an inside corner stops both axes', () => {
  const corner = 8 * TILE;
  const pillar = floor((x, y) => x === 8 && y === 8);
  const p = { x: corner - 1.5, y: corner - 2, r: 5 };
  pillar.collide(p);
  assert.deepEqual([p.x, p.y], [corner - 3, corner - 4]);
  const room = floor((x, y) => x >= 8 || y >= 8);
  room.collide(p);
  assert.deepEqual([p.x, p.y], [corner - 5, corner - 5]);
  // A fast diagonal step can carry the centre just past both faces.
  p.x = p.y = corner + 0.25;
  room.collide(p);
  assert.deepEqual([p.x, p.y], [corner - 5, corner - 5]);
});
