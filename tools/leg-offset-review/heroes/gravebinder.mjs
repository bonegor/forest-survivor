// The two bone greaves from baseline/robed-walk/gravebinder-{1,2}.png,
// sampled by the original 16-phase robed-walk.mjs projection. Each trace gives
// a starting y and the visible greave runs per successive row ('/' advances y).
// Additional [x, y, colour] texels can emerge through a slit when shifting the
// layer one pixel. A fourth true marks a texel covered by the walking staff
// alone, so that a casting staff with a different angle can reveal that leg.
const stride = [
  [53, '32/31-33 45 49-50/31-34 45 49-50', [
    [46, 48, 0xff1a0914, true], [47, 48, 0xff71839c, true], [46, 49, 0xff4d4e74, true],
    [47, 49, 0xff331923, true], [46, 50, 0xff472731, true], [47, 50, 0xff502e34, true],
    [45, 51, 0xff180111], [46, 51, 0xff4b2935, true], [47, 51, 0xff4d2835, true],
    [45, 52, 0xff200113], [46, 52, 0xff4b2935, true], [47, 52, 0xff44222e, true],
    [31, 53, 0xff230117], [45, 53, 0xff1c0015], [46, 53, 0xff3a1d27, true],
    [47, 53, 0xff44242f, true], [48, 53, 0xff210014, true], [46, 54, 0xff3f1f2b, true],
    [47, 54, 0xff522f3c, true], [48, 54, 0xff614555, true], [46, 55, 0xff19000f, true],
    [47, 55, 0xff18000f, true], [48, 55, 0xff15000a, true],
  ]],
  [53, '32 34/31-35 43-45/43-45', [
    [46, 49, 0xff16000b, true], [46, 50, 0xff200214, true], [45, 51, 0xff562f3a],
    [46, 51, 0xff200217, true], [45, 52, 0xff562f3b], [46, 52, 0xff1b0014, true],
    [31, 53, 0xff1a0111], [33, 53, 0xff522f3b], [44, 53, 0xff371c26],
    [45, 53, 0xff3d1e28], [46, 53, 0xff4e2a36, true], [47, 53, 0xff220315, true],
    [46, 54, 0xff684659, true], [47, 54, 0xff573a54, true], [48, 54, 0xff12010f, true],
    [46, 55, 0xff1c0112, true], [47, 55, 0xff0f0007, true], [48, 55, 0xff13000b, true],
  ]],
  [48, '42/42/42/42/42/34-36 42-44/41-45/41-45', [
    [43, 48, 0xff240f1e], [43, 49, 0xff647593], [43, 50, 0xff5c333f],
    [43, 51, 0xff562f3b], [43, 52, 0xff4e2836], [33, 53, 0xff42252d],
    [37, 53, 0xed17000f], [45, 53, 0xff1c000e], [46, 54, 0xff14010f, true],
    [46, 55, 0xff15000e, true], [47, 55, 0xff200118, true],
  ]],
  [48, '40-42/40-42/40-42/40-42/35-36 40-42/36-43/40-45/40-45', [
    [37, 52, 0xff53333e],
  ]],
  [48, '40/40/40-41/40-41/40-41/38-41/38-43/38-43', [
    [39, 48, 0xff1c0414], [39, 49, 0xff3d4467], [39, 50, 0xff42252e],
    [39, 51, 0xff3a1e27], [37, 52, 0xff18000f], [39, 52, 0xff5e3b45],
  ]],
  [51, '41-42/37 39-44/37-43/36-41/36-42', [
    [39, 48, 0xff3b4162], [39, 49, 0xff1f0711], [40, 51, 0xff210014],
    [38, 52, 0xff552e3a],
  ]],
  [52, '42-43/35-37 42-45/35-39/35-40', [
    [44, 52, 0xff472832], [38, 53, 0xff200012], [46, 53, 0xff1b0112, true],
  ]],
  [53, '33 35-36 44-45/33-38 43-45/33-38', [
    [44, 52, 0xff29031f], [45, 52, 0xff351921], [34, 53, 0xff3a1c27],
    [46, 53, 0xff55323e, true], [47, 53, 0xff12000b, true], [46, 54, 0xff3a1730, true],
    [47, 54, 0xff18000e, true],
  ]],
  [53, '32 35 45/31-36 44-45/31-36 44-45', [
    [33, 53, 0xff3d1e28], [34, 53, 0xff4e2a36], [46, 53, 0xff32181f, true],
    [46, 54, 0xff53333e, true], [47, 54, 0xff55303b, true], [46, 55, 0xff16000b, true],
    [47, 55, 0xff18000d, true], [48, 55, 0xff1c0012, true],
  ]],
  [53, '32 34-36 43-44/32-37 43-45/43-45', [
    [33, 53, 0xff3d1f29], [46, 55, 0xff18000d, true],
  ]],
  [53, '34-36 42/38-39 41-44/41-45', [
    [33, 53, 0xff18000f], [37, 53, 0xff624658],
  ]],
  [52, '36 40/36-41/39-42/39-43', [
    [39, 51, 0xff210016], [37, 52, 0xff42212d], [39, 52, 0xff5d3f52],
  ]],
  [47, '40/40-41/40-41/40-41/40-42/40-43/38-39/37-40/37-41', [
    [39, 47, 0xff4d4e74], [39, 48, 0xff452330], [39, 49, 0xff472731],
    [39, 50, 0xff42202b], [39, 51, 0xff3a1c27], [39, 52, 0xff3f202a],
  ]],
  [47, '40-42/40-42/41-42/41/41/40-43/36-37 40-43/36-38/36-40', [
    [43, 48, 0xff200115], [43, 49, 0xff1e0115], [42, 50, 0xff4b2634],
    [42, 51, 0xff462630], [45, 51, 0xeb1d0414], [44, 52, 0xff6e556c],
    [45, 52, 0xff66536a, true], [46, 52, 0xff200217, true],
  ]],
  [48, '42/////35 43/34-37/34-38', [
    [44, 46, 0xff130008], [43, 48, 0xff3b4162], [43, 49, 0xff42212d],
    [43, 50, 0xff472832], [45, 51, 0xff301121], [46, 51, 0xc2270b20, true],
    [45, 52, 0xff5b3843], [46, 52, 0xff55374a, true], [47, 52, 0xff42334b, true],
    [48, 52, 0xd52d1a32, true], [36, 53, 0xff31171e], [44, 53, 0xff3c1f28],
    [45, 53, 0xff3c1f28], [46, 53, 0xff6b4550, true], [47, 53, 0xff15000e, true],
    [48, 53, 0xff21001a, true],
  ]],
  [47, '46//////33-34 49/32-35 44-45 49/32-36', [
    [45, 47, 0xff1a0914], [46, 48, 0xff351f27, true], [46, 49, 0xff4c2a31, true],
    [46, 50, 0xff4e2a36, true], [45, 51, 0xff472532], [46, 51, 0xff512e39, true],
    [47, 51, 0xff170010, true], [45, 52, 0xff371c26], [46, 52, 0xff3b1d27, true],
    [47, 52, 0xff462131, true], [48, 52, 0xa7260518, true], [44, 53, 0xff1a0111],
    [45, 53, 0xff3b1d27], [46, 53, 0xff432630, true], [47, 53, 0xff624658, true],
    [48, 53, 0xff66536a, true], [46, 54, 0xff1e0314, true], [47, 54, 0xff1e0113, true],
    [48, 54, 0xff160111, true],
  ]],
];

// The six casting shafts, cropped to where a greave can cross them.
const castingStaff = [
  pixels(48, '45-48/44-48/44-48/44-48/47-49/47-49'),
  pixels(48, '45-48/44-48/44-48/44-48/47-49/47-49'),
  pixels(48, '44-47/43-47/43-47/43-45'),
  pixels(48, '44-48/43-48/43-48/43-45 47-48/47-49/49-50//51'),
  pixels(48, '46-48/46-48/46-48/46-48/46-48/46-48/46-48/46-48'),
  pixels(48, '46-48/46-48/46-48/46-48/46-48/46-48/46-48/46-48'),
];

function pixels(top, rows) {
  const result = new Set();
  for (const [dy, row] of rows.split('/').entries()) {
    if (!row) continue;
    for (const run of row.split(' ')) {
      const [left, right = left] = run.split('-').map(Number);
      for (let x = left; x <= right; x++) result.add((top + dy) * 80 + x);
    }
  }
  return result;
}

function moveLegs(frame, out, ink, owned, dx, shaft) {
  // Above the moving-cast seam, the standing cast owns both its ink and clear
  // space. Below it a staff in front of a greave covers the translated texel.
  const start = shaft ? 48 * frame.w : 0;
  for (const at of owned) {
    if (at >= start && !shaft?.has(at)) out.d[at] = 0;
  }
  for (const [source, colour] of ink) {
    const target = source + dx;
    if (target >= start && !shaft?.has(target) && (!frame.d[target] || owned.has(target))) {
      out.d[target] = colour;
    }
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected -1, 0 or 1 for the Gravebinder leg offset.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  if (frames[0].w !== 80 || frames[0].h !== 64 || sprite.walk.length !== stride.length ||
      sprite.attackWalk?.length !== castingStaff.length) {
    throw new Error('Expected the 16-pose Gravebinder sheet with six moving casts.');
  }
  for (const [step, index] of sprite.walk.entries()) {
    const [top, rows, hidden] = stride[step];
    const visible = pixels(top, rows);
    const castOwned = new Set(visible);
    const ink = new Map([...visible].map(at => [at, frames[index].d[at]]));
    for (const [x, y, colour, behindStaff] of hidden) {
      const at = y * frames[index].w + x;
      ink.set(at, colour);
      if (behindStaff) castOwned.add(at);
    }
    moveLegs(frames[index], result[index], ink, visible, dx);
    for (const [phase, indices] of sprite.attackWalk.entries()) {
      const attack = indices[step];
      moveLegs(frames[attack], result[attack], ink, castOwned, dx, castingStaff[phase]);
    }
  }
  return result;
}
