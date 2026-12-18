import test from 'node:test';
import assert from 'node:assert/strict';
import { ART } from '../public/js/art/defs.js';
import { COSTUMES } from '../public/js/art/heroes-v2/costumes.js';
import { sheet, X, Y, W } from '../public/js/art/heroes-v2/ink.js';
import { pose, STEPS } from '../public/js/art/heroes-v2/motion.js';
import { grips, paintHero } from '../public/js/art/heroes-v2/figure.js';
import { blade, shield, swordPose } from '../public/js/art/heroes-v2/guard.js';
import { bow, crossbow, staff } from '../public/js/art/heroes-v2/ranged.js';
import { boots } from '../public/js/art/heroes-v2/cloth.js';
import { hand } from '../public/js/art/heroes-v2/arms.js';
import { aimHands, raisedBow, raisedCrossbow } from '../public/js/art/heroes-v2/aim.js';

// Walk through both foot contacts. Repeat each strike with the arm
// swinging inward, the tightest clearance between the two hands.
function* poses(...kits) {
  for (const [id, hero] of Object.entries(COSTUMES)) {
    if (!kits.includes(hero.kit)) continue;
    const clip = ART[id];
    for (let step = -1; step < STEPS; step++) yield pose(id, hero, clip, { step });
    for (let attack = 0; attack < clip.attack.length; attack++) {
      for (const step of [-1, STEPS / 2 + 1]) yield pose(id, hero, clip, { step, attack });
    }
  }
}

const index = ([x, y]) => (y + Y) * W + x + X;
const where = a => `${a.id} step ${a.step}, release offset ${a.flight}`;

test('sword edges clear the shield and forward staffs stay clear of passing toes', () => {
  for (const a of poses('blade', 'staff')) {
    const { hero } = a, [rear, front] = grips(a);
    // The Mage and Arcanist trail their staffs along the rear hem.
    if (hero.focus === 'flame' || hero.focus === 'sun') continue;
    const weapon = sheet(hero.colors), obstacle = sheet(hero.colors);
    if (hero.kit === 'blade') {
      const { angle, length } = swordPose(a);
      blade(weapon, rear, angle, hero, length);
      shield(obstacle, front, hero, a.hit > .1);
    } else {
      staff(weapon, a, front);
      boots(obstacle, a.near, hero);
      boots(obstacle, a.far, hero);
    }
    // Keep an ink gap ahead of the toe and around the raised shield.
    const border = obstacle.finish().d;
    const overlap = weapon.finish().d.some((c, i) => c && c !== hero.colors.k && border[i]);
    assert.ok(!overlap, where(a));
  }
});

test('both hands meet the crossbow rail and a bow releases its nock with the arrow', () => {
  for (const a of poses('bow', 'bolts')) {
    const pen = sheet(a.hero.colors), [rear, front] = grips(a);
    if (a.hero.kit === 'bolts') {
      crossbow(pen, a, rear, front);
      const ink = pen.finish().d;
      for (const grip of [rear, front]) assert.ok(ink[index(grip) - 3 * W], where(a));
    } else {
      bow(pen, a, front, rear);
      const ink = pen.finish().d, nock = index(rear);
      assert.ok(ink[index(front)], where(a));
      assert.equal(!!ink[nock], a.flight < 0, where(a));
      if (a.flight < 0) assert.ok([1, 2, 3].some(dx => ink[nock + W + dx] === a.hero.colors.Z), where(a));
    }
  }
});

test('a raised weapon stays in the hands through every phase of a moving release', () => {
  for (const [id, hero] of Object.entries(COSTUMES)) {
    if (!['bow', 'bolts'].includes(hero.kit)) continue;
    const clip = ART[id];
    for (const aim of [-2, -1, 1, 2]) for (let step = -1; step < STEPS; step++) {
      for (let attack = clip.attackRelease; attack < clip.attack.length; attack++) {
        const a = pose(id, hero, clip, { attack, step, aim });
        if (a.hit < .24) continue;
        const ink = sheet(hero.colors), gloves = sheet(hero.colors);
        const [back, front] = aimHands(a, grips(a));
        hand(gloves, back, a, true);
        hand(gloves, front, a, false);
        if (hero.kit === 'bow') raisedBow(ink, a, front);
        else raisedCrossbow(ink, a, back);
        const hands = gloves.finish().d, weapon = ink.finish().d, frame = paintHero(a).d;
        for (const grip of [front, back]) {
          const label = where(a) + ' pitch ' + aim;
          const i = index(grip);
          assert.equal(frame[i], hands[i], label + ' visible glove');
          if (hero.kit === 'bow' && grip === back) continue;
          let shared = 0;
          for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
            if (weapon[i+j*W+k] && hands[i+j*W+k]) shared++;
          }
          assert.ok(shared >= 4, label + ' contact with grip');
        }
      }
    }
  }
});

test('dual weapons stay on opposite sides of the chest and both grips remain visible', () => {
  for (const a of poses('axes', 'knives')) {
    const [rear, front] = grips(a);
    assert.ok(rear[0] < a.x - 7 && front[0] > a.x + 7, where(a));
    const gloves = sheet(a.hero.colors), frame = paintHero(a).d;
    hand(gloves, rear, a, true);
    hand(gloves, front, a, false);
    const expected = gloves.finish().d;
    for (const grip of [rear, front]) assert.equal(frame[index(grip)], expected[index(grip)], where(a));
  }
});
