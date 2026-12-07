export const note = 'Shadow floats. The offset previews move the two hanging robe panels below the gauntlet.';

export function shiftHeroLegs(frames, sprite, dx) {
  const flying = new Set(sprite.walk);
  return frames.map((frame, index) => {
    const { w, h, d } = frame;
    const shifted = d.slice();
    if (dx && flying.has(index)) {
      // The forward gauntlet follows the torso as it bobs. Its bottom gives
      // the same garment seam on each pose. The long scarf trails past x27.
      const centre = Math.floor(w / 2);
      const gauntletX = centre + 14;
      let seam = h;
      while (seam > 0 && (d[(seam - 1) * w + gauntletX] >>> 24) < 128) seam--;
      const left = centre - 13;
      const right = centre + 10;
      for (let y = seam; y < h; y++) {
        const start = y * w + left;
        const end = y * w + right + 1;
        shifted.fill(0, start, end);
        shifted.set(d.subarray(start, end), start + dx);
      }
    }
    return { ...frame, d: shifted };
  });
}
