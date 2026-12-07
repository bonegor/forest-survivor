// Boot and calf ownership for the 80 x 64 Druid, projected from the native
// druid-1.png and druid-2.png textures by tools/animation-round/robed-walk.mjs.
// Each phase gives a starting y and the visible boot spans on successive rows.
// Hidden texels carry leather revealed by a one-pixel shift under the leaf hem
// or shaft. A fourth, true field marks leather covered only by the walking shaft.
const stride = [
  [49, '45 47/34 45 47/34-35 45 47/34 44-47/32-34 45-47/30-34 44-47/31-34 44-47', [
    [34, 49, 0xff282a5b], [46, 49, 0xff29254f], [33, 50, 0xff2a4694],
    [46, 50, 0xff233069], [33, 51, 0xff3160ba], [46, 51, 0xff2d5eb7],
    [33, 52, 0xff1e1027], [31, 53, 0xff22162d], [48, 53, 0xff16010b, true],
    [48, 54, 0xff283167, true], [49, 54, 0xff130511, true], [48, 55, 0xff150109, true],
    [49, 55, 0xff110105, true], [50, 55, 0xff160108, true],
  ]],
  [48, '35/35-36 43-45/34-36 43-45/34-35 43-45/34-35 43-45/32-35 43-46/31-35 43-47/43-47', [
    [34, 48, 0xff24152e], [34, 49, 0xff2d4b9c], [33, 50, 0xff1f357c],
    [33, 51, 0xff262149], [33, 52, 0xff262e61], [31, 53, 0xff261636],
    [48, 54, 0xee110208, true], [48, 55, 0xff150007, true],
  ]],
  [48, '35-37/35-37 42-43/34-37 42-44/34-36 41-44/34-36 41-44/33-37 41-44/41-46/41-46', [
    [34, 49, 0xff200814], [41, 50, 0xff1f0c0b], [33, 51, 0xff201127],
    [33, 52, 0xff241a3f],
  ]],
  [47, '37/36-37/36-38 42/35-38 41-42/35-38 41-42/35-38 40-42/39-43/39-44/39-45', [
    [38, 47, 0xff271d3a], [38, 48, 0xff3467c2], [39, 49, 0xff252e6d],
    [41, 49, 0xff292451], [39, 50, 0xff200e13], [40, 50, 0xff23182a],
    [40, 51, 0xff232e6b], [39, 52, 0xe30d0204],
  ]],
  [49, '38/38-39/37-39/37-39 41/38-41/38-43/38-43', [
    [38, 47, 0xff1d0b12], [38, 48, 0xff22152f], [41, 48, 0xff2a51a5],
    [39, 49, 0xff261427], [41, 49, 0xff262c67], [40, 50, 0xff231d41],
    [41, 50, 0xff1d090c], [40, 51, 0xff1f0a18], [41, 51, 0xff1e2a64],
    [40, 52, 0xff2b468f],
  ]],
  [47, '43/42-43/37-38 42-43/36-39 42-43/36-39 41-43/36-43/36-40/36-41/36-41', [
    [42, 47, 0xff24214a], [41, 48, 0xff253e8b], [41, 49, 0xff231f3a],
    [40, 50, 0xff271937], [41, 50, 0xff272a5e], [40, 51, 0xff262149],
  ]],
  [48, '43/35-37 42-45/35-37 42-45/35-37 42-44/35-37 42-45/35-38 41-45/34-40/34-40', [
    [42, 48, 0xff1f0a18], [44, 48, 0xff241e44], [41, 52, 0xff1e0a18],
  ]],
  [49, '35 44-45/34-36 44-45 47/34-36 44-45/34-36 43-46/33-36 43-47/33-38 43-47/33-38', [
    [44, 48, 0xff1c0810], [46, 48, 0xff282a5b], [34, 49, 0xff271117],
    [46, 49, 0xff3163c0], [33, 50, 0xff210b0e], [46, 50, 0xff244395],
    [33, 51, 0xff21193b], [46, 51, 0xff1f0b1a], [33, 52, 0xff200a18],
  ]],
  [49, '45 47/34 45 47/34 45 47/34 44-47/32-34 44-47/31-36 44-47/31-36 44-47', [
    [46, 49, 0xff261530], [33, 50, 0xff20295f], [46, 50, 0xff2c4897],
    [48, 50, 0xff291f40, true], [33, 51, 0xff2d5eb7], [46, 51, 0xff3161bb],
    [48, 51, 0xff201e42, true], [33, 52, 0xff150711], [48, 55, 0xb1140104, true],
  ]],
  [48, '35/35 44-45/34-35 43-45/34-35 43-45/34-35 43-46/32-36 42-45/32-37 42-46/42-46', [
    [34, 48, 0xff2a2551], [34, 49, 0xff21193b], [46, 49, 0xff282a5b],
    [33, 50, 0xff243375], [46, 50, 0xff28294e], [33, 51, 0xff1d0a19],
    [46, 51, 0xff203075], [33, 52, 0xff261a3a],
  ]],
  [48, '35-37/35-37 42-44/34-37 42-44/34-37 41-44/34-37 41-44/33-38 41-44/40-44/40-44', [
    [34, 48, 0xff201211], [34, 49, 0xff21193b], [33, 52, 0xe7130308],
    [39, 53, 0xff16010b],
  ]],
  [47, '37/36-37/36-38 42/36-38 41-43/36-38 41-43/35-38 40-42/39-42/39-42/39-43', [
    [38, 47, 0xff2a3471], [38, 48, 0xff3160ba], [41, 49, 0xff24152e],
    [39, 50, 0xff1e020f], [40, 50, 0xff29254e], [39, 51, 0xff221533],
    [40, 51, 0xff1f1632], [39, 52, 0xff1a030d],
  ]],
  [49, '38/40-41/40-42/39-43/37-40/37-41/37-41', [
    [38, 47, 0xff2f9276], [38, 48, 0xff24122a], [41, 48, 0xff212a5d],
    [39, 49, 0xff210c1f], [41, 49, 0xff272858], [38, 50, 0xff1a0c17],
    [39, 50, 0xff273270], [38, 51, 0xff1f0716], [39, 51, 0xff26469e],
    [38, 52, 0xff271531],
  ]],
  [48, '42/37-38 42-43/37 40-43/36-37 39-44/36-45/36-40/35-39/35-39', [
    [42, 47, 0xff2b346b], [41, 48, 0xff2c4897], [39, 49, 0xff282a5b],
    [41, 49, 0xff274b9d], [38, 50, 0xff2d4b9c], [39, 50, 0xff3969c3],
    [38, 51, 0xff3363bc],
  ]],
  [48, '43/35-37 42-44/35-38 42-45/35-37 42-45/34-37 42-47/34-37 42-46/34-37/34-38', [
    [42, 48, 0xff1e0a10], [44, 48, 0xff261d48], [38, 51, 0xff1b2a67],
    [38, 52, 0xff1f0a0f],
  ]],
  [49, '35-36 44-45/34-36 44-45/34-36 44-45/34-36 44-47/32-35 44-47/32-36 44-47/32-36', [
    [44, 48, 0xff1f100b], [34, 49, 0xff1f0712], [46, 49, 0xff3573cd],
    [33, 50, 0xff19090a], [46, 50, 0xff2c5db5], [33, 51, 0xff1f0716],
    [46, 51, 0xff1f162f], [33, 52, 0xff271835], [48, 53, 0xff2a3e80, true],
    [49, 53, 0xff1e0a21, true],
  ]],
];

// The six casting shafts, restricted to intersections with the possible boot placements.
const castingStaff = [
  '47/47-48/46-49/46-49/46-48/46-50/46-50/46-49',
  '47/47-48/46-49/46-49/46-48/46-50/46-50/46-49',
  '46-47/46-48/46-49/46-49/46-48/46-50/46-50/46-50',
  '47/47-48/46-49/46-49/46-48/46-50/46-50/46-51',
  '47/46-48/46-49/46-49/46-48/46-50/46-48/46-48',
  '47/46-48/46-49/46-49/46-48/46-50/46-48/46-48',
];

const width = 80;
const castingSeam = 48;

function pixels(top, rows) {
  const result = new Set();
  for (const [row, line] of rows.split('/').entries()) {
    if (!line) continue;
    const start = (top + row) * width;
    for (const span of line.split(' ')) {
      const [left, right = left] = span.split('-').map(Number);
      for (let x = left; x <= right; x++) result.add(start + x);
    }
  }
  return result;
}

function shiftPose(frame, out, ink, owned, dx, minPixel = 0, staff) {
  for (const p of owned) out.d[p] = 0;
  for (const [p, colour] of ink) {
    const target = p + dx;
    if (target < minPixel || staff?.has(target)) continue;
    if (!frame.d[target] || owned.has(target)) out.d[target] = colour;
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Druid offsets are -1, 0 and 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  const shafts = castingStaff.map(rows => pixels(castingSeam, rows));
  const minCastPixel = castingSeam * width;
  for (const [step, index] of sprite.walk.entries()) {
    const [top, rows, hidden] = stride[step];
    const visible = pixels(top, rows);
    const underStaff = new Set(visible);
    const ink = new Map([...visible].map(p => [p, frames[index].d[p]]));
    for (const [x, y, colour, coveredByStaff] of hidden) {
      const p = y * width + x;
      ink.set(p, colour);
      if (coveredByStaff) underStaff.add(p);
    }
    shiftPose(frames[index], result[index], ink, visible, dx);
    for (const [phase, indices] of sprite.attackWalk.entries()) {
      const attackIndex = indices[step];
      const staff = shafts[phase];
      const owned = new Set([...underStaff].filter(p => p >= minCastPixel && !staff.has(p)));
      shiftPose(frames[attackIndex], result[attackIndex], ink, owned, dx, minCastPixel, staff);
    }
  }
  return result;
}
