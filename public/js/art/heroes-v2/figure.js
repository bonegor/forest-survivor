import { sheet } from './ink.js';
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
      return [at(-7 - arms * 1.3 + 11 * ready - 2 * prep, -10 - 6 * ready - 3 * prep + 2 * follow),
        at(12 + arms + ram * 5 - 4 * ready, -17 + wave - ram * 2)];
    case 'axes':
      return [at(-8 - arms * 2 + hit * 7, -12 + wave - 5 * prep - 3 * hit),
        at(9 + arms + hit * 3, -13 - wave - 7 * prep - 2 * hit)];
    case 'knives':
      return [at(-6 - arms * 2 + hit * 8, -16 - wave - 3 * prep),
        at(8 + arms + hit * 6, -14 + wave - 3 * hit)];
    case 'bow':
      return [at(-3 - arms * 2 + prep * 3, -13 - 5 * prep - 3 * hit),
        at(12 + arms + hit * 2, -15 + wave - 3 * prep - 2 * hit)];
    case 'bolts':
      return [at(-4 - arms * 1.4 - 3 * hit, -13 + wave - 2 * prep),
        at(7 - arms - 2 * hit, -13 + wave - 2 * prep - 2 * hit)];
    case 'staff':
      if (hero.focus === 'flame' || hero.focus === 'sun') {
        return [at(-9 - arms, -15 - wave - 2 * prep), at(9 + arms + 5 * hit, -16 + wave - 3 * prep - 3 * hit)];
      }
      return [at(-6 - arms * 2 + hit * 5, -12 + wave - 5 * hit),
        at(10 + arms + 2 * hit, -15 - wave - 2 * prep - 2 * hit)];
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
        const guard = hero.helm === 'sallet' ? -.46 : hero.helm === 'barrel' || hero.helm === 'crest' ? -.1 : -.22;
        const angle = guard - arms * .06 - prep * 1.4 + (bash ? .36 : .16 * hit + .44 * follow);
        blade(pen, rear, angle, hero, hero.gilded ? 17 : 16);
        break;
      }
      case 'axes':
        axe(pen, rear, -.25 - arms * .12 - prep * .5 + 1.4 * hit, false);
        axe(pen, front, .3 + arms * .12 + hit, true);
        break;
      case 'knives':
        blade(pen, rear, 2.7 + .13 * arms + .28 * prep - 2.6 * hit, hero, 9);
        blade(pen, front, -.59 + .25 * arms + .65 * hit, hero, 10);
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
  return pen.finish();
}
