// The Sorcerer's boots show through four rows of his long mantle. These native
// traces use the adopted, 80 x 64 Field Studio model. The two owned boot
// textures from robed-walk.mjs and carryStride's staff projection establish
// their footprints. The final refined robe paint has precedence at overlaps.
//
// Each slash advances a row, starting at y=52. Ranges own visible boot ink in
// the production frame. The second list supplies boot texels hidden at a hem
// or shaft that a one-pixel shift can expose. The optional third list restores
// the robe underneath the wind-up's overlapping boot. Triples are [x,y,RGBA]
// in engine byte order. All originally visible colours come from the live pose.
const walk = [
  ['/33-34 48-50/32-37 46-52/32-37 46-52', [[35, 53, 0xff16265d]]],
  ['/31-34 46-48/32-37 44-50/44-50', [[35, 53, 0xff173f88]]],
  ['/33 46-47/43-48/42-48', [[34, 53, 0xff250108], [45, 53, 0xff132a69], [42, 54, 0xff250008]]],
  ['/44-45/40-46/40-47', [[34, 52, 0xff240107], [39, 53, 0xff1f0106], [43, 53, 0xff14285f]]],
  ['//39-45/39-45', [[40, 53, 0xff2e020f], [43, 53, 0xff1a1f4c]]],
  ['46/38-43/36-43/36-43', [[45, 52, 0xff1a4185]]],
  ['/46-49/34-39/34-41', [[36, 53, 0xff172452], [45, 53, 0xff21102e], [40, 54, 0xff163f86]]],
  ['/46-51/32-39 45-51/32-39', [[34, 53, 0xff19204b], [45, 53, 0xff200b2a]]],
  ['/32 46-49/30-37 45-51/30-37 45-51', [[33, 53, 0xff132a69], [34, 53, 0xff14285f]]],
  ['/32-33 46-47/32-38 44-49/44-49', [[34, 53, 0xff182b60], [45, 53, 0xff21102e]]],
  ['/33 46/43-48/42-48', [[34, 53, 0xff270108], [45, 53, 0xff19255c], [42, 54, 0xff200b2a]]],
  ['/42-44/40-46/40-46', [[37, 52, 0xff1c1a47], [39, 53, 0xff1e0008], [41, 53, 0xff260409]]],
  ['/42/38-44/38-44', [[45, 52, 0xff230107], [41, 53, 0xff182458]]],
  ['46-47/38-43/37-42/38-42', [[45, 52, 0xff184187]]],
  ['/46-50/35-37/35-40', [[36, 53, 0xff220308], [45, 53, 0xff230a2f], [38, 54, 0xff184188]]],
  ['/34 46-51/33-37 45-51/33-38', [[50, 52, 0xff230e29], [35, 53, 0xff1d1641], [38, 54, 0xff1c051e]]],
];

// The two wind-up drawings carry the original planted boot under the staff.
// At release, the cuff and flame return to the ordinary walking lower body.
const windUp = [
  ['/32-33 48-50/31-38 46-52/31-38 46-52', [[34, 53, 0xff1a123d]], [[38, 54, 0xff290208]]],
  ['/31-33 46-48/32-38 44-50/33-38 44-50', [[34, 53, 0xff1a123d]]],
  ['/33 46-47/33-38 43-48/33-38 42-48', [[34, 53, 0xff1a123d], [45, 53, 0xff132a69], [42, 54, 0xff250008]]],
  ['/33-35 44-45/33-38 40-46/33-38 40-47', [[36, 53, 0xff152254], [43, 53, 0xff14285f]]],
  ['/33-35/33-45/33-45', [[36, 53, 0xff152254], [40, 53, 0xff2e020f], [43, 53, 0xff1a1f4c]]],
  ['46/33-35 42-43/33-43/33-43', [[45, 52, 0xff1a4185], [36, 53, 0xff152254], [41, 53, 0xff200006]]],
  ['/33 46-49/33-39/33-41', [[34, 53, 0xff1a123d], [45, 53, 0xff21102e], [40, 54, 0xff163f86]]],
  ['/33 46-51/33-39 45-51/33-39', [[34, 53, 0xff1a123d], [45, 53, 0xff200b2a]]],
  ['/33 46-49/31-38 45-51/31-38 45-51', [[34, 53, 0xff1a123d]]],
  ['/32-33 46-47/32-38 44-49/33-38 44-49', [[34, 53, 0xff1a123d], [45, 53, 0xff21102e]]],
  ['/33 46/33-38 43-48/33-38 42-48', [[34, 53, 0xff1a123d], [45, 53, 0xff19255c], [42, 54, 0xff200b2a]]],
  ['/33-35 42-44/33-38 40-46/33-38 40-46', [[36, 53, 0xff152254], [41, 53, 0xff260409]]],
  ['/35 42/33-44/33-44', [[45, 52, 0xff230107], [33, 53, 0xff24040a], [34, 53, 0xff1a123d], [36, 53, 0xff152254], [41, 53, 0xff182458]]],
  ['46-47/35 42-43/33-42/33-42', [[45, 52, 0xff184187], [33, 53, 0xff24040a], [34, 53, 0xff1a123d], [36, 53, 0xff152254], [41, 53, 0xff260208]]],
  ['/33 46-50/33-38/33-40', [[34, 53, 0xff1a123d], [45, 53, 0xff230a2f], [39, 54, 0xff183f80]], [[38, 54, 0xff290208]]],
  ['/33 46-51/32-38 45-51/32-38', [[50, 52, 0xff230e29], [34, 53, 0xff1a123d]], [[38, 54, 0xff290208]]],
];

const anticipation = {
  3: ['/33-34 44-45/33-38 40-46/33-38 40-47', [[35, 53, 0xff19255c], [43, 53, 0xff14285f]]],
  4: ['/33-34/33-45/33-45', [[35, 53, 0xff19255c], [40, 53, 0xff2e020f], [43, 53, 0xff1a1f4c]]],
  5: ['46/33-34 41-43/33-43/33-43', [[45, 52, 0xff1a4185], [35, 53, 0xff19255c], [40, 53, 0xff122a6d]]],
  11: ['/33-34 42-44/33-38 40-46/33-38 40-46', [[35, 53, 0xff19255c], [41, 53, 0xff260409]]],
  12: ['/42/33-44/33-44', [[45, 52, 0xff230107], [33, 53, 0xff24040a], [41, 53, 0xff182458]]],
  13: ['46/41-43/33-42/33-42', [[45, 52, 0xff184187], [47, 52, 0xff210005], [33, 53, 0xff24040a], [40, 53, 0xff16265d]]],
};

function shiftPose(frame, out, trace, dx) {
  const [rows, hiddenBoot, coveredRobe = []] = trace;
  const visible = new Set();
  for (const [row, ranges] of rows.split('/').entries()) {
    if (!ranges) continue;
    const start = (52 + row) * frame.w;
    for (const span of ranges.split(' ')) {
      const [left, right = left] = span.split('-').map(Number);
      for (let x = left; x <= right; x++) visible.add(start + x);
    }
  }

  for (const at of visible) out.d[at] = 0;
  for (const [x, y, colour] of coveredRobe) out.d[y * frame.w + x] = colour;
  function paintBoot(at, colour) {
    const target = at + dx;
    if (!frame.d[target] || visible.has(target)) out.d[target] = colour;
  }
  for (const at of visible) paintBoot(at, frame.d[at]);
  for (const [x, y, colour] of hiddenBoot) paintBoot(y * frame.w + x, colour);
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Sorcerer offsets are -1, 0 and 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  const poses = new Map(sprite.walk.map((index, step) => [index, walk[step]]));
  for (const [castPhase, row] of sprite.attackWalk.entries()) {
    row.forEach((index, step) => {
      const trace = castPhase === 0 ? windUp[step]
        : castPhase === 1 ? anticipation[step] ?? windUp[step] : walk[step];
      poses.set(index, trace);
    });
  }
  for (const [index, trace] of poses) {
    shiftPose(frames[index], result[index], trace, dx);
  }
  return result;
}
