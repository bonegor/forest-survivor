// The potion belt (the loot layer of 27 November 2026, game/loot/loot.js; SPEC 3.7). A potion walked
// over while hurt heals at once, as it always did; at full health it goes onto the belt instead of
// being wasted, with the same dice and the same health as before. One is drunk from the belt with
// C, H, a pad's right-stick press or the touch flask: the ground potion's heal through Player.heal,
// three seconds apart, never at full health, never under the Blood Pact (SPEC section 10,
// loot-potions).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Loot } from '../public/js/game/loot/loot.js';
import { STALL } from '../public/js/game/stall.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { LOOT } from '../public/js/data/loot.js';
import { say } from '../public/js/data/nanni.js';
import { round5, potionPrice, pouchPrice } from '../public/js/game/loot/prices.js';

// A Knight's night with no horde of its own, who cannot die (the pattern of test/stall.test.js).
// o: more of the Game's options (another hero, oaths, numbers on).
function night(o = {}) {
  const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
  g.spawner.update = () => {};
  g.player.devGod = true;
  return g;
}
function gameCase(fn, o = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(47);
  input.bot = { x: 0, y: 0 };
  try {
    const g = night(o);
    return fn(g, g.player, g.loot);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// Two games from the same seed, damage numbers on: the second is the night as it was before the
// belt (its potions are never tucked, walkOver's `tucked: false`).
function twin(fn) {
  const random = Math.random, bot = input.bot;
  input.bot = { x: 0, y: 0 };
  try {
    Math.random = mulberry32(53);
    const a = night({ settings: {} });
    Math.random = mulberry32(53);
    const b = night({ settings: {} });
    return fn(a, b);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// A potion walked over: the count of Math.random calls its pickup makes, every game drawing the
// same stream, so two games in the same state make the same calls. tucked false: as before the
// belt (Loot.prototype.tuck stubbed to keep nothing).
function walkOver(g, tucked = true) {
  const pk = g.addPickup('potion', g.player.x, g.player.y, 1, { pop: false });
  const random = Math.random, stream = mulberry32(99), tuck = Loot.prototype.tuck;
  let n = 0;
  Math.random = () => (n++, stream());
  if (!tucked) Loot.prototype.tuck = () => false;
  try {
    pk.collect();
  } finally {
    Math.random = random;
    Loot.prototype.tuck = tuck;
  }
  return n;
}
// Shop at a stall of the night (1 is STALL.first's), any shop open before closed.
function at(g, n) {
  g.loot.closeShop();
  g.time = STALL.first + (n - 1) * STALL.every;
  return g.loot.openShop();
}
// A boon of a boss's trophy (data/boons.js), as the trophy gives it.
function boon(p, id) {
  p.boons.add(id);
  p.recompute();
}
// A Healing Potion's line, as the shelf, the belt's cell and its sheet all tell it: no key named.
const words = (pct) => `Heals ${pct}% of your health. Drink it from your belt.`;
// The three places a potion's line is read: its row on BUY, its cell on the belt, its sheet.
function potionLines(g) {
  const L = g.loot;
  L.potions = Math.max(1, L.potions);
  const row = L.rows('buy').find((r) => r.kind === 'potion');
  return [row.pane.sub, L.cells().belt[0].pane.sub, L.sheet({ potion: 0 }).pane.sub];
}

test('a potion walked over while hurt heals as it did, with the same dice', () => twin((a, b) => {
  for (const g of [a, b]) g.player.hp = Math.round(g.player.maxHp / 2);
  const half = a.player.hp;
  const na = walkOver(a), nb = walkOver(b, false);
  assert.equal(a.player.hp, b.player.hp);
  assert.ok(a.player.hp > half, 'it healed');
  assert.equal(na, nb, 'the same count of Math.random calls');
  assert.equal(a.loot.potions, 0, 'nothing tucked while hurt');
}));

test('a potion walked over at full health goes onto the belt: the same health, the same dice', () => twin((a, b) => {
  for (const g of [a, b]) g.player.hp = g.player.maxHp;
  const na = walkOver(a), nb = walkOver(b, false);
  assert.equal(a.player.hp, b.player.hp);
  assert.equal(a.player.hp, a.player.maxHp);
  assert.equal(na, nb);
  assert.equal(a.loot.potions, b.loot.potions + 1, 'the belt one fuller');
  assert.equal(a.loot.seen, true);
}));

test('with a full belt a potion walked over at full health is spent as it always was', () => twin((a, b) => {
  for (const g of [a, b]) {
    g.player.hp = g.player.maxHp;
    g.loot.potions = g.loot.potionCap;
  }
  const na = walkOver(a), nb = walkOver(b, false);
  assert.equal(a.player.hp, b.player.hp);
  assert.equal(na, nb);
  assert.equal(a.loot.potions, a.loot.potionCap);
  assert.equal(a.loot.potions, b.loot.potions);
}));

test('under the Blood Pact a potion is never tucked, and a drink is refused with the potion kept', () => gameCase((g, p, L) => {
  boon(p, 'bloodpact');
  assert.equal(p.potionMul, 0);
  p.hp = p.maxHp;
  walkOver(g);
  assert.equal(L.potions, 0);
  assert.equal(L.tuck(), false);
  L.potions = 1;
  p.hp = Math.round(p.maxHp / 2);
  const hp = p.hp;
  assert.equal(L.canDrink(), 'pact');
  assert.equal(L.drink(), false);
  assert.equal(L.potions, 1);
  assert.equal(p.hp, hp);
}));

test('a drink heals the ground potion\'s share through Player.heal: the Lantern of Truth\'s 15%, the Paladin\'s Devotion', () => {
  gameCase((g, p, L) => {
    L.potions = 1;
    p.hp = Math.round(p.maxHp * 0.2);
    const hp = p.hp;
    assert.equal(L.drink(), true);
    assert.equal(p.hp, hp + Math.round(p.maxHp * LOOT.potion.heal));
    assert.equal(L.healed, Math.round(p.hp - hp));
    assert.equal(L.stats.drunk, 1);
  });
  gameCase((g, p, L) => {
    boon(p, 'truthlantern');
    assert.equal(p.potionMul, 0.5);
    L.potions = 1;
    p.hp = Math.round(p.maxHp * 0.2);
    const hp = p.hp;
    assert.equal(L.drink(), true);
    assert.equal(p.hp, hp + Math.round(p.maxHp * LOOT.potion.heal * 0.5));
    assert.ok(Math.abs((p.hp - hp) / p.maxHp - 0.15) < 0.01, '15% of his health');
  });
  gameCase((g, p, L) => {
    assert.equal(p.healMul, 1.5);
    L.potions = 1;
    p.hp = Math.round(p.maxHp * 0.2);
    const hp = p.hp;
    assert.equal(L.drink(), true);
    assert.equal(p.hp, hp + Math.round(p.maxHp * LOOT.potion.heal) * p.healMul);
  }, { hero: 'paladin' });
});

test('a potion\'s line tells its share and names no key: on the shelf, on the belt and on its sheet', () => {
  const cases = [
    ['knight', [], 30], ['knight', ['truthlantern'], 15], ['paladin', [], 45], ['templar', [], 36],
    ['paladin', ['truthlantern'], null],
  ];
  for (const [hero, boons, pct] of cases) {
    gameCase((g, p) => {
      for (const id of boons) boon(p, id);
      // Where the share has half a point to round, it is the same expression the drink heals by.
      const share = pct ?? Math.round(LOOT.potion.heal * p.potionMul * p.healMul * 100);
      at(g, 1);
      for (const line of potionLines(g)) {
        assert.equal(line, words(share), `${hero} ${boons.join(' ')}`);
        assert.ok(!/\b(C|H|RS|R3)\b/.test(line), 'no key named');
      }
    }, { hero });
  }
});

test('a drink never passes his top and is refused at full health, the potion kept', () => gameCase((g, p, L) => {
  L.potions = 2;
  p.hp = p.maxHp - 1;
  assert.equal(L.drink(), true);
  assert.equal(p.hp, p.maxHp);
  assert.equal(L.potions, 1);
  g.time += LOOT.potion.wait + 1;
  assert.equal(L.canDrink(), 'full');
  assert.equal(L.drink(), false);
  assert.equal(L.potions, 1);
}));

test('three seconds between drinks, on the game\'s clock, which runs in a crypt; a crypt does not stop a drink', () => {
  gameCase((g, p, L) => {
    L.potions = 2;
    p.hp = Math.round(p.maxHp * 0.3);
    assert.equal(L.drink(), true);
    assert.equal(L.drinkAt, g.clock);
    assert.equal(L.canDrink(), 'wait');
    assert.equal(L.drink(), false);
    assert.equal(L.potions, 1);
    g.cryptTime += LOOT.potion.wait - 0.01;
    assert.equal(L.canDrink(), 'wait');
    g.cryptTime += 0.02;
    assert.equal(L.canDrink(), null);
    assert.equal(L.drink(), true);
    assert.equal(L.potions, 0);
    assert.equal(L.canDrink(), 'none');
  });
  gameCase((g, p, L) => {
    L.potions = 1;
    p.hp = Math.round(p.maxHp / 2);
    g.inCrypt = { key: '2,0', depth: 1 };
    try {
      assert.equal(L.drink(), true);
    } finally {
      g.inCrypt = null;
    }
    assert.equal(L.potions, 0);
  });
});

test('nothing is drunk by a fallen hero, nor in a state but play', () => gameCase((g, p, L) => {
  L.potions = 1;
  p.hp = Math.round(p.maxHp / 2);
  const hp = p.hp;
  p.dead = true;
  assert.equal(L.canDrink(), 'dead');
  assert.equal(L.drink(), false);
  p.dead = false;
  for (const state of ['cleared', 'chest', 'paused']) {
    g.state = state;
    assert.equal(L.drink(), false, state);
  }
  g.state = 'play';
  assert.equal(L.potions, 1);
  assert.equal(p.hp, hp);
  assert.equal(L.drink(), true);
}));

test('a drink rolls no die, with the damage numbers on', () => gameCase((g, p, L) => {
  L.potions = 1;
  p.hp = Math.round(p.maxHp / 2);
  const random = Math.random;
  Math.random = () => {
    throw new Error('a drink rolled a die');
  };
  try {
    assert.equal(L.drink(), true);
  } finally {
    Math.random = random;
  }
}, { settings: {} }));

test('the potion action and one frame of play drink one', () => gameCase((g, p, L) => {
  L.potions = 1;
  p.hp = Math.round(p.maxHp / 2);
  try {
    g.update(1 / 60);
    assert.equal(L.potions, 1, 'not without the key');
    input.virtual.add('potion');
    g.update(1 / 60);
  } finally {
    input.endFrame();
  }
  assert.equal(L.potions, 0);
  assert.equal(L.stats.drunk, 1);
  assert.ok(L.healed > 0);
}));

test('C, H and a pad\'s right-stick press are the potion; I is the inventory; none of them banishes or picks a card', () => {
  const others = ['up', 'down', 'left', 'right', 'confirm', 'select', 'back', 'pause', 'ult', 'strike', 'map', 'reroll', 'banish', 'banishArm', 'always',
    'one', 'two', 'three', 'four', 'five', 'six', 'tabPrev', 'tabNext', 'tabL', 'tabR'];
  try {
    for (const code of ['KeyC', 'KeyH']) {
      input.justDown.add(code);
      assert.equal(input.pressed('potion'), true, code);
      assert.equal(input.pressed('bag'), false, code);
      assert.deepEqual(others.filter((a) => input.pressed(a)), [], code);
      input.endFrame();
    }
    input.justDown.add('KeyI');
    assert.equal(input.pressed('bag'), true);
    assert.equal(input.pressed('potion'), false);
    assert.deepEqual(others.filter((a) => input.pressed(a)), []);
    input.endFrame();
    const pad = input.pad, old = { buttons: pad.buttons, prev: pad.prev };
    pad.buttons = [];
    pad.buttons[11] = true;
    pad.prev = [];
    try {
      assert.equal(input.pressed('potion'), true);
      assert.equal(input.pressed('bag'), false);
      assert.deepEqual(others.filter((a) => input.pressed(a)), []);
    } finally {
      Object.assign(pad, old);
    }
  } finally {
    input.endFrame();
  }
});

// The belt's two prices at the stall (game/loot/prices.js, moved there from round 1's forge with
// their asserts, SPEC2 6.1): the visit's multiplier times the shop's scale and the ware's own
// figure, to a whole five, at the multipliers of a first stall, a middle one and a late one.
test('a potion and the pouch cost their formulas at m 1, 1.35 and 3.03, each a whole five', () => {
  const r5 = (x) => Math.round(x / 5) * 5;
  for (const m of [1, 1.35, 3.03]) {
    assert.equal(potionPrice(m), r5(m * LOOT.scale * LOOT.potion.price), `potion at m ${m}`);
    assert.equal(pouchPrice(m), r5(m * LOOT.scale * LOOT.pouch), `pouch at m ${m}`);
    assert.equal(potionPrice(m) % 5, 0);
    assert.equal(pouchPrice(m) % 5, 0);
  }
  for (const x of [0, 2.4, 2.5, 7.49, 153.3, 1075.65]) assert.equal(round5(x) % 5, 0, `round5(${x})`);
  // The worked figures, with LOOT as it ships.
  assert.equal(potionPrice(1.35), 40);
  assert.equal(pouchPrice(1.35), 160);
});

test('the Belt Pouch gives the belt its third place, once a run', () => gameCase((g, p, L) => {
  g.gold = 10000;
  const v = at(g, 1);
  assert.equal(v.pouch, true);
  assert.equal(v.pouchPrice, pouchPrice(v.m));
  const gold = g.gold;
  assert.deepEqual(L.buySundry('pouch'), { ok: true });
  assert.equal(g.gold, gold - v.pouchPrice);
  assert.equal(LOOT.potion.most, 3);
  assert.equal(L.potionCap, LOOT.potion.most);
  assert.deepEqual(L.buySundry('pouch'), { ok: false, why: 'Sold.' });
  assert.equal(g.gold, gold - v.pouchPrice);
  const row = L.rows('buy').find((r) => r.kind === 'pouch');
  assert.equal(row.sold, true);
  assert.equal(row.primary, null);
  assert.equal(L.cells().belt.length, LOOT.potion.most);
  const next = at(g, 2);
  assert.equal(next.pouch, false);
  assert.equal(L.rows('buy').some((r) => r.kind === 'pouch'), false);
}));

test('under the Oath of Famine or the Blood Pact there is no potion row, no pouch and no sample', () => {
  for (const [label, o, swear] of [['famine', { oaths: ['famine'] }, () => {}], ['pact', {}, (p) => boon(p, 'bloodpact')]]) {
    gameCase((g, p, L) => {
      swear(p);
      g.gold = 10000;
      const v = at(g, 1);
      assert.equal(v.potions, 0, label);
      assert.equal(v.pouch, false, label);
      const kinds = L.rows('buy').map((r) => r.kind);
      assert.equal(kinds.includes('potion'), false, label);
      assert.equal(kinds.includes('pouch'), false, label);
      assert.equal(L.potions, 0, `${label}: no sample`);
      assert.equal(L.sampled, false, label);
      const why = say(label);
      assert.deepEqual(L.buySundry('potion'), { ok: false, why }, label);
      assert.deepEqual(L.buySundry('pouch'), { ok: false, why }, label);
      assert.equal(g.gold, 10000, label);
    }, o);
  }
});
