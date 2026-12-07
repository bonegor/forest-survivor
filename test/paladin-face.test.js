import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import paladin from '../public/assets/heroes-approved/paladin.js';
import trail from '../public/assets/heroes-approved/trailblazer.js';
import { unpack } from '../tools/animation-round/build.mjs';
import { paladinCrest } from '../tools/animation-round/heavy-hero-clarity.mjs';
import { hexPack } from '../public/js/engine/pixels.js';

test('the Paladin keeps Trail’s brow and cheeks, with brown eyes and a rounded ear behind her sword', () => {
  const sylva = unpack(trail, trail.frames[0]);
  const { paladin: { attackMasks } } = JSON.parse(readFileSync(
    new URL('../tools/animation-round/baseline/equipment-masks.json', import.meta.url), 'utf8'));
  const swords = new Map();
  for (const [step, frame] of paladin.attack.entries()) {
    const mask = new Set(attackMasks[step]);
    for (const i of [frame, ...paladin.attackWalk[step]]) swords.set(i, mask);
  }
  const eyes = new Map([[38, 0x366099], [41, 0x1f3962]]);
  const ear = [
    [-3, 5, '#962438'], // its tip tucked into the burgundy hair
    [-1, 5, '#dc9a80'], [-2, 6, '#dc9a80'], [-1, 6, '#a86359'], [-1, 7, '#c78270'],
  ];
  for (const [i, packed] of paladin.frames.entries()) {
    const frame = unpack(paladin, packed);
    const { x, y } = paladinCrest(frame);
    const sword = swords.get(i);
    for (const [sx, sy] of [[39,31],[40,32],[38,33],[41,33],[38,34],[41,34],[40,35],[39,36]]) {
      const j = (y + sy - 28) * frame.w + x + sx - 37;
      if (sword?.has(j)) continue;
      const donor = sylva.d[sy * sylva.w + sx];
      const expected = sy === 34 ? ((donor & 0xff000000) | eyes.get(sx)) >>> 0 : donor;
      assert.equal(frame.d[j], expected, `pose ${i}, donor (${sx},${sy})`);
    }
    for (const [dx, dy, color] of ear) {
      const j = (y + dy) * frame.w + x + dx;
      if (!sword?.has(j)) assert.equal(frame.d[j], hexPack(color), 'rounded ear in pose ' + i);
    }
  }
});

test('the resting pauldron sits below the jaw through every breath and footfall', () => {
  for (const i of [...paladin.idle, ...paladin.walk]) {
    const frame = unpack(paladin, paladin.frames[i]);
    const { x, y } = paladinCrest(frame), at = (column, offset) => (y + offset) * frame.w + column;
    assert.equal(frame.d[at(x - 6, 8)], hexPack('#4d122a'), 'burgundy lock beside the jaw in pose ' + i);
    const tip = frame.d[at(x - 7, 12)];
    assert.ok(tip === hexPack('#4d122a') || tip === hexPack('#160d22'), 'taper reaches the shoulder outline in pose ' + i);
    assert.ok((frame.d[at(34, 10)] & 255) > 220, 'lit steel below the jaw in pose ' + i);
    assert.ok((frame.d[at(30, 14)] & 255) > 180, 'a distinct gauntlet at the waist in pose ' + i);
  }
  const rest = unpack(paladin, paladin.frames[0]);
  for (const i of [paladin.attack[0], paladin.attack.at(-1)]) {
    const guard = unpack(paladin, paladin.frames[i]);
    assert.deepEqual(guard.d, rest.d, 'the grip returns to its unbroken resting pose');
  }
});
