// The original Arcanist boot textures projected through all 16 poses by
// tools/animation-round/robed-walk.mjs. Each trace starts at a native y and
// gives the visible x ranges on successive rows. Extra texels are the source
// leather that can emerge from behind the robe or shaft at a one-pixel offset.
// The fourth field marks a texel covered by the walking staff alone.
const boots = [
  [53, '35/35-37 46-52/35-37 46-52', [
    [34, 53, 0xfd1e2046, true], [50, 53, 0xfc212257], [33, 54, 0xfc222652, true],
    [34, 54, 0xfd253977, true], [33, 55, 0xfc290014, true], [34, 55, 0xfc250216, true],
  ]],
  [53, '35-37 48/35-38 44-50/44-51', [
    [34, 53, 0xfc202758, true], [33, 54, 0xfa220011, true], [34, 54, 0xfb240114, true],
  ]],
  [53, '35-38/43-49/42-49', [[39, 53, 0xfc221030]]],
  [52, '38/37-42 44/41-47/41-47', [[39, 52, 0xfd2b4a95]]],
  [53, '42/39-45/39-45', [[40, 52, 0xfd211537]]],
  [53, '40 42-44/37-43/37-43', []],
  [53, '38-39 49/35-41/35-41', [[48, 53, 0xfd240113]]],
  [53, '37 49 51/35-39 47-51/35-39', [
    [48, 53, 0xfd253977], [50, 53, 0xfd2e4c94], [33, 54, 0xfb280215, true],
    [34, 54, 0xfc221f42, true], [33, 55, 0xf82b0013, true], [34, 55, 0xfb1d010f, true],
  ]],
  [53, '35 48/35-37 48-52/31 35-38 48-52', [
    [49, 53, 0xfd1e2046], [50, 53, 0xfd26143d], [31, 54, 0xfb260113],
    [32, 54, 0xfc232042, true], [33, 54, 0xfc21214a, true], [34, 54, 0xfc252d62, true],
    [32, 55, 0xfb1f0110, true], [33, 55, 0xfb1e0011, true], [34, 55, 0xfb230112, true],
  ]],
  [53, '35-38 48/35-38 46-50/46-50', [
    [34, 53, 0xfc22214c, true], [47, 53, 0xfd1e2046], [32, 54, 0xf3280114, true],
    [33, 54, 0xfb1d000f, true], [34, 54, 0xfb220112, true],
  ]],
  [53, '35-38/40 44-48/44-48', [[34, 53, 0xf8250013, true], [39, 53, 0xfb26448b]]],
  [52, '36-38/37-44/42-47/42-46', [[39, 52, 0xfc232a63]]],
  [53, '40-42/40-45/40-44', []],
  [52, '47/38-44/38-43/38-42', [[42, 52, 0xfd22234c], [46, 52, 0xfc29488d], [48, 52, 0xfd260111]]],
  [53, '36-37 47/36-41 44/36-41', [
    [50, 52, 0xf6200212], [38, 53, 0xfd1e1f46], [46, 53, 0xfd26051a],
    [48, 53, 0xfc220112], [50, 53, 0xf3240111],
  ]],
  [53, '35-37 51-52/35-39 46-52/35-39', [[48, 53, 0xfd222758], [50, 53, 0xfc254a93]]],
];

// The six casting shafts, restricted to intersections with any possible boot
// placement, as projected by attackWalking in tools/animation-round/build.mjs.
const castShafts = [
  '34-35/33-35/31-35/31-35/31-35', '34-35/33-35/31-35/31-35/31-35',
  '34-35/33-35/31-34/30-34/30-34', '34-35/33-34/31-35/30-35/30-35',
  '34-35/33-35/32-35', '34-35/33-35/32-35',
];

function pixels(top, rows, width) {
  const mask = new Set();
  for (const [dy, row] of rows.split('/').entries()) {
    for (const span of row.split(' ')) {
      const [left, right = left] = span.split('-').map(Number);
      for (let x = left; x <= right; x++) mask.add((top + dy) * width + x);
    }
  }
  return mask;
}

function shiftPose(frame, out, ink, owned, dx, shaft) {
  for (const p of owned) if (!shaft?.has(p)) out.d[p] = 0;
  for (const [source, colour] of ink) {
    const target = source + dx;
    if (!shaft?.has(target) && (!frame.d[target] || owned.has(target))) out.d[target] = colour;
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Arcanist offsets are -1, 0 and 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  const width = frames[0].w;
  if (width !== 80 || frames[0].h !== 64 || sprite.walk.length !== boots.length) {
    throw new Error('Expected the 16-pose, 80×64 Arcanist sheet.');
  }
  const shafts = castShafts.map(rows => pixels(51, rows, width));
  for (const [step, index] of sprite.walk.entries()) {
    const [top, rows, hidden] = boots[step];
    const visible = pixels(top, rows, width);
    const underStaff = new Set(visible);
    const ink = new Map([...visible].map(p => [p, frames[index].d[p]]));
    for (const [x, y, colour, coveredByStaff] of hidden) {
      const p = y * width + x;
      ink.set(p, colour);
      if (coveredByStaff) underStaff.add(p);
    }
    shiftPose(frames[index], result[index], ink, visible, dx);
    for (const [phase, indices] of sprite.attackWalk.entries()) {
      const cast = indices[step];
      shiftPose(frames[cast], result[cast], ink, underStaff, dx, shafts[phase]);
    }
  }
  return result;
}
