import { HERO_ART } from '../../js/art/heroes.js';
import { hexPack } from '../../js/engine/pixels.js';

// The hood opens around a bare, three-quarter spectral face. The near
// eyelid, nose, cheek light and chin form a continuous plane; the far
// cheek recedes into the cowl above the high collar.
const cowl = [
  '.....kssmk',
  '...ksmhhhmk',
  '.ksmmhlllhmkk',
  'smmhlllhmmmssk',
  'mlhhmssskkkssk',
  '..smsknbtffbkn',
  '...sknbbtPEtnkk',
  '..ksknbttfLOvnk',
  '..ksknbttffBvnk',
  '..ssmnnbBfPrnk',
  '...smdnnbfBnk',
  '....smvknBtnk',
  '.....kdvvmmnk',
];
const inks = Object.fromEntries(Object.entries({
  k:'282438', n:'322638', s:'414357', m:'626880', l:'9498a9',
  h:'a8adba', d:'4c364e', v:'704661', p:'975e77', b:'76586e',
  t:'a08c99', f:'c9b4b1', P:'e9d8c8', O:'ad9299', r:'77596b',
  E:'463b50', L:'d2baba', B:'946e81', G:'baa389', I:'d5d9d2', S:'8597a8',
}).map(([key, hex]) => [key, hexPack('#' + hex)]));

// Understitch the mantle where its turning sleeve exposes the backing.
// Each pair is a texel relative to the crown on that exact source pose.
// The long open spaces between the hanging strips are part of the cut.
const idleSeams = [
  [-12,10,-13,18,-10,22],[-12,18,-9,23,-8,28],[-12,19,-9,24],[-11,19,-8,24],
  [-11,19,-7,24],[-10,19,-7,24],[-10,19],[-11,18,-6,24],
  [-11,18],[-12,18,-7,23],[-12,17,-7,22],[-12,9,-13,17,-8,22],
  [-13,9,-13,17,-9,22],[-13,9,-14,17,-9,22],[-14,17,-10,21,-9,22],[-13,18,-10,22],
];
const glideSeams = [
  [-14,20,-13,20,-1,26],[-13,20,-1,26],[-1,26],[-13,21,-1,26],
  [-13,21,-1,26],[-1,26],[-13,22,-1,26],[-13,22,-1,26],
  [-12,12,-13,22,-1,26],[-13,12,-12,12,-13,13,-13,22,-1,26],
  [-13,21,-1,26],[-13,21,-1,26],[-13,21,-1,26],
  [-13,20,-1,26],[-13,20,-1,26],[-13,20,-1,26],
];
const slashSeams = [
  [],[],[],[],[-13,11,-16,17],[-13,11,-16,17,-11,24],
  [-12,11,4,19,5,20,-14,21,-9,26,-2,26],[-12,23,-1,26],[-13,21,-1,26],[],
];

function crown(frame) {
  for (let y = 17; y < 34; y++) {
    let sum = 0, count = 0;
    for (let x = 36; x <= 54; x++) {
      if (frame.d[y * frame.w + x] >>> 24 > 96) { sum += x; count++; }
    }
    if (count) return [Math.round(sum / count), y];
  }
}

let mask;
export function wraithCowl(frame, pose = 'idle', phase = 0) {
  const [cx, cy] = crown(frame), out = { ...frame, d: frame.d.slice() };
  if (!mask) {
    const base = HERO_ART.wraith, normal = base.gen()[base.idle[0]], [sx, sy] = crown(normal);
    mask = cowl.map((row, y) => Array.from({length:17}, (_, x) => normal.d[(sy+y)*normal.w+sx-7+x] >>> 24));
  }
  for (const [y, row] of cowl.entries()) {
    const start = (cy+y)*frame.w + cx-7;
    for (let x = 0; x < mask[y].length; x++) {
      if (x < row.length && row[x] === '.') continue;
      const alpha = mask[y][x], ink = inks[row[x]];
      if (ink && alpha) out.d[start+x] = ((alpha<<24) | (ink&0xffffff)) >>> 0;
      else if (!alpha) out.d[start+x] = 0;
    }
  }
  const seam = (pose === 'idle' ? idleSeams : pose === 'walk' ? glideSeams : slashSeams)[phase];
  for (let i = 0; i < seam.length; i += 2) {
    const x = seam[i], y = seam[i+1];
    const at = (cy+y)*out.w + cx+x;
    if (out.d[at] >>> 24 <= 96) out.d[at] = y < 15 || y >= 22 ? inks.d : inks.n;
  }
  // The rear knife is carried in reverse grip against the lower shroud. The
  // pale cutting edge crosses the sleeve without merging into its dark lining.
  if (pose !== 'attack') {
    const blade = ['....vGG.','...mGkk.','...SSI..','..SSI...','..SIk...','.SIk....','.Ik.....'];
    const left = cx-15, top = cy+15;
    for (const [dy,row] of blade.entries()) for (let dx=0; dx<row.length; dx++) {
      const ink = inks[row[dx]], at = (top+dy)*out.w + left+dx, alpha=out.d[at]>>>24;
      if (ink && alpha) out.d[at] = (alpha<<24) | (ink&0xffffff);
    }
  }
  return out;
}
