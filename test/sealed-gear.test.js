// One gear path. Every find goes to the run's finds (Game.collectedGear), sealed for the results
// until the player wears, stashes or sells it through the Kit, which the bots use as a player does:
// no pickup screen, no queue, no gold for a find or for the piece a find replaces. The report always
// marks its finds sealed. Gold found, a coin's worth and the hero's signature each have one rule
// (Game.findGold, Player.coinGold, grewFrom); a screen up holds the run (Game.screenUp).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, grewFrom } from '../public/js/game/game.js';
import { Weapon } from '../public/js/game/weapons.js';
import { Driver } from '../public/js/bots/driver.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { THIEF_LOOT } from '../public/js/game/enemies.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, MAX_STASH } from '../public/js/shared/profile.js';
import { POOLS, statRange } from '../public/js/shared/items.js';
import { unpackSpoils } from '../public/js/shared/spoils.js';

// A piece by hand, as test/kit.test.js makes one: its slot's first stats at their least.
function item(slot, rarity, seed = 1) {
  const count = [1, 2, 3, 3, 4][rarity];
  const stats = Object.fromEntries(POOLS[slot].slice(0, count).map((id) => [id, statRange(id, rarity)[0]]));
  return { slot, rarity, stats, power: rarity === 4 ? 'echo' : null, seed };
}

// A Knight's night with no horde, his dice seeded. o: more Game options.
function night(fn, o = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(29);
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, headless: true, ...o });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}

test('a run has no second gear path: no queue, no pickup screen, no sale or gold of its own', () => night((g, p) => {
  for (const k of ['itemQueue', 'sealedGear', 'wearItem', 'sellItem', 'sellWorn', 'earnGold']) assert.equal(k in g, false, k);
  assert.equal('gearChanged' in p, false);
  const ring = item('ring', 2);
  g.queueItem(ring);
  assert.deepEqual(g.collectedGear, [ring], 'the find, sealed among the finds');
  assert.deepEqual(g.gear, {}, 'worn only when the player chooses');
  assert.equal(g.gold, 0);
  g.finish(false);
  const report = g.runReport();
  assert.equal(report.sealedGear, true, 'every report marks its finds sealed');
  assert.equal('combo' in report, false, 'no kill streak is kept');
  assert.deepEqual(unpackSpoils(report.spoils), [{ item: ring, state: 'sealed' }]);
}));

test('a screen up holds the run: a level-up, a chest, a trophy or the shop, the pause', () => night((g) => {
  for (const [state, up] of [['play', false], ['levelup', true], ['chest', true], ['paused', true], ['dying', false], ['cleared', false], ['over', false]]) {
    g.state = state;
    assert.equal(g.screenUp, up, state);
  }
  g.state = 'levelup';
  const t = g.time;
  g.update(1 / 60);
  assert.equal(g.time, t, 'the night clock stands still under it');
}));

test('gold found counts as found, and a coin is worth its greed, twice under Fortune but not to a thief', () => night((g, p) => {
  g.findGold(7);
  assert.deepEqual([g.gold, g.stats.gold], [7, 7]);
  const plain = p.coinGold(10);
  assert.equal(plain, Math.max(1, Math.round(10 * p.greed)));
  assert.equal(p.coinGold(0.01), 1, 'never less than one');
  p.addBuff('fortune', 10);
  assert.equal(p.coinGold(10), Math.max(1, Math.round(20 * p.greed)), 'Fortune doubles it');
  assert.equal(p.coinGold(10, false), plain, 'unless asked without');
  const L = THIEF_LOOT;
  assert.equal(g.thiefGold(), L.coins * Math.max(1, Math.round(L.coin * p.greed)) + Math.max(1, Math.round(L.pile * p.greed)), 'what a thief carries off, before Fortune');
  const coin = g.addPickup('coin', p.x + 200, p.y, 10, { pop: false });
  g.sweepLoot();
  assert.ok(coin.dead);
  assert.deepEqual([g.gold, g.stats.gold], [7 + p.coinGold(10), 7 + p.coinGold(10)], 'swept up as walked over: Fortune too');
}));

test("a weapon grew from its base whether it evolved in place or was made as the evolution outright", () => night((g, p) => {
  const sword = p.weapons[0], into = WEAPONS.sword.evo.into;
  assert.ok(grewFrom(sword, 'sword') && !grewFrom(sword, into) && !grewFrom(sword, 'bow'), 'a base is itself');
  sword.level = 8;
  sword.evolve();
  assert.equal(sword.id, into);
  assert.ok(grewFrom(sword, 'sword') && grewFrom(sword, into), 'evolved in place, its baseId keeps the base');
  const outright = new Weapon(g, into, 9);
  assert.equal(outright.baseId, into);
  assert.ok(grewFrom(outright, 'sword'), 'made as the evolution, it still grew from the base');
  assert.ok(!grewFrom(outright, 'bow'));
  // The signature rule holds at every call site that asks it.
  p.weapons.length = 0;
  p.weapons.push(outright);
  assert.equal(g.mainWeapon(), outright);
  assert.ok(g.ownsWeapon('sword') && g.signatureEvolved());
}));

test('the evolutions map back to one base each, every one of them evolved, none random', () => {
  const base = {};
  for (const [id, def] of Object.entries(WEAPONS)) {
    if (!def.evo) continue;
    assert.ok(!def.evo.random, `${id} evolves at random`);
    const into = def.evo.into;
    assert.ok(WEAPONS[into]?.evolved, `${id} evolves into ${into}, which is no evolution`);
    assert.equal(base[into], undefined, `${into} grows from both ${base[into]} and ${id}`);
    base[into] = id;
  }
});

test("a bot takes a trophy's first boon and passes Nanni's stall by, as the screens would be answered", () => night((g, p) => {
  const d = new Driver(g, { bot: 'idle' });
  g.takeTrophy({ from: 'The Bone King' });
  const [first] = g.trophyQueue[0].cards;
  g.takeStall();
  d.settle();
  assert.ok(p.boons.has(first.id), 'the first boon taken');
  assert.deepEqual(g.trophyQueue.map((e) => e.title), ['MERCHANT'], 'one entry a settle, as one screen opens at a time');
  d.settle();
  assert.equal(g.trophyQueue.length, 0, 'the stall passed by');
  assert.equal(g.loot.visit, null, 'and its stock never rolled');
}));

test("a bot never strikes an altar's bargain: with nothing else on it, it takes nothing", () => night((g, p) => {
  const d = new Driver(g, { bot: 'idle' });
  for (const w of p.weapons) if (w.fx) w.fx.dead = true;
  p.weapons.length = 0; // no weapon to whet or overcharge
  g.trophyQueue.push({ title: 'ALTAR', cards: [] });
  assert.deepEqual(g.freshCards(g.trophyQueue[0]).map((c) => c.kind), ['curse']);
  const hp = p.hp;
  d.settle();
  assert.equal(g.trophyQueue.length, 0);
  assert.deepEqual([g.skulls, p.blessings, p.hp], [0, 0, hp], 'no Cursed Skull, no Blessings');
}));

test('a bot wears a rarer find through the Kit: the piece it replaces to the stash, no gold, the rest sealed', () => {
  const COMMON = item('ring', 0, 1), RARE = item('ring', 2, 2), LESSER = item('ring', 1, 3);
  night((g) => {
    const d = new Driver(g, { bot: 'idle' });
    const worn = g.gear.ring;
    g.queueItem(RARE);
    g.queueItem(LESSER);
    d.settle();
    assert.equal(g.gear.ring, RARE, 'the rarer worn at once');
    assert.deepEqual(g.kit.stash, [worn], 'what it replaced kept, not sold');
    assert.deepEqual(g.kit.fates(), ['worn', undefined], 'the lesser left sealed for the results');
    assert.equal(g.gold, 0);
    d.settle();
    assert.equal(g.gear.ring, RARE, 'a find is weighed once');
  }, { gear: { ring: COMMON } });
  const FILL = Array.from({ length: MAX_STASH }, (_, i) => item('boots', 0, 100 + i));
  night((g) => {
    const d = new Driver(g, { bot: 'idle' });
    g.queueItem(RARE);
    d.settle();
    assert.equal(g.gear.ring.rarity, 0, 'no room in the stash for the worn ring: the find stays sealed');
    assert.deepEqual(g.kit.fates(), [undefined]);
  }, { gear: { ring: COMMON }, stash: FILL });
});
