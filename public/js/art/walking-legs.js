import sheets from '../../assets/hero-legs/index.js';
import { deltaSource, frameSource, readFrame } from './baked.js';

// Replace only travelling poses. Reading a recruit's idle must not decode
// both the original and the replacement walking-strike sheets in full.
export function withWalkingLegs(art) {
  const result = { ...art };
  for (const [id, sheet] of Object.entries(sheets)) {
    const source = art[id], revised = deltaSource(sheet);
    const indices = new Map(sheet.indices.map((index, i) => [index, i]));
    const gen = frameSource(sheet.sourceFrameCount, i => {
      if ((source.gen.frameCount ?? source.gen().length) !== sheet.sourceFrameCount)
        throw Error(`${id}: rebuild its walking-leg sheet`);
      return indices.has(i) ? revised.frame(indices.get(i)) : readFrame(source, i);
    });
    result[id] = { ...source, gen };
  }
  return result;
}
