// How the game's payouts tell themselves (28 October 2026), presentation only: a rare find out of a
// broken box pops out in a beam of its own light with a chime, the rarest with a sting and its
// name; a run of coins climbs in pitch as soul gems do; a champion's chest lands with a thud and a
// glint (a boss's and a lord's land inside their own beat). The odds and the amounts are untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, PROP_LOOT, PROP_HOLD, BOX_FIND, BOSS_LOOT, LORD_LOOT } from '../public/js/game/game.js';
import { Beam } from '../public/js/game/effects.js';
import { COIN_COMBO, CHEST_SETTLE, GEM_CHIME, gemPitch } from '../public/js/game/pickups.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A seeded run: an unkillable Knight standing still, his weapons put away.
function game(fn, seed = 4) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(seed);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.update(1 / 60);
    return fn(g, g.player);
  } finally {
    Math.random = oldRandom;
    input.bot = oldBot;
  }
}

const FIND = { elixir: 2, relic: 2, map: 2, skull: 2, frostrune: 1, wildcap: 1, ward: 1, mirror: 1 };

test('the rare finds tell themselves as they pop out; the odds are untouched', () => {
  for (const d of PROP_LOOT) {
    assert.equal(d.find, FIND[d.kind], `${d.kind}: find ${FIND[d.kind]}`);
    if (d.find) assert.ok(d.lucky, `${d.kind}: a rare find is lucky`);
  }
  for (const kind of ['potion', 'fury', 'coins', 'goldpile', 'magnet']) assert.ok(PROP_LOOT.some((d) => d.kind === kind && !d.find), `${kind}: no find`);
  const sum = PROP_LOOT.reduce((s, d) => s + d.w, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, `the weights still sum to 1 (${sum})`);
  assert.ok(BOX_FIND[2].tag && !BOX_FIND[1].tag, 'only the rarest show their name');
  assert.ok(BOX_FIND[2].h > BOX_FIND[1].h, 'and stand in the taller beam');
});

test('what a box held carries its find, no more and no less', () =>
  game((g, p) => {
    let held = 0;
    for (let i = 0; i < 80; i++) {
      const box = g.spawnEnemy('crate', p.x, p.y, { instant: true });
      g.pickups.length = 0;
      g.breakProp(box, 0);
      for (const pk of g.pickups) {
        held++;
        assert.equal(pk.opts.find, PROP_LOOT.find((d) => d.kind === pk.kind)?.find, `${pk.kind}: its find`);
      }
    }
    assert.ok(held > 0, 'some boxes held something');
  }));

// A pickup held as a broken box holds it, PROP_HOLD, then popping out over 30 frames.
function popOut(g, p, kind, find) {
  g.effects.length = 0;
  g.numbers.clear();
  const pk = g.addPickup(kind, p.x + 60, p.y, 1, { hold: PROP_HOLD, box: true, find, toss: [10, 0] });
  for (let i = 0; i < 30; i++) g.update(1 / 60);
  return { pk, beam: g.effects.some((e) => e instanceof Beam && e.color === pk.glowColor), named: (s) => g.numbers.list.some((n) => n.str === s) };
}

test('a Holy Relic pops out in a beam of its light with its name; a Ward Bubble with a beam; a potion as ever', () =>
  game((g, p) => {
    const relic = popOut(g, p, 'relic', 2);
    assert.ok(relic.beam, 'the relic: a beam in its glow');
    assert.ok(relic.named('Holy Relic'), 'the relic: its name over where it lands');
    assert.ok(!relic.pk.dead, 'not taken from where it lies');
    const ward = popOut(g, p, 'ward', 1);
    assert.ok(ward.beam, 'the Ward Bubble: a beam');
    assert.ok(!g.numbers.list.some((n) => /[A-Za-z]/.test(n.str)), 'the Ward Bubble: no name');
    const potion = popOut(g, p, 'potion', undefined);
    assert.ok(!potion.beam, 'a potion: no beam');
  }));

test("a run of coins climbs in pitch to its cap, and starts again after a pause", () =>
  game((g, p) => {
    for (let i = 0; i < 20; i++) g.addPickup('coin', p.x, p.y, 1, { pop: false }).collect();
    assert.equal(g.coinCombo, COIN_COMBO.cap, 'capped');
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    g.addPickup('coin', p.x, p.y, 1, { pop: false }).collect();
    assert.equal(g.coinCombo, 0, 'a pause: from the bottom again');
  }));

// CF-3 (22 November 2026): the gem chime climbs as ever to its cap, then rolls on instead of sitting
// on its top note, every second gem a rung of a five-note octave; the climb's count (the twinkles')
// is the same as before at every gem.
test('the gem chime climbs to its cap and then rolls, every second gem a rung, and starts again after a pause', () =>
  game((g, p) => {
    for (let i = 0; i < 30; i++) g.addPickup('gem', p.x, p.y, 1, { pop: false }).collect();
    assert.equal(g.gemCombo, GEM_CHIME.cap, 'the climb capped, as ever');
    assert.equal(g.gemRoll, 5, 'five gems past it');
    const top = 1 + GEM_CHIME.cap * GEM_CHIME.step;
    assert.ok(Math.abs(gemPitch(24, 0) - top) < 1e-9);
    assert.equal(gemPitch(24, 1), 0, 'every other one silent');
    assert.ok(Math.abs(gemPitch(24, 2) - top / 2) < 1e-9, 'an octave under the top');
    assert.ok(Math.abs(gemPitch(24, 12) - top) < 1e-9, 'up the octave in six rungs');
    assert.equal(gemPitch(24, 14), gemPitch(24, 2), 'and round again');
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    g.addPickup('gem', p.x, p.y, 1, { pop: false }).collect();
    assert.equal(g.gemCombo, 0);
    assert.equal(g.gemRoll, 0);
  }));

test("a champion's chest lands, once, where it fell, and waits there; a boss's dropped without its thud lands quiet", () =>
  game((g, p) => {
    const c = g.addPickup('chest', p.x + 80, p.y, 0, { kind: 'elite' });
    const boss = g.addPickup('chest', p.x - 80, p.y, 0, { kind: 'boss' });
    for (let i = 0; i < 120 && !c.landed; i++) g.update(1 / 60);
    assert.ok(c.landed, 'it landed');
    assert.ok(!c.dead, 'and waits to be opened');
    const at = c.landedAt;
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    assert.equal(c.landedAt, at, 'its bounce lands no second time');
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    assert.ok(boss.z === 0 && !boss.landed, "a boss's chest dropped without `thud` is down, with no thud of its own");
  }));

// A boss's loot as a fountain (BOSS_LOOT): its coins ring out one by one through the fall's slow
// motion, then its pile, then its chest and its trophy each come out of a beam of light.
test("a boss's loot comes out as a fountain: the coins one by one, the pile, then the chest and the trophy in beams", () =>
  game((g, p) => {
    const boss = g.spawnBoss('boneking', p.x + 300, p.y);
    g.pickups.length = 0;
    let rolls = 0;
    const roll = Math.random;
    Math.random = () => (rolls++, roll());
    g.killEnemy(boss);
    Math.random = roll;
    const coins = g.pickups.filter((pk) => pk.kind === 'coin');
    const chest = g.pickups.find((pk) => pk.kind === 'chest');
    const trophy = g.pickups.find((pk) => pk.kind === 'trophy');
    const elixir = g.pickups.find((pk) => pk.kind === 'elixir');
    assert.equal(coins.length, 18);
    coins.forEach((c, i) => assert.ok(Math.abs(c.hold - (BOSS_LOOT.first + i * BOSS_LOOT.gap)) < 1e-9, `coin ${i} leaves in its turn`));
    assert.equal(chest.hold, BOSS_LOOT.chest);
    assert.equal(trophy.hold, BOSS_LOOT.trophy);
    assert.equal(elixir.hold, 0, 'a heal is not kept waiting');
    assert.ok(rolls > 0);
    const at = { x: chest.x, y: chest.y };
    const beamed = (pk) => g.effects.some((e) => e instanceof Beam && e.color === pk.glowColor);
    let chestBeam = false, trophyBeam = false;
    for (let i = 0; i < 150; i++) {
      g.update(1 / 60);
      if (chest.hold <= 0 && !chestBeam) chestBeam = beamed(chest);
      if (trophy.hold <= 0 && !trophyBeam) trophyBeam = beamed(trophy);
    }
    assert.ok(chestBeam, 'the chest out of a beam of its light');
    assert.ok(trophyBeam, 'and the trophy out of its own');
    assert.ok(chest.landed, 'the chest lands with its thud');
    for (const c of coins) {
      const d = Math.hypot(c.x - at.x, c.y - at.y);
      assert.ok(!c.dead && d > 15 && d < 45, `a coin rang out ${d.toFixed(1)} px`);
    }
  }));

test("a boss's chest under the hero waits its hold and its settling before it opens", () =>
  game((g, p) => {
    const boss = g.spawnBoss('boneking', p.x, p.y);
    g.killEnemy(boss);
    const chest = g.pickups.find((pk) => pk.kind === 'chest' && !pk.dead);
    let t = 0;
    for (let i = 0; i < 600 && !g.chestQueue.length; i++) {
      const before = g.timeScale;
      g.update(1 / 60);
      t += (1 / 60) * before;
    }
    assert.ok(chest.dead && g.chestQueue.length === 1, 'opened in the end');
    assert.ok(t >= BOSS_LOOT.chest + CHEST_SETTLE - 0.05, `not before its hold and settling (${t.toFixed(2)} s of the game's time)`);
  }, 5));

test("a crypt lord's coins ring out on a smaller ring; its gear and chest lie as ever", () =>
  game((g, p) => {
    const lord = g.spawner.spawnLord(p.x + 300, p.y);
    g.pickups.length = 0;
    g.killEnemy(lord);
    const coins = g.pickups.filter((pk) => pk.kind === 'coin');
    assert.equal(coins.length, 10);
    coins.forEach((c, i) => assert.ok(Math.abs(c.hold - (LORD_LOOT.first + i * LORD_LOOT.gap)) < 1e-9));
    assert.equal(g.pickups.find((pk) => pk.kind === 'goldpile').hold, LORD_LOOT.pile);
    for (const pk of g.pickups) if (pk.kind === 'item' || pk.kind === 'chest') assert.equal(pk.hold, 0, `its ${pk.kind} at once`);
    const at = { x: lord.x, y: lord.y };
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    for (const c of coins) assert.ok(Math.hypot(c.x - at.x, c.y - at.y) < 34, 'within the smaller ring');
  }));
