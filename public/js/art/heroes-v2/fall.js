// Knees give way before the upper body tips. Gear separates on the way down
// and remains after the body fades. Keep every hero's original soul and audio
// timing, including Maera's quick fall and the merchant's walk out.
import { blit, bounds, hexPack, makeBuf } from '../../engine/pixels.js';
import { appendDecay, easeBetween, fallFrameAt, mix, paint } from '../hero-fall.js';
import { sheet, W, H, X, Y } from './ink.js';
import { boots } from './cloth.js';
import { grips, paintHero } from './figure.js';
import { blade, shield, axe, axePose } from './guard.js';
import { bow, crossbow, staff, magic } from './ranged.js';
import { STEPS } from './motion.js';

const empty = () => makeBuf(W, H);

function collapse(make, t) {
  const folding = easeBetween(t, 0, .56), tipping = easeBetween(t, .35, .9);
  const a = make({ knee: Math.round(folding * 5) });
  a.x = Math.round(folding);
  a.falling = true;
  a.folding = folding;
  a.tipping = tipping;
  const body = paintHero(a, true);
  const tilt = 12 * Math.sin(Math.PI * t) + 89 * tipping;
  const pivot = [X, Y - 11 + a.base];
  // A folded shin settles behind the hip. The torso can keep tipping without
  // swinging the boots up into the air or pivoting on the extended hand.
  // As the shoulders roll onto their side, the nearer shoulder obscures
  // its twin. This keeps the breastplate from standing on edge.
  const roll = 1 - (a.id === 'knight' ? .5 : a.id === 'witchhunter' ? .31 : a.id === 'marksman' || a.hero.wings ? .28 : .20) * tipping;
  const turned = empty();
  paint(turned, body, pivot, [X, Y - 24], tilt, 1, roll);
  const floor = Math.max(11 - 5 * folding, bounds(turned).y1 - (Y - 24));
  const hip = [-Math.round(tipping * 7), -Math.round(floor)];
  const legs = sheet(a.hero.colors);
  if (!a.hero.floating) {
    for (const leg of [a.far, a.near]) {
      const shift = (p, x, y) => [Math.round(mix(p[0], hip[0] + x, tipping)), Math.min(-3, Math.round(mix(p[1], y, tipping)))];
      boots(legs, {
        ...leg, hip: shift(leg.hip, 0, hip[1] + 1),
        joint: shift(leg.joint, leg.near ? -4 : -5, leg.near ? -5 : -3),
        ankle: shift(leg.ankle, leg.near ? -9 : -11, -3),
      }, a.hero);
    }
  }
  const out = legs.finish();
  blit(out, turned, hip[0], hip[1] + 24);
  return out;
}

function looseGear(a) {
  const { hero, id } = a;
  const pieces = [];
  function part(draw, rotation, landing, contact = .72, width = 1, height = 1) {
    const pen = sheet(hero.colors);
    draw(pen);
    const buf = pen.finish();
    const box = bounds(buf);
    const pivot = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
    const ground = Y - (id === 'seraph' || id === 'archer' ? 1 : 0);
    pieces.push({ buf, pivot, rotation, landing, contact, width, height, ground });
  }
  if (hero.kit === 'whip') {
    part(p => p.stamp(5, -23, ['..bbb', '.btyyb', 'btYFFym', 'btydyym', '.BdBeE', '..bmm']), 338, 27, 1, .6);
    part(p => p.path([[-9,-17], [-13,-13], [-13,-9], [-9,-7], [-6,-11], [-8,-14], [-11,-11]], 'b', 2), 26, -18);
    return pieces;
  }
  const [rear, front] = grips(a);
  const reverse = id === 'seraph' || id === 'swordbearer';
  if (hero.shield) {
    const tower = hero.shield === 'tower';
    part(p => shield(p, front, hero), tower ? 3 : 90, reverse ? -22 : 22, 1, tower ? .6 : .62);
  }
  switch (hero.kit) {
    case 'blade': {
      // The long swords settle flat on the ground, foreshortened
      // enough to leave the fallen shoulder free for the spirit.
      const scale = hero.highGuard ? .79 : 1;
      const place = reverse ? 19 : hero.highGuard ? -22 : -20;
      part(p => blade(p, rear, hero.guard, hero, hero.reach), -hero.guard * 180 / Math.PI,
        place, .72, scale, scale);
      break;
    }
    case 'axes': {
      const [low, high] = axePose(a);
      part(p => axe(p, rear, low, false), 108, -19);
      part(p => axe(p, front, high, true), 66, 18, .91);
      break;
    }
    case 'knives':
      part(p => blade(p, rear, hero.backKnife, hero, 14), -hero.backKnife * 180 / Math.PI, -24);
      part(p => blade(p, front, hero.leadKnife, hero, 11), -hero.leadKnife * 180 / Math.PI, 24, .8);
      break;
    case 'staff': {
      // Catch the ferrule in the turf, out past the fallen hood. A
      // different lean for each staff keeps the finial clear of the face.
      const angle = { thornkeeper: 4, druid: 5, arcanist: -13, necromancer: 6, gravebinder: -8 }[id] ?? -7;
      const place = id === 'gravebinder' ? 26 : 27;
      part(p => staff(p, a, front), angle, place, .72, 1, id === 'gravebinder' ? .74 : 1);
      if (hero.focus === 'sun') part(p => magic(p, a, rear), -88, -14, .94);
      break;
    }
    case 'bow':
      // Resting stance after the loose arrow has gone. No drawn
      // string without fingers and no spare arrow stuck in the body.
      part(p => bow(p, { ...a, flight: 1 }, front, rear), 25, 26);
      break;
    case 'bolts':
      part(p => crossbow(p, { ...a, flight: 1, hit: 1 }, rear, front), id === 'boltguard' ? 84 : id === 'marksman' ? -23 : -12,
        id === 'witchhunter' ? -18 : id === 'boltguard' ? 27 : 23, .92, id === 'marksman' ? .86 : 1);
      break;
  }
  return pieces;
}

function drawGear(out, pieces, u) {
  for (const { buf, pivot, rotation, landing, contact, width, height, ground } of pieces) {
    const t = Math.min(1, u / contact), tilt = rotation * t;
    const turned = empty();
    paint(turned, buf, pivot, [X, H / 2], tilt, mix(1, height, t), mix(1, width, t));
    const floor = ground - bounds(turned).y1;
    const y = Math.min(floor, mix(pivot[1] - H / 2, floor, t * t));
    const x = mix(pivot[0] - X, landing, t);
    blit(out, turned, Math.round(x), Math.round(y));
  }
}

// A different spirit for the one hero who gets back up and walks away.
function stoneSpirit(wisp, make) {
  const ramp = ['#37687b', '#548d9e', '#76b6bd', '#a2d8d6', '#ccf3e9', '#edfff7'].map(c => hexPack(c));
  const spirit = buf => ({ ...buf, d: buf.d.map(color => {
    const light = color & 255;
    return color && ramp[light < 70 ? 0 : light < 152 ? 1 : light < 180 ? 2 : light < 196 ? 3 : light < 217 ? 4 : 5];
  }) });
  return { ...wisp, anchorY: Y,
    gen: () => [
      ...Array.from({ length: 17 }, (_, i) => spirit(collapse(make, 1 - i / 16))),
      ...Array.from({ length: STEPS }, (_, step) => spirit(paintHero(make({ step }), true))),
    ],
  };
}

export function falling(original, make) {
  const { cues, wisp, remainsAt } = original;
  const { release, walkOff } = wisp;
  const contact = cues.find(c => c.sound === 'shieldfall')?.time ?? release * .7;
  const poses = Array.from({ length: 37 }, (_, i) => [release * i / 37]);
  const { id } = make();
  const brace = id === 'berserker' || id === 'eanasir';
  // Set the spirit just over the exposed shoulder as the body settles.
  const offsetX = id === 'marksman' ? -4 : 1;
  return {
    anchorY: Y, outline: false, cues, remainsAt,
    wisp: walkOff ? stoneSpirit(wisp, make) : { ...wisp, offsetX, offsetY: id === 'gravebinder' ? -12 : -8 },
    frameAt(seconds) {
      const t = walkOff && seconds >= release ? release + Math.max(0, seconds - release - .2) * .62 : seconds;
      return fallFrameAt(poses, t, release);
    },
    gen() {
      const hero = make(), gear = looseGear(hero);
      const frames = poses.map(([time]) => {
        if (time < release * .14) return paintHero(hero);
        // Ylva braces on all fours and the merchant pauses while his
        // copper rolls away. Other heroes collapse in one movement.
        const t = brace ? time < 1.05 ? time / 1.05 * .55 : .55 + .45 * easeBetween(time, 1.2, 1.64)
          : Math.min(1, (time / release - .14) / .73);
        const body = collapse(make, t);
        drawGear(body, gear, (time - .14 * release) / ((id === 'berserker' ? 1 : contact) - .14 * release));
        return body;
      });
      const remains = empty();
      drawGear(remains, gear, 1);
      appendDecay(frames, remains, Y);
      frames[frames.length - 1] = remains;
      return frames;
    },
  };
}
