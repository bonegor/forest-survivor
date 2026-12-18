import { blit } from '../../engine/pixels.js';
import { sheet, X, Y } from './ink.js';
import { head } from './faces.js';
import { boots, mantle, mist } from './cloth.js';
import { torso } from './body.js';
import { arm, hand } from './arms.js';
import { blade, shield, swordPose, axe, axePose } from './guard.js';
import { bow, crossbow, staff, magic } from './ranged.js';
import { merchant } from './merchant.js';
import { aimHands, raisedBow, raisedCrossbow } from './aim.js';

export function grips(a, guard) {
  const { x, y, hero, arms, prep, hit, follow, wave, bash } = a;
  const at = (u, v) => [x + Math.round(u), y + Math.round(v)];
  const ready = bash ? 0 : hit, ram = bash ? hit : 0;
  switch (hero.kit) {
    case 'blade': {
      // Hold the lower edge steady beneath a long blade. Shorter
      // blades come up from underneath as the shield turns away.
      const level = hero.shield === 'tower' ? -15 : -17;
      const wind = prep > 0 && a.flight === -1;
      const { u, v } = guard ?? swordPose(a);
      if (hero.highGuard) {
        return [at(u, v), at(hero.brace + .45 * arms + ram * 4, -13 + Math.max(0, wave) + 2 * ready - ram * 2)];
      }
      const lift = 24;
      const raise = wind && !bash ? .5 : Math.min(1, 2 * ready);
      return [at(u, v), at(hero.brace + arms + ram * 4, level + wave * (1 - raise) - ram * 2 - (lift + level) * raise)];
    }
    case 'axes':
      return [at(-15 - arms - 2 * prep - hit, -17 + wave - 2 * prep - hit - 2 * follow),
        at(14 + arms + 2 * prep + 3 * hit, -16 - wave - 4 * prep - 3 * hit + 3 * follow)];
    case 'knives': {
      const royal = a.id === 'wraith';
      return [at(-11 - arms - 2 * prep + 2 * hit, (royal ? -12 : -13) - wave - prep + hit - 2 * follow),
        at(13 + arms - prep + 5 * hit, (royal ? -19 + 3 * hit : -16 - hit) + wave + (royal ? 3 : -2) * prep)];
    }
    case 'bow': {
      // The near hand is the nock, the far hand is the bow grip. Nock
      // and rest rise together on the draw. Only the fingers flick back.
      const draw = Math.max(prep, hit);
      const nock = at(1 - 2 * prep - 5 * hit - arms, -17 + wave * (1 - draw) - 2 * draw + 2 * follow);
      const grip = at(17 + arms + draw, -17 + wave * (1 - draw) + draw);
      grip[1] = Math.min(grip[1], -16);
      return [nock, grip];
    }
    case 'bolts': {
      // The trigger hand stays under the lock. The support hand carries
      // the rail just behind the wide limbs, with a tucked elbow.
      const tilt = a.id === 'marksman' ? -3 : a.id === 'witchhunter' ? 1 : -1;
      const recoil = hit * 3, lift = prep * 2 + hit * 2, slide = arms - recoil;
      return [at(1 + slide, -11 + wave - lift),
        at(12 + slide, -11 + wave - lift + tilt * (1 - prep - hit))];
    }
    case 'staff': {
      // Carry the ferrule clear of a passing boot. At rest its weight
      // pins this hand, the shoulders continue to breathe around it.
      const lift = a.walking ? 3 + Math.round(1.25 * Math.sin(a.phase)) : 0;
      const row = -16 - lift - Math.round(3 * prep + hit);
      const flame = hero.focus === 'flame';
      const advance = flame ? 19 + 2 * hit : hero.focus === 'crook' ? 17 + hit : 18 + hit;
      const staffHand = [x + Math.round(advance + .8 * Math.abs(arms)), row];
      // The near hand carries the flame across the coat. Let the
      // staff lead it by the same amount through a running cast.
      if (flame) return [at(11 + hit, -16 + wave - 2 * prep - 3 * hit), staffHand];
      if (hero.focus === 'sun') return [at(-14 - arms - 3 * hit, -20 + wave - 2 * prep - 3 * hit), staffHand];
      const palm = hero.focus === 'skull' ? 15 : hero.focus === 'briar' ? 13 : 12;
      return [at(-10 - arms * 1.5 - 3 * hit, -palm + wave - (19 - palm) * hit - 2 * prep), staffHand];
    }
  }
}

export function paintHero(a, drop = false) {
  const { id, hero, hit, prep, follow, bash, arms } = a;
  const pen = sheet(hero.colors);
  mantle(pen, a);
  if (hero.floating) mist(pen, a);
  else if (!a.falling) {
    boots(pen, a.far, hero);
    boots(pen, a.near, hero);
  }
  if (id === 'eanasir') {
    merchant(pen, a, drop);
    return pen.finish();
  }
  const guard = hero.kit === 'blade' ? swordPose(a) : null;
  const hands = grips(a, guard);
  const [rear, front] = a.pitch ? aimHands(a, hands) : hands;
  if (a.falling) {
    for (const pt of [rear, front]) {
      const near = pt === rear;
      pt[0] += Math.round(a.folding * ((near ? 1 : 5) - pt[0]));
      pt[1] += Math.round(a.folding * ((near ? -8 : -11) + a.y - pt[1]));
    }
  }
  const low = a.pitch > 0, high = a.pitch < 0;
  if (!low) arm(pen, a, front, false);
  torso(pen, a);
  if (low) arm(pen, a, front, false);
  const cheek = hero.kit === 'bow' || low;
  if (!cheek && !high) head(pen, a);
  arm(pen, a, rear, true);
  if (!drop) {
    switch (hero.kit) {
      case 'blade':
        shield(pen, front, hero, !bash && hit > .1);
        blade(pen, rear, guard.angle, hero, guard.length);
        break;
      case 'axes': {
        const [low, high] = axePose(a);
        axe(pen, rear, low, false);
        axe(pen, front, high, true);
        break;
      }
      case 'knives': {
        // The parrying knife stays across the belt as the lead hand
        // extends to throw or thrust.
        const sweep = id === 'wraith' ? -1 : 1;
        blade(pen, rear, hero.backKnife + .10 * arms + .12 * prep - .1 * hit, hero, 14);
        blade(pen, front, a.pitch || hero.leadKnife * (1 - hit) + .13 * arms + .42 * follow * sweep, hero, 11);
        break;
      }
      case 'bow':
        if (a.pitch) raisedBow(pen, a, front);
        else bow(pen, a, front, rear);
        break;
      case 'bolts':
        if (a.pitch) raisedCrossbow(pen, a, rear);
        else crossbow(pen, a, rear, front);
        break;
      case 'staff':
        staff(pen, a, front);
        magic(pen, a, rear);
        break;
    }
  }
  // The draw-side cheek occludes the string, even at full extension.
  if (cheek && !high) {
    // A one-pixel cheek shadow keeps the taut string off the lip.
    if (prep) pen.line(a.x + 5, a.y - 22, a.x + 8, a.y - 22, 'k');
    head(pen, a);
  }
  if (!hero.shield || drop) hand(pen, front, a, false, drop);
  hand(pen, rear, a, true, drop);
  const frame = pen.finish();
  if (high) {
    // When the far arm passes behind the head keep a pixel of dark
    // separation between the hat brim and the top of a bow or stock.
    const portrait = sheet(hero.colors);
    head(portrait, a);
    blit(frame, portrait.finish(), 0, 0);
  }
  // Pin the readiness light to Maera's upper shield rim, including her
  // moving strike. Keep the unlit artwork for poses outside combat.
  if (!drop && hero.shield === 'watch') frame.bashLight = [X + front[0] + 4, Y + front[1] - 4];
  return frame;
}
