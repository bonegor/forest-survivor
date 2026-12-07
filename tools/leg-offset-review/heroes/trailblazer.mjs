// Sylva's approved woodland cloak and bow lie over her articulated legs.
// The open spans come from the grounded rig's foreground with the legs removed.
// In the spans a leg texel moves intact. At the edges the rig exposes hidden
// leather or blends an antialiased garment texel over the new leg position.

// Native-geometry data begins.
const openings = [
  [[25, 26], [49, 50]], // y44
  [[25, 26], [48, 50]], // y45
  [[25, 26], [49, 50]], // y46
  [[25, 26], [33, 34], [37, 37], [40, 40], [42, 43], [45, 45], [49, 50]], // y47
  [[25, 25], [33, 43], [49, 50]], // y48
  [[32, 43], [48, 50]], // y49
  [[26, 26], [32, 43], [47, 50]], // y50
  [[25, 28], [31, 42], [46, 50]], // y51
  [[25, 43], [46, 50]], // y52
  [[25, 50]], // y53
  [[25, 50]], // y54
  [[25, 50]], // y55
];

// Each side stores [x, y, packed RGBA] along the cloak or the resting bow.

const walkEdges = [
  [ // Pose 0
    [
      [34, 48, 0xff3c4d8e], [37, 48, 0xff425497], [40, 48, 0xff59a27e], [43, 51, 0x00000000],
      [30, 52, 0xff180307], [42, 52, 0xff1f1a38], [45, 52, 0xff1b091a], [43, 53, 0xff241933],
    ],
    [
      [42, 47, 0xff1b1608], [37, 48, 0xff2d2a50], [40, 48, 0xff1e0110], [42, 48, 0xff59a27e],
      [32, 51, 0xff1c030e], [31, 52, 0x00000000], [46, 52, 0xff282128], [46, 53, 0xff1a020e],
    ],
  ],
  [ // Pose 1
    [
      [34, 48, 0xff3c4d8e], [37, 48, 0xff3b4687], [40, 48, 0xff59a27e], [29, 52, 0xff1d0709],
      [30, 52, 0xff180307], [42, 52, 0xff282128], [43, 53, 0xff282128],
    ],
    [
      [42, 47, 0xff1b1608], [37, 48, 0xff2d2a50], [40, 48, 0xff200508], [42, 48, 0xff59a27e],
      [32, 50, 0xc01d0511], [32, 51, 0xff211a35], [30, 52, 0xff1a0206], [31, 52, 0xff282128],
    ],
  ],
  [ // Pose 2
    [
      [34, 47, 0xff3c4d8e], [37, 47, 0xff26223a], [40, 47, 0xff59a27e],
    ],
    [
      [42, 46, 0xff1b1608], [37, 47, 0xff313360], [40, 47, 0xff26264d], [42, 47, 0xff59a27e],
    ],
  ],
  [ // Pose 3
    [
      [34, 47, 0xff31502b], [37, 47, 0xff1e0209], [40, 47, 0xff1d2011],
    ],
    [
      [42, 46, 0xff1b1608], [37, 47, 0xff2c2e57], [40, 47, 0xff1f0710], [42, 47, 0xff1d2011],
    ],
  ],
  [ // Pose 4
    [
      [34, 47, 0xff31502b], [37, 47, 0xff1e0209], [40, 47, 0xff282d5b], [43, 49, 0x00000000],
      [43, 50, 0x00000000], [42, 51, 0xff282128],
    ],
    [
      [42, 46, 0xff1b1608], [37, 47, 0xff2c2e57], [40, 47, 0xff33511f], [42, 47, 0xff282d5b],
    ],
  ],
  [ // Pose 5
    [
      [42, 46, 0xff1a1807], [34, 47, 0xff32552c], [37, 47, 0xff261c08], [40, 47, 0xff3a4581],
      [43, 47, 0xff282128], [44, 47, 0xffc0dff3], [43, 48, 0xff190510], [45, 48, 0xff15040c],
      [43, 49, 0xff18020d], [43, 50, 0x00000000], [42, 51, 0x00000000], [43, 52, 0x00000000],
    ],
    [
      [42, 46, 0xff1c170c], [43, 46, 0xff1c030e], [37, 47, 0xff2c2e57], [40, 47, 0xff282128],
      [42, 47, 0xff3a4581], [45, 47, 0xff282128], [45, 48, 0xff15040b], [46, 48, 0xff214895],
    ],
  ],
  [ // Pose 6
    [
      [42, 46, 0xff1a1807], [34, 47, 0xff251d1b], [37, 47, 0x00000000], [38, 47, 0xff180504],
      [40, 47, 0xff323f75], [43, 47, 0xff190008], [44, 47, 0xffc0dff3], [43, 48, 0xff282d58],
      [45, 48, 0xff15040c], [43, 49, 0xff282d58], [43, 50, 0xff241c3a], [42, 51, 0xff272f5c],
      [45, 51, 0xff1b091a], [43, 52, 0xff140008],
    ],
    [
      [42, 45, 0xff21040b], [42, 46, 0xff1c170c], [43, 46, 0xff1c0510], [37, 47, 0xff241933],
      [38, 47, 0xff180504], [40, 47, 0xff282128], [42, 47, 0xff323f75], [44, 47, 0xffbfdff3],
      [45, 47, 0xff190008], [45, 48, 0xff16060f], [46, 48, 0xff214895], [46, 51, 0xff0e0309],
      [46, 52, 0xff253162],
    ],
  ],
  [ // Pose 7
    [
      [39, 47, 0xff33511f], [40, 47, 0xff260908], [42, 47, 0xff1a1807], [34, 48, 0xff2d2a50],
      [37, 48, 0x00000000], [38, 48, 0xff180504], [40, 48, 0xff3a4581], [43, 48, 0xff1e0110],
      [44, 48, 0xffc0dff3], [43, 49, 0xff252442], [45, 49, 0xff15040c], [43, 50, 0xff262f5c],
      [43, 51, 0xff262c59], [30, 52, 0xff1a0007], [42, 52, 0xff1d030f], [43, 53, 0xff231633],
    ],
    [
      [40, 47, 0xff260908], [42, 47, 0xff1c170c], [43, 47, 0xff1f0c18], [37, 48, 0xff1d0f1c],
      [38, 48, 0xff180504], [40, 48, 0xff282128], [44, 48, 0xffbfdff3], [45, 48, 0xff1e0110],
      [46, 49, 0xff214895], [46, 50, 0xff1c3577], [32, 51, 0x00000000], [31, 52, 0x00000000],
      [46, 52, 0xff262f5c], [46, 53, 0xff25162d],
    ],
  ],
  [ // Pose 8
    [
      [39, 47, 0xff33521f], [40, 47, 0xff260908], [42, 47, 0xff1a1807], [32, 48, 0xff210b08],
      [34, 48, 0xff363b70], [37, 48, 0x00000000], [38, 48, 0xff180504], [40, 48, 0xff343f72],
      [43, 49, 0x00000000], [43, 50, 0xff17010a], [44, 50, 0xffbbe6f4], [29, 51, 0xff37531b],
      [31, 51, 0xff271e07], [43, 51, 0xff252d59], [28, 52, 0xff1d020e], [29, 52, 0xff1d0709],
      [30, 52, 0xff1b060b], [42, 52, 0xff242c59], [43, 53, 0xff262f5c],
    ],
    [
      [40, 47, 0xff260908], [43, 47, 0xff19080d], [33, 48, 0x00000000], [37, 48, 0xff1f101b],
      [38, 48, 0xff180504], [40, 48, 0xff314f1e], [42, 48, 0xff343f72], [33, 49, 0x00000000],
      [44, 49, 0xffc5e1f3], [32, 50, 0xff281e06], [44, 50, 0xffbbe6f4], [32, 51, 0xff1b0820],
      [29, 52, 0xff1d0608], [30, 52, 0xff1a0007], [31, 52, 0xff1f193b], [46, 52, 0xff1f0112],
      [46, 53, 0xff29305e],
    ],
  ],
  [ // Pose 9
    [
      [42, 47, 0xff1a1807], [34, 48, 0xff2d2a50], [37, 48, 0x00000000], [38, 48, 0xff180504],
      [40, 48, 0xff313b6c], [43, 49, 0x00000000], [43, 50, 0x00000000], [29, 51, 0xff37531b],
      [43, 51, 0xff1b030d], [29, 52, 0xff1d0709], [30, 52, 0xff1a030c], [42, 52, 0xff262c59],
      [43, 53, 0xff282d5b],
    ],
    [
      [43, 47, 0xff1a030c], [37, 48, 0xff1d0f1c], [38, 48, 0xff180504], [40, 48, 0xff314f1e],
      [42, 48, 0xff313b6c], [44, 49, 0xffc5e1f3], [32, 51, 0xff221026], [30, 52, 0xff1a0206],
      [31, 52, 0xff282128], [45, 52, 0xff1c071a], [46, 53, 0xff130109],
    ],
  ],
  [ // Pose 10
    [
      [34, 47, 0xff2f3820], [37, 47, 0xff261b07], [40, 47, 0xff282d5b], [43, 50, 0x00000000],
      [42, 51, 0xff282128], [43, 52, 0x00000000],
    ],
    [
      [42, 46, 0xff1b1608], [37, 47, 0xff261f3d], [40, 47, 0xff345122], [42, 47, 0xff282d5b],
      [32, 50, 0x00000000],
    ],
  ],
  [ // Pose 11
    [
      [34, 47, 0xff3c4d8e], [37, 47, 0xff1e010d], [40, 47, 0xff272a52], [42, 51, 0x00000000],
    ],
    [
      [42, 46, 0xff1b1608], [37, 47, 0xff313360], [40, 47, 0xff314f1e], [42, 47, 0xff272a52],
    ],
  ],
  [ // Pose 12
    [
      [34, 47, 0xff3c4d8e], [37, 47, 0xff3c4d8e], [40, 47, 0xff282128],
    ],
    [
      [39, 46, 0xff33511f], [42, 46, 0xff1b1608], [37, 47, 0xff2d2a50], [40, 47, 0xff264488],
      [42, 47, 0xff282128],
    ],
  ],
  [ // Pose 13
    [
      [34, 47, 0xff3c4d8e], [37, 47, 0xff3c4d8e], [40, 47, 0xff1d010d], [42, 51, 0x00000000],
    ],
    [
      [39, 46, 0xff33511f], [42, 46, 0xff1b1608], [37, 47, 0xff2d2a50], [40, 47, 0xff2550a2],
      [42, 47, 0xff1d010d],
    ],
  ],
  [ // Pose 14
    [
      [34, 47, 0xff3c4d8e], [37, 47, 0xff3c4d8e], [40, 47, 0xff59a27e], [43, 50, 0x00000000],
      [42, 51, 0xff1d1123], [43, 52, 0xff303c73],
    ],
    [
      [42, 46, 0xff1b1608], [37, 47, 0xff2f2f59], [40, 47, 0xff1e020e], [42, 47, 0xff59a27e],
      [45, 51, 0xff1c071a],
    ],
  ],
  [ // Pose 15
    [
      [34, 48, 0xff3c4d8e], [37, 48, 0xff3d4e8f], [40, 48, 0xff241207], [43, 50, 0x00000000],
      [43, 51, 0xff282128], [42, 52, 0xff272c56], [45, 52, 0xff1b091a], [43, 53, 0xff2a3465],
    ],
    [
      [42, 47, 0xff1b1608], [37, 48, 0xff2d2a50], [40, 48, 0xff25274f], [42, 48, 0xff241207],
      [32, 51, 0x00000000], [46, 52, 0xe4170004], [46, 53, 0xff1e000c],
    ],
  ],
];

// The final cloak column and the first exposed-bow column in the draw.

const drawEdges = [
  [ // Pose 0
    [],
    [
      [44, 52, 0xff1f1a38],
    ],
  ],
  [ // Pose 1
    [],
    [
      [44, 52, 0xff282128],
    ],
  ],
  [ // Pose 2
    [
      [43, 51, 0x00000000],
    ],
    [],
  ],
  [ // Pose 3
    [
      [43, 51, 0x00000000],
    ],
    [
      [43, 51, 0x00000000],
    ],
  ],
  [ // Pose 4
    [],
    [
      [44, 51, 0xff282128],
    ],
  ],
  [ // Pose 5
    [],
    [
      [44, 51, 0x00000000],
    ],
  ],
  [ // Pose 6
    [],
    [
      [44, 51, 0xff272f5c],
    ],
  ],
  [ // Pose 7
    [],
    [
      [44, 52, 0xff1d030f],
    ],
  ],
  [ // Pose 8
    [],
    [
      [44, 52, 0xff242c59],
    ],
  ],
  [ // Pose 9
    [],
    [
      [44, 52, 0xff262c59],
    ],
  ],
  [ // Pose 10
    [],
    [
      [44, 51, 0xff282128],
    ],
  ],
  [ // Pose 11
    [
      [43, 51, 0x00000000],
    ],
    [
      [44, 51, 0x00000000],
    ],
  ],
  [ // Pose 12
    [
      [43, 51, 0x00000000],
    ],
    [],
  ],
  [ // Pose 13
    [
      [43, 51, 0x00000000],
    ],
    [
      [44, 51, 0x00000000],
    ],
  ],
  [ // Pose 14
    [],
    [
      [44, 51, 0xff1d1123],
    ],
  ],
  [ // Pose 15
    [],
    [
      [44, 52, 0xff272c56],
    ],
  ],
];
// Native-geometry data ends.

function paint(frame, texels) {
  for (const [x, y, colour] of texels) frame.d[y * frame.w + x] = colour;
}

function moveWalk(frame, result, step, dx, edges) {
  const bob = [1, 1, 0, 0, 0, 0, 0, 1][step % 8];
  for (const [row, spans] of openings.entries()) {
    const y = 44 + row + bob;
    if (y > 55) continue;
    for (const [left, right] of spans) {
      const start = left + Math.max(0, dx), end = right + Math.min(0, dx);
      for (let x = start; x <= end; x++) {
        const p = y * frame.w + x;
        result.d[p] = frame.d[p - dx];
      }
    }
  }
  paint(result, edges);
}

// Reuse the production attack compositor's ownership rule: the low bow is
// the connected part descending from the string/limb at row 47 of this draw.
function drawnBow(frame) {
  const mask = new Uint8Array(frame.d.length), pending = [];
  function visit(x, y) {
    if (x < 43 || x > 56 || y < 47 || y > 53) return;
    const p = y * frame.w + x;
    if (mask[p] || (frame.d[p] >>> 24) < 16) return;
    mask[p] = 1;
    pending.push(p);
  }
  for (let x = 44; x <= 56; x++) visit(x, 47);
  while (pending.length) {
    const p = pending.pop(), x = p % frame.w, y = Math.floor(p / frame.w);
    for (let yy = y - 1; yy <= y + 1; yy++) {
      for (let xx = x - 1; xx <= x + 1; xx++) visit(xx, yy);
    }
  }
  return mask;
}

function moveDraws(frames, result, sprite, bows, step, dx, edges) {
  const walk = result[sprite.walk[step]];
  // Draw four raises the entire bow above the moving knees. It reveals the
  // original leather hidden by the resting bow along the front of the stride.
  const uncovered = frames[sprite.attackWalk[3][step]];
  const lower = { ...uncovered, d: uncovered.d.slice() };
  for (let y = 48; y <= 55; y++) {
    for (let x = 26; x <= 49; x++) {
      const p = y * lower.w + x;
      lower.d[p] = x <= 43 ? walk.d[p] : uncovered.d[p - dx];
    }
  }
  paint(lower, edges);
  for (const [draw, row] of sprite.attackWalk.entries()) {
    const target = result[row[step]], bow = bows[draw];
    for (let y = 48; y <= 55; y++) {
      for (let x = 26; x <= 49; x++) {
        const p = y * target.w + x;
        if (!bow[p]) target.d[p] = lower.d[p];
      }
    }
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Trailblazer leg offset must be -1, 0 or 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  if (frames[0].w !== 80 || frames[0].h !== 64 || sprite.walk.length !== 16 || sprite.attackWalk.length !== 8) {
    throw new Error('Expected the sixteen native Trailblazer walk poses and eight bow draws.');
  }
  const side = dx < 0 ? 0 : 1;
  const bows = sprite.attack.map(index => drawnBow(frames[index]));
  for (const [step, index] of sprite.walk.entries()) {
    moveWalk(frames[index], result[index], step, dx, walkEdges[step][side]);
    moveDraws(frames, result, sprite, bows, step, dx, drawEdges[step][side]);
  }
  return result;
}
