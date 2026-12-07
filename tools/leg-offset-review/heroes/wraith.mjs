export const note = 'Wraith hovers. The alternatives shift the long violet shroud and its shorter front fold beneath the dagger hand.';

export function shiftHeroLegs(frames, sprite, dx) {
  const travel = new Set(sprite.walk);
  return frames.map((frame, index) => {
    const { w, h, d } = frame;
    const shifted = d.slice();
    if (dx && travel.has(index)) {
      // On the approved 80 x 64 art, x52 crosses the rigid front wrist.
      // Its underside follows the body's bob while the rear blade lags.
      const wristX = 52;
      let wristY = h - 1;
      while (wristY >= 0 && (d[wristY * w + wristX] >>> 24) < 128) wristY--;

      for (let y = wristY + 1; y < h; y++) {
        const row = y * w;
        // The shroud runs down-left behind the rear blade. Keep the blade's
        // dark rim and the separate trailing flap through their last row.
        const rearFlap = d.subarray(row + 28, row + 35).some(colour => colour >>> 24);
        const left = Math.max(42 - (y - wristY), rearFlap ? 36 : 35);
        for (let x = left; x <= wristX; x++) {
          shifted[row + x] = d[row + x - dx];
        }
      }
    }
    return { ...frame, d: shifted };
  });
}
