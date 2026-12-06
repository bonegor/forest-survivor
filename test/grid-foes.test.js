// The spatial grid's foes (game/grid.js): the foes a blow reaching R from a point may strike
// anywhere on their bodies as drawn. Those drawn within FOE_REACH of their feet come from the cells
// round the point; the few drawn larger (bosses, lords, big champions) are kept apart and handed
// over only when they stand within R + their own reach of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SpatialGrid } from '../public/js/game/grid.js';
import { FOE_REACH } from '../public/js/game/hitbox.js';

test('a foe drawn larger than FOE_REACH is handed over only within R + its reach, in the order kept', () => {
  const grid = new SpatialGrid(), R = 30, big = FOE_REACH + 8;
  const small = { x: 10, y: 0, reach: 20 };
  const near = { x: R + 30, y: 0, reach: big };
  const corner = { x: R + big, y: -(R + big), reach: big }; // its reach just touches the square round the blow
  const beyond = { x: R + big + 1, y: 0, reach: big };
  const far = { x: 500, y: 0, reach: big };
  const outside = { x: 5000, y: 5000, reach: 60 }; // past the grid's window round the hero
  grid.rebuild([far, near, small, beyond, corner, outside], 0, 0);
  assert.equal(grid.big.length, 5);
  const got = grid.foes(0, 0, R);
  assert.equal(got.length, 3);
  assert.ok(got[0] === small && got[1] === near && got[2] === corner, 'the small from the cells, then the big near enough, as kept');
  const out = [];
  assert.equal(grid.foes(5000 - 50, 5000, 10, out), out, 'into the array given');
  assert.ok(out.length === 1 && out[0] === outside, 'a big one past the window is still found where he stands');
  assert.equal(grid.foes(0, 0, 500).length, 5, 'a wide blow reaches all but the one 7,000 px off');
});
