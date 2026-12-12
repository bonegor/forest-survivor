// The recruits gather round a shallow stone firepit. The stones stay still as
// tongues of flame lean, split and fall back towards the coals.
import { board } from './workshop.js';

function hearth(i) {
  const b = board(30, 27);
  const stone = (x, y) => b.stamp(x, y, '.tsss.', 'sBBBAA', 'bAAaam', '.mmmm.');
  for (const [x, y] of [[4, 14], [10, 13], [16, 13], [21, 14]]) stone(x, y);
  b.stamp(2, 16,
    '...mmmbbbbOOOOOObbbmmmmm..',
    '..mmbbOoryyyyooOObbbbbbmm.',
    '.mmbbOroOOooyyyoOOroObbmmm',
    '.mmbOOOOrooryyoOoOroObbmm.',
    '..mmbbbrbOOOOroorbbbmmmmm.',
    '....mmbbbbbbbbbbbbbmmmm...');
  b.stamp(5, 15, 'bBBbbbb...mmbbbBBBm', 'mmbbBBbOOOOBBBBbbmm', '..mBBBoooooOBbmmm');
  for (const [x, y] of [[0, 17], [24, 17], [2, 20], [22, 20], [6, 22], [18, 22], [12, 23]]) stone(x, y);
  b.stamp(6, 18, '...bBOOooOOBb...', '.tBbBBbbOBBBbbB.', 'tBtbbmm..mmbbtBt', 'bBbm........mbBb');

  const flame = (x, height, width, phase) => {
    for (let h = 0; h <= height; h++) {
      const t = h / height;
      const bend = Math.round(t * 2.4 * Math.sin(t * 5 + phase));
      const r = Math.round(width * (1 - t) * (1 + 0.26 * Math.sin(phase + h)));
      for (let j = -r; j <= r; j++) {
        const k = Math.abs(j) / width + t;
        const color = k > 0.9 ? 'o' : k > 0.67 ? 'y' : k > 0.35 ? 'Y' : 'f';
        b.put(x + bend + j, 17 - h, color);
      }
    }
  };
  const phase = i * Math.PI / 4;
  flame(10, 9 + Math.round(3 * Math.cos(phase)), 3, phase);
  flame(20, 10 + Math.round(3 * Math.sin(phase)), 3, phase + 1);
  flame(15, 15 - Math.round(2 * Math.sin(phase * 2)), 5, phase + 3);
  return b.frame();
}

export const v_hearth = { emissive: 'oyYf', frames: Array.from({ length: 8 }, (_, i) => hearth(i)) };
