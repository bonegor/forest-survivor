// The run's weapons as things to carry (the loot layer of 27 November 2026, game/loot/loot.js): a
// weapon bought or won at Nanni's stall goes into a free slot, is reforged onto the hero's own weapon
// of its kind, or swaps places with one in hand, which goes to the six-cell pack with everything it
// carried. A bound weapon never leaves the hand. Nothing here opens a screen: these are the rules the
// shop and the inventory only draw (SPEC section 10, loot-pack).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { heroStats } from '../public/js/game/weapons.js';
import { Hollow } from '../public/js/game/crowdfx.js';
import { STALL } from '../public/js/game/stall.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, openFor } from '../public/js/shared/profile.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { SHARED_WEAPONS } from '../public/js/data/heroes.js';
import { fusionOf } from '../public/js/data/fusions.js';
import { isCopper } from '../public/js/data/copper.js';
import { LOOT, AFFIXES, itemisable } from '../public/js/data/loot.js';
import { say } from '../public/js/data/nanni.js';
import { plainItem, modsOf, setCraft, listPrice, sellPrice } from '../public/js/game/loot/forge.js';

// A seeded Knight's night with no horde of its own, who cannot die (the pattern of
// test/stall.test.js). o: more of the Game's options (another hero, slots, oaths).
function gameCase(fn, o = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(31);
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player, g.loot);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}

// An item made by hand (forge.js makes one so): its kind, level, quality and affixes as
// [affix, tier] pairs; extra sets its name, power or worth.
const craft = (id, lvl, q, affixes, extra = {}) => ({ ...plainItem(id, lvl), q, affixes: affixes.map(([a, t]) => ({ a, t })), ...extra });
// The weapon in hand of a kind.
const inHand = (p, id) => p.weapons.find((w) => w.baseId === id);
// A ware put on the open stall's shelf, priced as the stall prices one; its index.
function shelve(g, item, sig = false) {
  const v = g.loot.openShop();
  v.wares.push({ item, price: listPrice(item, v.m, sig), sig, sold: false });
  return v.wares.length - 1;
}
// Where the stall stands at the night's first one (stall.js STALL.first): Nanni buys and sells.
const firstStall = (g) => {
  g.time = STALL.first;
  g.gold = 100000;
};

// The words a bound weapon's refusal reads (SPEC 4.2): at the stall (canSell), where the signature's
// and the copper's are Nanni's own, and in the inventory (a swap refused without a shop open).
const AT_STALL = {
  signature: say('bound'), copper: say('copper'), evolved: 'Evolved. It stays with you.', fused: 'Fused. Its halves are sealed.',
  gear: 'Your gear grants it.', ready: 'Ready to evolve. It stays in hand.', last: 'Your last weapon.',
};
const AT_HOME = { ...AT_STALL, signature: 'Your signature. It stays with you.', copper: 'Cursed copper. It stays with you.' };

// A weapon that stays: bound for that reason, not sold (its gold untouched), and not swapped out
// for a pack item (which stays in the pack). spare: a kind he may take in that case.
function staysInHand(g, w, reason, spare = 'glaive') {
  const p = g.player, L = g.loot;
  assert.equal(L.bound(w), reason, reason);
  const can = L.canSell({ w });
  assert.equal(can.ok, false, reason);
  assert.equal(can.why, AT_STALL[reason], reason);
  const gold = g.gold;
  assert.equal(L.sell({ w }).ok, false, reason);
  assert.equal(g.gold, gold, `${reason}: no gold for it`);
  const item = plainItem(spare, 2);
  L.pack.push(item);
  const res = L.act({ item }, 'swap', w);
  assert.equal(res.ok, false, `${reason}: not swapped out`);
  assert.equal(res.why, AT_HOME[reason], reason);
  assert.ok(L.pack.includes(item), `${reason}: the item stays in the pack`);
  assert.ok(p.weapons.includes(w) || p.gearWeapons.includes(w), `${reason}: still in hand`);
  L.pack.splice(L.pack.indexOf(item), 1);
}

// A long cooldown run out step by step: no blow fires before it has, so the cooldown only falls.
function waitsOut(w) {
  const start = w.cd, dt = 0.05;
  let t = 0;
  while (t + dt < w.s.cd - 0.05) {
    w.update(dt);
    t += dt;
    assert.ok(Math.abs(w.cd - (start - t * w.haste)) < 1e-6, `no blow at ${t.toFixed(2)} s`);
  }
  assert.ok(t > w.s.cd / 2, 'most of the cooldown watched');
}

test('an item in a free slot comes at its level with its craft; refused at the slots\' top and for a kind he may not have', () => {
  gameCase((g, p, L) => {
    const item = craft('axe', 4, 2, [['dmg', 2], ['crit', 1], ['area', 3]], { name: 'Dusk Pledge', worth: 120 });
    assert.deepEqual(L.canEquip(item), { how: 'slot' });
    assert.equal(L.equip(item), true);
    const w = inHand(p, 'axe');
    assert.equal(w.level, item.lvl);
    assert.deepEqual(w.mods, modsOf(item));
    assert.equal(w.loot.q, 2);
    assert.deepEqual(w.loot.affixes, item.affixes);
    assert.equal(w.loot.worth, 120);
    assert.equal(w.loot.name, 'Dusk Pledge');
  });
  // At g.maxWeapons a new kind can only come in by a swap; asked for a slot it is refused.
  gameCase((g, p, L) => {
    g.addWeapon('axe');
    g.addWeapon('blades');
    assert.equal(p.weapons.length, g.maxWeapons);
    const item = plainItem('glaive', 2);
    assert.equal(L.canEquip(item).how, 'swap');
    assert.equal(L.equip(item), false);
    assert.equal(p.weapons.length, g.maxWeapons);
    assert.equal(g.ownsWeapon('glaive'), false);
  });
  // The Oath of Few Hands: a slot fewer, and the slot rule holds at that top.
  gameCase((g, p, L) => {
    assert.equal(g.maxWeapons, metaBonuses(defaultProfile()).weaponSlots - 1);
    g.addWeapon('axe');
    assert.equal(p.weapons.length, g.maxWeapons);
    assert.equal(L.equip(plainItem('glaive', 2)), false);
    assert.equal(p.weapons.length, g.maxWeapons);
  }, { oaths: ['hands'] });
  // Banished, lost to copper, granted by his gear: never put in hand, as no level-up would give it.
  const closed = [
    ['Banished for the night.', (g) => g.banished.add('weapon:glaive')],
    ['Lost to copper.', (g) => g.copperLostWeapons.add('glaive')],
    ['Your gear already grants it.', (g, p) => p.gearRanks.weapons.add('glaive')],
  ];
  for (const [why, shut] of closed) {
    gameCase((g, p, L) => {
      shut(g, p);
      const item = plainItem('glaive', 2);
      assert.deepEqual(L.canEquip(item), { how: null, why });
      assert.equal(L.equip(item), false, why);
      assert.equal(p.weapons.some((w) => w.baseId === 'glaive'), false, why);
    });
  }
  // Locked by the profile (not yet opened in the Codex).
  const open = openFor(defaultProfile(), 'knight');
  const locked = SHARED_WEAPONS.find((id) => itemisable(id) && !open.weapons.includes(id));
  assert.ok(locked, 'a fresh profile has a shared weapon still locked');
  gameCase((g, p, L) => {
    const item = plainItem(locked, 1);
    assert.deepEqual(L.canEquip(item), { how: null, why: 'Not yours to wield.' });
    assert.equal(L.equip(item), false);
    assert.equal(p.weapons.length, 1);
  }, { open });
});

test('a reforge keeps the higher level, replaces the craft and its worth and uses the item up; a plain item only teaches levels', () => gameCase((g, p, L) => {
  const w = g.addWeapon('axe', 5);
  setCraft(w, craft('axe', 1, 1, [['dmg', 1]], { worth: 100 }));
  const item = craft('axe', 2, 2, [['crit', 2], ['cd', 1], ['area', 2]], { name: 'Ember Tithe', worth: 200 });
  L.pack.push(item);
  assert.deepEqual(L.canEquip(item), { how: 'reforge', target: w, replaces: true });
  assert.deepEqual(L.act({ item }, 'equip'), { ok: true, how: 'reforge' });
  assert.ok(p.weapons.includes(w), 'the same weapon, reforged');
  assert.equal(w.level, 5, 'its own level, the higher');
  assert.equal(w.loot.q, 2);
  assert.deepEqual(w.loot.affixes, item.affixes, 'the old craft is gone');
  assert.equal(w.loot.worth, 200, 'and its worth with it');
  assert.deepEqual(w.mods, modsOf(item));
  assert.equal(L.pack.includes(item), false, 'the item is used up');

  // A plain item of a higher level teaches the level and leaves the craft as it was.
  const kept = w.loot, mods = w.mods;
  const plain = plainItem('axe', 6);
  L.pack.push(plain);
  assert.deepEqual(L.act({ item: plain }, 'equip'), { ok: true, how: 'reforge' });
  assert.equal(w.level, 6);
  assert.equal(w.loot, kept);
  assert.equal(w.mods, mods);
  assert.equal(L.pack.includes(plain), false);

  // A plain item at or under the level in hand has nothing to give: refused, and kept.
  const idle = plainItem('axe', 4);
  L.pack.push(idle);
  const res = L.act({ item: idle }, 'equip');
  assert.equal(res.ok, false);
  assert.equal(res.why, `Your ${WEAPONS.axe.name} is level 6 already.`);
  assert.ok(L.pack.includes(idle));
  assert.equal(w.level, 6);

  // A craft of a higher level raises the level too.
  const high = craft('axe', 7, 1, [['area', 1]], { worth: 300 });
  L.pack.push(high);
  assert.equal(L.act({ item: high }, 'equip').ok, true);
  assert.equal(w.level, 7);
  assert.equal(w.loot.worth, 300);
}));

test('a plain ware bought into a slot remembers its price and sells for a quarter of it from the hand as from the pack; a learned weapon is scrap', () => gameCase((g, p, L) => {
  firstStall(g);
  const i = shelve(g, plainItem('axe', 3)), price = L.visit.wares[i].price;
  const quarter = Math.floor(price / 4);
  assert.ok(quarter > LOOT.scrap * 3, 'the price, not the scrap, sets this sale');
  assert.deepEqual(L.buy(i), { ok: true, how: 'slot' });
  const w = inHand(p, 'axe');
  assert.equal(w.paid, price);
  assert.equal(w.loot, undefined);
  assert.equal(w.mods, undefined);
  assert.equal(L.canSell({ w }).gold, quarter, 'from the hand');

  const j = shelve(g, plainItem('blades', 3));
  assert.equal(L.visit.wares[j].price, price, 'the same body costs the same');
  assert.deepEqual(L.buy(j, 'pack'), { ok: true, how: 'pack' });
  const item = L.pack.find((it) => it.id === 'blades');
  assert.equal(item.worth, price);
  assert.equal(L.canSell({ item }).gold, quarter, 'from the pack');
  assert.equal(L.act({ item }, 'equip').ok, true);
  const b = inHand(p, 'blades');
  assert.equal(b.paid, price, 'the price rides into the hand');
  assert.equal(L.canSell({ w: b }).gold, quarter);

  const gold = g.gold;
  assert.equal(L.sell({ w }).gold, quarter);
  assert.equal(g.gold, gold + quarter);
  const made = g.addWeapon('glaive', 2);
  assert.equal(made.paid, undefined, 'a weapon a level-up gives was never bought');
  assert.equal(L.canSell({ w: made }).gold, LOOT.scrap * 2, 'five gold a level');
}));

test('a swap puts the weapon in the pack with all it carried, and back again it is as it was', () => gameCase((g, p, L) => {
  const axe = g.addWeapon('axe', 5);
  g.addWeapon('blades', 2);
  setCraft(axe, craft('axe', 1, 1, [['dmg', 2], ['area', 1]], { worth: 140 }));
  axe.over = 2;
  p.overcharges = 2;
  axe.dmgDealt = 1234;
  axe.kills = 56;
  axe.since = 42;
  axe.recompute();
  const was = { loot: { ...axe.loot }, mods: { ...axe.mods }, s: { ...axe.s } };
  const glaive = plainItem('glaive', 3);
  L.pack.push(glaive);
  assert.deepEqual(L.act({ item: glaive }, 'swap', axe), { ok: true, how: 'swap' });
  assert.equal(p.weapons.includes(axe), false);
  assert.equal(p.weapons.length, g.maxWeapons, 'a swap keeps the count');
  const out = L.pack.find((it) => it.id === 'axe');
  assert.ok(out, 'the axe is in the pack');
  assert.equal(L.pack.includes(glaive), false);
  assert.deepEqual(
    { lvl: out.lvl, over: out.over, q: out.q, affixes: out.affixes, power: out.power, name: out.name, worth: out.worth, dealt: out.dealt, kills: out.kills, since: out.since },
    { lvl: 5, over: 2, q: 1, affixes: was.loot.affixes, power: null, name: null, worth: 140, dealt: 1234, kills: 56, since: 42 },
  );
  const gw = inHand(p, 'glaive');
  assert.equal(gw.level, 3);

  assert.deepEqual(L.act({ item: out }, 'swap', gw), { ok: true, how: 'swap' });
  const back = inHand(p, 'axe');
  assert.equal(back.level, 5);
  assert.equal(back.over, 2);
  assert.deepEqual(back.loot, was.loot);
  assert.deepEqual(back.mods, was.mods);
  assert.deepEqual(back.s, was.s, 'the same figures as before');
  assert.equal(back.dmgDealt, 1234);
  assert.equal(back.kills, 56);
  assert.equal(back.since, 42);
  assert.equal(p.overcharges, 2, 'a swap takes no Overcharge off');
  const glaiveBack = L.pack.find((it) => it.id === 'glaive');
  assert.equal(glaiveBack.lvl, 3);
}));

test('a weapon out of the pack waits one full cooldown (the Banshee Bell); a Consecration gets a number; a ware off the shelf starts as a new weapon', () => {
  // EQUIP from the pack, into a free slot.
  gameCase((g, p, L) => {
    const bell = plainItem('bell', 1);
    L.pack.push(bell);
    assert.deepEqual(L.act({ item: bell }, 'equip'), { ok: true, how: 'slot' });
    const w = inHand(p, 'bell');
    assert.ok(w.cd >= w.s.cd, `cd ${w.cd} against ${w.s.cd}`);
    waitsOut(w);
  });
  // A swap.
  gameCase((g, p, L) => {
    const axe = g.addWeapon('axe', 2);
    g.addWeapon('blades', 2);
    L.pack.push(plainItem('bell', 1));
    assert.deepEqual(L.act({ item: L.pack[0] }, 'swap', axe), { ok: true, how: 'swap' });
    const w = inHand(p, 'bell');
    assert.ok(w.cd >= w.s.cd, `cd ${w.cd} against ${w.s.cd}`);
    waitsOut(w);
  });
  // Consecration only ticks: its cooldown stays a number.
  gameCase((g, p, L) => {
    L.pack.push(plainItem('aura', 2));
    assert.equal(L.act({ item: L.pack[0] }, 'equip').ok, true);
    const w = inHand(p, 'aura');
    assert.ok(Number.isFinite(w.cd), `cd ${w.cd}`);
  });
  // Straight off the shelf: the 0.35 s every new weapon has.
  gameCase((g, p, L) => {
    firstStall(g);
    const i = shelve(g, plainItem('bell', 1));
    assert.deepEqual(L.buy(i), { ok: true, how: 'slot' });
    assert.equal(inHand(p, 'bell').cd, 0.35);
  });
});

test('bound weapons are neither sold nor swapped out: the signature, an evolution, a fusion, copper, gear, a ready one, the last', () => {
  gameCase((g, p) => staysInHand(g, p.weapons[0], 'signature'));
  // The signature comes first: evolved, it is still the signature.
  gameCase((g, p) => {
    const sword = p.weapons[0];
    sword.level = 8;
    assert.equal(sword.evolve(), true);
    staysInHand(g, sword, 'signature');
  });
  // Both of the Necromancer's.
  gameCase((g, p) => {
    assert.deepEqual(p.weapons.map((w) => w.baseId), ['raise', 'miasma']);
    for (const w of [...p.weapons]) staysInHand(g, w, 'signature');
  }, { hero: 'necromancer' });
  gameCase((g) => {
    const w = g.addWeapon('axe', 8);
    assert.equal(w.evolve(), true);
    staysInHand(g, w, 'evolved');
  });
  gameCase((g) => {
    const a = g.addWeapon('blades', 8), b = g.addWeapon('aura', 8);
    a.evolve();
    b.evolve();
    const id = fusionOf(a.id, b.id);
    assert.ok(id, 'Aegis and Sanctuary fuse');
    staysInHand(g, g.fuse(a, b, id), 'fused');
  });
  gameCase((g, p) => {
    p.weapons[0].level = 3;
    g.addWeapon('axe', 1);
    g.inCrypt = { key: '2,0', depth: 1 };
    try {
      assert.equal(g.infestCopper(), true);
    } finally {
      g.inCrypt = null;
    }
    const copper = p.weapons.find(isCopper);
    assert.ok(copper);
    staysInHand(g, copper, 'copper');
  });
  // Gear's own extra, and his own weapon of a kind his gear grants.
  gameCase((g, p) => {
    p.gearRanks.weapons.add('thorns');
    g.syncGearWeapons();
    const extra = p.gearWeapons.find((w) => w.id === 'thorns');
    assert.ok(extra && extra.fromGear, 'gear grants an extra');
    staysInHand(g, extra, 'gear');
  });
  gameCase((g, p) => {
    const w = g.addWeapon('axe', 2);
    p.gearRanks.weapons.add('axe');
    staysInHand(g, w, 'gear');
  });
  // At its learned top with its relic held: the next chest evolves it.
  gameCase((g) => {
    const w = g.addWeapon('axe', 8);
    g.addPassive(WEAPONS.axe.evo.with);
    assert.ok(g.evolvable().includes(w));
    staysInHand(g, w, 'ready');
  });
  gameCase((g, p) => {
    const w = g.addWeapon('axe', 2);
    assert.equal(g.removeWeapon('sword'), true);
    assert.deepEqual(p.weapons, [w]);
    staysInHand(g, w, 'last');
  });
});

test('twenty swaps give back every hit channel they take', () => gameCase((g, p, L) => {
  g.addWeapon('axe', 2);
  g.addWeapon('blades', 2);
  L.pack.push(plainItem('glaive', 2));
  const free = g.freeSrc.length;
  let out = inHand(p, 'axe');
  for (let i = 0; i < 20; i++) {
    const item = L.pack[0], res = L.act({ item }, 'swap', out);
    assert.deepEqual(res, { ok: true, how: 'swap' }, `swap ${i}`);
    out = inHand(p, item.id);
    assert.equal(new Set(p.weapons.map((w) => w.src)).size, p.weapons.length, 'every weapon on its own channel');
  }
  assert.equal(g.freeSrc.length, free);
}));

test('a weapon sold or swapped out leaves nothing of its own behind, for every shared kind; a Grave Hollow pit is gone and never caves in', () => {
  gameCase((g, p, L) => {
    const e = g.spawnEnemy('skeleton', p.x + 60, p.y, { instant: true, hpMul: 1000, always: true });
    const sword = p.weapons[0], kinds = SHARED_WEAPONS.filter(itemisable);
    assert.ok(kinds.length >= 20, 'every shared kind is walked');
    for (const id of kinds) {
      const w = g.addWeapon(id, 2), theirs = { w: sword };
      g.effects.push({ w }, { shroomOf: w }, theirs);
      e.hitT[w.src] = 1.5;
      assert.equal(L.sell({ w }).ok, true, id);
      assert.equal(g.effects.some((fx) => fx.w === w || fx.shroomOf === w), false, id);
      assert.ok(g.effects.includes(theirs), `${id}: another weapon's are kept`);
      assert.equal(e.hitT[w.src], 0, id);
    }
  }, { maxWeapons: 6 });
  // A swap out does the same (Puffcap's mushrooms are kept by shroomOf).
  gameCase((g, p, L) => {
    const e = g.spawnEnemy('skeleton', p.x + 60, p.y, { instant: true, hpMul: 1000, always: true });
    const spores = g.addWeapon('spores', 2);
    g.addWeapon('axe', 2);
    g.effects.push({ w: spores }, { shroomOf: spores });
    e.hitT[spores.src] = 1;
    L.pack.push(plainItem('glaive', 2));
    assert.deepEqual(L.act({ item: L.pack[0] }, 'swap', spores), { ok: true, how: 'swap' });
    assert.equal(g.effects.some((fx) => fx.w === spores || fx.shroomOf === spores), false);
    assert.equal(e.hitT[spores.src], 0);
  });
  // The Grave Hollow's pit has no `persistent` and no `dur`: removeWeapon alone would leave it.
  for (const how of ['sell', 'swap']) {
    gameCase((g, p, L) => {
      const w = g.addWeapon('hollow', 3);
      if (how === 'swap') g.addWeapon('axe', 2);
      const e = g.spawnEnemy('skeleton', p.x + 80, p.y, { instant: true, hpMul: 1000, always: true });
      e.spd = 0;
      const pit = new Hollow(g, w, e.x, e.y), hp = e.hp;
      g.effects.push(pit);
      if (how === 'sell') assert.equal(L.sell({ w }).ok, true);
      else {
        L.pack.push(plainItem('glaive', 2));
        assert.equal(L.act({ item: L.pack[0] }, 'swap', w).ok, true);
      }
      assert.equal(g.effects.includes(pit), false, `${how}: the pit is gone`);
      for (let i = 0; i < 120; i++) g.updateEffects(1 / 60);
      assert.equal(e.hp, hp, `${how}: nothing caves in two seconds on`);
    }, { maxWeapons: how === 'swap' ? 3 : 6 });
  }
});

test('evolve() keeps the craft and it still shapes the evolution; a fusion keeps both parts\' crafts and is never reforged', () => {
  gameCase((g, p, L) => {
    const item = craft('axe', 8, 1, [['area', 3]]);
    assert.equal(L.equip(item), true);
    const w = inHand(p, 'axe'), mods = w.mods, loot = w.loot;
    const k = 1 + AFFIXES.area.v[2];
    assert.equal(w.s.area, heroStats(w.def, w.effectiveRank(), p).area * k);
    assert.equal(w.evolve(), true);
    assert.equal(w.id, WEAPONS.axe.evo.into);
    assert.equal(w.mods, mods);
    assert.equal(w.loot, loot);
    assert.equal(w.s.area, heroStats(w.def, w.effectiveRank(), p).area * k, 'the evolution is wider by the same share');
  });
  gameCase((g, p, L) => {
    const a = g.addWeapon('blades', 8), b = g.addWeapon('aura', 8);
    setCraft(a, craft('blades', 1, 1, [['area', 2]], { worth: 60 }));
    setCraft(b, craft('aura', 1, 1, [['dmg', 1]], { worth: 50 }));
    const ma = a.mods, mb = b.mods, la = a.loot;
    a.evolve();
    b.evolve();
    const f = g.fuse(a, b, fusionOf(a.id, b.id));
    assert.equal(a.mods, ma);
    assert.equal(b.mods, mb);
    assert.equal(a.loot, la);
    assert.equal(a.s.area, heroStats(a.def, a.effectiveRank(), p).area * (1 + AFFIXES.area.v[1]), 'a part still applies its craft');
    assert.equal(L.bound(f), 'fused', 'a fusion is told as one, though it counts as evolved too');
    const cell = L.cells().hand.find((c) => c.ref && c.ref.w === f);
    assert.equal(cell.bound, 'fused');
    assert.equal(cell.pane.why, 'Fused. Its halves are sealed.');
    for (const id of ['blades', 'aura']) {
      const item = craft(id, 2, 1, [['dmg', 2]], { worth: 90 });
      assert.deepEqual(L.canEquip(item), { how: null, why: 'Fused: its halves are sealed.' }, id);
      assert.equal(L.equip(item), false, id);
    }
    assert.equal(a.loot, la, 'the part\'s craft untouched');
  });
});

test('copper takes a crafted weapon and none of its craft; a pack item of that kind is never equipped, only sold', () => gameCase((g, p, L) => {
  p.weapons[0].level = 3;
  const axe = g.addWeapon('axe', 1);
  setCraft(axe, craft('axe', 1, 1, [['dmg', 3]], { worth: 90 }));
  const item = craft('axe', 2, 1, [['area', 1]], { worth: 80 });
  L.pack.push(item);
  g.inCrypt = { key: '2,0', depth: 1 };
  try {
    assert.equal(g.infestCopper(), true);
  } finally {
    g.inCrypt = null;
  }
  assert.equal(p.weapons.includes(axe), false, 'the lowest weapon was taken');
  const copper = p.weapons[1];
  assert.ok(isCopper(copper));
  assert.equal(copper.loot, undefined);
  assert.equal(copper.mods, undefined);
  assert.deepEqual(L.canEquip(item), { how: null, why: 'Lost to copper.' });
  assert.equal(L.act({ item }, 'equip').ok, false);
  assert.ok(L.pack.includes(item));
  const gold = g.gold;
  assert.deepEqual(L.sell({ item }), { ok: true, gold: sellPrice(item) });
  assert.equal(g.gold, gold + sellPrice(item));
  assert.equal(L.pack.includes(item), false);
}));

test('a sale or a drop takes the Overcharges it carried off the count', () => gameCase((g, p, L) => {
  p.overcharges = 6;
  const a = { ...plainItem('glaive', 3), over: 2 }, b = { ...plainItem('thorns', 2), over: 1, worth: 100 };
  L.pack.push(a, b);
  const gold = g.gold;
  assert.equal(L.drop(a), true);
  assert.equal(g.gold, gold, 'a drop pays nothing');
  assert.equal(L.pack.includes(a), false);
  assert.equal(p.overcharges, 4);
  assert.equal(L.sell({ item: b }).ok, true);
  assert.equal(p.overcharges, 3);
  const w = g.addWeapon('axe', 4);
  w.over = 2;
  w.recompute();
  assert.equal(L.sell({ w }).ok, true);
  assert.equal(p.overcharges, 1);
}));

test('in a crypt nothing is equipped, sold or dropped ("Not down here.") and the signature is still his main weapon', () => gameCase((g, p, L) => {
  assert.equal(LOOT.cryptBag, false);
  const item = plainItem('glaive', 2), axe = g.addWeapon('axe', 2);
  L.pack.push(item);
  const gold = g.gold;
  g.inCrypt = { key: '2,0', depth: 1 };
  try {
    const why = 'Not down here.';
    assert.deepEqual(L.canEquip(item), { how: null, why });
    assert.deepEqual(L.canSell({ item }), { ok: false, gold: 0, why });
    assert.deepEqual(L.canSell({ w: axe }), { ok: false, gold: 0, why });
    assert.equal(L.equip(item), false);
    assert.equal(L.act({ item }, 'equip').why, why);
    assert.equal(L.drop(item), false);
    assert.equal(L.act({ item }, 'drop').why, why);
    assert.equal(L.sell({ item }).ok, false);
    assert.ok(L.pack.includes(item));
    assert.ok(p.weapons.includes(axe));
    assert.equal(g.gold, gold);
    assert.equal(g.mainWeapon(), p.weapons[0]);
    assert.equal(g.mainWeapon().baseId, 'sword');
  } finally {
    g.inCrypt = null;
  }
}));
