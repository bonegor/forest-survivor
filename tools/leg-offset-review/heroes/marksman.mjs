// The production Marksman’s native coat, crossbow and approaching thighs overlap.
// These openings come from the grounded rig with its legs removed. Within
// each pair of inclusive x coordinates, both pixels are visible lower-layer
// samples. Its two torso heights share the same foreground silhouette.
const openings = [
  [[31, 35], [55, 56]], // y45
  [[31, 34], [48, 49], [54, 56]], // y46
  [[31, 33], [48, 49], [53, 56]], // y47
  [[31, 33], [45, 46], [48, 56]], // y48
  [[31, 32], [39, 40], [45, 46], [49, 56]], // y49
  [[31, 32], [38, 40], [44, 47], [49, 56]], // y50
  [[31, 32], [38, 56]], // y51
  [[31, 32], [37, 56]], // y52
  [[31, 32], [35, 56]], // y53
  [[31, 56]], // y54
  [[31, 56]], // y55
];
const bob = [1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1];

// At a hem, the displaced leg reveals leather or blends with a translucent
// garment edge. The native grounded rig supplies those exact composite texels.
// Each pair gives back and forward [x, y, packed RGBA] corrections for a pose.
const coatEdges = [
  [ // Phase 0
    [
      [39, 48, 0xffdfeaf1], [46, 48, 0xff2a0c1b], [43, 49, 0xff230317], [44, 49, 0xff634b52],
      [46, 49, 0xff1d275c], [47, 49, 0xff3a1d25], [40, 50, 0xff2b1d2a], [46, 50, 0xff3e73d2],
      [40, 51, 0x00000000], [47, 51, 0xff2a3263], [48, 51, 0xff210014], [34, 52, 0xff6d5153],
      [36, 52, 0xff230317], [47, 52, 0xff2d376b], [48, 52, 0xff2e3668], [33, 53, 0xff220214],
      [34, 53, 0xff8b6e6b], [33, 54, 0xff220617],
    ],
    [
      [46, 48, 0xff2a0e1b], [47, 48, 0xff24031a], [43, 49, 0xff220214], [44, 49, 0xff634b52],
      [45, 49, 0xff4880dc], [47, 49, 0xff3a1d25], [48, 49, 0xff1d275c], [38, 50, 0xff27234e],
      [39, 50, 0xff2b1d2a], [45, 50, 0x00000000], [48, 50, 0xff1f0213], [49, 50, 0xff26152e],
      [38, 51, 0x00000000], [48, 51, 0xff220214], [49, 51, 0xff2a3263], [35, 52, 0xff927673],
      [38, 52, 0xff2a3365], [48, 52, 0xff241b3a], [49, 52, 0xff2d376b], [34, 53, 0xff8b6e6b],
      [35, 53, 0xff230213], [37, 53, 0xff2a3365], [34, 54, 0xff1f0213], [35, 54, 0xff27152f],
      [36, 54, 0xff2d3465],
    ],
  ],
  [ // Phase 1
    [
      [39, 48, 0xffdfeaf1], [45, 48, 0xff513a3f], [46, 48, 0xff2a0c1b], [43, 49, 0xff230317],
      [44, 49, 0xff634b52], [46, 49, 0xff26244f], [47, 49, 0xff3a1d25], [38, 50, 0xff26244f],
      [40, 50, 0xff2d0d26], [46, 50, 0xff2a1f3e], [48, 50, 0xff200011], [35, 51, 0xff907672],
      [40, 51, 0xff1c0316], [47, 51, 0xff222241], [48, 51, 0xff210114], [34, 52, 0xff6d5153],
      [47, 52, 0xff2e386a], [35, 53, 0xff230316],
    ],
    [
      [46, 48, 0xff2a0e1b], [47, 48, 0xff200316], [40, 49, 0xff4a2e37], [43, 49, 0xff220214],
      [44, 49, 0xff634b52], [45, 49, 0xff4880dc], [47, 49, 0xff3a1d25], [48, 49, 0xff26244f],
      [39, 50, 0x00000000], [45, 50, 0x00000000], [48, 50, 0xff1f0213], [49, 50, 0xff210115],
      [38, 51, 0xff1f0116], [48, 51, 0xff200316], [49, 51, 0xff222241], [35, 52, 0xff927673],
      [36, 52, 0xff250316], [38, 52, 0xff2c3365], [48, 52, 0xff2c3568], [49, 52, 0xff2e386a],
      [37, 53, 0xff2d3566], [35, 54, 0x00000000],
    ],
  ],
  [ // Phase 2
    [
      [39, 47, 0xffdfeaf1], [45, 47, 0xff513a40], [43, 48, 0xff230317], [44, 48, 0xff634b52],
      [46, 48, 0x00000000], [40, 49, 0xff2d0d26], [44, 49, 0xff211b3c], [46, 49, 0xff1f0e38],
      [40, 50, 0xff1e2b65], [47, 50, 0xff230116], [48, 50, 0xff210114], [36, 52, 0xff1d0214],
    ],
    [
      [46, 47, 0xff2a0e1b], [40, 48, 0xff4a2e37], [43, 48, 0xff220214], [44, 48, 0xff634b52],
      [45, 48, 0xff4880dc], [45, 49, 0xff2b1d2a], [48, 49, 0xff1e0111], [43, 50, 0xff361723],
      [48, 50, 0xff220214], [49, 50, 0xff230116], [37, 51, 0xff280c26], [38, 51, 0xff25091f],
      [36, 52, 0xff1d0112], [37, 52, 0xff210115],
    ],
  ],
  [ // Phase 3
    [
      [39, 47, 0xffdfeaf1], [45, 47, 0xff513a40], [43, 48, 0xff230317], [44, 48, 0xff634b52],
      [46, 48, 0x00000000], [40, 49, 0xd823091c], [44, 49, 0xff211b3c], [46, 49, 0x00000000],
      [40, 50, 0xff281834], [43, 50, 0xff361723], [47, 50, 0x00000000],
    ],
    [
      [46, 47, 0xff2a0e1b], [40, 48, 0xff4a2e37], [44, 48, 0xff634b52], [45, 48, 0xff4880dc],
      [45, 49, 0xff2b1d2a], [44, 50, 0xff25377a], [48, 50, 0xff210014], [48, 51, 0xff210216],
    ],
  ],
  [ // Phase 4
    [
      [39, 47, 0xffdfeaf1], [43, 47, 0xff290c1d], [45, 47, 0xff513a40], [46, 48, 0x00000000],
      [46, 49, 0x00000000], [40, 50, 0xea200213], [43, 50, 0xff361a25],
    ],
    [
      [46, 47, 0xff290c1d], [40, 48, 0xff4a2e37], [45, 48, 0xff614950], [45, 49, 0xff2a2f59],
      [44, 50, 0xff1c0213],
    ],
  ],
  [ // Phase 5
    [
      [39, 47, 0xffdfeaf1], [43, 47, 0xff290c1d], [46, 47, 0xff2a0c1b], [46, 48, 0x00000000],
      [42, 49, 0xff190210], [46, 49, 0x00000000], [42, 50, 0xff2d0c1a], [43, 50, 0xff361a24],
    ],
    [
      [46, 47, 0xff290c1d], [47, 47, 0xff20061b], [40, 48, 0xff4a2e37], [45, 48, 0xff624951],
      [44, 49, 0xff211b3c], [45, 49, 0xff272a52], [43, 50, 0xff361723], [44, 50, 0xff3f79df],
      [48, 51, 0xff262142],
    ],
  ],
  [ // Phase 6
    [
      [39, 47, 0xffdfeaf1], [43, 47, 0xff290c1d], [45, 47, 0xff513a40], [42, 48, 0xff260619],
      [43, 48, 0xff230316], [42, 49, 0xff190210], [43, 49, 0xff351421], [46, 49, 0x00000000],
      [40, 50, 0xff281834], [42, 50, 0xff2d0c1a], [43, 50, 0xff361723], [47, 50, 0x00000000],
      [47, 51, 0xff2a244a],
    ],
    [
      [46, 47, 0xff2a0e1b], [40, 48, 0xff4a2e37], [43, 48, 0xff220214], [44, 48, 0xff634d53],
      [45, 48, 0xff634b52], [42, 49, 0xff19010f], [43, 49, 0xff351421], [44, 49, 0xff211b3c],
      [45, 49, 0xff282a50], [43, 50, 0xff361723], [44, 50, 0xff4176d5], [48, 50, 0xff220214],
      [49, 51, 0xff2a244a],
    ],
  ],
  [ // Phase 7
    [
      [39, 48, 0xffdfeaf1], [43, 48, 0xff290c1d], [45, 48, 0xff513a40], [43, 49, 0xff230316],
      [46, 49, 0x00000000], [40, 50, 0xff261d3a], [42, 50, 0xff19010f], [44, 50, 0xff211b3c],
      [46, 50, 0xff2b1d2a], [40, 51, 0xff262449], [42, 51, 0xff2d0919], [43, 51, 0xff361a25],
      [47, 51, 0xff2b1d2a], [48, 51, 0xff210114], [47, 52, 0xff25254b], [36, 53, 0xff1d0214],
      [35, 54, 0xff230115],
    ],
    [
      [46, 48, 0xff2a0e1b], [40, 49, 0xff4a2e37], [45, 49, 0xff654c52], [42, 50, 0xff19010f],
      [44, 50, 0xff201a39], [45, 50, 0xff4d343b], [48, 50, 0xff1e0111], [42, 51, 0xff2d0919],
      [43, 51, 0xff361a25], [44, 51, 0xff1f3372], [49, 51, 0xff2b1d2a], [37, 52, 0xff280c26],
      [38, 52, 0xff230213], [48, 52, 0xff2a3263], [49, 52, 0xff25254b], [36, 53, 0xff1d0112],
      [37, 53, 0xc927061e],
    ],
  ],
  [ // Phase 8
    [
      [39, 48, 0xffdfeaf1], [43, 48, 0xff290c1d], [45, 48, 0xff513a40], [40, 50, 0xff25377a],
      [42, 50, 0xff190110], [46, 50, 0x00000000], [40, 51, 0xff3f79df], [42, 51, 0xff2d0919],
      [43, 51, 0xff361a25], [47, 51, 0xff2b1d2a], [48, 51, 0xff210114], [35, 52, 0xff917573],
      [34, 53, 0xff8a6c69], [33, 54, 0xff1f0314], [34, 54, 0xff1f0314],
    ],
    [
      [46, 48, 0xff2a0e1b], [40, 49, 0xff4a2e37], [43, 49, 0xff220214], [45, 49, 0xff654c52],
      [42, 50, 0xff190110], [45, 50, 0xff462933], [38, 51, 0x00000000], [43, 51, 0xff361a25],
      [44, 51, 0xff1d1634], [48, 51, 0xff210014], [49, 51, 0xff2b1d2a], [38, 52, 0xff210216],
      [48, 52, 0xff292f5c], [36, 53, 0xff1d0111], [37, 53, 0xff28284d], [35, 54, 0xff220216],
    ],
  ],
  [ // Phase 9
    [
      [39, 48, 0xffdfeaf1], [43, 48, 0xff290c1d], [45, 48, 0xff513a40], [43, 49, 0xff230316],
      [40, 50, 0xff274590], [42, 50, 0xff19010f], [35, 51, 0xff907672], [40, 51, 0xff262143],
      [42, 51, 0xff2d0919], [43, 51, 0xff361a25], [34, 53, 0xff8a6c69], [35, 54, 0xc9240618],
    ],
    [
      [46, 48, 0xff2a0e1b], [40, 49, 0xff4a2e37], [45, 49, 0xff634c53], [39, 50, 0x00000000],
      [45, 50, 0xff422631], [38, 51, 0xdc200318], [42, 51, 0xff2d0919], [43, 51, 0xff361a25],
      [44, 51, 0xff19010f], [35, 52, 0xff927673], [38, 52, 0xff28284d], [48, 52, 0xff1f0213],
      [36, 53, 0xff1d0111], [37, 53, 0xff262142], [35, 54, 0x00000000],
    ],
  ],
  [ // Phase 10
    [
      [39, 47, 0xffdfeaf1], [43, 47, 0xff290c1d], [45, 47, 0xff513a40], [43, 48, 0xff230316],
      [40, 49, 0xff231936], [40, 50, 0xff292648], [42, 50, 0xff2d0919], [43, 50, 0xff361723],
      [36, 52, 0xff1d0214],
    ],
    [
      [46, 47, 0xff2a0e1b], [40, 48, 0xff4a2e37], [45, 48, 0xff654c52], [42, 49, 0xff19010f],
      [44, 49, 0xff211b3c], [45, 49, 0xff3e2833], [42, 50, 0xff2d0919], [43, 50, 0xff361a25],
      [44, 50, 0xff22367b], [37, 51, 0xff280c26], [38, 51, 0xff280217], [37, 52, 0x00000000],
    ],
  ],
  [ // Phase 11
    [
      [39, 47, 0xffdfeaf1], [43, 47, 0xff290c1d], [45, 47, 0xff513a40], [40, 49, 0xff2b1d2a],
      [44, 49, 0xff201a39], [40, 50, 0xff210213], [43, 50, 0xff361a25],
    ],
    [
      [46, 47, 0xff290c1d], [40, 48, 0xff4a2e37], [45, 48, 0xff614a50], [44, 49, 0xff201a39],
      [45, 49, 0xff4276d1], [44, 50, 0xff241c3c],
    ],
  ],
  [ // Phase 12
    [
      [39, 47, 0xffdfeaf1], [45, 47, 0xff513a40], [43, 48, 0xff230317], [44, 48, 0xff634b52],
      [46, 48, 0xff1d0113], [40, 49, 0xff2b1d2a], [46, 49, 0xff282857], [48, 49, 0xff1f0012],
      [42, 50, 0xff2d0919], [47, 50, 0x00000000],
    ],
    [
      [46, 47, 0xff2a0e1b], [40, 48, 0xff4a2e37], [44, 48, 0xff634b52], [45, 48, 0xff4880dc],
      [48, 48, 0xff1d0113], [45, 49, 0xff2b1d2a], [48, 49, 0xff1f0213], [49, 49, 0xff1a010e],
      [42, 50, 0xff2d0919], [43, 50, 0xff361a25], [44, 50, 0xff250318], [48, 50, 0xff220214],
      [48, 51, 0xff1f0116],
    ],
  ],
  [ // Phase 13
    [
      [39, 47, 0xffdfeaf1], [46, 47, 0xff2a0e1b], [47, 47, 0xff210118], [43, 48, 0xff230317],
      [44, 48, 0xff634b52], [46, 48, 0xff4176d5], [47, 48, 0xff3a1d25], [40, 49, 0xff2d0d26],
      [46, 49, 0xff2d376b], [48, 49, 0xff1f0012], [40, 50, 0xff3b68ca], [43, 50, 0xff341923],
      [47, 50, 0xff1f0014], [48, 50, 0xff210114],
    ],
    [
      [46, 47, 0xff2a0e1b], [47, 47, 0xff200820], [48, 47, 0xff22367b], [40, 48, 0xff4a2e37],
      [43, 48, 0xff220214], [44, 48, 0xff634b52], [45, 48, 0xff4880dc], [47, 48, 0xff3a1d25],
      [48, 48, 0xff4176d5], [45, 49, 0x00000000], [49, 49, 0xff2b3362], [42, 50, 0xff2d0c1a],
      [43, 50, 0xff361924], [44, 50, 0xff230115], [48, 50, 0xff200316], [49, 50, 0xff1f0014],
      [48, 51, 0xff2c3464],
    ],
  ],
  [ // Phase 14
    [
      [39, 47, 0xffdfeaf1], [46, 47, 0xff2a0e1b], [47, 47, 0xff210118], [49, 47, 0x00000000],
      [43, 48, 0xff230317], [46, 48, 0xff4176d5], [47, 48, 0xff3a1d25], [40, 49, 0xff331927],
      [46, 49, 0xff242446], [48, 49, 0xff1e0111], [40, 50, 0xff1c2a6a], [47, 50, 0xff2e386a],
      [48, 50, 0xff210014], [47, 51, 0xff2d3667], [48, 51, 0xff222243],
    ],
    [
      [46, 47, 0xff2a0e1b], [47, 47, 0xff200820], [48, 47, 0xff213a7d], [40, 48, 0xff4a2e37],
      [43, 48, 0xff220214], [44, 48, 0xff634b52], [48, 48, 0xff4176d5], [49, 49, 0xff2e386a],
      [43, 50, 0xff361723], [48, 50, 0xff210014], [49, 50, 0xff2e386a], [48, 51, 0xff201a39],
      [49, 51, 0xff2d3667],
    ],
  ],
  [ // Phase 15
    [
      [39, 48, 0xffdfeaf1], [46, 48, 0xff290c1d], [47, 48, 0xff210118], [43, 49, 0xff230317],
      [44, 49, 0xff634b52], [46, 49, 0xff3e73d2], [47, 49, 0xff3a1d25], [40, 50, 0xff2d0d26],
      [46, 50, 0xff231c36], [48, 50, 0xff1e0111], [40, 51, 0xff180d31], [47, 51, 0xff2e3668],
      [48, 52, 0xff2c3464], [36, 53, 0xff1d0214],
    ],
    [
      [46, 48, 0xff2a0e1b], [48, 48, 0xff1f204a], [40, 49, 0xff4a2e37], [43, 49, 0xff220214],
      [44, 49, 0xff634b52], [45, 49, 0xff4880dc], [48, 49, 0xff3e73d2], [45, 50, 0x00000000],
      [48, 50, 0xff1e0111], [49, 50, 0xff2e3668], [48, 51, 0xff210014], [37, 52, 0xff280c26],
      [38, 52, 0xff1b0114], [36, 53, 0xff1d0112], [37, 53, 0xff230217],
    ],
  ],
];

// The moving strike removes the resting crossbow before placing its own
// stock, exposing a handful of different lower-layer pixels at wide strides.
const attackEdges = [
  [ // Phase 0
    [
      [44, 48, 0xff5e454c], [45, 48, 0xff381624], [37, 52, 0xff252c59], [35, 54, 0xff2a2c5a],
    ],
    [
      [44, 48, 0xff2b1d2a], [45, 48, 0xff644f55], [37, 52, 0xff241c3c], [35, 54, 0xff281734],
    ],
  ],
  [ // Phase 1
    [
      [44, 48, 0xff5e454c], [45, 48, 0xff250213], [37, 52, 0xff2a3365],
    ],
    [
      [44, 48, 0xff2b1d2a], [45, 48, 0xff5f484e], [37, 52, 0xff2a2c5a],
    ],
  ],
  [ // Phase 2
    [
      [37, 51, 0xff262041],
    ],
    [
      [37, 51, 0x00000000],
    ],
  ],
  [ // Phase 3
    [],
    [],
  ],
  [ // Phase 4
    [],
    [],
  ],
  [ // Phase 5
    [],
    [],
  ],
  [ // Phase 6
    [],
    [],
  ],
  [ // Phase 7
    [
      [44, 48, 0xff523a43], [45, 48, 0x00000000], [37, 52, 0xff1f0114], [35, 54, 0xff220215],
    ],
    [
      [44, 48, 0xff2b1d2a], [45, 48, 0xff4880dc], [37, 52, 0x00000000],
    ],
  ],
  [ // Phase 8
    [
      [44, 48, 0xff543d44], [45, 48, 0x00000000], [37, 52, 0xff282247],
    ],
    [
      [44, 48, 0xff2b1d2a], [45, 48, 0xff4880dc], [37, 52, 0xff1f0114],
    ],
  ],
  [ // Phase 9
    [
      [44, 48, 0xff533c43], [45, 48, 0x00000000], [37, 52, 0xff2d3465], [35, 54, 0xbd200416],
    ],
    [
      [44, 48, 0xff2b1d2a], [45, 48, 0xff4880dc], [37, 52, 0xff231936],
    ],
  ],
  [ // Phase 10
    [
      [37, 51, 0xff241b3a],
    ],
    [
      [37, 51, 0x00000000],
    ],
  ],
  [ // Phase 11
    [],
    [],
  ],
  [ // Phase 12
    [],
    [],
  ],
  [ // Phase 13
    [],
    [],
  ],
  [ // Phase 14
    [],
    [],
  ],
  [ // Phase 15
    [
      [44, 48, 0xff654c52], [45, 48, 0xff262143], [37, 52, 0xff241b3c],
    ],
    [
      [44, 48, 0xff2b1d2a], [45, 48, 0xff644f55], [37, 52, 0x00000000],
    ],
  ],
];

function paintEdges(frame, edges) {
  for (const [x, y, colour] of edges) frame.d[y * frame.w + x] = colour;
}

export function shiftHeroLegs(frames, sprite, dx) {
  if (![-1, 0, 1].includes(dx)) throw new RangeError('Marksman leg offset must be -1, 0 or 1.');
  const result = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return result;
  if (frames[0].w !== 80 || frames[0].h !== 64 || sprite.walk.length !== bob.length) {
    throw new Error('Expected the sixteen 80 × 64 Marksman walk poses.');
  }
  const direction = dx < 0 ? 0 : 1;
  for (const [step, index] of sprite.walk.entries()) {
    const source = frames[index], target = result[index];
    for (const [row, spans] of openings.entries()) {
      const y = 45 + row + bob[step];
      if (y < 46 || y > 55) continue;
      for (const [left, right] of spans) {
        const first = left + Math.max(0, dx), last = right + Math.min(0, dx);
        for (let x = first; x <= last; x++) {
          const pixel = y * source.w + x;
          target.d[pixel] = source.d[pixel - dx];
        }
      }
    }
    paintEdges(target, coatEdges[step][direction]);

    for (const row of sprite.attackWalk) {
      const attackIndex = row[step], attack = frames[attackIndex], shifted = result[attackIndex];
      for (let y = 48; y <= 55; y++) {
        // The standing upper pose owns all rows above 48 and the stock at (49+,48).
        const last = y === 48 ? 48 : 56;
        for (let x = 31; x <= last; x++) {
          const pixel = y * attack.w + x;
          if (attack.d[pixel] === source.d[pixel]) shifted.d[pixel] = target.d[pixel];
        }
      }
      paintEdges(shifted, attackEdges[step][direction]);
    }
  }
  return result;
}
