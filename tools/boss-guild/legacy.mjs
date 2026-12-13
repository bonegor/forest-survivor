// New one-pixel portraits and dress for the two early frame-by-frame rigs.
// Both designs keep the original silhouette and hand-animated effects.
import original from '../../public/assets/art/bosses.js';
import { inflateRawSync } from 'node:zlib';
import retouches from './king-retouches.mjs';
import { packedPalette } from '../../public/js/art/palette.js';
import { hexPack } from '../../public/js/engine/pixels.js';
import kingSource from '../boss-chunky/base/boneking.mjs';
import demonSource from '../boss-chunky/base/demonlord.mjs';
import king from '../boss-chunky/boneking.mjs';
import demon from '../boss-chunky/demonlord.mjs';
import legged from '../boss-chunky/boneking-legs.mjs';
import floating from '../boss-chunky/boneking-shield.mjs';

export const painted = ['boneking', 'boneking_floating', 'boneking_legs', 'demonlord'];

function dressKing(pixels, w, n, stamp, shield) {
  // The nova's one-frame ivory flash stays as painted.
  if (n === 26) return;
  const pose = Buffer.from(original.boneking.frames[n], 'base64');
  const rest = Buffer.from(original.boneking.frames[0], 'base64');
  let eyeX = 80, eyeY = 80;
  for (let i = 0; i < pose.length; i++) {
    if (pose[i] !== 10 && pose[i] !== 11) continue;
    eyeX = Math.min(eyeX, i % 80);
    eyeY = Math.min(eyeY, Math.floor(i / 80));
  }
  const pad = (w - 80) / 2, dx = eyeX - 38, dy = eyeY - 23;
  const mark = (x, y, ...rows) => stamp(x + dx + pad, y + dy + pad, rows, (v, i) => {
    // Preserve the raised shield, blade, and crossed arm.
    if (shield && v >= 30 && v <= 42) return false;
    const px = i % w - pad, py = Math.floor(i / w) - pad;
    return rest[(py - dy) * 80 + px - dx] === pose[py * 80 + px];
  });
  // An ermine collar and two brass-bordered cobalt pauldrons.
  mark(26, 26,
    'nnk....................kngg',
    'zGgnk.kRRm.........mmk.ngGn',
    'NgGNgnkirRmmm...mmRRk.ngNnK',
    '.nGGgkkiiirRRmmmRRrkkgNNgK.',
    '.DNNnNuukrirRRRRrrmkunnnDk.',
    '.yDDnUUUukrriirRrmkuuuDDyk.',
    '..kyyDcUuukRriRRmkunnDykk..',
    '..kNunyyDDDkRRRmkDDyyunKk..',
    '..kggnnnkyTTDDDTTykunNNnk..',
    '...NnnKukukykUkykukunnKk...');
  mark(34, 18,
    '.mDDDytttDDDm.',
    '.kkTzzzzzTCCk.',
    '.kCzzzzzTTDCk.',
    '.kCzTzzTTCggk.',
    '.kCzTTCTTGgNk.',
    '.knkkkkTkkkkn.',
    '.mgkU!kCk!UkN.',
    '..CTkkkCkkkGk.',
    '..kTzTCkCGTgk.',
    '..mkCkkkkTCk..',
    '...kTzTCTTgk..',
    '...kCkTkTkDk..',
    '....kDDDDDk...',
    '.....kkkkk....');
  mark(32, 13,
    '.d............yd.',
    '.bd..ffyyyd..yd..',
    '.mDyyYykkdyyydm..',
    '..yffykcUkYyyb...',
    '..DyydkUukyddb...',
    '...bbbdkkdbbm....');
  // The smaller coat of arms on the walking variant.
  if (!shield) mark(37, 37,
    '.myyyym..',
    'myYTTTym.',
    'mycUUUym.',
    'myUcUUym.',
    'myuTTuym.',
    'mTTTTTTm.',
    'myuTTuym.',
    'myuTTuym.',
    'myuuTuym.',
    'myuuuubm.',
    '.myuubm..',
    '..mybm...',
    '...mm....');
}

// Torso anchors track the hand-drawn pose, not the wing's changing bounds.
const torsos = [
  [48,52], [48,52], [48,51], [48,50], [48,51], [48,52], [48,52],
  [47,56], [46,58], [48,53], [47,52], [46,52], [52,54], [52,54],
];
const brows = [
  [50,43], [50,43], [50,42], [50,41], [50,42], [50,43], [50,43],
  [47,49], [46,53], null, null, null, [56,45], [56,46],
];

// Read the hand-drawn ribs from each wing pose. Fold the sails back to
// wine in the lee of each rib and catch a slim warm edge on the other side.
function sails(pixels, w) {
  const c = Buffer.from(pixels);
  const rib = v => v === 3 || v === 19;
  for (let i = 0; i < c.length; i++) {
    if (![1, 10, 11, 16].includes(c[i])) continue;
    if (!c[i - 1] || !c[i + 1] || !c[i - w] || !c[i + w]) pixels[i] = 19;
    else if (rib(c[i - 1]) || rib(c[i - w])) pixels[i] = 11;
    else if (rib(c[i + 1])) pixels[i] = c[i] === 11 ? 1 : 16;
    else if (rib(c[i + 2]) || rib(c[i + w])) pixels[i] = c[i] === 11 ? 1 : 10;
    else if (rib(c[i - 2]) && c[i] === 1) pixels[i] = 11;
  }
}

function dressDemon(pixels, w, n, stamp) {
  sails(pixels, w);
  const [x, y] = torsos[n];
  const plate = v => v === 7 || v === 8 || v === 9 || (v >= 12 && v <= 15) || v === 17 || v === 18;
  // Long cut velvet folds, then the iron girdle.
  stamp(x - 11, y + 8, [
    '.pPpqqqkkk.KKKkkk.',
    'kkpPpppqqqqqqqkkk.',
    'kqkpPPpppqqqqqqqk.',
    'kqpkpPPpppqqkpqqqk',
    'kqppkppPppqqkpqqqk',
    'kqppqkpPppqqkpqqqk',
    'kqPpqkppppqqkppqqk',
    'kqPpqkqpppqqqkppqq',
    'kpPpqkqpppqqqkppqq',
    'kpPpqkqppppqqkqppq',
    'kpppqkqppppqqqkqpq',
    '.kpqkkqqpppqqqkqqq',
    '.kpkkkqqqppqqqkkqq',
    '..kk..kqqqqqqqk.kq',
  ], plate);
  stamp(x - 10, y + 4, [
    'KnnKkk..........kkK',
    'KKGgNKKkk....kknNgK',
    'kKnNGgnnnkkkkngGnnk',
    '.kkknNNNgbDDbnnkkk.',
    '...kknnKdy!!ydKkk..',
    '....kkkkbdyydBkk...',
    '.........kbbk......',
  ], plate);
  // Ribs curl around the original moving fire seal.
  stamp(x - 9, y - 6, [
    'nNNnKkkk......kk.',
    'KnnnNgNnk....kNnK',
    'knKKKngNnkkkkNNnK',
    'KnnnKKKnNKkkNnKKk',
    'kkNGgnkkKkkkKKnnk',
    '.kknNNgnk...nNNKk',
    '.kKKKknnk...nKKKk',
    '..nnNnKk....kNnnk',
    '..kknggnk...ggnkk',
    '...KKKnNnkkgnKkk.',
    '....KKKKKKKKKKk..',
  ], plate);
  stamp(x - 13, y - 11, [
    '....kkkkk.....',
    '...NgGGggnk...',
    '..NgGzGGgNNk..',
    '.kNgNgNNNNgnk.',
    '.KnnNgggNNnnk.',
    '.kkKnNNNNnKkk.',
    '.DyDkkKKKkDyk.',
    '.bDyytDDDydbk.',
    '.KkkbbDDbbkKk.',
    '..KNnnKKnnnk..',
    '..kggnnnnKk...',
    '...kNNNnk.....',
  ], plate);
  // Three profile poses in the dive show the fire surging over the face.
  // Leave their original fireball visible, with its position and timing.
  if (!brows[n]) return;
  const [bx, by] = brows[n];
  stamp(bx - 6, by - 5, [
    '..y...o....y.',
    '.yYoyYoyyoyy.',
    '.ooydoyooddo.',
    '.mkkdRorRkkm.',
    '.krrkkRkkrrk.',
    '.kYffkkkffYk.',
    '.mkY!krk!Yk..',
    '..mkkkrkkk...',
    '...kT!Y!Tk...',
    '...kmTTTmk...',
    '.....kmk.....',
  ], v => (v >= 4 && v <= 9) || v === 2);
}

export function paintLegacy(id) {
  const lord = id === 'demonlord', shield = id === 'boneking_floating';
  const base = lord ? demon(demonSource) : king(kingSource);
  const data = shield ? floating(base) : id === 'boneking_legs' ? legged(base) : base;
  if (retouches[id]) {
    const bytes = inflateRawSync(Buffer.from(retouches[id].data, 'base64'));
    const size = data.w * data.h;
    for (const [j, index] of retouches[id].indices.entries()) {
      data.frames[index] = bytes.subarray(size * j, size * (j + 1)).toString('base64');
    }
  }
  const palette = data.palette.slice();
  const tones = { ...packedPalette(), k: hexPack('#151225'), '!': hexPack(data.glow[0]) };
  const frames = data.frames.map((frame, n) => {
    const pixels = Buffer.from(frame, 'base64');
    const stamp = (x, y, rows, visible) => {
      for (const [j, row] of rows.entries()) for (let u = 0; u < row.length; u++) {
        const key = row[u], i = (j + y) * data.w + u + x;
        if (key === '.' || palette[pixels[i]] >>> 24 !== 255 || !visible(pixels[i], i)) continue;
        if (!tones[key]) throw Error('Missing material ' + key);
        const colour = tones[key] >>> 0;
        if (!palette.includes(colour)) palette.push(colour);
        pixels[i] = palette.indexOf(colour);
      }
    };
    (lord ? dressDemon : dressKing)(pixels, data.w, n, stamp, shield);
    return pixels.toString('base64');
  });
  if (palette.length > 256) throw Error('Palette overflow for ' + id);
  return { ...data, frames, palette };
}
