import aurelia from '../../../public/field-studio/art/refined-aurelia.js';
import { refineCostumeColours } from '../../../public/field-studio/art/refined-colour.js';
import { bounds, modelFor } from '../../../public/field-studio/art/reforged/rig-pixels.js';
import { reforgedFrame } from '../../../public/field-studio/art/reforged/rig.js';

const id = 'seraph';
const clear = part => ({ ...part, rows: part.rows.map(row => '.'.repeat(row.length)) });
const legs = {
  ...aurelia, wings: [], weapon: null, offhand: null,
  torso: clear(aurelia.torso), head: clear(aurelia.head), arm: clear(aurelia.arm),
};
const wings = { ...legs, wings: aurelia.wings };
const armour = { ...aurelia, wings: [] };
const native = { ...aurelia };

function prepareLayers(standing, anchor) {
  // The rig fits a complete standing figure to the field sheet. Give the
  // separated layers the actual baked height (31 texels from a 33-texel rig).
  modelFor(native).sizes = new Map([[id, { anchor, scale: 1 }]]);
  const drawing = bounds(reforgedFrame(id, native, standing, -1, { idle: 0 }));
  const fitted = bounds(standing);
  const scale = (fitted.b - fitted.t + 1) / (drawing.b - drawing.t + 1);
  const sizes = new Map([[id, { anchor, scale }]]);
  for (const design of [legs, wings, armour]) modelFor(design).sizes = sizes;
  for (const design of [wings, armour]) {
    const model = modelFor(design);
    model.leg = null;
    model.farLeg = null;
  }
}

function inks(design, frame, index) {
  return refineCostumeColours(id, reforgedFrame(id, design, frame, index)).d;
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a one-pixel Seraph offset or zero.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (dx === 0) return result;

  prepareLayers(frames[sprite.idle[0]], sprite.anchorY);
  const moving = new Set([...sprite.walk, ...sprite.attackWalk.flat()]);
  for (const index of moving) {
    const frame = frames[index];
    const back = inks(wings, frame, index);
    const greaves = inks(legs, frame, index);
    const front = inks(armour, frame, index);
    for (let p = 0; p < frame.d.length; p++) {
      if ((front[p] || greaves[p] || back[p]) !== frame.d[p])
        throw new Error(`Seraph's projected layers differ from the main sheet at frame ${index}, pixel ${p}.`);
      const sourceX = p % frame.w - dx;
      const shifted = sourceX >= 0 && sourceX < frame.w ? greaves[p - dx] : 0;
      result[index].d[p] = front[p] || shifted || back[p];
    }
  }
  return result;
}
