import assert from 'node:assert/strict';
import test from 'node:test';

// slashFrame paints its crescent on a canvas: a bare one is enough here.
globalThis.document ??= {
  createElement: () => ({
    width: 1, height: 1,
    getContext: () => ({
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {},
    }),
  }),
};
const { backFoe, cutFrame, drawCut, facing, facingFoe, inOpen, inSight, nearestOrBox, openLine, strong } =
  await import('../public/js/expansion/weapons/common.js');

// A hero at the origin among foes. A foe with rock: true stands inside rock (world.solid), one with
// hidden: true is out of his sight (world.lineOfSight). nearestEnemy and grid.foes keep the game's
// rules that matter here: only living, risen foes that are not boxes, the nearest first.
function scene(foes, face = 1) {
  const at = (x, y) => foes.find(e => e.x === x && e.y === y);
  const world = {
    solid: (x, y) => !!at(x, y)?.rock,
    lineOfSight: (x0, y0, x1, y1) => !at(x1, y1)?.hidden,
  };
  const player = { x: 0, y: 0, face };
  for (const [i, e] of foes.entries()) Object.assign(e, { id: i + 1, spawnT: 0, dead: false, ...e });
  const g = {
    player, world,
    grid: { foes: (x, y, r) => foes.filter(e => (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r) },
    nearestEnemy(x, y, r, filter) {
      let best = null, bd = r * r;
      for (const e of foes) {
        if (e.dead || e.prop || e.spawnT > 0.3 || (filter && !filter(e))) continue;
        const d = (e.x - x) ** 2 + (e.y - y) ** 2;
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    },
  };
  return g;
}

test('facing is the way the hero faces as an angle', () => {
  assert.equal(facing({ face: 1 }), 0);
  assert.equal(facing({ face: -1 }), Math.PI);
});

test('facingFoe takes the nearest foe on the side he faces before a nearer one behind him', () => {
  const ahead = { x: 20, y: 0 }, behind = { x: -8, y: 0 };
  assert.equal(facingFoe(scene([ahead, behind]), 40, () => true), ahead);
  assert.equal(facingFoe(scene([{ ...ahead }, { ...behind }], -1), 40, () => true).x, -8);
  const lone = { x: -8, y: 0 };
  assert.equal(facingFoe(scene([lone]), 40, () => true), lone, 'else the nearest on either side');
  assert.equal(facingFoe(scene([{ x: 50, y: 0 }]), 40, () => true), null, 'none past his reach');
});

test('backFoe takes the nearest foe on his other side from the blow, none ahead of it', () => {
  const ahead = { x: 5, y: 0 }, near = { x: -12, y: 3 }, far = { x: -30, y: 0 };
  const g = scene([ahead, near, far]);
  assert.equal(backFoe(g, 40, 0, () => true), near);
  assert.equal(backFoe(g, 40, Math.PI, () => true), ahead);
  assert.equal(backFoe(g, 10, 0, () => true), null, 'none in reach behind him');
  const below = { x: 0, y: 6 }, above = { x: 0, y: -9 };
  assert.equal(backFoe(scene([below, above]), 40, Math.PI / 2, () => true), above);
});

test('inOpen passes over a foe inside rock, inSight takes it; neither takes one out of sight', () => {
  const inRock = { x: 10, y: 0, rock: true }, open = { x: 20, y: 0 }, unseen = { x: 4, y: 0, hidden: true };
  const g = scene([inRock, open, unseen]);
  assert.equal(facingFoe(g, 40, inOpen(g)), open);
  assert.equal(facingFoe(g, 40, inSight(g)), inRock);
  const back = { x: -10, y: 0, rock: true }, g2 = scene([back]);
  assert.equal(backFoe(g2, 40, 0, inOpen(g2)), null);
  assert.equal(backFoe(g2, 40, 0, inSight(g2)), back);
  assert.equal(openLine(g.world, 0, 0, 10, 0), false);
  assert.equal(openLine(g.world, 0, 0, 20, 0), true);
  assert.equal(openLine(g.world, 0, 0, 4, 0), false);
});

test('nearestOrBox fires at the nearest foe in the open, else at a box close by', () => {
  const box = { x: 6, y: 0, prop: true }, foe = { x: 30, y: 0 }, inRock = { x: 12, y: 0, rock: true };
  const g = scene([box, foe, inRock]);
  assert.equal(nearestOrBox({ g }, 100), foe);
  assert.equal(nearestOrBox({ g }, 20), box);
});

test('strong marks bosses, lords and elites', () => {
  for (const flag of ['boss', 'lord', 'elite']) assert.ok(strong({ [flag]: true }), flag);
  assert.ok(!strong({}));
});

test('drawCut draws the frame for its progress centred on the cut, and returns that frame', () => {
  assert.deepEqual([0, 0.2, 0.5, 0.99, 1, 1.4].map(p => cutFrame(p)), [0, 1, 3, 5, 5, 5]);
  assert.equal(cutFrame(0.5, 8), 4);
  const calls = [];
  const ctx = { drawImage: (...args) => calls.push(args) };
  const cam = { x: 10, y: 20, S: 3 };
  assert.equal(drawCut(ctx, cam, 30, 50, 12, 1, 0, 0.5, ['#000000', '#ffffff']), 3);
  const [image, sx, sy, w, h] = calls[0];
  assert.equal(w, image.width * 3);
  assert.equal(h, image.height * 3);
  assert.equal(sx + w / 2, (30 - 10) * 3);
  assert.equal(sy + h / 2, (50 - 20) * 3);
});
