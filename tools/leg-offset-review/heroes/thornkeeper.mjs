// The two isolated leather boot textures in baseline/robed-walk, projected by
// robed-walk.mjs with the production gait. Each trace starts at a native y;
// '/' advances one row of visible boot pixels. The extra texels are leather
// that either one-pixel shift can reveal at the coat edge or staff. A fourth
// field marks a texel covered by the walking staff alone.
const boots = [
  [50, '31-32 43/30-32 42-44/29-32 42-44/29-32 42-45/28-32 41-46/28-33 41-46', [
    [30, 50, 0xfc262956], [44, 50, 0xfc1f0611], [29, 51, 0xfc28031f],
    [28, 52, 0xfc27220b], [28, 53, 0x831f1723],
    [47, 54, 0xfa180317, true], [47, 55, 0xfa1c021a, true],
  ]],
  [50, '31-33 41-42/30-33 40-43/29-32 40-43/29-33 40-44/29-33 40-45/40-46', [
    [30, 50, 0xfc28031f], [29, 51, 0xfb2e2d0b],
  ]],
  [50, '31-34 41/31-34 38 40-41/30-34 39-41/30-34 39-42/34-35 38-44/38-44', [
    [35, 50, 0xfc24244a], [40, 50, 0xfc2a356a], [39, 51, 0xfc283465],
  ]],
  [49, '33-34/33-34 38/33-35 38-39/32-39/32-40/37-42/37-42', [
    [35, 49, 0xfc292c5d], [35, 50, 0xfc2e427c], [39, 50, 0xfc200c1a],
    [36, 51, 0xfb211836], [37, 51, 0xfb222148],
  ]],
  [51, '35-36/35-39/35-39/35-40/35-41', [
    [35, 49, 0xfb30300a], [35, 50, 0xfa2a2b0f], [38, 50, 0xfc262a57],
    [37, 51, 0xfc334d8d], [38, 51, 0xfc28284f],
  ]],
  [49, '41/34-35 39/33-40/34-41/34-42/33-39/33-39', [
    [40, 49, 0xfd344e90], [36, 50, 0xfd220916], [38, 50, 0xfc262751], [40, 50, 0xfc282e5c],
  ]],
  [50, '33-34 42/32-35 39 41-42/32-35 39-43/32-35 39-44/32-37 39/32-37', [
    [41, 50, 0xfc272852], [40, 51, 0xfc21254a],
  ]],
  [50, '31-33 41-43/30-33 41-44/30-33 41-44/31-34 41-45/30-36 40-45/30-36', [
    [44, 49, 0xfc323b72], [44, 50, 0xfc2a3b74],
  ]],
  [50, '31 42-43 45/30-31 42-45/29-31 41-45/29-32 42-45/28-34 41-45/28-34 41-46', [
    [30, 50, 0xfc2a3b74], [44, 50, 0xfc2a417c], [29, 51, 0xfb23234c],
  ]],
  [50, '31-32 41-43/30-32 40-43/30-32 40-43/29-34 40-43/29-35 39-44/39-44', [
    [30, 50, 0xfb23234c],
  ]],
  [50, '31-34 41-42/31-34 40-42/31-35 38-42/31-36 38-41/34-36 38-42/38-43', [
    [40, 50, 0xfc292a57], [39, 51, 0xfc270922],
  ]],
  [49, '33-34/33-34 38 40/33-35 38-40/33-40/33-40/36-40/36-41', [
    [35, 49, 0xfc314c8a], [35, 50, 0xfb263268], [37, 50, 0xfc1f0815],
    [39, 50, 0xfc2e427c], [36, 51, 0xfc2e3c78], [37, 51, 0xfc27031e],
  ]],
  [50, '37/37-39/35-41/35-41/35-39/35-39', [
    [35, 49, 0xfa241f45], [36, 50, 0xfc26264f], [38, 50, 0xfc2d3e79],
    [35, 51, 0xfb32310b], [36, 51, 0xfc2a0e29],
  ]],
  [50, '37-40/34-42/33-43/33-42/33-37/33-38', [
    [40, 49, 0xfc272a59], [34, 50, 0xfc210518], [36, 50, 0xfc2d3f7d],
  ]],
  [50, '33 40-42/32-33 40-43/32-34 39-45/32-35 39-45/31-35 39/31-36', [
    [34, 50, 0xfc2e427c], [39, 50, 0xfc211d42], [34, 51, 0xfc31498e], [35, 52, 0xfc201d41],
  ]],
  [50, '31-34 41-43/30-33 40-44/30-33 41-45/30-33 41-46/30-34 41-46/30-34', [
    [34, 51, 0xfc293160], [47, 54, 0xf4190213, true],
  ]],
];

const restingShaft = '47-48/47-48/47-48/47-48/47-48/47-48/47-48';
// The active casting shafts where they can cross a boot, traced from the
// original casting compositor's corridor on each of its six standing poses.
const castShafts = [
  '', '', '45-46/45-46/44-46/44-46/44-46/44-46/44-46',
  '47-48/47-48/46-48/46-48/46-48/46-48/46-47', restingShaft, restingShaft,
];

function pixels(top, rows, width) {
  const mask = new Set();
  for (const [dy, row] of rows.split('/').entries()) {
    if (!row) continue;
    for (const span of row.split(' ')) {
      const [left, right = left] = span.split('-').map(Number);
      for (let x = left; x <= right; x++) mask.add((top + dy) * width + x);
    }
  }
  return mask;
}

function shiftPose(frame, out, ink, owned, dx, shaft) {
  for (const p of owned) if (!shaft?.has(p)) out.d[p] = 0;
  for (const [source, color] of ink) {
    const target = source + dx;
    if (!shaft?.has(target) && (!frame.d[target] || owned.has(target))) out.d[target] = color;
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Expected a Thornkeeper offset of -1, 0 or 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  const width = frames[0].w;
  if (width !== 80 || frames[0].h !== 64 || sprite.walk.length !== boots.length) {
    throw new Error('Expected the 16-pose, 80×64 Thornkeeper sheet.');
  }
  const shafts = castShafts.map(rows => pixels(49, rows, width));
  for (const [step, index] of sprite.walk.entries()) {
    const [top, rows, hidden] = boots[step];
    const visible = pixels(top, rows, width);
    const castBoot = new Set(visible);
    const ink = new Map([...visible].map(p => [p, frames[index].d[p]]));
    for (const [x, y, color, behindStaff] of hidden) {
      const p = y * width + x;
      ink.set(p, color);
      if (behindStaff) castBoot.add(p);
    }
    shiftPose(frames[index], result[index], ink, visible, dx);
    for (const [phase, indices] of sprite.attackWalk.entries()) {
      const attack = indices[step];
      shiftPose(frames[attack], result[attack], ink, castBoot, dx, shafts[phase]);
    }
  }
  return result;
}
