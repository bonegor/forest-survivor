import { nativeFrame, W, H } from '../../eanasir-source/native-model.mjs';

export function shiftHeroLegs(frames, sprite, dx) {
  const out = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (dx === 0) return out;
  if (![-1, 1].includes(dx) || sprite.w !== W || sprite.h !== H || sprite.walk.length !== 16)
    throw new Error('Expected the Copper Merchant’s 16-pose native statue walk and a one-pixel shift.');

  for (const [step, index] of sprite.walk.entries()) {
    const pose = { phase: step / sprite.walk.length, moving: true };
    const far = nativeFrame({ ...pose, layer: 'farFoot' }).d;
    const near = nativeFrame({ ...pose, layer: 'nearFoot' }).d;
    const skirt = nativeFrame({ ...pose, layer: 'skirt' }).d;
    const legs = near.map((colour, p) => colour || far[p]);
    const indices = [index, ...sprite.attackWalk.map(row => row[step])];

    // The hem follows the gait in every travelling strike. It exposes the
    // shifted feet only from row 53 down. The bust, copper and whip end by 45.
    for (let p = 0; p < legs.length; p++) {
      if (skirt[p]) continue;
      const shifted = legs[p - dx] || 0;
      if (legs[p] === shifted) continue;
      for (const i of indices) {
        if (frames[i].d[p] !== legs[p]) throw new Error('The merchant’s exposed feet differ from the source rig.');
        out[i].d[p] = shifted;
      }
    }
  }
  return out;
}
