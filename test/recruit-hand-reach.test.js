// A blow struck by hand turns the hero to the nearest foe within its weapon's reach (Weapon.reach,
// Game.strikeAim). For the melee recruits that reach is built from the same lane the cut strikes
// down, at every area: the aim never turns to a foe the cut then misses, and it never ignores one
// standing at the tip of the lane.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { watchbladeBashReady } from '../public/js/expansion/weapons/sentinel.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// Each case: the hero, whether the weapon is evolved, what is done to it first, and the tip of
// its lane (the cut's reach along the aim, from the behaviour's own constants).
const CASES = [
  { hero: 'footman', tip: (w) => 34 * w.s.area },
  { hero: 'footman', evolved: true, tip: (w) => 34 * w.s.area },
  { hero: 'praetorian', tip: (w) => Math.min(72, 33 * w.s.area) },
  { hero: 'praetorian', evolved: true, tip: (w) => Math.min(72, 33 * w.s.area) },
  { hero: 'swordbearer', tip: (w) => Math.min(52, 40 * w.s.area) },
  { hero: 'swordbearer', evolved: true, tip: (w) => Math.min(52, 40 * w.s.area) },
  { hero: 'sentinel', tip: (w) => 38 * w.s.area },
  { hero: 'sentinel', bash: true, tip: (w) => 51 * w.s.area },
  { hero: 'sentinel', evolved: true, bash: true, tip: (w) => 51 * w.s.area },
];

const label = (c) => `${c.hero}${c.evolved ? ' evolved' : ''}${c.bash ? ' (bash banked)' : ''}`;

// One small foe at distance d straight ahead of a standing hero; the hand blow aimed by
// Game.strikeAim and struck at once. What was aimed at, and whether the foe was struck.
function handBlowAt(c, d) {
  const oldRandom = Math.random;
  Math.random = mulberry32(7);
  try {
    const g = new Game({ hero: c.hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    const p = g.player, w = g.mainWeapon();
    if (c.evolved) w.evolve();
    if (c.bash) w.watchbladeCuts = 2;
    assert.equal(watchbladeBashReady(w), !!c.bash);
    for (const e of g.enemies) e.dead = true;
    g.world.lineOfSight = () => true;
    p.face = 1;
    p.moving = false;
    const reach = w.reach, tip = c.tip(w);
    const foe = g.spawnEnemy('rat', p.x + d(reach, tip), p.y, { instant: true, always: true, hpMul: 1000 });
    g.grid.rebuild(g.enemies, p.x, p.y);
    const { target, angle } = g.strikeAim(w);
    p.strike(angle, g.clock, watchbladeBashReady(w));
    w.cd = 0;
    w.strike(angle, 0, target);
    w.update(0, true);
    return { aimed: target === foe, struck: foe.hp < foe.maxHp, reach, tip };
  } finally {
    Math.random = oldRandom;
  }
}

for (const c of CASES) {
  test(`${label(c)}: the hand blow turns only to a foe its cut reaches`, () => {
    const { aimed, struck, reach } = handBlowAt(c, (reach) => reach - 0.5);
    assert.ok(aimed, `a foe ${reach - 0.5} px off, inside the reach, is aimed at`);
    assert.ok(struck, `the cut lands on the foe it turned to ${reach - 0.5} px off`);
  });

  test(`${label(c)}: the hand blow turns to a foe at the tip of its lane`, () => {
    const { aimed, struck, tip } = handBlowAt(c, (_reach, tip) => tip);
    assert.ok(aimed, `a foe at the lane's tip, ${tip} px off, is aimed at`);
    assert.ok(struck, 'and the cut lands on it');
  });

  test(`${label(c)}: a foe past the reach is not turned to`, () => {
    const { aimed } = handBlowAt(c, (reach) => reach + 0.5);
    assert.ok(!aimed);
  });
}
