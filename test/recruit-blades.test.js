// The twelve recruits' signatures against a crowd (the hero-balance review of 22 November 2026):
// a foe a blow kills does not use up the blow's limit of foes, only one left standing does; the
// six blades cut toward the nearest foe on the side the hero faces, else behind him, and he never
// turns to it (the owner's rule: no weapon turns the hero); their '+1 foe' levels widen them too.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { WEAPONS, MAX_WEAPON_LEVEL, statsAt } from '../public/js/data/weapons.js';
import { spawnProjectile } from '../public/js/game/projectiles.js';
import { KINDS } from '../public/js/game/weapons.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A seeded game for a recruit with no horde of its own, open ground and no crits.
function recruit(hero, fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(23);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.enemies.length = 0;
    g.world.solid = () => false;
    g.world.lineOfSight = () => true;
    const p = g.player;
    p.devGod = true;
    p.crit = 0;
    p.face = 1;
    const w = g.mainWeapon();
    w.cd = 0;
    return fn(g, p, w);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}

const foe = (g, dx, dy, hpMul, o = {}) => g.spawnEnemy('zombie', g.player.x + dx, g.player.y + dy, { instant: true, hpMul, ...o });
// One blow and what it leaves running (shocks, wings, wards) for half a second.
function strike(g, w) {
  g.grid.rebuild(g.enemies, g.player.x, g.player.y);
  w.update(0);
  for (let i = 0; i < 30; i++) {
    g.time += 1 / 60; // the crow's flight keeps the game's clock
    g.grid.rebuild(g.enemies, g.player.x, g.player.y);
    g.effects = g.effects.filter((fx) => fx.update(1 / 60));
  }
}

// A row of foes the blade's level 1 reaches, more than its limit; the Templar's ward stands across
// his aim, so his row stands across it too. Weak foes fall to one blow; strong ones live on.
const ROWS = {
  footman: [[16, 0], [22, 0], [26, 1], [30, -1], [34, 0], [38, 1], [42, 0]], // the lead, and its rank (shock limit 3)
  praetorian: [[10, 0], [14, 0], [18, 0], [22, 0], [26, 0], [30, 0]], // budget 2
  swordbearer: [[10, 0], [14, 0], [18, 0], [22, 0], [26, 0], [30, 0]], // budget 2
  wraith: [[10, 0], [14, 0], [18, 0], [22, 0], [26, 0], [30, 0]], // budget 3
  seraph: [[8, 0], [12, 0], [16, 0], [20, 0], [24, 0], [28, 0]], // the cleave's budget 2
  templar: [[20, 0], [20, -4], [20, 4], [20, -8], [20, 8], [20, -12], [20, 12]], // 5 charges
};

for (const [hero, row] of Object.entries(ROWS)) {
  test(`${hero}: a foe the blow kills does not count against its limit; one left standing does`, () => {
    const fallen = recruit(hero, (g, p, w) => {
      const crowd = row.map(([x, y]) => foe(g, x, y, 0.01));
      strike(g, w);
      return crowd.filter((e) => e.dead).length;
    });
    assert.equal(fallen, row.length, `${hero} fells the whole row in one blow`);
    const struck = recruit(hero, (g, p, w) => {
      const crowd = row.map(([x, y]) => foe(g, x, y, 1e4));
      strike(g, w);
      return crowd.filter((e) => e.hp < e.maxHp).length;
    });
    assert.ok(struck < row.length, `${hero} still meets its limit on foes that live on (${struck} of ${row.length})`);
  });
}

test('a Gravebinder siphon, a Ratchet bolt and a carried splinter go on through the foes they kill', () => {
  recruit('gravebinder', (g, p, w) => {
    const target = foe(g, 60, 0, 1e4, { lord: true }); // the crow seeks a strong foe first
    const near = [[70, 0], [60, 10], [50, 0], [60, -10], [68, 8], [52, -8]].map(([x, y]) => foe(g, x, y, 0.01));
    strike(g, w);
    assert.ok(target.hp < target.maxHp, 'the crow strikes its target');
    assert.equal(near.filter((e) => e.dead).length, 6, `six siphoned on a budget of ${w.s.amount}`);
  });
  recruit('boltguard', (g, p, w) => {
    const line = [20, 30, 40, 50, 60, 70].map((x) => foe(g, x, 0, 0.01));
    strike(g, w);
    assert.equal(line.filter((e) => e.dead).length, 6, `one bolt of ${w.s.pierce + w.s.amount} impacts fells six`);
  });
  recruit('marksman', (g, p) => {
    for (const carry of [true, false]) {
      g.enemies.length = 0;
      const line = [20, 28, 36].map((x) => foe(g, x, 0, 0.01));
      g.grid.rebuild(g.enemies, p.x, p.y);
      const shot = spawnProjectile(g, { x: p.x, y: p.y, ang: 0, speed: 200, life: 0.5, r: 2, dmg: 999, pierce: 0, carry });
      for (let i = 0; i < 30 && !shot.dead; i++) if (!shot.update(1 / 60)) break;
      assert.equal(line.filter((e) => e.dead).length, carry ? 3 : 1, carry ? 'a carrying shot flies on' : 'any other stops');
    }
  });
});

// Where each blade's blow lands outside a crypt: the side the hero faces first, else behind him.
const BLADES = ['footman', 'praetorian', 'swordbearer', 'wraith', 'seraph', 'templar'];
// The Linebreaker, the Marchsteel Greatsword, and since 23 November 2026 the Aftercut and the
// Shieldward Blade also cut the nearest foe on the other side, but never by hand in a crypt, where
// a blow goes the one way it is struck.
const BACK_CUTS = ['footman', 'swordbearer', 'wraith', 'praetorian'];

for (const hero of BLADES) {
  test(`${hero}: with no foe before him the blade cuts the one behind, and he does not turn`, () => {
    recruit(hero, (g, p, w) => {
      const behind = foe(g, -14, 0, 1e4);
      strike(g, w);
      assert.ok(behind.hp < behind.maxHp, 'the foe behind him is cut');
      assert.equal(p.face, 1, 'he still faces the way he did');
    });
  });
  test(`${hero}: a foe on the side he faces is cut before a nearer one behind`, () => {
    recruit(hero, (g, p, w) => {
      const ahead = foe(g, 20, 0, 1e4), behind = foe(g, -10, 0, 1e4);
      strike(g, w);
      assert.ok(ahead.hp < ahead.maxHp, 'the foe ahead is cut');
      if (BACK_CUTS.includes(hero)) assert.ok(behind.hp < behind.maxHp, 'its back cut takes the one behind as well');
      else assert.equal(behind.hp, behind.maxHp, 'the one behind waits');
      assert.equal(p.face, 1);
    });
  });
}

test('footman: a broad foe whose feet stand past the cut but whose bulk fills the lane ahead is still cut', () => {
  recruit('footman', (g, p, w) => {
    const broad = foe(g, 48, 0, 1e4);
    broad.hr = 16; // a boss's bulk: its feet beyond the nearest-foe search, its body in the cut
    strike(g, w);
    assert.ok(broad.hp < broad.maxHp, 'the lane ahead finds it');
    assert.equal(p.face, 1);
  });
});

for (const hero of BACK_CUTS) {
  test(`${hero}: the back cut stays out of the crypts, where a blow struck by hand cuts one way`, () => {
    recruit(hero, (g, p, w) => {
      const ahead = foe(g, 20, 0, 1e4), behind = foe(g, -12, 0, 1e4);
      g.grid.rebuild(g.enemies, p.x, p.y);
      w.hand = true;
      p.strikeAng = 0;
      KINDS[w.def.kind].fire(w);
      w.hand = false;
      assert.ok(ahead.hp < ahead.maxHp);
      assert.equal(behind.hp, behind.maxHp);
    });
  });
}

// The '+1 foe' levels widen the weapon as well (the stat each shape reads), and the evolution
// carries it further still (the evolution-beats-level-8 rule in signature-weapons.test.js).
const WIDENS = {
  footman_linebreaker: 'shock', praetorian_shieldward_blade: 'width', swordbearer_marchsteel: 'width',
  wraith_aftercut: 'arc', templar_votive_edge: 'ward', seraph_sunwing_edge: 'spread',
  arcanist_meridian_pendulum: 'sweep', gravebinder_carrion_tithe: 'area', trailblazer_wayline: 'width',
  boltguard_ratchet: 'area',
};

test("every recruit level that adds a foe also widens the weapon, and says so", () => {
  for (const [id, stat] of Object.entries(WIDENS)) {
    const def = WEAPONS[id];
    const adds = def.levels.filter((lv) => lv.amount || (id === 'boltguard_ratchet' && lv.pierce));
    assert.ok(def.levels.filter((lv) => lv[stat] > 0).length >= 2, `${id}: two levels widen its ${stat}`);
    for (const lv of adds) {
      assert.ok(lv[stat] > 0, `${id}: "${lv.text}" widens its ${stat}`);
      assert.match(lv.text, /wider|farther|radius/i, `${id}: "${lv.text}" names the gain`);
    }
    assert.ok(statsAt(def, MAX_WEAPON_LEVEL)[stat] > statsAt(def, 1)[stat], id);
    assert.ok(WEAPONS[def.evo.into].base[stat] > statsAt(def, MAX_WEAPON_LEVEL)[stat], `${def.evo.into} wider still`);
  }
});
