import { packedPalette } from './palette.js';
import { cloneBuf } from '../engine/pixels.js';
import { idlePose } from './idle-pose.js';
import { frameSource, readFrame } from './baked.js';

const cloth = packedPalette();

// Relative to the near eye. The back folds inwards from the temple to the
// nape. Dots cut away the sheet's silver hair inside that silhouette.
const hood = [
  [-3, '34'],
  [-5, '..432334'],
  [-6, '...43222334'],
  [-7, '...4322221134'],
  [-7, '..43222211334'],
  [-7, '..43221113334'],
  [-7, '..432214'],
  [-7, '..43234'],
  [-6, '.43234'],
  [-5, '.4334'],
  [-4, '.434'],
];

function eyePosition(frame) {
  // Sylva turns her head on the draw and lifts it on the passing footfall.
  // Her blue irises stay registered through both motions.
  for (let y = 32; y <= 35; y++) {
    for (let x = 37; x <= 39; x++) {
      const c = frame.d[y * frame.w + x];
      if ((c >>> 16 & 255) - (c & 255) > 48) return { x, y };
    }
  }
  throw new Error('Missing Trailblazer eye registration');
}

function fitHood(frame, drawing) {
  const { x, y } = eyePosition(frame);
  const out = cloneBuf(frame);
  for (const [row, [offset, stitches]] of hood.entries()) {
    const py = y - 8 + row;
    for (let k = 0; k < stitches.length; k++) {
      const px = x + offset + k, index = py * frame.w + px;
      const key = stitches[k];
      // The back fletch lies against the hair on the draw. Preserve its
      // warm feathers and shaft as the silver around them tucks inside.
      if (key === '.' && py >= y - 1) {
        const c = frame.d[index];
        if ((c & 255) > (c >>> 16 & 255) + 8) continue;
      }
      out.d[index] = key === '.' ? 0 : cloth[key];
    }
  }
  // The outer edge of the opening turns away as her gaze follows the arrow.
  const farTemple = drawing ? x + 3 : 42;
  out.d[(y - 2) * frame.w + farTemple] = cloth['3'];
  out.d[(y - 2) * frame.w + farTemple + 1] = cloth['4'];
  return out;
}

// The Trailblazer's sprite `trail` (her approved sheet, approved-heroes.js) with the hood fitted
// over every frame, as `art`, and its menu pose, as `pose`. The frames are hooded on first use.
export function hoodedTrail(trail) {
  const draws = new Set([...trail.attack, ...trail.attackWalk.flat()]);
  const art = {
    ...trail,
    gen: frameSource(trail.gen.frameCount ?? trail.gen().length,
      i => fitHood(readFrame(trail, i), draws.has(i))),
  };
  return { art, pose: idlePose(art) };
}
