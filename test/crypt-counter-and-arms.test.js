import assert from 'node:assert/strict';
import test from 'node:test';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { KINDS, Weapon } from '../public/js/game/weapons.js';
import { EnemyShot } from '../public/js/game/projectiles.js';
import { LORD_COUNTER } from '../public/js/data/enemies.js';
import { xpFor } from '../public/js/game/player.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { rollItem } from '../public/js/shared/items.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(hero) {
  return new Game({ hero, map: hero === 'archer' ? 'frozen' : 'desert', mode: 's15', diff: 'easy',
    seed: 319, meta: metaBonuses(defaultProfile()), headless: true, settings: {} });
}

test('one steady enemy greets the first sword-bearing Sunward trial with a readable bolt', () => {
  const rng = Math.random;
  try {
    for (const [seed, hero, outcome] of [[11, 'knight', 'sword'], [319, 'paladin', 'gear'],
      [18, 'paladin', 'no sword'], [19, 'knight', 'faint'], [23, 'knight', 'boss'], [27, 'knight', 'no find']]) {
      Math.random = mulberry32(seed);
      const g = game(hero), p = g.player, s = g.spawner;
      g.sealedGear = true;
      if (outcome === 'gear') p.gearWeapons.push(new Weapon(g, 'sword', 9, true));
      if (outcome === 'sword') g.mainWeapon().evolve();
      if (outcome === 'boss') g.boss = { dead: false };
      g.inCrypt = { gearAtEntry: 0 };
      g.forestState = { boss: g.boss };
      if (outcome !== 'no find') g.collectedGear.push(rollItem(Math.random, { arm: 'sunward' }));
      g.settleHunt(outcome !== 'faint');
      const expected = outcome === 'sword' || outcome === 'gear';
      assert.equal(s.sunwardSentryUntil > 0, expected, outcome);
      if (!expected) continue;
      g.inCrypt = null;
      g.calm = 0;
      s.owed = 1;
      s.acc = 0;
      s.update(1 / 60);
      const wave = g.enemies.filter(e => !e.prop);
      assert.equal(wave.length, 1, 'substitutes for the one due spawn');
      const e = wave[0], dx = e.x - p.x;
      assert.equal(e.type, 'cultist');
      assert.ok(e.spawnT > 0 && e.cdT >= 1 && e.def.shot.wind >= 0.5, 'ordinary spawn, cooldown and tell');
      assert.ok(dx * p.face >= 70 && dx * p.face <= 102 && g.world.free(e.x, e.y));
      assert.equal(s.sunwardSentryUntil, 0);
      assert.ok(s.owed < 1);
      g.inCrypt = { gearAtEntry: 0 };
      g.settleHunt(true);
      assert.equal(s.sunwardSentryUntil, 0, 'later walkouts do not summon another');
    }
  } finally { Math.random = rng; }
});

test('ordinary lord gems follow the level and XP bonuses at death across biomes', () => {
  for (const [hero, level, wisdom] of [['knight', 1, false], ['archer', 1, false], ['archer', 8, true], ['archer', 90, false]]) {
    const g = game(hero), p = g.player;
    g.inCrypt = { key: '1,0', minute: 1, depth: 1 };
    const lord = g.spawner.spawnLord(p.x + 35, p.y);
    // The lord is already asleep when the hero gains other levels and a shrine.
    p.level = level;
    p.xpNext = xpFor(level);
    p.xp = p.xpNext * 0.3;
    if (wisdom) {
      p.passives.set('growth', 5);
      p.recompute();
      p.addBuff('wisdom', 10);
    }
    g.killEnemy(lord);
    const gem = g.pickups.find(item => item.kind === 'gem');
    assert.equal(gem.value, Math.min(1200, Math.ceil(p.xpNext / p.gemXp(1))));
    gem.collect();
    assert.equal(p.level, level + (level === 90 ? 0 : 1));
  }
});

test('a copper merchant keeps its full gem and ordinary crypt guards keep theirs', () => {
  const g = game('archer'), p = g.player;
  g.inCrypt = { key: '1,0', minute: 1, depth: 1 };
  for (const e of [g.spawner.spawnLord(p.x + 50, p.y, 'eanasir'), g.spawnEnemy('frostbitten', p.x, p.y)]) {
    g.pickups.length = 0;
    g.killEnemy(e);
    assert.equal(g.pickups.find(item => item.kind === 'gem').value, e.xp);
  }
});

test('a dodged volley opens one counter, including on an enraged lord', () => {
  const g = game('knight'), p = g.player, w = g.mainWeapon();
  g.inCrypt = { minute: 1, depth: 1 };
  const lord = g.spawner.spawnLord(p.x + 55, p.y);
  lord.sleeping = false;
  lord.hp = lord.maxHp * 0.49;
  for (const dodge of [false, true]) {
    lord.cdT = 0;
    lord.caster(0);
    assert.equal(lord.volleyCount, 3);
    if (dodge) p.y += 35;
    lord.caster(LORD_COUNTER.openingWind);
    assert.equal(lord.counterReady, dodge);
  }
  const ordinary = g.hitEnemy(lord, 1, { w, noCrit: true, tick: true });
  assert.ok(lord.counterReady && ordinary < 3, 'a damage tick cannot spend the opening');
  assert.ok(g.hitEnemy(lord, 1, { w, noCrit: true }) < 3, 'no counter from an earlier cast or an uncommanded attack');
  w.cd = 0;
  assert.ok(g.strike(), 'the player commands an attack during the opening');
  const first = g.hitEnemy(lord, 1, { w, noCrit: true });
  const next = g.hitEnemy(lord, 1, { w, noCrit: true });
  assert.ok(first > lord.maxHp * 0.19 && next < 3, 'one signature blow collects the counter');
});

for (const evolved of [false, true]) {
  test(`Sunward cuts one incoming bolt in its actual ${evolved ? 'Excalibur' : 'Longsword'} arc`, () => {
    const g = game('knight'), p = g.player, w = g.mainWeapon();
    if (evolved) w.evolve();
    const shot = (dx, angle, kind) => new EnemyShot(g, p.x + dx, p.y, angle, 120, 10, kind);
    const copper = shot(18, Math.PI, 'pqc'), behind = shot(-20, 0, 'arrow'), outgoing = shot(21, 0, 'skullbolt');
    const skull = shot(22, Math.PI, 'skullbolt'), arrow = shot(18, Math.PI, 'arrow');
    g.eshots.push(copper, behind, outgoing, skull, arrow);
    w.aimAng = 0;
    KINDS.sword.shoot(w, 0);
    assert.ok(g.eshots.every(o => !o.dead), 'an ordinary sword cannot cut a bolt');
    g.fieldArm = 'sunward';
    KINDS.sword.shoot(w, 0);
    const slash = g.effects.at(-1);
    slash.update(1 / 60);
    assert.deepEqual(g.eshots.map(o => o.dead), [false, false, false, true, false]);
    assert.equal(g.stats.boltsCut, 1);
  });

  test(`Rimewake earns exactly one extra long-range ${evolved ? 'Stormstring' : 'Hunting Bow'} hit`, () => {
    for (const [arm, first, earned] of [['rimewake', 110, true], ['rimewake', 28, false], [null, 110, false]]) {
      const g = game('archer'), p = g.player, w = g.mainWeapon();
      if (evolved) w.evolve();
      g.fieldArm = arm;
      w.baseAng = 0;
      // Start with just one ordinary hit so the short row can fit inside 80 px.
      w.s.pierce = 0;
      for (const offset of [first, first + 12, first + 25])
        g.spawnEnemy('frostbitten', p.x + offset, p.y, { instant: true });
      g.grid.rebuild(g.enemies, p.x, p.y);
      KINDS.bow.shoot(w, 0);
      const arrow = g.projectiles[0];
      for (let i = 0; i < 120 && arrow.update(1 / 60); i++) {}
      assert.equal(arrow.hits.size, earned ? 2 : 1);
      assert.equal(g.stats.longPierces || 0, Number(earned));
    }
  });
}
