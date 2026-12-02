import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSprites, SPR } from '../public/js/engine/sprites.js';

test('unused sprites stay packed until first use and review tools can replace them', () => {
  buildSprites();
  const pending = name => !!Object.getOwnPropertyDescriptor(SPR, name)?.get;
  assert.ok(pending('seraph') && pending('knight'));
  const knight = SPR.knight;
  assert.ok(knight.frames.length > 1);
  assert.equal(SPR.knight, knight);
  assert.ok(!pending('knight') && pending('seraph'));
  SPR.seraph = knight;
  assert.equal(SPR.seraph, knight);
  assert.equal(SPR.i_arsenal.name, 'i_arsenal', 'authored art takes precedence over its old stand-in');
});
