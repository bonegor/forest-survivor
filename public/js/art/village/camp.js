// Field pavilions, dyed wool, oak and iron. Positions are in native pixels.
import { board, lantern, verdigris } from './workshop.js';

function cord(b, x, y, tx, ty, ink) {
  const count = Math.max(Math.abs(tx - x), Math.abs(ty - y));
  for (let i = 0; i <= count; i++) b.put(Math.round(x + (tx - x) * i / count), Math.round(y + (ty - y) * i / count), ink);
}

// Six alternating panels gather at the finial. The two front flaps are
// tied back, with a warm line of interior light just above the ground.
function pavilion(cloth, binding) {
  const b = board(76, 58), cx = 37;
  const [trim, edge, shade, mid, light] = cloth;
  for (const sign of [-1, 1]) {
    const peg = cx + 35 * sign;
    cord(b, cx + sign * 18, 30, peg, 55, 'H');
    cord(b, cx + sign * 18, 29, peg, 54, 'C');
    b.stamp(peg - 1, 52, 'tBb', 'BBm', 'Bbm', 'bmm', '.m.');
  }
  b.rect(11, 33, 54, 21, 'm');
  b.rect(24, 35, 29, 19, 'k');
  b.stamp(26, 48, '.....hhhhhhhhhhhhhhh..', '....mmmmmmmmmmmmmhhh..',
    '....bbbBBbbbbbbbbmm...', '...bBBtBBbbbbbbbbmm...', '..BSSSBBbbbbbbbbbbmmm.', '.bbBBbBbbbbbbmmmmmmmm.');
  for (let y = 33; y <= 55; y++) {
    const right = Math.round(25 + (y - 33) * 0.18);
    const slit = Math.round(1 + 12 * Math.sin((y - 33) / 29));
    for (let j = slit; j <= right; j++) {
      for (const side of [-1, 1]) {
        const d = j - slit, shadow = y < 38 || side > 0;
        const colour = d === 0 ? trim : d === 1 ? 'C' : d < 4 ? binding : d === 4 ? edge :
          y >= 54 || j === right ? edge : j > right - 4 ? shade :
            d < 7 || j === 20 ? shadow ? mid : light : shadow || j % 11 < 3 ? shade : mid;
        b.put(cx + j * side, y, colour);
      }
    }
  }
  for (let h = 0; h <= 24; h++) {
    const span = 2 + Math.floor(25 * (h / 24) ** 1.33);
    for (let i = -span; i <= span; i++) {
      const u = i / span, face = Math.abs(u);
      const pleat = face < 0.32 || face > 0.68 && face < 0.88;
      const seam = Math.min(Math.abs(face - 0.32), Math.abs(face - 0.68), Math.abs(face - 0.88)) * span;
      const y = 8 + h + Math.round(3 * (1 - face) * h / 24);
      const ink = h >= 23 ? 'D' : h >= 22 ? 'T' : seam < 0.5 ? edge :
        pleat ? (u < -0.07 ? light : u < 0.6 ? mid : shade) : u < 0 ? 'T' : u < 0.68 ? 'C' : 'D';
      b.rect(cx + i, y, 1, 2, ink);
    }
  }
  // Scalloped eave, silk ties, two little lamp hooks.
  for (let i = -27; i <= 27; i++) {
    const fold = Math.abs((i + 31) % 8 - 4);
    const x = cx + i, y = 32 + Math.round(3 * (1 - Math.abs(i / 27)));
    b.put(x, y, 'm');
    b.rect(x, y + 1, 1, fold < 3 ? 3 : 2, fold ? binding : 'T');
    b.put(x, y + (fold < 3 ? 4 : 3), 'D');
  }
  for (const x of [cx - 14, cx + 12]) b.stamp(x - 2, 45, '.bBBbm.', 'TCCCDDb', '.bBbm..', 'Bbb.bb.');
  b.rect(cx - 1, 2, 3, 10, 'b');
  b.rect(cx - 1, 1, 1, 9, 't');
  b.stamp(cx - 2, 0, '..Y..', '.Yfyd', '.tyyb', '..D..');
  for (let x = 1; x <= 15; x++) {
    const y = 2 + Math.floor((x - 1) / 6), len = Math.ceil(6 * (16 - x) / 15);
    b.rect(cx + x, y, 1, len, x > 7 ? shade : binding);
    b.put(cx + x, y, x < 8 ? 'T' : 'D');
  }
  lantern(b, cx + 19, 41, 1);
  return b.prop('Yfy');
}

function colours(step) {
  const b = board(24, 47);
  b.rect(4, 3, 3, 44, 'm');
  b.rect(4, 6, 1, 38, 'B');
  b.stamp(3, 0, '..Y..', '.YfF.', 'tyyyd', '.DtD.', 'bbtbb', '..B..');
  b.stamp(1, 6, 'DtttCCCCCCCCCCCCCCCCD', '.bbbBBBBBBbbbbbbbbbm.');
  for (let y = 0; y < 25; y++) {
    const dx = Math.round(Math.sin(step * Math.PI / 4 - y * .21) * (y / 16));
    for (let j = -6; j <= 6; j++) {
      const u = Math.abs(j), v = Math.abs(y - 9);
      if (y + u > 24) continue;
      const star = Math.min(u * 3 + v, u + v * 3) < 6;
      const ink = u === 6 || y + u === 24 ? 'D' : u === 5 || y + u === 23 ? 'T' :
        star ? (j <= 0 ? 'z' : 'y') : j > 1 || dx > 0 ? '1' : j === -3 ? '3' : '2';
      b.put(13 + j + dx, 8 + y, ink);
    }
  }
  b.stamp(1, 41, '...NNg...', '.nnnNnn..', '.bmmmmb..', 'bbBbbmbb.', 'Bbbmbbmbb', '.mmmmmmm.');
  return b.frame();
}

// Two standards by the watch carry a burning iron basket above the crossbar.
// The rear strut and the hanging banner stay anchored throughout the loop.
function watchFire(step) {
  const b = board(24, 16);
  const phase = step * Math.PI / 4;
  for (const [cx, base, span, offset] of [[4, 8, 2, 0], [8, 6, 1, 2], [6, 5, 2, 4]]) {
    const height = base + Math.round(2 * Math.sin(phase + offset));
    for (let h = 0; h <= height; h++) {
      const t = h / height;
      const x = cx + Math.round(t * (1.3 + Math.sin(phase + offset - t * 5)));
      const r = Math.round(span * (1 - t));
      for (let j = -r; j <= r; j++) b.put(x + j, 11 - h, t > 0.75 ? 'O' : j === 0 ? (t < 0.25 ? 'f' : 'Y') : 'o');
    }
  }
  b.stamp(0, 10, 'tCCtDDCCttD', '.myBybyBym.', '.mOBObOBOm.', '..BtDDDtb..', '...bbbBm...', '....tDb....');
  return [...b.frame(), ...colours(step).slice(3)];
}

function smith() {
  const b = board(30, 26);
  b.stamp(6, 14, '....bBBbbbbbbbb...', '...tCtBBBBBBbbbm..', '...bBBbbbbbmbbbm..',
    '...BtBbbbBBbbmbm..', '...BnNNNnnnNNnnm..', '...BnKNnnnnKnnnm..', '..bBbbBbbBbmbbbbm.',
    '..bBtBBbbBbmbbbbm.', '..bBbbBbbBbmbbmmm.', '.bbbBbbmbbbbbmbbmm', 'mmmmmmmmmmmmmmmmmm');
  b.stamp(0, 7, '.......nGGGGGGGGGGGGGGGGGGg...', '.GGGGGGGGgggggggggggggNNNNn...',
    '..ggggggNggNNNNNNNNNNNnnnnn...', '...NNNNNnnnnnnnnnnnnnnnnnnn...', '.....nnnnNKKKnnnnKKKKKkkkkk...',
    '.........kgNNnnnnnnnKk........', '..........gNNnnnnnnKK.........', '..........NNNNnnnnnKK.........',
    '........gGGggggNNNNNnnn.......', '........nNNNNNnnnnnnKKk.......');
  cord(b, 5, 1, 15, 8, 'b');
  cord(b, 5, 0, 15, 7, 't');
  b.stamp(11, 2, '.....gGg..', '....gGGNn.', '...ggNNnnK', '..ggNNnnK.', '.gNNNnnK..', '..nnnnK...', '...nKK....');
  b.stamp(18, 6, '...oooyyyo...', '..oyYffYYyo.', '.OOOOOOOOO..');
  return b.prop('fyY');
}

function bedding() {
  const b = board(26, 14);
  b.rect(1, 3, 24, 10, 'I');
  b.rect(2, 4, 22, 8, 'H');
  for (const y of [4, 7, 10]) {
    b.rect(3, y, 20, 1, 'D');
    b.rect(3, y + 1, 20, 1, 'C');
  }
  b.stamp(3, 2, '.bBBBBBBBBBBBBBBBBb.', 'bSSTbTSSSSSSSSbTSSBb', 'BttBbttttttttBbtttBb',
    'BBbbmbBBBBBBBbmbBBbm', 'bBBbmbbbbbbbbbmbbbbm', '.mmmmmmmmmmmmmmmmmm.');
  return b.prop();
}

export const CAMP_ART = {
  v_redTent: pavilion('mRbBt', 'R'),
  v_tealTent: pavilion('K123M', '2'),
  v_sandTent: pavilion('mbDCz', 'B'),
  v_standard: { palette: verdigris, burst: false, frames: Array.from({ length: 8 }, (_, i) => colours(i)) },
  v_watchFire: { palette: verdigris, burst: false, emissive: 'oyYf', frames: Array.from({ length: 8 }, (_, i) => watchFire(i)) },
  v_anvil: smith(),
  v_roll: bedding(),
};
