import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { ART } from '../public/js/art/defs.js';
import { V2_HERO_ART } from '../public/js/art/heroes-v2/index.js';
import { COSTUMES } from '../public/js/art/heroes-v2/costumes.js';
import { head, merchantHead } from '../public/js/art/heroes-v2/faces.js';
import { sheet, X, Y, W } from '../public/js/art/heroes-v2/ink.js';
import { pose } from '../public/js/art/heroes-v2/motion.js';

for (const id of HERO_ORDER) test(`${id} keeps eyes, cheeks and headgear clear of weapons in every pose`, () => {
  const hero = COSTUMES[id], sprite = V2_HERO_ART[id];
  function check(frame, motion) {
    const a = pose(id, hero, ART[id], motion);
    const pen = sheet(hero.colors);
    if (id === 'eanasir') merchantHead(pen, a.x, a.y);
    else head(pen, a);
    const face = pen.finish().d, dressed = sprite.drawFrame(frame).d;
    const origin = (Y + a.y) * W + X + a.x;
    if (id === 'archer') {
      // Read both three-pixel eye windows after the hood, string and
      // bow have been drawn. The eyes move together on steep shots.
      const pitch = Math.abs(a.pitch) > 1 ? Math.sign(a.pitch) : 0;
      const brow = origin + (-28 + pitch) * W - 2;
      for (let row = a.blink ? 1 : 0; row <= (a.blink ? 1 : 2); row++) {
        const start = brow + row * W;
        assert.deepEqual(dressed.slice(start, start + 3), dressed.slice(start + 6, start + 9),
          'Ranger eyes in frame ' + frame);
      }
      if (!a.blink) {
        assert.equal(dressed[brow + W], hero.colors.z);
        assert.equal(dressed[brow + W + 2], hero.colors.k);
      }
    }
    // Follow the head as it leans and bobs. Leave the sides of the hood,
    // beard and chin free to overlap the collar, shoulders and bowstring.
    for (let y = -50; y <= -24; y++) {
      const crown = y <= -35;
      for (let x = crown ? -18 : -4; x <= (crown ? 18 : 7); x++) {
        const i = origin + y * W + x;
        if (crown && !face[i]) continue;
        if (!face[i] || dressed[i] !== face[i]) {
          const where = `${id} frame ${frame} ${JSON.stringify(motion)} at head pixel (${x}, ${y})`;
          assert.ok(face[i], 'Hole in face: ' + where);
          assert.equal(dressed[i], face[i], 'Covered head detail: ' + where);
        }
      }
    }
  }
  function strike(frame, motion) {
    if (frame === sprite.idle[0]) return; // Recovery can reuse the idle pose.
    check(frame, motion);
    sprite.aimFrames?.[frame]?.forEach((i, j) => check(i, { ...motion, aim: [-2, -1, 1, 2][j] }));
    if (sprite.bashFrames) check(sprite.bashFrames[frame], { ...motion, bash: true });
  }
  sprite.idle.forEach((frame, idle) => check(frame, { idle }));
  sprite.walk.forEach((frame, step) => check(frame, { step }));
  sprite.attack.forEach((frame, attack) => {
    strike(frame, { attack });
    sprite.attackWalk[attack].forEach((moving, step) => strike(moving, { attack, step }));
  });
});
