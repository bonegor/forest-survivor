import test from 'node:test';
import assert from 'node:assert/strict';
import { ART } from '../public/js/art/defs.js';
import { COSTUMES } from '../public/js/art/heroes-v2/costumes.js';
import { sheet, X, Y, W } from '../public/js/art/heroes-v2/ink.js';
import { pose, BREATHS, STEPS } from '../public/js/art/heroes-v2/motion.js';
import { grips, paintHero } from '../public/js/art/heroes-v2/figure.js';
import { blade, shield, swordPose } from '../public/js/art/heroes-v2/guard.js';
import { bow, crossbow, magic, staff } from '../public/js/art/heroes-v2/ranged.js';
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

// A returning shield can meet the point for just one step. Cover the
// full combination of breathing, footwork, thrust and shield bash.
function* guards(...kits) {
  for (const [id, hero] of Object.entries(COSTUMES)) {
    if (!kits.includes(hero.kit)) continue;
    const clip = ART[id];
    for (let idle = 0; idle < BREATHS; idle++) yield pose(id, hero, clip, { idle });
    for (let step = -1; step < STEPS; step++) {
      for (let attack = -1; attack < clip.attack.length; attack++) {
        yield pose(id, hero, clip, { step, attack });
        if (clip.bashFrames && attack >= 0) yield pose(id, hero, clip, { step, attack, bash: true });
      }
    }
  }
}

test('swords point ahead past the body and clear the rim, staffs lean forward clear of passing toes', () => {
  for (const a of guards('blade', 'staff')) {
    const { hero } = a, [rear, front] = grips(a);
    const weapon = sheet(hero.colors), obstacle = sheet(hero.colors);
    if (hero.kit === 'blade') {
      const { angle, length } = swordPose(a);
      blade(weapon, rear, angle, hero, length);
      shield(obstacle, front, hero, !a.bash && a.hit > .1);
      // The game mirrors this right-facing drawing as a unit.
      const tip = [rear[0] + Math.round(length * Math.cos(angle)), rear[1] + Math.round(length * Math.sin(angle))];
      assert.ok(tip[0] >= a.x + 4 && tip[0] >= rear[0] + 12, where(a));
      if (a.id === 'knight') {
        assert.ok(tip[0] >= a.x + 18 && tip[1] < rear[1] - 6, where(a));
        assert.equal(paintHero(a).d[index(tip)], hero.colors.w, where(a) + ' exposed point');
      }
    } else {
      staff(weapon, a, front);
      boots(obstacle, a.near, hero);
      boots(obstacle, a.far, hero);
    }
    // Keep an ink gap ahead of the toe and around the raised shield.
    const border = obstacle.finish().d;
    const painted = weapon.finish().d;
    if (hero.kit === 'staff') {
      assert.ok(front[0] >= a.x + 14, where(a) + ' leading hand');
      // Sample the shaft either side of the grip, below the ornament.
      for (const direction of [-1, 1]) {
        const row = index(front) - W * direction * 7;
        const visible = [1, 2, 3, 4, 5, 6].some(dx => {
          const color = painted[row + direction * dx];
          return color && color !== hero.colors.k;
        });
        assert.ok(visible, where(a) + ' forward lean');
      }
    }
    const overlap = painted.some((c, i) => c && c !== hero.colors.k && border[i]);
    assert.ok(!overlap, where(a));
  }
});

test('the casting hand and its flame remain separate from the staff through a moving release', () => {
  const hero = COSTUMES.mage, clip = ART.mage;
  for (let step = -1; step < STEPS; step++) for (let attack = -1; attack < clip.attack.length; attack++) {
    for (const aim of [0, -2, -1, 1, 2]) {
      const a = pose('mage', hero, clip, { step, attack, aim });
      if (aim && a.hit < .24) continue;
      const [palm, grip] = a.pitch ? aimHands(a, grips(a)) : grips(a);
      const rod = sheet(hero.colors), flame = sheet(hero.colors);
      staff(rod, a, grip);
      magic(flame, a, palm);
      const outline = rod.finish().d, pixels = flame.finish().d, frame = paintHero(a).d;
      assert.ok(grip[0] > palm[0] && palm[0] >= a.x + 6, where(a));
      assert.ok(!pixels.some((c, i) => c && c !== hero.colors.k && outline[i]), where(a));
      const core = index(palm) - 4 * W + 1;
      assert.equal(frame[core], hero.colors.z, where(a) + ' visible flame');
    }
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

test('both grips stay visible with a cutting edge ahead of each fist', () => {
  for (const a of guards('axes', 'knives')) {
    const [rear, front] = grips(a);
    assert.ok(rear[0] < a.x - 7 && front[0] > a.x + 7, where(a));
    const gloves = sheet(a.hero.colors), frame = paintHero(a).d;
    hand(gloves, rear, a, true);
    hand(gloves, front, a, false);
    const expected = gloves.finish().d;
    for (const grip of [rear, front]) {
      assert.equal(frame[index(grip)], expected[index(grip)], where(a));
      // Look for a polished edge in the forward arc of a full-length
      // weapon, outside the glove, guard and pommel. Use the finished
      // drawing so a blade hidden by the other arm cannot pass.
      let lit = false;
      for (let dx = 7; dx <= 15 && grip[0] + X + dx < W && !lit; dx++) {
        for (let dy = -14; dy <= 14; dy++) {
          const radius = Math.hypot(dx, dy);
          if (radius < 9 || radius > 15.6) continue;
          if (frame[index(grip) + dy * W + dx] === a.hero.colors.w) { lit = true; break; }
        }
      }
      assert.ok(lit, where(a) + ' blade ahead of ' + grip);
    }
  }
});
