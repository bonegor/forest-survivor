// The loot layer's hooks in the hot files (27 November 2026; round 2, 28 November 2026: SPEC2 6.2).
// Round 1's crafted run weapons are gone, and with them the two hooks they had in Weapon.recompute
// and Game.hitEnemy: a weapon's blow deals what the same blow without it deals, and rolls the same
// dice. The run's Loot is made with the game and rolls nothing, and the stall's own clock and its
// walk-up roll nothing either, a potion on the belt or not (frame rule S2).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { exposed } from '../public/js/game/reactions.js';
import { Loot } from '../public/js/game/loot/loot.js';
import { STALL } from '../public/js/game/stall.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A seeded Knight's night with no horde, who cannot fall (the pattern of test/signature-weapons.test.js).
function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(41);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A foe that stands still and cannot die of the blows dealt here.
function foe(g, dx, dy = 0) {
  const e = g.spawnEnemy('zombie', g.player.x + dx, g.player.y + dy, { instant: true, hpMul: 1e5 });
  e.spd = 0;
  e.dormant = false;
  return e;
}

test('the run\'s Loot is made without a die, and holds nothing yet', () => gameCase((g) => {
  assert.ok(g.loot instanceof Loot, 'every Game has its loot');
  const random = Math.random;
  Math.random = () => {
    throw new Error('new Loot(g) rolled a die');
  };
  let made;
  try {
    made = new Loot(g);
  } finally {
    Math.random = random;
  }
  assert.deepEqual([made.potions, made.visits, made.visit], [0, 0, null]);
  assert.deepEqual([g.loot.potions, g.loot.visits], [0, 0]);
  // The run's copy of the stash and the bank (game/loot/kit.js): empty for a game made without them.
  assert.equal(g.kit.stash.length, 0);
  assert.equal(g.kit.bank, 0);
}));

// Every die at its middle: 0.5 is no crit at the Knight's chance, and rand(0.9, 1.1) is 1.0. So a
// blow's damage is worked out by hand from its figure alone, and one dealt through his weapon
// (o.w) must come out the same as one dealt without it: no craft hook is left in hitEnemy. The
// dice themselves stay pinned by test/bots.test.js and test/loot-run.test.js.
test('hitEnemy: a blow through the hero\'s weapon deals what the same blow without it deals, with the same dice', () => gameCase((g, p) => {
  const w = p.weapons[0], D = 10000;
  assert.ok(w, 'the Knight starts with his weapon');
  for (const o of [{ kb: 0 }, { kb: 0, tick: true, noCrit: true }]) {
    const a = foe(g, 60), b = foe(g, -60);
    assert.equal(a.hp, b.hp, 'two foes of the same health');
    assert.ok(p.crit + exposed(a) < 0.5, 'a die of 0.5 is no crit');
    let n = 0;
    Math.random = () => (n++, 0.5);
    const withW = g.hitEnemy(a, D, { ...o, w });
    const rolledWith = n;
    n = 0;
    const without = g.hitEnemy(b, D, { ...o });
    assert.equal(withW, without, 'the same damage');
    assert.equal(a.hp, b.hp, 'the same health taken');
    assert.equal(rolledWith, n, 'the same count of dice');
    assert.ok(withW > 0);
  }
  assert.equal(w.mods ?? null, null, 'no weapon carries mods');
  assert.equal(w.loot ?? null, null, 'nor a craft');
}));

test('the stall sets up and is walked up to without a die, a potion on the belt or not', () => gameCase((g, p) => {
  p.hp = p.maxHp;
  assert.equal(g.loot.tuck(), true, 'a potion walked over at full health is tucked');
  assert.equal(g.loot.potions, 1);
  g.time = STALL.night[0];
  let rolled = 0;
  const random = Math.random;
  Math.random = () => (rolled++, random());
  try {
    g.stallTick();
    g.takeStall();
  } finally {
    Math.random = random;
  }
  assert.equal(rolled, 0, 'no die rolled by stallTick or takeStall');
  assert.ok(g.stall, 'the stall stands');
  const entry = g.trophyQueue.at(-1);
  assert.equal(entry.title, 'MERCHANT');
  assert.deepEqual(entry.cards, g.stallCards(), "its cards are the stall's wares, as ever");
  assert.equal(g.loot.visit, null, 'and no stock is rolled before the shop opens');
  assert.equal(g.loot.potions, 1, 'the belt as it was');
}));
