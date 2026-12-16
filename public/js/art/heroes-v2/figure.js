import { sheet, X, Y } from './ink.js';
import { head } from './faces.js';
import { boots, mantle, mist } from './cloth.js';
import { arm, hand, torso } from './body.js';
import { blade, shield, axe } from './guard.js';
import { bow, crossbow, staff, magic } from './ranged.js';
import { merchant } from './merchant.js';

export function grips(a) {
  const { x, y, hero, arms, prep, hit, follow, wave, bash } = a;
  const at = (u, v) => [x + Math.round(u), y + Math.round(v)];
  const ready = bash ? 0 : hit, ram = bash ? hit : 0;
  switch (hero.kit) {
    case 'blade':
      return [at(-(hero.grip || 8) - arms * 1.5 + 13 * ready - 2 * prep, -(hero.liftHand || 9) - 7 * ready - 3 * prep + follow),
        at(hero.brace + arms + ram * 5 - 4 * ready, (hero.shield === 'tower' ? -14 : -17) + wave - ram * 2)];
    case 'axes':
      return [at(-10 - arms * 2 + hit * 9, -11 + wave - 5 * prep - 4 * hit),
        at(12 + arms + hit * 2, -15 - wave - 5 * prep - 2 * hit)];
    case 'knives':
      return [at(-10 - arms * 2 + hit * 12 - prep, -14 - wave - 6 * prep - 5 * hit - 4 * follow),
        at(11 + arms + hit * 5, (a.id === 'wraith' ? -19 + 3 * hit : -15 - hit) + wave)];
    case 'bow':
      return [at(-4 - arms * 2 - prep, -13 - 5 * prep - 3 * hit),
        at(15 + arms + hit * 2, -16 + wave - 2 * prep - 2 * hit)];
    case 'bolts': {
      const tilt = a.id === 'marksman' ? 2 : a.id === 'witchhunter' ? -1 : 0;
      return [at(-4 - arms * 1.4 - 3 * hit, -13 + wave - 2 * prep),
        at(8 - arms - 2 * hit, -13 + wave - 2 * prep - 2 * hit - tilt)];
    }
    case 'staff':
      if (hero.focus === 'flame' || hero.focus === 'sun') {
        const lift = hero.focus === 'sun' ? 5 : 0;
        return [at(-12 - arms, -16 - wave - 2 * prep), at(11 + arms + 5 * hit, -16 - lift + wave - 3 * prep - 3 * hit)];
      }
      return [at(-8 - arms * 2 + hit * 6, -12 + wave - 5 * hit),
        at((hero.focus === 'briar' ? 15 : 12) + arms + 2 * hit, -16 - wave - 2 * prep - 2 * hit)];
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
  const [rear, front] = grips(a);
  if (a.falling) {
    for (const pt of [rear, front]) {
      const near = pt === rear;
      pt[0] += Math.round(a.folding * ((near ? 1 : 5) - pt[0]));
      pt[1] += Math.round(a.folding * ((near ? -8 : -11) + a.y - pt[1]));
    }
  }
  arm(pen, a, front, false);
  torso(pen, a);
  head(pen, a);
  arm(pen, a, rear, true);
  if (!drop) {
    switch (hero.kit) {
      case 'blade': {
        shield(pen, front, hero);
        // Maera braces behind the shield on a bash. On a regular strike
        // the blade comes forward from each hero's own guard.
        const angle = bash ? hero.guard - .18 * prep + .28 * hit :
          hero.guard * (1 - hit) - arms * .055 - prep * 1.28 - .05 * hit + .31 * follow;
        blade(pen, rear, angle, hero, hero.reach);
        break;
      }
      case 'axes':
        axe(pen, rear, -.51 - arms * .15 - prep * .55 + 1.7 * hit, false);
        axe(pen, front, .21 + arms * .14 - .6 * prep + hit, true);
        break;
      case 'knives':
        blade(pen, rear, hero.backKnife + .13 * arms + .34 * prep - (hero.backKnife - .1) * hit, hero, 10);
        blade(pen, front, hero.leadKnife * (1 - hit) + .16 * arms, hero, 11);
        break;
      case 'bow':
        bow(pen, a, front, rear);
        break;
      case 'bolts':
        crossbow(pen, a, rear, front);
        break;
      case 'staff': {
        const back = hero.focus === 'sun' || hero.focus === 'flame';
        staff(pen, a, back ? rear : front);
        magic(pen, a, back ? front : rear);
        break;
      }
    }
  }
  if (!hero.shield || drop) hand(pen, front, hero);
  hand(pen, rear, hero);
  const frame = pen.finish();
  // Pin the readiness light to Maera's upper shield rim, including her
  // moving strike. Keep the unlit artwork for poses outside combat.
  if (!drop && hero.shield === 'watch') frame.bashLight = [X + front[0] + 4, Y + front[1] - 4];
  return frame;
}
