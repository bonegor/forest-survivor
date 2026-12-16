// The night's merchant (G6 of the 21 November 2026 gameplay review; game/stall.js): a stall sets up
// ahead of the hero on its clock, stays a while, and sells one of its wares for the night's gold.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, applyRun, sanitizeRun, goldCap } from '../public/js/shared/profile.js';
import { STALL, WARES, price } from '../public/js/game/stall.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { SURVIVAL_BOSSES } from '../public/js/data/waves.js';
import { ARRIVAL } from '../public/js/game/arrival.js';

function gameCase(fn, mode = 's15') {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(29);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode, meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const stalls = (g) => g.pickups.filter((pk) => pk.kind === 'stall' && !pk.dead);

test('a stall sets up ahead of the hero on its clock, without a die, and moves on unvisited', () => gameCase((g, p) => {
  const at = STALL.night[0];
  g.time = at - 1;
  g.stallTick();
  assert.equal(stalls(g).length, 0, 'not before its time');
  g.time = at;
  let rolled = 0;
  const random = Math.random;
  Math.random = () => (rolled++, random());
  try {
    g.stallTick();
  } finally {
    Math.random = random;
  }
  assert.equal(rolled, 0, 'no die rolled for it');
  const [s] = stalls(g);
  assert.ok(s && Math.abs(Math.hypot(s.x - p.x, s.y - p.y) - STALL.ahead) < 1, 'ahead of him');
  assert.equal(g.stallAt, STALL.night[1]);
  g.time = at + STALL.stay + 1;
  g.stallTick();
  assert.equal(stalls(g).length, 0, 'packed up');
}));

test('its wares are priced by the night; one bought costs the gold, one he cannot afford is greyed', () => gameCase((g, p) => {
  g.addPassive('might');
  const cards = g.stallCards();
  assert.deepEqual(cards.map((c) => c.id), ['heal', 'whet', 'polish', 'reroll', 'casket']);
  for (const c of cards) assert.equal(c.price, WARES[c.id].base, `${c.id} at its base at dusk`);
  assert.ok(price('heal', 21) > 3 * WARES.heal.base - 1, 'about three times it by dawn');
  g.gold = 10;
  assert.ok(g.cardInfo(cards[3]).disabled, 'too dear');
  assert.equal(g.takeCard(cards[3]), null);
  assert.equal(g.gold, 10);
  g.gold = 500;
  const rerolls = p.rerolls;
  g.takeCard(cards[3]);
  assert.equal(p.rerolls, rerolls + 1);
  assert.equal(g.gold, 500 - cards[3].price);
  const lvl = p.weapons[0].level;
  g.takeCard(cards[1]);
  assert.equal(p.weapons[0].level, lvl + 1, 'the Whetstone');
  g.takeCard(cards[2]);
  assert.equal(p.passives.get('might'), 2, 'the polish');
}));

// The draught's share of his health is written once (WARES.heal.share): its card names it, and
// buying it heals it, times what every heal of his does (Player.heal's healMul).
test('a Healing Draught heals the share of his health its card names', () => gameCase((g, p) => {
  const card = g.stallCards().find((c) => c.id === 'heal');
  assert.equal(g.cardInfo(card).desc, `Heal {${Math.round(WARES.heal.share * 100)}%} of your health. {${card.price}} gold.`);
  g.gold = 500;
  p.hp = 1;
  assert.ok(g.takeCard(card), 'bought');
  assert.equal(p.hp, Math.min(p.maxHp, 1 + p.maxHp * WARES.heal.share * p.healMul));
  assert.ok(p.hp < p.maxHp, 'a share, not all of it');
}));

test("a Sealed Casket is a champion's chest bought: opened as one picked up is, nothing rolled at the buying", () => gameCase((g, p) => {
  const cards = g.stallCards(), casket = cards.at(-1);
  assert.equal(casket.id, 'casket', 'the last of the wares');
  g.gold = 10;
  assert.ok(g.cardInfo(casket).disabled);
  assert.equal(g.takeCard(casket), null, 'too dear');
  assert.deepEqual(g.chestQueue, []);
  g.gold = 500;
  const chests = g.stats.chests;
  let rolls = 0;
  const roll = Math.random;
  Math.random = () => (rolls++, roll());
  try {
    assert.ok(g.takeCard(casket));
  } finally {
    Math.random = roll;
  }
  assert.equal(rolls, 0, 'no die at the buying');
  assert.deepEqual(g.chestQueue, ['elite'], "a champion's chest, to open next");
  assert.equal(g.gold, 500 - casket.price);
  assert.equal(g.stats.chests, chests + 1);
  // A ready evolution is told on its card, as EVOLVE READY tells it on a chest.
  const sword = p.weapons[0];
  sword.level = 8;
  sword.recompute();
  g.addPassive('might');
  assert.match(g.cardInfo(casket).desc, /evolve \{Longsword\}/);
}));

test('the stall stands beside his way, offers trade to a penniless hero, and waits for another visit until it packs up', () => gameCase((g, p) => {
  g.time = STALL.night[0];
  g.stallTick();
  const [s] = stalls(g);
  const off = Math.atan2(s.y - p.y, s.x - p.x) - p.aim;
  assert.ok(Math.abs(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) - STALL.aside) < 1e-6, 'beside his way, not on it');
  const walkUp = () => {
    p.x = s.x + 40;
    s.update(1 / 60); // stepped off
    p.x = s.x;
    p.y = s.y + 3;
    s.update(1 / 60); // and up to it
  };
  g.gold = 0;
  walkUp();
  assert.equal(g.trophyQueue.length, 1, 'a penniless hero can sell or inspect the stock');
  assert.equal(g.trophyQueue[0].title, 'MERCHANT');
  assert.ok(!s.dead, 'walked up to, it stays');
  g.trophyQueue.length = 0; // drop the queued offer before the first visit
  s.update(1 / 60);
  assert.equal(g.trophyQueue.length, 0, 'it asks again only once he has stepped off it');
  walkUp();
  assert.equal(g.trophyQueue.length, 1, 'declined, it waits for him');
  walkUp();
  assert.equal(g.trophyQueue.length, 1, 'never twice in the queue');
  g.gold = 500;
  p.hp /= 2;
  const visit = g.loot.openShop();
  assert.ok(g.loot.serve('heal').ok, 'a healing service is delivered through the shop');
  g.loot.closeShop();
  assert.ok(!s.dead, 'the same stall remains open');
  g.trophyQueue.length = 0;
  walkUp();
  assert.equal(g.trophyQueue.length, 0, 'after a visit only Trade reopens the shop');
  g.takeStall();
  assert.equal(g.trophyQueue.length, 1);
  assert.equal(g.loot.openShop(), visit, 'the stock persists when revisited');
  assert.equal(g.loot.serve('heal').ok, false, 'a spent service stays spent');
  g.time += STALL.stay + 1;
  g.stallTick();
  assert.equal(g.stall, null, 'the merchant leaves when his stay ends');
}));

test('a ware drawn before a level-up opened is priced and aimed afresh when the shop deals it: no gold for nothing', () => gameCase((g, p) => {
  const sword = p.weapons[0];
  sword.level = 7;
  sword.recompute();
  g.gold = 500;
  g.takeStall();
  const entry = g.trophyQueue[0];
  const stale = entry.cards.find((c) => c.id === 'whet');
  assert.ok(stale && !stale.over && stale.target === 'sword');
  sword.levelUp(); // a level-up's screen opened before the merchant's
  assert.equal(g.takeCard(stale), null, 'the stale Whetstone is not sold');
  assert.equal(g.gold, 500, 'nor its gold taken');
  const fresh = g.stallCards().find((c) => c.id === 'whet'); // as Loot.serve deals it
  assert.ok(fresh && fresh.over, 'made afresh: an Overcharge for his best, now at its top');
  const over = sword.over;
  g.takeCard(fresh);
  assert.equal(sword.over, over + 1);
  assert.equal(g.gold, 500 - fresh.price);
  // A polish whose relic has since reached its last rank, likewise.
  g.addPassive('might');
  p.passives.set('might', PASSIVES.might.max - 1);
  p.recompute();
  g.gold = 500;
  g.trophyQueue.length = 0;
  g.takeStall();
  const polish = g.trophyQueue[0].cards.find((c) => c.id === 'polish');
  assert.ok(polish && polish.target === 'might');
  p.passives.set('might', PASSIVES.might.max);
  assert.equal(g.takeCard(polish), null);
  assert.equal(g.gold, 500);
  assert.ok(!g.stallCards().some((c) => c.id === 'polish'), 'no polish left to sell');
}));

test('no stall on a Dungeon Run floor', () => gameCase((g) => {
  g.time = STALL.first;
  g.stallTick();
  assert.equal(stalls(g).length, 0);
}, 'dungeon'));

// BG-1 (22 November 2026): gold spent at the stall is still gold picked up, for the Codex's locks
// ("Pick up N gold in a run") and the record; it is not banked.
test('gold spent at the stall still counts as picked up for the locks and the record, never as banked', () => gameCase((g) => {
  g.time = 400;
  g.gold = g.stats.gold = 520;
  const lock = { need: 'gold', at: 500, after: 0 };
  assert.ok(g.lockReached(lock));
  const heal = g.stallCards().find((c) => c.id === 'heal');
  g.player.hp /= 2;
  g.loot.openShop();
  assert.ok(g.loot.serve('heal').ok);
  assert.equal(g.gold, 520 - heal.price);
  assert.equal(g.stats.spent, heal.price);
  assert.ok(g.lockReached(lock), 'the lock it reached stays reached');
  const report = g.runReport();
  assert.equal(report.gold, 520 - heal.price);
  assert.equal(report.picked, 520);
  const r = applyRun(defaultProfile(), { ...report, time: 400, realTime: 400 });
  assert.ok(r.ok);
  assert.equal(r.profile.best.gold, 520, 'the record: all he picked up');
  assert.equal(r.reward.gold, 520 - heal.price, 'banked: what he kept');
  assert.equal(sanitizeRun({ mode: 's15', time: 10, realTime: 10, gold: 0, picked: 1e9 }).picked, goldCap({ mode: 's15', time: 10, realTime: 10, found: 0, map: null }), 'under the same cap as the gold');
  assert.equal(sanitizeRun({ mode: 's15', time: 60, realTime: 60, gold: 50 }).picked, 50, 'none spent: the gold');
}));

// PD-7 (22 November 2026): Survival's stalls came at 2:30 (nothing yet to spend), 5:30 and 8:30 (a
// boss walking in on the shopping), 11:30 (a ring) and 14:30 (gold not banked for half a minute's
// use). Now four, in the night's lulls, each packed up before a boss stirs; Ranked keeps its clock.
test("Survival's four stalls stand in the night's lulls, clear of its bosses; Ranked's come every STALL.every s", () => {
  const setUps = (mode, until) => gameCase((g) => {
    const out = [];
    for (let t = 0; t <= until; t++) {
      g.time = t;
      const n = g.stallN;
      g.stallTick();
      if (g.stallN > n) out.push(t);
    }
    return out;
  }, mode);
  const night = setUps('s15', 900);
  assert.deepEqual(night, STALL.night);
  assert.deepEqual(night, [215, 350, 490, 730]);
  for (const t of night) {
    for (const b of SURVIVAL_BOSSES.s15) assert.ok(t > b.at || t + STALL.stay <= b.at - ARRIVAL.stir - 3, `the stall at ${t} s gone before the boss at ${b.at} s stirs`);
    assert.ok(t + STALL.stay < 15 * 60 - 60, 'none in the last minute');
  }
  assert.deepEqual(setUps('ranked', 700), [STALL.first, STALL.first + STALL.every, STALL.first + 2 * STALL.every, STALL.first + 3 * STALL.every]);
});
