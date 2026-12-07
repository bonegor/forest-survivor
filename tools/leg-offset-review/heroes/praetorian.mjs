// Native Praetorian leg layers from the approved grounded model in animation-round.
// The overhead strike (beat 3) exposes both legs below row 48. The row bounds
// are the union of the two leg meshes, excluding the cape visible to their left.
const legExtents = [
  [34, 38], [34, 40], [34, 42], [33, 43], [32, 43],
  [30, 43], [28, 44], [29, 44], [28, 45], [28, 46],
];

// Each pair records the two hip rows hidden beneath the standing sword and
// shield. The first letter sits at native x34, y46 or y47.
const hipInks = [
  0xfe2a1d2b, 0xfd765b61, 0xfd030000, 0xfdfdfdfd, 0xfc010000, 0xfdf8f2f4, 0xfdf4f2f3,
  0xfb020207, 0xfc2a1f33, 0xfd3a252e, 0xfa080405, 0xf3040102, 0xfc040009, 0xf7050003,
  0xca170b14, 0xfd2e1e2c, 0xfc5d4149, 0xfb351d26, 0xfb050002, 0xfc100108, 0xe5080304,
];
const hipRows = [
  ['', 'AA'],
  ['', 'AA'],
  ['AA', 'BBA.AAA'],
  ['AA', 'BBC.ADA'],
  ['AA', 'BBE.AAA'],
  ['AA', 'BB..AAF'],
  ['AA', 'BB..AAG'],
  ['', 'AA'],
  ['', 'AA'],
  ['', 'AA'],
  ['AA', 'BB..AAA'],
  ['AA', 'BBC.AAA'],
  ['AAH', 'BBIJKLA'],
  ['AAMNO', 'BBPQRSA'],
  ['AA', 'BBTUAAA'],
  ['', 'AA'],
];

// When a leg crosses a translucent weapon edge, the ground model composites
// the stationary edge over the new texel and maps the result to its own palette.
// These are the exact mixed texels from buildGroundedWalk with legOffsetX -1/+1.
// Each byte pair gives the position in the 21×10 ankle/hip window and its ink.
const edgeInks = [
  0xff0aaffd, 0xfdfcf6fa, 0xfff1e6eb, 0xfff0e1ea, 0xfffaf4f9, 0xff03030c, 0xff060001, 0xff010101,
  0xffe6cedb, 0xff07023c, 0xff060408, 0xff080a0a, 0xffe6ccd9, 0xfdedd7e1, 0xff211217, 0xfdeddde4,
  0xff050009, 0xfdecd3dd, 0xfd060002, 0xfc382020, 0xfc087ccd, 0xfa000000, 0xfffbfbfb, 0xfdefdbe0,
  0xfc1e1631, 0xffecd7e1, 0xff050206, 0xff090c0c, 0xffecd6e1, 0xfffdfdfd, 0xfd322628, 0xff030202,
  0xffe8d7de, 0xfffafaf9, 0xff070608, 0xffe9cfdc, 0xfff5e7ee, 0xff110409, 0xff070102, 0xff0d0008,
  0xfd0c95e9, 0xfd3f2425, 0xff000000, 0x9805050a, 0xfdf2e2eb, 0xff050307, 0xfde8cedb, 0xff1f0f15,
  0xfd070808, 0xfde8d7df, 0xfd060109, 0xfc087dcf, 0xff06023b, 0xff080609, 0xff080b0b, 0xffe7cedb,
  0xffebd4df, 0xfc32252e, 0xff020101, 0xffe6d5dd, 0xfdecdbe3, 0xfd080109, 0xff0995e7, 0xfd412526,
  0xff0b0d0d, 0xfd382d36, 0xfd010000, 0xffe6cfdc, 0xff070408, 0xffedd6e1, 0xff010000, 0xfd000407,
  0xff1a0c11, 0xfdfcfbfb, 0xff251419, 0xff070808, 0xff14080d, 0xfdf3e8ed, 0xff04040d, 0xfc000000,
  0xfa040206, 0xfdffffff, 0xfd050508, 0xfdedd8e3, 0xff0a0a0f, 0xff170a0f, 0xfd0b090e, 0xfa05013b,
  0xffecdae3, 0xfc402425, 0xff0a0306, 0xfffbf9fa, 0xff100308, 0xfd382021, 0xff02070b, 0xfc060001,
  0xfdf8e9f0, 0xfd03030c, 0xfffbfafa, 0xffefe5e9, 0xfd0b96e9, 0xffead2de, 0xff040208, 0xffebd0dd,
  0xfd3f2527, 0xfd000000, 0xaa03060c, 0xfd100408, 0xfd050208, 0xfd0c0b11, 0xfc070a0a, 0xfb13090d,
  0xff000507, 0xff322227, 0xfdfdfdfc, 0xff020202, 0xffedd8e3, 0xfd030001, 0xff21161c, 0xff010001,
  0xff08080a, 0xff1299e4, 0xfffbf4fa, 0xfffcf9fa, 0xffeddde3, 0xfd07020b, 0xff0c0109,
];
const edgePixels = [
  ['GwAdATICMwM0BEUFRwZIB0kIXQleCl8LYAxhDXQOeA+MEI4RpBK6E84U0BU=', 'HhYxFzMDNARGGEcGSAdKGV4aXxthHGIddB51H3cgeSGNIo4jjySjJaQmpSe3KLkpzCrRKw=='],
  ['GwAdATICMyw0BEUFSCpJCF4tYC50L3YwdzGMMs4z', 'HhYxFzMDNARGGEcGShldNF41XzZgN2E4dDl1Onc7eDyMPY0KoyW3Prk/zhQ='],
  ['BgAIAR0CHiwfBDAFMgYzKkkaSkBLLl9BYEI=', 'CRYcFx4DHwQxGDIGMwc0Q0g0SURKNksMTEVfDmBGYQuiPrcHzUc='],
  ['BgAIAR0CHiwfBDAFMyo0QzUcSRpLLl9IYEI=', 'CRYcFx4DHwQxGDIGNEM1HDZJSDRJNUo2TDhfSmFL'],
  ['BgAIAR0CHiwfBDAFMgYzKjRDNRw2HUg0SRpLCEwNX0xhMA==', 'CRYcFx4DHwQxGDIGMwc0QzUcSDRJNUw4TR1fL2I7dxA='],
  ['BgAIAR1NHwQwTjIGM080QzUcSDRJUEoLSwxOUWBGZEl4Ug==', 'CRYcFx4DMRgzBzRDNVM5VEkKSgtLLkwcX1VhMGI7eSM='],
  ['BgAIAR1NHwQwTjIGM080IzUcOVZIV0oLSwxMHGBGY1hkSXkRpFk=', 'CRYcFx4DMRgzBzQINVM2HUgJSRpLLkwcUFphMGNYZFt6JI5cpV0='],
  ['GwAdATJNNAREXkVOR19JQ0ocTlZfC2AMdkt3IHhYeUmOI49gpBK6Ew==', 'HhYxFzMDRWFIB0pTXTRgLmEcZVp3MXhYeWKMMpBjpAalJ7dk'],
  ['GwAdATJNNAREXkVOR19JQ0ocXVdfC2AMY1F1RncgeFh5SYw9jmWPYKQSt2S6E84U0BU=', 'HhYxFzMDRWFIB0pTTlReZmAuYRx2MHhYjmeQY6Unt2S5aMxp0Wo='],
  ['GwAdATJNNAREXkVOR19JQ0ocXVdfC2AMYRxjUXVGeA+NUqNrzjM=', 'HhYxFzMDRWFIB0pTTlRebGAuYRx2MHc7eSGOI6QGuSk='],
  ['BgAIAR1NHwQwTjIGM080QzUcSFdJLUwcTVFfSGIxdzI=', 'CRYcFx4DMRgzBzQINVM5bUgJSRpKbksITh1fb2BCY1h3PXgKoj63Ks1w'],
  ['BgAIAR0CHiwfBDAFMgYzKjRDNRw2HUkaSwhMDV9IYTA=', 'CRYcFx4DHwQxGDIGMwc0QzUcSDRJNUo2TDhNHV9xYjt3EA=='],
  ['BgAJch0CMAUzczRDSAlJCkoLSwhMDV9MYEI=', 'CiocFzEYMgY0QzV0NhZIV0ktShtLN0w4TR1hSw=='],
  ['BgALdR0CHwQwBTNzNEM2YkgJSjZLDEwNXy9hMA==', 'HBcfBDEYMgY0QzV0NhZJUEwcTR1fdmA6Yjt3EA=='],
  ['BgAIAR0CMAUzdzQISS1KC0suYEZiMXcypFm3aQ==', 'CRYcFx4DMRgyBjUZSDRJNUs3TDhfOWF4Y1h4Co4lpV24eQ=='],
  ['GwAdATICNHpFBUocXQlfNmAMYlF0DnU6dkt3O3gPjBCOEaQSuhPOMw==', 'HhYxFzMDRhhHBkt7Xi1hHGMddB51OnZLeHx5IYx9jiOPJKNcpX7MaQ=='],
];

function exposedLegs(overhead, step) {
  const legs = new Uint32Array(overhead.d.length);
  for (const [row, marks] of hipRows[step].entries()) {
    for (let column = 0; column < marks.length; column++) {
      const mark = marks[column];
      if (mark !== '.') legs[(46 + row) * overhead.w + 34 + column] = hipInks[mark.charCodeAt(0) - 65];
    }
  }
  for (let y = 48; y <= 55; y++) {
    const [left, right] = legExtents[y - 46];
    const start = y * overhead.w + left;
    legs.set(overhead.d.subarray(start, y * overhead.w + right + 1), start);
  }
  return legs;
}

function registerWalk(frame, output, legs, step, dx) {
  for (const [row, [left, right]] of legExtents.entries()) {
    for (let x = left - 1; x <= right + 1; x++) {
      const p = (46 + row) * frame.w + x;
      if (frame.d[p] === legs[p]) output.d[p] = legs[p - dx];
    }
  }
  const pairs = atob(edgePixels[step][dx < 0 ? 0 : 1]);
  for (let i = 0; i < pairs.length; i += 2) {
    const position = pairs.charCodeAt(i);
    const x = 27 + position % 21, y = 46 + Math.floor(position / 21);
    output.d[y * frame.w + x] = edgeInks[pairs.charCodeAt(i + 1)];
  }
}

function registerStrike(frames, output, strike, overhead, legs, dx) {
  for (let y = 48; y <= 55; y++) {
    const [left, right] = legExtents[y - 46];
    for (let x = left - 1; x <= right + 1; x++) {
      const p = y * frames[strike[0]].w + x;
      // The traveling attack composites one stationary weapon over every leg
      // pose. Comparing across all sixteen recovers its exact foreground mask,
      // including texels whose ink happens to match a greave on one step.
      if (strike.some((index, step) => frames[index].d[p] !== overhead[step].d[p])) continue;
      for (const [step, index] of strike.entries()) {
        const leg = legs[step];
        if (leg[p] !== leg[p - dx]) output[index].d[p] = leg[p - dx];
      }
    }
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a Praetorian leg offset of -1, 0 or 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  if (frames[0].w !== 80 || frames[0].h !== 64 || sprite.walk.length !== 16 || sprite.attackWalk.length !== 18)
    throw new Error('Expected the original Praetorian with 16 strides and 18 sword beats.');

  const overhead = sprite.attackWalk[3].map(index => frames[index]);
  const legs = overhead.map(exposedLegs);
  for (const [step, index] of sprite.walk.entries())
    registerWalk(frames[index], result[index], legs[step], step, dx);
  for (const strike of sprite.attackWalk)
    registerStrike(frames, result, strike, overhead, legs, dx);
  return result;
}
