// A potion on the ground as play meets it (Pickup.update, leaveMedicine): walked over while hurt it
// heals; at full health it goes onto the belt while the belt has room, and stays where it lies once
// the belt is full or under the Blood Pact; an elixir at full health stays too. These drive the
// pickup's own update, the path a frame of play takes, not Pickup.collect.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { leaveMedicine } from '../public/js/game/pickups.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A Knight's night with no horde of its own, who cannot die (the pattern of test/loot-potions.test.js).
function gameCase(fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(47);
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player, g.loot);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}

// A bottle lying at the hero's feet, through `frames` frames of its own update.
function underfoot(g, kind = 'potion', frames = 30) {
  const pk = g.addPickup(kind, g.player.x, g.player.y, 1, { pop: false });
  for (let i = 0; i < frames && !pk.dead; i++) pk.update(1 / 60);
  return pk;
}

test('a potion walked over at full health goes onto the belt while it has room', () => gameCase((g, p, L) => {
  p.hp = p.maxHp;
  const pk = underfoot(g);
  assert.ok(pk.dead, 'taken');
  assert.equal(L.potions, 1, 'onto the belt');
  assert.equal(L.seen, true);
  assert.equal(p.hp, p.maxHp);
  underfoot(g);
  assert.equal(L.potions, L.potionCap, 'and the next, to the last place');
}));

test('with the belt full, a potion at full health stays where it lies until he is hurt', () => gameCase((g, p, L) => {
  p.hp = p.maxHp;
  L.potions = L.potionCap;
  const pk = underfoot(g);
  assert.ok(!pk.dead, 'left lying');
  assert.equal(L.potions, L.potionCap);
  p.hp = p.maxHp - 20;
  pk.update(1 / 60);
  assert.ok(pk.dead, 'hurt, he takes it');
  assert.ok(p.hp > p.maxHp - 20, 'and it heals');
  assert.equal(L.potions, L.potionCap, 'the belt as it was');
}));

test('a potion walked over while hurt heals and leaves the belt as it was', () => gameCase((g, p, L) => {
  p.hp = Math.round(p.maxHp / 2);
  const hp = p.hp;
  const pk = underfoot(g);
  assert.ok(pk.dead);
  assert.ok(p.hp > hp, 'it healed');
  assert.equal(L.potions, 0, 'nothing tucked while hurt');
}));

test('under the Blood Pact a potion stays where it lies, hurt or not', () => gameCase((g, p, L) => {
  p.boons.add('bloodpact');
  p.recompute();
  assert.equal(p.potionMul, 0);
  p.hp = p.maxHp;
  assert.ok(!underfoot(g).dead, 'at full health');
  p.hp = Math.round(p.maxHp / 2);
  assert.ok(!underfoot(g).dead, 'hurt');
  assert.equal(L.potions, 0);
}));

test('an elixir at full health stays where it lies, the belt never holding one', () => gameCase((g, p, L) => {
  p.hp = p.maxHp;
  assert.ok(!underfoot(g, 'elixir').dead);
  assert.equal(L.potions, 0);
}));

test('without a belt to tuck into, a potion at full health is left (the bots read it so)', () => gameCase((g, p, L) => {
  p.hp = p.maxHp;
  assert.equal(leaveMedicine('potion', p), true, 'no loot layer given');
  assert.equal(leaveMedicine('potion', p, L), false, 'room on the belt');
  L.potions = L.potionCap;
  assert.equal(leaveMedicine('potion', p, L), true, 'the belt full');
  p.hp = p.maxHp - 1;
  assert.equal(leaveMedicine('potion', p), false, 'hurt: taken');
}));

test('Loot.canTuck is the belt\'s answer the ground reads: room on it, and no Blood Pact', () => gameCase((g, p, L) => {
  p.hp = p.maxHp;
  assert.equal(L.canTuck(), true, 'room on the belt');
  assert.equal(leaveMedicine('potion', p, L), false);
  L.potions = L.potionCap;
  assert.equal(L.canTuck(), false, 'the belt full');
  assert.equal(L.tuck(), false);
  assert.equal(leaveMedicine('potion', p, L), true);
  L.potions = 0;
  p.boons.add('bloodpact');
  p.recompute();
  assert.equal(L.canTuck(), false, 'under the Blood Pact');
  assert.equal(L.tuck(), false);
  assert.equal(L.potions, 0);
}));
