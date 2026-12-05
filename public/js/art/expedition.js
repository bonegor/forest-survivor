// Small, inhabited-looking camps for the two mountain passes. These are native pixel
// buffers, built once with the other scenery; only the pennants have moving frames.
import { makeBuf, hexPack } from '../engine/pixels.js';

const colors = {
  ink: '#3e3033', wood: '#665044', woodLight: '#b28a60', rope: '#d8bc85',
  shade: '#614440', clay: '#ad6548', clayLight: '#df9b68', clayRim: '#f0bc86',
  tealDark: '#254d50', teal: '#397879', tealLight: '#6aa6a0',
  redDark: '#6f3940', red: '#a6524e', redLight: '#ce7b65',
  linenDark: '#ab8d69', linen: '#ddc69b', linenLight: '#f4dfb4',
  snowShade: '#7795ad', snow: '#c4dbe8', snowLight: '#edf6fa',
  blueDark: '#344454', blue: '#546a7f', ice: '#99bdcc',
  goldDark: '#985435', gold: '#c17b41', goldLight: '#e5b46d',
  lamp: '#f2cb77', lampLight: '#fff0b0',
};
const C = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, hexPack(v)]));
const dot = (b, x, y, c) => {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < b.w && y < b.h) b.d[y * b.w + x] = c;
};
function rect(b, x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(b, i, j, c);
}
function line(b, x, y, X, Y, c) {
  const n = Math.max(Math.abs(X - x), Math.abs(Y - y));
  for (let k = 0; k <= n; k++) dot(b, x + (X - x) * k / (n || 1), y + (Y - y) * k / (n || 1), c);
}
function poly(b, pts, fill) {
  const ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], z = pts[j];
      if ((a[1] > y) !== (z[1] > y)) xs.push(a[0] + (z[0] - a[0]) * (y - a[1]) / (z[1] - a[1]));
    }
    xs.sort((a, z) => a - z);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) dot(b, x, y, typeof fill === 'function' ? fill(x, y) : fill);
  }
}
function ellipse(b, cx, cy, rx, ry, fill) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    if (dx * dx + dy * dy <= 1) dot(b, x, y, typeof fill === 'function' ? fill(x, y) : fill);
  }
}

function canopy() {
  const b = makeBuf(72, 49);
  // A low woven rug, an open dark interior, and slender cedar posts.
  poly(b, [[14, 38], [49, 35], [62, 45], [26, 48], [10, 43]], C.redDark);
  poly(b, [[17, 39], [49, 37], [58, 44], [26, 46], [14, 43]], C.red);
  line(b, 23, 40, 50, 39, C.linenDark); line(b, 22, 44, 54, 43, C.linenDark);
  for (let x = 26; x < 49; x += 5) { line(b, x, 40, x + 3, 42, C.linen); line(b, x + 3, 42, x, 44, C.linen); }
  poly(b, [[17, 24], [56, 20], [56, 39], [18, 42]], C.tealDark);
  poly(b, [[17, 24], [26, 24], [23, 36], [17, 40]], C.teal);
  poly(b, [[46, 22], [56, 20], [56, 39], [50, 35]], C.teal);
  line(b, 18, 25, 20, 35, C.tealLight); line(b, 53, 24, 54, 35, C.tealLight);
  rect(b, 16, 20, 2, 24, C.wood); line(b, 16, 21, 16, 43, C.woodLight);
  rect(b, 56, 18, 2, 25, C.wood); line(b, 56, 21, 56, 42, C.woodLight);
  line(b, 12, 24, 2, 43, C.rope); line(b, 62, 20, 69, 40, C.rope);
  rect(b, 1, 41, 2, 5, C.wood); rect(b, 68, 38, 2, 5, C.wood);
  // The roof is striped across its two pitched planes, with a warmer linen edge.
  const left = [[7, 24], [24, 6], [48, 3], [34, 23]];
  const right = [[48, 3], [66, 20], [34, 23]];
  poly(b, left, (x, y) => ((x + Math.floor(y * .55)) % 14 < 7 ? C.linen : C.teal));
  poly(b, right, (x, y) => ((x - Math.floor(y * .6)) % 14 < 7 ? C.linenDark : C.tealDark));
  line(b, 24, 6, 48, 3, C.linenLight); line(b, 7, 24, 34, 23, C.linenLight);
  line(b, 48, 3, 34, 23, C.tealLight); line(b, 35, 23, 66, 20, C.linen);
  for (let x = 8; x < 65; x++) {
    const y = x < 34 ? 24 : Math.round(23 - (x - 34) * 3 / 32);
    rect(b, x, y, 1, 3 + (Math.floor(x / 4) % 2), x % 14 < 7 ? C.linen : C.teal);
  }
  // A cushion and folded blanket in the shade.
  ellipse(b, 40, 37, 8, 3, C.redDark); rect(b, 33, 35, 13, 3, C.red); line(b, 34, 35, 44, 35, C.redLight);
  return b;
}

function snowTent() {
  const b = makeBuf(66, 49);
  // Frost blue back roof, ochre canvas facing the fire, a snow-dusted ridge.
  poly(b, [[10, 43], [27, 8], [48, 4], [62, 36], [40, 45]], C.blueDark);
  poly(b, [[27, 8], [48, 4], [62, 36], [40, 44]], (x, y) => (x + y * 2) % 17 < 2 ? C.blueDark : C.blue);
  poly(b, [[9, 43], [27, 8], [43, 44]], (x, y) => x < 26 ? C.gold : C.goldDark);
  line(b, 27, 8, 9, 43, C.goldLight); line(b, 27, 8, 43, 44, C.wood);
  poly(b, [[21, 41], [28, 19], [35, 42]], C.ink);
  poly(b, [[24, 38], [28, 26], [31, 40]], C.shade);
  line(b, 28, 20, 22, 41, C.linenDark); line(b, 29, 21, 35, 42, C.goldLight);
  poly(b, [[21, 40], [34, 40], [38, 44], [19, 44]], C.wood);
  line(b, 23, 42, 33, 42, C.linenDark);
  // The roof cap hangs irregularly over the canvas: a few short icicles.
  poly(b, [[25, 7], [47, 2], [52, 9], [45, 11], [37, 11], [29, 15], [21, 17]], C.snow);
  line(b, 25, 7, 47, 2, C.snowLight); line(b, 21, 17, 29, 15, C.snowLight);
  for (const [x, y, n] of [[31, 14, 4], [38, 12, 3], [47, 11, 5]]) line(b, x, y, x, y + n, C.ice);
  line(b, 24, 12, 2, 43, C.rope); line(b, 51, 12, 64, 42, C.rope);
  rect(b, 1, 41, 2, 5, C.wood); rect(b, 63, 40, 2, 5, C.wood);
  ellipse(b, 13, 44, 9, 3, C.snowShade); ellipse(b, 11, 43, 9, 2, C.snow);
  ellipse(b, 48, 44, 11, 3, C.snowShade); ellipse(b, 48, 43, 11, 2, C.snowLight);
  // The lantern is mounted by the entrance, not a second campfire.
  line(b, 39, 27, 43, 26, C.wood); rect(b, 40, 28, 5, 6, C.ink);
  rect(b, 41, 29, 3, 4, C.lamp); dot(b, 41, 29, C.lampLight); line(b, 40, 34, 44, 34, C.woodLight);
  return b;
}

function jars() {
  const b = makeBuf(25, 23);
  for (const [x, y, r, h] of [[8, 14, 7, 8], [18, 17, 5, 5]]) {
    ellipse(b, x, y, r, h, (px) => px < x - 2 ? C.clayLight : px > x + 2 ? C.shade : C.clay);
    ellipse(b, x, y - h + 1, r * .65, 2, C.clayRim);
    ellipse(b, x, y - h, r * .45, 1, C.ink);
    line(b, x - r + 2, y - 2, x - r + 2, y + 2, C.clayRim);
    line(b, x - r + 2, y + 4, x + r - 2, y + 4, C.linenDark);
  }
  // Amphora handles curl back into the shoulders.
  line(b, 2, 7, 0, 10, C.shade); line(b, 0, 10, 2, 14, C.clayLight);
  line(b, 13, 7, 16, 10, C.shade); line(b, 16, 10, 14, 14, C.clay);
  return b;
}

function supplies(snow = false) {
  const b = makeBuf(31, 22);
  poly(b, [[2, 11], [19, 8], [29, 12], [12, 16]], C.woodLight);
  poly(b, [[2, 11], [12, 16], [12, 21], [2, 17]], C.wood);
  poly(b, [[12, 16], [29, 12], [29, 18], [12, 21]], C.shade);
  line(b, 4, 12, 12, 15, C.rope); line(b, 12, 15, 27, 12, C.rope);
  line(b, 18, 14, 18, 19, C.rope); line(b, 23, 13, 23, 18, C.woodLight);
  // Two rolled bedrolls, tied in the middle.
  for (const [x, y, c, hi] of [[8, 8, C.red, C.redLight], [19, 6, C.teal, C.tealLight]]) {
    rect(b, x - 6, y - 3, 12, 5, c); ellipse(b, x + 6, y - 1, 2, 3, C.ink);
    ellipse(b, x + 6, y - 1, 1, 2, c); line(b, x - 5, y - 3, x + 4, y - 3, hi);
    rect(b, x - 1, y - 3, 2, 5, C.rope);
  }
  if (snow) { line(b, 4, 4, 13, 4, C.snowLight); line(b, 15, 2, 24, 2, C.snow); }
  return b;
}

function sled() {
  const b = makeBuf(44, 28);
  // Two swept runners, planked deck, strapped baggage and a coiled tow line.
  for (const y of [20, 26]) {
    line(b, 4, y, 37, y - 5, C.wood); line(b, 4, y - 1, 37, y - 6, C.woodLight);
    line(b, 37, y - 5, 41, y - 9, C.wood); dot(b, 40, y - 10, C.rope);
  }
  for (let x = 7; x < 35; x += 4) line(b, x, 16, x + 1, 22, C.woodLight);
  poly(b, [[8, 13], [32, 9], [36, 16], [13, 20]], C.wood);
  for (let y = 12; y <= 17; y += 2) line(b, 11, y + 2, 32, y - 2, C.woodLight);
  poly(b, [[10, 7], [22, 5], [25, 11], [13, 14]], C.redDark);
  poly(b, [[10, 7], [22, 5], [23, 8], [12, 10]], C.red);
  poly(b, [[24, 7], [31, 6], [34, 13], [26, 14]], C.teal);
  line(b, 17, 7, 20, 15, C.rope); line(b, 29, 8, 31, 15, C.rope);
  line(b, 12, 6, 21, 4, C.snowLight); line(b, 25, 6, 31, 5, C.snow);
  ellipse(b, 6, 23, 4, 2, C.rope); ellipse(b, 6, 23, 2, 1, 0);
  return b;
}

function firewood(snow) {
  const b = makeBuf(25, 15);
  for (const [x, y] of [[5, 10], [12, 11], [19, 10], [9, 6], [16, 6]]) {
    line(b, x - 3, y - 2, x + 2, y - 5, C.wood); line(b, x - 2, y, x + 4, y - 4, C.woodLight);
    ellipse(b, x - 1, y, 3, 2, C.shade); ellipse(b, x - 1, y, 2, 1, C.linenDark); dot(b, x - 1, y, C.wood);
  }
  if (snow) { line(b, 7, 1, 17, 1, C.snow); line(b, 8, 0, 14, 0, C.snowLight); }
  return b;
}

function pennant(snow, frame) {
  const b = makeBuf(27, 39);
  const wave = [0, 1, 0, -1][frame], base = snow ? C.red : C.teal, hi = snow ? C.redLight : C.tealLight;
  line(b, 8, 2, 8, 36, C.wood); line(b, 7, 3, 7, 35, C.woodLight);
  poly(b, [[9, 4], [20, 6 + wave], [25, 5 + wave], [22, 11 + wave], [25, 16 + wave], [17, 16], [9, 13]], base);
  line(b, 10, 4, 20, 6 + wave, hi); line(b, 10, 12, 18, 14, hi);
  line(b, 13, 8, 17, 9, C.linen); line(b, 15, 7, 15, 11, C.linenLight);
  ellipse(b, 8, 36, 5, 2, snow ? C.snowShade : C.wood);
  ellipse(b, 7, 35, 4, 2, snow ? C.snowLight : C.linenDark);
  dot(b, 7, 1, C.rope);
  return b;
}

const still = (gen) => ({ gen: () => [gen()], outline: false, burst: false });
export const EXPEDITION_ART = {
  caravan_canopy: still(canopy),
  caravan_jars: still(jars),
  caravan_supplies: still(() => supplies(false)),
  caravan_pennant: { gen: () => [0, 1, 2, 3].map(f => pennant(false, f)), outline: false, burst: false },
  expedition_tent: still(snowTent),
  expedition_sled: still(sled),
  expedition_supplies: still(() => supplies(true)),
  expedition_firewood: still(() => firewood(true)),
  expedition_pennant: { gen: () => [0, 1, 2, 3].map(f => pennant(true, f)), outline: false, burst: false },
};
