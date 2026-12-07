// Boltguard's 80 × 64 approved walk uses two torso heights. Each span is an
// opening in the native rig's leg-free foreground, starting at row 45. Pants
// and boots can slide through these spans while the coat and crossbow hold.
const openings = [
  [[31, 34]], // y45
  [[31, 32]], // y46
  [[31, 31], [40, 44], [46, 47], [52, 53]], // y47
  [[31, 31], [39, 44], [47, 47], [51, 53]], // y48
  [[31, 31], [38, 45], [47, 53]], // y49
  [[31, 31], [37, 45], [48, 53]], // y50
  [[31, 31], [36, 46], [48, 53]], // y51
  [[31, 32], [35, 46], [48, 53]], // y52
  [[31, 53]], // y53
  [[31, 53]], // y54
  [[31, 53]], // y55
];
const bob = [1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1];

// Moving a leg under a translucent hem or stock reveals a few hidden texels.
// These exact composites come from buildGroundedWalk('boltguard', …) at native
// offsets -1 and +1. A byte pair locates the texel in the 23-wide box at
// (31, 45) and indexes its packed RGBA colour.
const edgeColours = [
  0xfc5b5051, 0xfc220f0f, 0x00000000, 0xff3d211d, 0xfd4b312a, 0xf5210709, 0xfc273a61, 0xfc2a4377,
  0xfd593f37, 0xfd200a0d, 0xfc1f223a, 0xfd1d0809, 0xfc293a66, 0xff412622, 0xfc242f55, 0xfd1b090d,
  0xfd28110d, 0xfc73564c, 0xfd1e192a, 0xfb250f0f, 0xfd452d28, 0xfc1d2139, 0xff593d38, 0xa3220911,
  0xfd6b4c45, 0xfb1c090b, 0xf9412825, 0xfc273861, 0xff1c090a, 0xfc180609, 0xfc593f37, 0xfd594f53,
  0xfd221110, 0xfd242948, 0xf71c090a, 0xfc1a0709, 0xfc271010, 0xfd1f0709, 0xfc191727, 0xfc1c0809,
  0xfc202744, 0xfd907169, 0xfc20111a, 0xfd6b4d45, 0xb01e0d0e, 0xfc201b29, 0xfd90726b, 0xfc19080b,
  0xfd21090b, 0xfd0d0000, 0xfd1b0809, 0xfd6b4b45, 0xfd482d26, 0xfd442b27, 0xfd220809, 0xfc232a49,
  0xfc212849, 0xfd4b2f2a, 0xfd442b26, 0xfc283863, 0xfc25335a, 0xfc213058, 0xfd452b27, 0xfd72564d,
  0xfd2a4577, 0xff260f0f, 0xfc212a4a, 0xfc263660, 0xfc232a46, 0xff6b4a44, 0xfd26212c, 0xfd230a0b,
  0xfb261b23, 0xfc202846, 0xfd252234, 0xfd1b1b2d, 0xfc23335b, 0xfd1f2644, 0xfd73554c, 0xfe240f12,
  0xfc242a45, 0xfd22131f, 0xfc1b080a, 0xf918090c, 0xfd412926, 0xfc1f0608, 0xfb1d1a2d, 0xfd1d080d,
  0xfd72544b, 0xfd21070b, 0xfd3f2925, 0xfd1f1018, 0xfc17080a, 0xfa1a0709, 0xfd200e16, 0xfc1d1a2c,
  0xfd210f0e, 0xfd171420, 0xfb1f1623, 0xfc1f1e30, 0xfc222843, 0xfc212641, 0xf918090b, 0xfc293964,
  0xfd3f3337, 0xfd211422, 0xfc1c070a, 0xfc304f88, 0xfd22192c, 0xfc1f1a2e, 0xfd201627, 0xfc273a65,
  0xfd6c4d45, 0xfc1e2440,
];
const coatEdges = [
  ['OQA6AVICYwNpBGsFgQaYB5kImgmiCqMLsAyxDccOyA8=', 'O0VORmRGa0dsRnpIgwaQSZpKm0umTLIMvE3IHMkO'],
  ['OQA6AVICaRBqEYESghOMFJgVmRaaF6QYsBmxGscbyBw=', 'O0VORmQCak5rNnoCgk+DEpBQmRaaUZtSplOxVLIZvCHJGw=='],
  ['IwE7AlICagKBHYIemQKwAg==', 'JEU3Rk0CU05rQXhVeVaCCINXjwKaDbEc'],
  ['IwE7AlICagKBAg==', 'IgAkRTdGU1hrQYIW'],
  ['Ih8jATsCUxFqAg==', 'IyAkRTdGVFlrQQ=='],
  ['Ih8jAVISUxFqAoEC', 'IyAkRTdGPUZTP1RZa0GCCA=='],
  ['HyAjATsCUgJqAoECmQKwIbEi', 'JEU3RlNYa0GCFppasRyyIQ=='],
  ['OgFSAmkjahGBJIITjyWYJpoXsCfHKMgc', 'O0VORmQCaj9rNnoCgySQAppbm0amArFUsifID8ko'],
  ['OgFSAmkCgQKOKZgqmQiaF6QrsCzHLQ==', 'O0VORmQCalh6XIJBj1WQXZpem0amX7FUsiy8RsgPyS0='],
  ['NiA6AVICji6YAqQrsALHL8gi', 'OmA7RU5GZGF6Yo4ukGOZFqZksVq8Zckv'],
  ['IwE7Ancp', 'JEU3Rk0CYwJ4VXlm'],
  ['Ih8jATsCUgI=', 'IyAkRTdGU04='],
  ['IwE7AlIwUxFqMWsTgTKCHpkC', 'IgAkRTdGU05UNmwxgwmaWg=='],
  ['IgAkMzs0UjVUNlUCajeBOIIWgxeZArAC', 'IgAlQTdGPTRTWFQ2VWdWaGw3g2mEapoNsRw='],
  ['IgAkMzs5UjpUNlUCaiiBO4IIgwmZPJoasD2xHA==', 'JUE3Rj05TQJTTlQ2VWtWaGwoggiDbIRtmzyyPQ=='],
  ['OQA7M1IQaT5qP2s2bAKBQIJBjyWYQpkWmgmwQ8dE', 'PEFORlQQZAJrNmxnbWiDQJACmm6bb6RwpnGxWrJDyBzJRA=='],
];

function registerWalk(frame, output, phase, dx) {
  for (let y = 46; y <= 55; y++) {
    for (const [left, right] of openings[y - bob[phase] - 45]) {
      const start = left + Math.max(0, dx), end = right + Math.min(0, dx);
      for (let x = start; x <= end; x++) {
        const p = y * frame.w + x;
        output.d[p] = frame.d[p - dx];
      }
    }
  }
  const bytes = atob(coatEdges[phase][dx < 0 ? 0 : 1]);
  for (let i = 0; i < bytes.length; i += 2) {
    const position = bytes.charCodeAt(i);
    const x = 31 + position % 23, y = 45 + Math.floor(position / 23);
    output.d[y * frame.w + x] = edgeColours[bytes.charCodeAt(i + 1)];
  }
}

function registerStrike(frame, output, walk, registered, phase, dx) {
  // Each attack draws its own aim pose above row 48 and its own crossbow
  // underside on row 48 from x48 onwards. Elsewhere only exposed legs move.
  for (let y = 48; y <= 55; y++) {
    const right = y === 48 ? 47 : 52;
    for (let x = 31; x <= right; x++) {
      const p = y * frame.w + x;
      if (frame.d[p] === walk.d[p]) output.d[p] = registered.d[p];
    }
  }
  // The travelling attacks expose two edge texels hidden by the resting pose.
  if (phase === 0 && dx === -1) output.d[52 * frame.w + 32] = 0xfc1f223a;
  if (phase === 15 && dx === 1) output.d[49 * frame.w + 48] = 0xfc1c070a;
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Boltguard leg offset must be -1, 0 or 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  if (frames[0].w !== 80 || frames[0].h !== 64 || sprite.walk.length !== bob.length || sprite.attackWalk.length !== 6)
    throw new Error('Expected the sixteen approved Boltguard walk poses and six crossbow beats.');

  for (const [phase, index] of sprite.walk.entries()) {
    registerWalk(frames[index], result[index], phase, dx);
    for (const attack of sprite.attackWalk) {
      const strike = attack[phase];
      registerStrike(frames[strike], result[strike], frames[index], result[index], phase, dx);
    }
  }
  return result;
}
