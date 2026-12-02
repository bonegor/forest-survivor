import sheets from '../../assets/field-heroes/index.js';
import { deltaBuffers } from './baked.js';
import { HERO_ART } from './heroes.js';
import { idlePose } from './idle-pose.js';

function layer(source, sheet) {
  let frames;
  return { ...source, gen: () => (frames ??= deltaBuffers(sheet)) };
}

// Keep the original definitions available to reconstruct proposals. Only the
// selected character and its animated menu pose override the live art table.
export const PICKED_HERO_ART = {};
for (const [id, sheet] of Object.entries(sheets)) {
  const source = HERO_ART[id];
  const living = { ...layer(source, sheet.body), ...sheet.motion };
  if (sheet.fall) {
    living.fall = layer(source.fall, sheet.fall);
    if (sheet.wisp) {
      living.fall.wisp = { ...layer(source.fall.wisp, sheet.wisp),
        offsetX: sheet.wisp.offsetX, offsetY: sheet.wisp.offsetY };
    }
  }
  PICKED_HERO_ART[id] = living;
  PICKED_HERO_ART[id + '_pose'] = idlePose(living);
}
