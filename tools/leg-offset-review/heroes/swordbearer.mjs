import { makeBuf } from '../../../public/js/engine/pixels.js';
import { plateStance } from '../../../public/field-studio/art/refined-armoured-gait.js';
import { refineCostumeColours } from '../../../public/field-studio/art/refined-colour.js';

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a Swordbearer offset of -1, 0 or 1.');
  const output = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return output;
  if (sprite.walk.length !== 16 || sprite.w !== 80 || sprite.h !== 64)
    throw new Error('Expected the refined Swordbearer and its sixteen plate poses.');

  const blank = makeBuf(sprite.w, sprite.h);
  for (const [step, walkIndex] of sprite.walk.entries()) {
    // Both greaves, including the hidden steel under the diagonal sword,
    // come from the same five-ink plate rig as the baked main-game frames.
    const legs = refineCostumeColours('swordbearer', plateStance('swordbearer', blank, step));
    const strikes = sprite.attackWalk.slice(7, 17).map(row => row[step]);
    for (const index of [walkIndex, ...strikes]) {
      const current = frames[index].d, shifted = output[index].d;
      for (let i = 0; i < current.length; i++) {
        // The sword, mail skirt, and shield rim all have distinct inks.
        // Keep their foreground pixels wherever they cover either leg.
        if (!current[i] || current[i] === legs.d[i]) shifted[i] = legs.d[i - dx] || 0;
      }
    }
  }
  return output;
}
