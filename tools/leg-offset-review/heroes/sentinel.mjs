import { hexPack } from '../../../public/js/engine/pixels.js';
import maera, { maeraCut } from '../../../public/field-studio/art/refined-sentinel.js';
import { refineCostumeColours } from '../../../public/field-studio/art/refined-colour.js';
import { reforgedFrame } from '../../../public/field-studio/art/reforged/rig.js';
import { bounds, modelFor } from '../../../public/field-studio/art/reforged/rig-pixels.js';

const marker = hexPack('#ff00ff');

function paintPart(part, ink) {
  return { ...part, rows: part.rows.map(row => row.replace(/[^. ]/g, ink)) };
}

function layerDesigns(design) {
  const palette = { ...design.palette, X: 'ff00ff' };
  return {
    // Both arms, both items and the skirt paint over the tagged legs.
    foreground: { ...design, palette, leg: paintPart(design.leg, 'X'), farLeg: paintPart(design.farLeg, 'X') },
    legs: { ...design, head: paintPart(design.head, '.'), torso: paintPart(design.torso, '.'),
      arm: paintPart(design.arm, '.'), weapon: null, offhand: null },
  };
}

const guard = layerDesigns(maera);
const cut = layerDesigns(maeraCut);

function fitToCurrentIdle(frame, anchor) {
  // The field bake fits the 32-row helmet-to-sole model to the cleaned steel
  // Knight reference. The adopted idle records that same 31-row registration.
  const { t, b } = bounds(frame);
  const scale = (b - t + 1) / (1 - maera.head.at[1]);
  for (const design of [guard.foreground, guard.legs, cut.foreground, cut.legs]) {
    modelFor(design).sizes = new Map([['sentinel', { anchor, scale }]]);
  }
}

function paint(design, frame, sourceIndex) {
  return refineCostumeColours('sentinel', reforgedFrame('sentinel', design, frame, sourceIndex)).d;
}

function moveLegs(frame, output, design, sourceIndex, dx) {
  const front = paint(design.foreground, frame, sourceIndex);
  const legs = paint(design.legs, frame, sourceIndex);
  const w = frame.w;
  for (let i = 0; i < front.length; i++) {
    const fixed = front[i] === marker ? 0 : front[i];
    if ((fixed || legs[i]) !== frame.d[i]) {
      throw new Error('Sentinel rig does not reproduce the current ink at source pose ' + sourceIndex);
    }
    if (fixed) continue;
    const x = i % w - dx;
    output.d[i] = x >= 0 && x < w ? legs[i - dx] : 0;
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a one-pixel Sentinel offset or zero.');
  const output = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (dx === 0) return output;
  if (sprite.walk.length !== 16 || !sprite.bashFrames || frames[0].w !== 80 || frames[0].h !== 64) {
    throw new Error('Expected the sixteen 80×64 Ashwood Watchman gait poses and her shield bash.');
  }

  fitToCurrentIdle(frames[sprite.idle[0]], sprite.anchorY);
  const moving = new Set([...sprite.walk, ...sprite.attackWalk.flat()]);
  for (const index of moving) {
    const bash = sprite.bashFrames[index];
    moveLegs(frames[index], output[index], bash == null ? guard : cut, index, dx);
    if (bash != null) moveLegs(frames[bash], output[bash], guard, index, dx);
  }
  return output;
}
