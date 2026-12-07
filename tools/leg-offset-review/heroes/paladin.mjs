import { makeBuf } from '../../../public/js/engine/pixels.js';
import { plateStance } from '../../../public/field-studio/art/refined-armoured-gait.js';
import { refineCostumeColours } from '../../../public/field-studio/art/refined-colour.js';

// The marshal's greaves are painted first. Her coat, shield, hand and blade
// overwrite them. None of those foreground inks shares the five greave inks.
// Render the suit over clear air to recover both complete legs behind them.
function shiftPlate(frame, output, leg, dx) {
  for (let at = 0; at < frame.d.length; at++) {
    const colour = frame.d[at];
    if (!colour || colour === leg.d[at]) output.d[at] = leg.d[at - dx] || 0;
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a one-pixel Paladin offset or zero.');
  const output = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (dx === 0) return output;
  if (sprite.walk.length !== 16 || frames[0].w !== 80 || frames[0].h !== 64)
    throw new Error('Expected the sixteen 80×64 Pilgrim Marshal walk poses.');

  const blank = makeBuf(frames[0].w, frames[0].h);
  const legs = sprite.walk.map((_, step) => refineCostumeColours('paladin', plateStance('paladin', blank, step)));
  const shift = (index, step) => shiftPlate(frames[index], output[index], legs[step], dx);
  sprite.walk.forEach(shift);
  // The ten sword beats from the wind-up crest to the closing guard use this
  // same plate rig. The last timeline entry points back to the walking poses.
  for (const row of sprite.attackWalk.slice(7, 17)) row.forEach(shift);
  return output;
}
