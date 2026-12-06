// The run's kit (game/loot/kit.js, SPEC2 3.2 to 3.5 and 2.1 to 2.5): the run's copy of the shared
// stash and of the bank, and every move made with them. Gear worn mid-run works at once, its stats
// and its granted weapons, and a swap never heals nor gives the Undying power a second rise; the
// stash holds twelve; a find worn over a worn piece needs room for it, below ground too; the purse
// pays the bank first; the report says nothing until the kit was used; and no act rolls a die.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Kit } from '../public/js/game/loot/kit.js';
import { STALL } from '../public/js/game/stall.js';
import { LOOT } from '../public/js/data/loot.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, MAX_STASH } from '../public/js/shared/profile.js';
import { POOLS, statRange, gearBonuses, sanitizeItem } from '../public/js/shared/items.js';
import { packSpoils, unpackSpoils } from '../public/js/shared/spoils.js';

// A piece by hand, as test/expansion-gear.test.js makes one: its slot's first stats at their least.
function item(slot, rarity, { grant = null, power = 'echo', seed = 1 } = {}) {
  const count = [1, 2, 3, 3, 4][rarity];
  const stats = Object.fromEntries(POOLS[slot].slice(0, count).map((id) => [id, statRange(id, rarity)[0]]));
  return { slot, rarity, stats, power: rarity === 4 ? power : null, seed, ...(grant && { grant }) };
}
const HELM = item('helm', 2); // health, armor and experience
const GLOVES = item('gloves', 0); // damage
const RING = item('ring', 2, { grant: 'weapon:raise' }); // a rank of the Raise Dead, granted
const UNDYING = item('amulet', 4, { power: 'undying' }); // rise once more when you fall
// Twelve pieces of no consequence, to fill the stash.
const FILL = Array.from({ length: MAX_STASH }, (_, i) => item('boots', 0, { seed: 100 + i }));

function withDice(fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(41);
  input.bot = { x: 0, y: 0 };
  try {
    return fn();
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// A Knight's night with no horde, his gear sealed as a browser run's is. o: more Game options
// (the bank, the stash, his worn gear).
const kitCase = (fn, o = {}) => withDice(() => {
  const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, headless: true, sealedGear: true, ...o });
  g.spawner.update = () => {};
  return fn(g, g.kit, g.player);
});
// Kit's refusals, as the screens show them.
const FULL = { ok: false, why: 'Your inventory is full.' };

test('the kit copies the stash and the bank as the run begins, reads no player and rolls nothing', () => {
  const random = Math.random;
  Math.random = () => {
    throw new Error('the kit rolled a die');
  };
  try {
    const g = { gold: 0 };
    const kit = new Kit(g, { stash: [HELM, { slot: 'nowhere' }, GLOVES, ...FILL], bank: 300.7 });
    assert.equal(kit.stash0.length, MAX_STASH, 'twelve at most, the junk left out');
    assert.deepEqual(kit.stash0.slice(0, 2), [sanitizeItem(HELM), sanitizeItem(GLOVES)]);
    assert.notEqual(kit.stash0[0], HELM, 'a copy, not the save\'s own piece');
    assert.deepEqual(kit.stash.map((it, i) => it === kit.stash0[i]), Array(MAX_STASH).fill(true), 'the live stash starts as the same pieces');
    assert.notEqual(kit.stash, kit.stash0);
    assert.deepEqual([kit.bank0, kit.bank, kit.drawn, kit.sold, kit.room], [300, 300, 0, 0, 0]);
    assert.deepEqual([kit.deals, kit.touched, kit.rise], [[], false, null]);
    for (const bank of [-5, NaN, undefined, 'x']) assert.equal(new Kit(g, { bank }).bank, 0, `bank ${String(bank)}`);
    assert.deepEqual(new Kit(g).stash, []);
    assert.equal(new Kit(g, { stash: 'not a list' }).stash.length, 0);
  } finally {
    Math.random = random;
  }
});

test('a stash piece worn takes effect at once: health, armor, damage; and its stats leave as it comes off', () => kitCase((g, kit, p) => {
  const before = { might: p.might, maxHp: p.maxHp, armor: p.armor, hp: p.hp };
  assert.deepEqual(kit.wear({ stash: 0 }), { ok: true });
  assert.equal(g.gear.helm, kit.stash0[0], 'the very piece');
  assert.equal(kit.stash.length, 1, 'out of the stash');
  assert.ok(p.maxHp > before.maxHp && p.armor > before.armor, 'health and armor at once');
  assert.equal(p.hp, before.hp, 'more health to have, none healed');
  assert.deepEqual(kit.wear({ stash: 0 }), { ok: true });
  assert.ok(p.might > before.might, 'damage at once');
  assert.deepEqual(p.gearB, gearBonuses(g.gear, p.id));
  assert.equal(kit.stash.length, 0);
  assert.deepEqual(kit.unwear('helm'), { ok: true });
  assert.deepEqual(kit.unwear('gloves'), { ok: true });
  assert.deepEqual([p.might, p.maxHp, p.armor], [before.might, before.maxHp, before.armor], 'all of it gone again');
  assert.equal(kit.stash.length, 2, 'both back in the stash');
  assert.deepEqual(kit.unwear('helm'), { ok: false, why: 'Nothing there.' });
  assert.equal(kit.touched, true);
}, { stash: [HELM, GLOVES], bank: 300 }));

test('swapping a health piece on and off never heals, at full health or wounded', () => kitCase((g, kit, p) => {
  for (const hp of [p.maxHp, Math.round(p.maxHp / 3)]) {
    p.hp = hp;
    kit.wear({ stash: 0 });
    assert.equal(p.hp, hp, `${hp}: put on, no heal`);
    kit.unwear('helm');
    assert.equal(p.hp, Math.min(hp, p.maxHp), `${hp}: taken off, no heal`);
    assert.ok(p.hp <= p.maxHp);
  }
}, { stash: [HELM] }));

test('a legendary grant puts its weapon in at once and once, and taking it off takes the weapon, its effects and its minions', () => kitCase((g, kit, p) => {
  assert.equal(p.gearWeapons.length, 0);
  assert.deepEqual(kit.wear({ stash: 0 }), { ok: true });
  assert.deepEqual(p.gearWeapons.map((w) => w.id), ['raise'], 'the granted weapon, at once');
  const bonus = p.gearWeapons[0];
  kit.changed();
  assert.deepEqual(p.gearWeapons, [bonus], 'once, however often the gear is looked at again');
  assert.deepEqual(p.weapons.map((w) => w.id), ['sword'], 'his own slots untouched');
  bonus.cd = 0;
  bonus.update(0);
  assert.ok(g.minions.some((m) => m.w === bonus), 'it fights');
  assert.deepEqual(kit.unwear('ring'), { ok: true });
  assert.equal(p.gearWeapons.length, 0, 'gone with the ring');
  assert.ok(!g.minions.some((m) => m.w === bonus), 'its minions with it');
  assert.ok(!g.effects.some((fx) => fx.w === bonus), 'and its effects');
  assert.deepEqual(kit.wear({ stash: 0 }), { ok: true });
  assert.deepEqual(p.gearWeapons.map((w) => w.id), ['raise'], 'and back when worn again');
}, { stash: [RING] }));

test('the Undying power rises once a run: worn, risen, taken off and worn again gives no second rise', () => kitCase((g, kit, p) => {
  assert.equal(p.revivals, 0, 'no revive of his own');
  kit.wear({ stash: 0 });
  assert.equal(p.revivals, 1, 'worn: a rise');
  kit.unwear('amulet');
  assert.equal(p.revivals, 0, 'taken off unspent: gone');
  kit.wear({ stash: 0 });
  assert.equal(p.revivals, 1, 'worn again unspent: back');
  p.revivals--; // he fell and rose (Player.hurt)
  kit.unwear('amulet');
  assert.equal(p.revivals, 0);
  kit.wear({ stash: 0 });
  assert.equal(p.revivals, 0, 'spent: worn again it gives none');
  assert.deepEqual(kit.rise, { held: 0, used: true });
}, { stash: [UNDYING] }));

test('an Undying worn from the start counts its rise as the player had it, and once', () => kitCase((g, kit, p) => {
  assert.equal(p.revivals, 1, 'the player counted it');
  const amulet = g.gear.amulet;
  kit.unwear('amulet');
  assert.equal(p.revivals, 0);
  kit.wear({ stash: kit.stash.indexOf(amulet) });
  assert.equal(p.revivals, 1);
  assert.deepEqual(kit.wear({ stash: 0 }), { ok: true }, 'the gloves on as well');
  assert.equal(g.gear.amulet, amulet);
  assert.equal(p.revivals, 1, 'the amulet stays, its rise not counted again');
}, { gear: { amulet: UNDYING }, stash: [GLOVES] }));

test('the stash holds twelve: a piece put away, a find stashed or a purchase there is refused when full; a swap is not', () => kitCase((g, kit) => {
  assert.equal(kit.stash.length, MAX_STASH);
  assert.equal(kit.room, 0);
  const helm = g.gear.helm;
  assert.deepEqual(kit.unwear('helm'), FULL);
  assert.equal(g.gear.helm, helm, 'still worn');
  g.queueItem(item('gloves', 2, { seed: 7 }));
  assert.deepEqual(kit.stashFind(0), FULL);
  assert.deepEqual(kit.canPlace(GLOVES, 'stash'), FULL);
  assert.deepEqual(kit.deal([1, 0], GLOVES, 'stash'), FULL);
  assert.deepEqual(kit.deal([1, 0, 0], GLOVES, 'stash'), FULL);
  assert.deepEqual(kit.deals, [], 'no deal kept');
  assert.equal(kit.touched, false, 'nothing done, nothing touched');
  // A stash piece worn over the boots he wears is a swap: the worn boots take its place.
  const boots = kit.stash[0], worn = g.gear.boots;
  assert.deepEqual(kit.wear({ stash: 0 }), { ok: true });
  assert.equal(g.gear.boots, boots);
  assert.equal(kit.stash.length, MAX_STASH, 'still twelve');
  assert.ok(kit.stash.includes(worn), 'the boots he wore in its place');
  assert.equal(g.gear.helm, helm, 'the helm untouched');
}, { stash: FILL, gear: { helm: HELM, boots: item('boots', 0, { seed: 99 }) } }));

test('a find worn over a worn piece needs a free stash cell; into an empty slot it needs none; nothing is sold', () => kitCase((g, kit) => {
  const helm = g.gear.helm, found = item('helm', 0, { seed: 9 }), gloves = item('gloves', 2, { seed: 10 });
  g.queueItem(found);
  g.queueItem(gloves);
  assert.deepEqual(kit.finds().map((f) => f.i), [0, 1]);
  assert.deepEqual(kit.wear({ find: 0 }), FULL, 'the helm worn would have nowhere to go');
  assert.equal(g.gear.helm, helm);
  assert.deepEqual(kit.wear({ find: 1 }), { ok: true }, 'the gloves into an empty slot');
  assert.equal(g.gear.gloves, gloves);
  const sold = kit.take({ stash: 0 });
  assert.ok(sold, 'a cell freed');
  assert.deepEqual(kit.wear({ find: 0 }), { ok: true });
  assert.equal(g.gear.helm, found);
  assert.ok(kit.stash.includes(helm), 'the helm it replaced in the stash, not sold');
  assert.deepEqual(kit.finds(), [], 'both decided');
  assert.deepEqual(kit.wear({ find: 0 }), { ok: false, why: 'Nothing there.' }, 'a find decided is no longer there');
  assert.deepEqual(kit.fates(), ['worn', 'worn']);
}, { stash: FILL, gear: { helm: HELM } }));

test('below ground a find can be worn and stashed (LOOT.cryptGear); with the lever off every move waits for the surface', () => kitCase((g, kit, p) => {
  assert.equal(LOOT.cryptGear, true);
  g.travel = (go) => go();
  g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y });
  assert.ok(g.inCrypt, 'down a crypt');
  g.queueItem(item('gloves', 2, { seed: 11 }));
  g.queueItem(item('boots', 0, { seed: 12 }));
  LOOT.cryptGear = false;
  try {
    const down = { ok: false, why: 'Not down here.' };
    assert.deepEqual(kit.wear({ find: 0 }), down);
    assert.deepEqual(kit.stashFind(1), down);
    assert.deepEqual(kit.wear({ stash: 0 }), down);
    assert.deepEqual(kit.unwear('helm'), down);
  } finally {
    LOOT.cryptGear = true;
  }
  assert.deepEqual(kit.wear({ find: 0 }), { ok: true }, 'worn below ground');
  assert.deepEqual(kit.stashFind(1), { ok: true }, 'and stashed');
  assert.deepEqual(kit.fates(), ['worn', 'stashed']);
}, { stash: [GLOVES], gear: { helm: HELM } }));

test("the purse pays the bank first, tonight's gold with LOOT.purse 'hand'; a sale goes to the bank; gold found never moves", () => {
  kitCase((g, kit) => {
    g.gold = 100;
    const found = g.stats.gold;
    assert.equal(kit.purse(), 400);
    assert.equal(g.purse(), 400);
    assert.equal(kit.pay(50), true);
    assert.deepEqual([g.gold, kit.bank, kit.drawn], [100, 250, 50], 'all from the bank');
    assert.equal(kit.pay(260), true);
    assert.deepEqual([g.gold, kit.bank, kit.drawn], [90, 0, 300], 'the bank emptied, the rest from tonight');
    assert.equal(kit.pay(91), false, 'one more than the purse');
    assert.equal(kit.pay(-1), false);
    assert.deepEqual([g.gold, kit.bank, kit.drawn], [90, 0, 300], 'nothing moved');
    kit.credit(120);
    assert.deepEqual([g.gold, kit.bank, kit.sold, g.stats.sold, g.loot.stats.sold], [90, 120, 120, 120, 120], 'a sale into the bank');
    assert.equal(kit.bank, kit.bank0 - kit.drawn + kit.sold);
    assert.equal(g.stats.gold, found, 'gold found untouched');
    assert.equal(kit.touched, false, 'paying and crediting touch nothing');
  }, { bank: 300 });
  kitCase((g, kit) => {
    const was = LOOT.purse;
    LOOT.purse = 'hand';
    try {
      g.gold = 100;
      assert.equal(kit.pay(50), true);
      assert.deepEqual([g.gold, kit.bank, kit.drawn], [50, 300, 0], "all from tonight's gold");
      assert.equal(kit.pay(80), true);
      assert.deepEqual([g.gold, kit.bank, kit.drawn], [0, 270, 30], 'tonight emptied, the rest from the bank');
    } finally {
      LOOT.purse = was;
    }
  }, { bank: 300 });
});

test('the report is null until the kit is used; a service from tonight\'s gold leaves it null; a gamble from tonight\'s gold makes one', () => {
  kitCase((g, kit) => {
    assert.equal(kit.report(), null, 'nothing done');
    assert.equal(g.runReport().trade, undefined, 'and the run reports none');
    g.gold = 2000;
    const card = g.stallCards().find((c) => c.id === 'reroll');
    assert.ok(g.takeCard(card), 'Fortune Cards paid');
    assert.equal(g.gold, 2000 - card.price);
    assert.equal(kit.report(), null, 'a service from tonight with no bank: no trade');
    assert.ok(!('trade' in g.runReport()));
    // A gamble paid wholly from tonight's gold is a deal all the same.
    g.time = STALL.night[0];
    const v = g.loot.openShop(), won = g.loot.act({ kind: 0 }, 'gamble');
    assert.equal(won.ok, true);
    assert.equal(kit.drawn, 0, 'none of it from the bank');
    const r = kit.report();
    assert.ok(r, 'the deal is reported');
    assert.deepEqual(r.deals, [[1, 0, v.kinds[0].k]]);
    assert.equal(r.drawn, 0);
    assert.equal(r.v, 2);
    assert.equal(r.stash0, packSpoils([]));
    assert.deepEqual(unpackSpoils(r.stash).map((e) => e.item), [sanitizeItem(won.item)], 'the piece in the stash');
    assert.deepEqual(g.runReport().trade, r);
    r.deals[0][0] = 99;
    assert.deepEqual(kit.deals, [[1, 0, v.kinds[0].k]], 'the report holds copies');
  });
  // With a bank, a service paid from it is reported (its gold drawn), though no gear moved.
  kitCase((g, kit) => {
    const card = g.stallCards().find((c) => c.id === 'reroll');
    assert.ok(g.takeCard(card));
    assert.equal(kit.drawn, card.price);
    assert.equal(kit.touched, false);
    assert.deepEqual(kit.report().deals, []);
    assert.equal(kit.report().drawn, card.price);
  }, { bank: 300 });
  // A move of gear alone makes one too.
  kitCase((g, kit) => {
    kit.wear({ stash: 0 });
    const r = kit.report();
    assert.ok(r);
    assert.deepEqual([r.deals, r.drawn], [[], 0]);
    assert.equal(unpackSpoils(r.stash0).length, 1);
    assert.equal(unpackSpoils(r.stash).length, 0);
  }, { stash: [HELM] });
});

test('fates() tells each find by identity: worn, stashed, sold, or undecided', () => kitCase((g, kit) => {
  const finds = [item('gloves', 2, { seed: 21 }), item('boots', 0, { seed: 22 }), item('ring', 2, { seed: 23 }), item('helm', 0, { seed: 24 })];
  for (const it of finds) g.queueItem(it);
  // A twin of the second find in the stash: equal by value, another piece.
  kit.stash.push({ ...finds[1] });
  assert.deepEqual(kit.fates(), [undefined, undefined, undefined, undefined]);
  kit.wear({ find: 0 });
  kit.stashFind(1);
  assert.equal(kit.take({ find: 2 }), finds[2], 'sold');
  assert.deepEqual(kit.fates(), ['worn', 'stashed', 'sold', undefined]);
  // The stashed find sold from the stash: its twin stays, and the find is sold all the same.
  assert.equal(kit.take({ stash: kit.stash.indexOf(finds[1]) }), finds[1]);
  assert.deepEqual(kit.fates(), ['worn', 'sold', 'sold', undefined]);
  // The worn find taken off is in the stash now.
  kit.unwear('gloves');
  assert.deepEqual(kit.fates(), ['stashed', 'sold', 'sold', undefined]);
}));

test('take: a stash piece, a worn one (its stats off at once) or an undecided find, else null', () => kitCase((g, kit, p) => {
  const might = p.might;
  assert.equal(kit.take({ stash: 5 }), null);
  assert.equal(kit.take({ worn: 'ring' }), null);
  assert.equal(kit.take({ find: 0 }), null);
  assert.equal(kit.take({}), null);
  assert.equal(kit.touched, false, 'nothing taken, nothing touched');
  const gloves = g.gear.gloves;
  assert.equal(kit.take({ worn: 'gloves' }), gloves);
  assert.ok(p.might < might, 'its stats off at once');
  assert.equal(g.gear.gloves, undefined);
  assert.equal(kit.take({ stash: 0 }), kit.stash0[0]);
  assert.equal(kit.stash.length, 0);
  assert.equal(kit.touched, true);
}, { stash: [HELM], gear: { gloves: GLOVES } }));

test('a deal places its piece and keeps its key; a purchase may go to wear or stash, a gamble only to the stash', () => kitCase((g, kit) => {
  const old = g.gear.helm;
  const ring = item('ring', 2, { seed: 31 }), helm = item('helm', 0, { seed: 32 }), boots = item('boots', 0, { seed: 33 });
  assert.deepEqual(kit.deal([1, 0, 0], boots, 'wear'), { ok: false, why: 'Nothing there.' }, 'a gamble never worn straight');
  assert.deepEqual(kit.deal([1], boots, 'stash'), { ok: false, why: 'Nothing there.' }, 'no such key');
  assert.deepEqual(kit.deal([1, 0], boots, 'nowhere'), { ok: false, why: 'Nothing there.' });
  assert.equal(kit.touched, false);
  assert.deepEqual(kit.deal([1, 0], ring, 'wear'), { ok: true });
  assert.equal(g.gear.ring, ring);
  assert.deepEqual(kit.deal([1, 1], helm, 'wear'), { ok: true }, 'over the worn helm');
  assert.equal(g.gear.helm, helm);
  assert.deepEqual(kit.stash, [kit.stash0[0], old], 'the helm it replaced in the stash, never sold');
  assert.deepEqual(kit.deal([1, 0, 4], boots, 'stash'), { ok: true });
  assert.ok(kit.stash.includes(boots));
  assert.deepEqual(kit.deals, [[1, 0], [1, 1], [1, 0, 4]], 'in the order made');
  assert.equal(kit.touched, true);
}, { stash: [GLOVES], gear: { helm: HELM } }));

test('no act of the kit rolls a die', () => kitCase((g, kit) => {
  g.queueItem(item('gloves', 2, { seed: 41 }));
  g.queueItem(item('boots', 0, { seed: 42 }));
  g.queueItem(item('ring', 2, { seed: 43 }));
  g.gold = 1000;
  const random = Math.random;
  Math.random = () => {
    throw new Error('the kit rolled a die');
  };
  try {
    kit.canWear(kit.stash[0]);
    kit.canPlace(kit.stash[0], 'wear');
    kit.canDeal([1, 0], GLOVES, 'stash');
    assert.equal(kit.wear({ stash: 0 }).ok, true);
    assert.equal(kit.unwear('helm').ok, true);
    assert.equal(kit.wear({ find: 0 }).ok, true);
    assert.equal(kit.stashFind(1).ok, true);
    assert.ok(kit.take({ find: 2 }));
    assert.ok(kit.take({ worn: 'gloves' }));
    assert.ok(kit.take({ stash: 0 }));
    assert.equal(kit.deal([1, 0], item('helm', 0, { seed: 44 }), 'wear').ok, true);
    assert.equal(kit.deal([1, 0, 0], item('amulet', 2, { seed: 45 }), 'stash').ok, true);
    assert.equal(kit.pay(100), true);
    kit.credit(20);
    kit.changed();
    kit.finds();
    kit.fates();
    assert.ok(kit.report());
    g.purse();
  } finally {
    Math.random = random;
  }
}, { stash: [HELM], bank: 200 }));
