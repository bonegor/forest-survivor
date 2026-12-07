// Native boot ownership from the Necromancer's two source textures, projected by
// tools/animation-round/robed-walk.mjs at the production gait's 16 phases.
// Each [y, x0, x1] span samples the visible ink directly from the current cel.
// [x, y, colour] restores a boot texel covered by the hem in this specific pose
// that either one-pixel translation can expose. Colours use engine RGBA packing.
const boots = [
  { rows: [[53, 47, 48], [54, 34, 36], [54, 46, 50], [55, 32, 37], [55, 46, 52]],
    hidden: [[34, 53, 0xff241118], [46, 53, 0xff130005], [32, 54, 0xff1a060c], [33, 54, 0xff211118]] },
  { rows: [[53, 36, 36], [54, 34, 38], [54, 44, 49], [55, 44, 50]],
    hidden: [[35, 53, 0xff353443], [45, 53, 0xff040304], [33, 54, 0xff0e0206]] },
  { rows: [[53, 36, 39], [53, 43, 44], [54, 40, 40], [54, 43, 47], [55, 43, 49]],
    hidden: [[35, 53, 0xff0d0003]] },
  { rows: [[52, 37, 40], [53, 38, 42], [54, 41, 45], [55, 41, 47]],
    hidden: [] },
  { rows: [[52, 39, 43], [53, 39, 41], [54, 39, 43], [55, 39, 45]],
    hidden: [] },
  { rows: [[52, 42, 46], [53, 37, 39], [53, 42, 45], [54, 37, 41], [55, 37, 43]],
    hidden: [[43, 51, 0xff160309]] },
  { rows: [[53, 37, 37], [53, 44, 46], [53, 49, 49], [54, 35, 40], [55, 36, 41]],
    hidden: [[36, 53, 0xff040304], [47, 53, 0xff4e5267], [48, 53, 0xff0c0001]] },
  { rows: [[53, 46, 46], [53, 49, 49], [54, 35, 38], [54, 46, 51], [55, 34, 40]],
    hidden: [[47, 53, 0xff291d25], [48, 53, 0xff333242], [34, 54, 0xff1a0c10]] },
  { rows: [[54, 34, 36], [54, 46, 50], [55, 32, 38], [55, 46, 52]],
    hidden: [[47, 53, 0xff190c11], [48, 53, 0xff1a060c], [32, 54, 0xff0d0003], [33, 54, 0xff23141b]] },
  { rows: [[53, 36, 36], [53, 46, 46], [54, 34, 38], [54, 45, 48], [55, 45, 50]],
    hidden: [[35, 53, 0xff383544], [33, 54, 0xff150006]] },
  { rows: [[53, 36, 39], [53, 44, 45], [54, 40, 40], [54, 43, 47], [55, 43, 48]],
    hidden: [[35, 53, 0xff221118]] },
  { rows: [[52, 37, 40], [53, 38, 43], [54, 41, 45], [55, 41, 46]],
    hidden: [] },
  { rows: [[52, 39, 44], [53, 40, 41], [54, 39, 43], [55, 39, 45]],
    hidden: [] },
  { rows: [[52, 42, 44], [52, 47, 47], [53, 39, 39], [53, 42, 45], [54, 37, 41], [55, 38, 43]],
    hidden: [[45, 52, 0xff353443], [46, 52, 0xff525a6f]] },
  { rows: [[53, 37, 37], [53, 44, 44], [53, 47, 50], [54, 36, 39], [55, 36, 41]],
    hidden: [[47, 52, 0xff4c4f65], [45, 53, 0xff211319], [46, 53, 0xff16080d]] },
  { rows: [[53, 35, 36], [53, 47, 50], [54, 34, 38], [54, 46, 51], [55, 34, 39]],
    hidden: [[45, 53, 0xb31a060b], [46, 53, 0xff14060b]] },
];

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a one-pixel Necromancer offset or zero.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  if (frames[0].w !== 80 || frames[0].h !== 64 || sprite.walk.length !== boots.length) {
    throw new Error('Expected the 16-pose, 80×64 Necromancer gait.');
  }
  // The moving casts use the same feet and hem as the corresponding walk cel.
  for (const sequence of [sprite.walk, ...(sprite.attackWalk ?? [])]) {
    for (const [step, index] of sequence.entries()) {
      const { w, d } = frames[index];
      const out = result[index].d;
      const { rows, hidden } = boots[step];
      const bootPixels = new Map();
      for (const [y, left, right] of rows) {
        for (let x = left; x <= right; x++) {
          const at = y * w + x;
          bootPixels.set(at, d[at]);
          out[at] = 0;
        }
      }
      for (const [x, y, colour] of hidden) bootPixels.set(y * w + x, colour);
      for (const [at, colour] of bootPixels) {
        // The surviving foreground covers a boot whenever it crosses the hem.
        if (!out[at + dx]) out[at + dx] = colour;
      }
    }
  }
  return result;
}
