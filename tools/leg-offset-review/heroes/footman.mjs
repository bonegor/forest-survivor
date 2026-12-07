// The approved Footman has separate leg textures. His first travelling attack
// exposes their whole lower half, including the greaves hidden by the resting
// sword. The upper texels and the blended foreground edges below come from
// grounded-walk.mjs rendered at native x offsets 0, -1 and +1.
// Each pose has three lists of (position, palette index) byte pairs: the
// hips above row 48, the backward shield/sword edge, and the forward edge.
// Positions lie in a 23-wide box starting at (32, 45).
const colours = [
  0x00000000, 0xff2c2025, 0xff190110, 0xff180010, 0xff13010e, 0xfffdfdfd, 0xfffefefe, 0xff220816,
  0xff0a0203, 0xffc5a6a4, 0xff200716, 0xffcaaaa6, 0xff1e0414, 0xffc8a8a6, 0xfffdfcfd, 0xff11040b,
  0xff18040f, 0xffc0a19f, 0xfffbf8fa, 0xff1b0313, 0xffd4b9b8, 0xffc5a6a7, 0xff4e3236, 0xffc8aba8,
  0xff1b0112, 0xff170110, 0xe40f030a, 0xffc2a4a3, 0xff180111, 0xff0c0305, 0xff210718, 0xffb09598,
  0xff18010f, 0xff1a0112, 0xfff2eaec, 0xff280e1a, 0xff866062, 0xff11000a, 0xff1c0216, 0xff5a383c,
  0xffc2a3a1, 0xfffcfbfa, 0xff220c17, 0xff735357, 0xff12010d, 0xff56373a, 0xffc7a9a8, 0xff1f0613,
  0xff1a0212, 0xffc2a2a0, 0xffbd9d9b, 0xff0f0009, 0xffc1a6a5, 0xff795b5e, 0xff11010c, 0x94180915,
  0xffc6a7a4, 0xffc3a6a6, 0xffc7a7a7, 0xff3b1d2a, 0xffc6a7a8, 0xffc2a6a6, 0xfff9f5f6, 0xffb19598,
  0xff1e0314, 0xff1e070d, 0xff1a0111, 0xff1d0214, 0xff210217, 0xffc5a5a7, 0xff10020d, 0xffc9a9a6,
  0xffcbacaa, 0xffc09f9e, 0xfffaf7f7, 0xffcbaaa9, 0xffd3c3c4, 0xff19040f, 0xfff6f3f5, 0xff0e0108,
  0xff3c1d2b, 0xff12020d, 0xffc2a5a4, 0xfffbf8f8, 0xff210914, 0xff190211, 0xff1f0115, 0xe2170613,
  0xff2c0e19, 0xffc5aaa9, 0xffb49291, 0xff1b0214, 0xff1e0e1a, 0xff150110, 0xff1e0215, 0xff0f010a,
  0xffb49792, 0xffb79997, 0xff855f60, 0xff2b0b19, 0xce1a020f, 0xff29111a, 0xffcab1b1, 0xffebe2e3,
  0xffb49491, 0xff603b3f, 0xff200217, 0xffbb9a9a, 0xff13040f, 0xfff5f5f6, 0xff1c0711, 0xfffbf7f9,
  0xfff3f3f4, 0xffc0a1a0, 0xffc3a7a6, 0xff1f0416, 0xa01d0615, 0xff0e010a, 0xff805c5e, 0xff805f5e,
  0xff855f61, 0xff11040c, 0xff3d2126, 0xffeadde0, 0xffcfb7b7, 0xffb49190, 0xff48292f, 0xff1f0214,
  0xff190511, 0xff1d0111, 0xff12010c, 0xff8e6a6b, 0xff886263, 0xff6e4a50, 0xff14000c, 0xff4e3136,
  0xff13000d, 0xff1a0113, 0xff23101d,
];
const posePixels = [
  ['NQE2ATcCOAM5BA==', 'OQVTBmYHaAhrCYEKhAucDA==', 'NQ06Dk0PThBQEVMFVBJmB2cTaRRsFYAWgQqFFw=='],
  ['NQE2ATcYOBk5Gg==', 'OQVPG1MGZgdnHGsJ', 'NQ06Dk0PThBQEVQSZgdnE2gdbBWBHoMf'],
  ['HgEfASAgISE1IjYjNyQ4JTkmOic7ATwB', 'ISg3EDwGUBxUCQ==', 'Hg0iKTYPNxA4FT0STypRHVUV'],
  ['HgEfASACNSI2IzcrOCw5IDotOwE8AQ==', 'IC43EDwGTy9QMFEIVAk=', 'Hg0hMTYPNxA4FT0STypQMFEIVRU='],
  ['HgEfASAgISE1IjYjNzI4MzkmOwE8AQ==', 'ISg3EDkROjQ8Bk8vVAk=', 'Hg0iKTYPNxA4FTo0PRJPKlAwUhRVFWwf'],
  ['HgEfATUiNiM3NTg2OTc7ATwB', 'Hzg3EDg5ORE6NDwGTy9QAlU6ah5rO20L', 'Hg0gPDYPNxA4FTo9PRJPKlAwUhRWPms7bD9uF4VA'],
  ['HgEfATUiNkE3QjhDOwE8AT0BPgE/M0BE', 'Hzg4RTo0QEZXBmoebUduSIUM', 'Hg0gPDYPOUlPB1AcUhRWSms7bktvTIUv'],
  ['NQE2AQ==', 'NjhOTVE0VU5WT1dGbT5uBoJQhEeFSJwM', 'NQ03PE0PTxtWT1dRZgdnHGkUbgWDH4VLhkycLw=='],
  ['NQE2AQ==', 'NjhOTVE0UwZsOm0+bgaFSJwM', 'NQ03PE0PT1JUEmkUbT5uBoZMnC8='],
  ['NQE2AQ==', 'NjhOTVE0UwZtU4EehUicDA==', 'NQ03PE0PTxtUEmZUZxxpFG4OhkycLw=='],
  ['HgEfATUiNiM3VTgZOwE8AQ==', 'Hzg4RTo0PAZPL1ACVAk=', 'Hg0gPDYPOUk9Ek8qUDBSFFUVbB+FQA=='],
  ['HgEfASBWITYiVzUiNlg3WThaOUE6WzsBPAE=', 'IgU4GzwGUBxUCQ==', 'Hg0jDjYPNxA5ET0SUR1VFWwf'],
  ['CFwJGQpdC14eAR9fIGAhYSJiI2MkZDUiNmU3ZjhnOWg6aTtqPAE=', 'B2sLbB84IikkbTduOUk8BlEIVAk=', 'CG8eDSA8IwUkcDYPNxA5cTpyPRJPL1IUVRU='],
  ['CC8JQwoEC3MMdB4BH3UgdiF3IngjeTUiNno3ezh8OX06fjt/PAE=', 'B2sLbCIpIwY2DzeAOUk8BlEIVAk=', 'CG8eDSMFJHA2DzcQOnI9ElUVaRZsHw=='],
  ['HgEfASCBIYIiITUiNlg3gziEOYU6hjs3PAE=', 'IgU6PTwGTwdQHFQJaYdsPw==', 'Hg0jDjYPNxA5ETwFPRJPB1ATUR1VFWmHah5tR4VA'],
  ['NQE2ATeBOIg5iTqK', 'OgZQSVMGZgdoCGw6gBaCO4QLnAw=', 'NQ07cE0PThBRclQSZgdnE2kUbT6AFoEKgz+FF5wv'],
];

function paintRecordedPixels(frame, encoded) {
  const bytes = atob(encoded);
  for (let i = 0; i < bytes.length; i += 2) {
    const position = bytes.charCodeAt(i);
    const x = 32 + position % 23;
    const y = 45 + Math.floor(position / 23);
    frame.d[y * frame.w + x] = colours[bytes.charCodeAt(i + 1)];
  }
}

function completeLegs(stride, step) {
  const legs = { w: stride.w, h: stride.h, d: new Uint32Array(stride.d.length) };
  for (let y = 48; y <= 55; y++) {
    const begin = y * stride.w + 33;
    legs.d.set(stride.d.subarray(begin, begin + 21), begin);
  }
  paintRecordedPixels(legs, posePixels[step][0]);
  return legs;
}

function moveWalk(frame, output, legs, step, dx) {
  for (let y = 45; y <= 55; y++) {
    for (let x = 32; x <= 54; x++) {
      const p = y * frame.w + x;
      if (!frame.d[p] || frame.d[p] === legs.d[p]) output.d[p] = legs.d[p - dx];
    }
  }
  // The source sword and shield have partially transparent edge texels.
  // Each position keeps its original foreground over the newly exposed leg.
  paintRecordedPixels(output, posePixels[step][dx < 0 ? 1 : 2]);
}

// The two thrusts have a lowered waist. Keep each belt attachment fixed and
// run its short original plate contour to the registered hip underneath.
function joinThrustHips(frame, strike, step, dx) {
  const scale = 3 / 26;
  const bob = [1, 1, 0, 0, 0, 0, 0, 1][step % 8];
  const edges = strike.d[46 * frame.w + 42];
  const middle = strike.d[47 * frame.w + 41];
  const light = strike.d[46 * frame.w + 40];
  for (const [ax, ay, modelX, modelY] of [[42, 45.5, 141, 207], [35.5, 43.5, 88, 198]]) {
    const bx = 40 + (modelX - 86) * scale + dx;
    const by = 56 + (modelY - 272) * scale + bob;
    const vx = bx - ax, vy = by - ay, length = Math.hypot(vx, vy);
    for (let y = Math.floor(ay - 1); y <= Math.ceil(by + 1); y++) {
      for (let x = Math.floor(ax - 2); x <= Math.ceil(bx + 2); x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay;
        const along = (px * vx + py * vy) / (length * length);
        const across = (-px * vy + py * vx) / length;
        const p = y * frame.w + x;
        if (along < 0 || along > 1.1 || Math.abs(across) > 1.25 || frame.d[p] >>> 24 >= 128) continue;
        frame.d[p] = Math.abs(across) > 0.85 ? edges : across < 0 ? light : middle;
      }
    }
  }
}

function moveStrike(strike, output, legs, attackStep, step, dx) {
  const thrust = attackStep === 3 || attackStep === 4;
  for (let y = 43; y <= 55; y++) {
    for (let x = 32; x <= 54; x++) {
      const p = y * strike.w + x;
      const colour = strike.d[p], leg = legs.d[p - dx];
      if (y < 48) {
        const openWaist = y >= 44 && colour >>> 24 < 128 && leg >>> 24 >= 128;
        const thrustThigh = thrust && y >= 44 && x < 37;
        output.d[p] = openWaist || thrustThigh ? leg : colour;
      } else {
        // As in the original attack compositor, exposed metal to the right of
        // the hips belongs to the active weapon. It stays above the greaves.
        const r = colour & 255, g = (colour >>> 8) & 255, b = (colour >>> 16) & 255;
        const brightest = Math.max(r, g, b);
        const metal = x > 49 && colour >>> 24 && brightest > 100 && brightest - Math.min(r, g, b) < 85;
        output.d[p] = metal ? colour : leg;
      }
    }
  }
  if (thrust) joinThrustHips(output, strike, step, dx);
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Footman leg offset must be -1, 0 or 1.');
  const result = frames.map(f => ({ ...f, d: f.d.slice() }));
  if (!dx) return result;
  if (sprite.walk.length !== 16 || sprite.attackWalk.length !== 8 || frames[0].w !== 80 || frames[0].h !== 64)
    throw new Error('Expected the sixteen 80×64 approved Footman walk poses and eight strikes.');

  for (const [step, index] of sprite.walk.entries()) {
    const legs = completeLegs(frames[sprite.attackWalk[0][step]], step);
    moveWalk(frames[index], result[index], legs, step, dx);
    for (const [attackStep, row] of sprite.attackWalk.entries()) {
      moveStrike(frames[sprite.attack[attackStep]], result[row[step]], legs, attackStep, step, dx);
    }
  }
  return result;
}
