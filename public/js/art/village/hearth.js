// A broad fire ring. A stack of charred logs stays put while three layers
// of flame rise from the same coals. One continuous twelve-frame loop.
import { board } from './workshop.js';

function hearth(i) {
  const b = board(52, 48);
  const phase = i * Math.PI / 6;
  function stones(first, last) {
    for (let k = first; k <= last; k++) {
      const t = k * Math.PI / 8;
      const x = Math.round(21.5 + 21 * Math.cos(t)), y = Math.round(34 + 8 * Math.sin(t));
      const cap = k % 3 ? 'ttTtt' : 'TCCtt';
      b.stamp(x, y, '..' + cap + 'b.', '.tSSSBBBB', 'BSBBBAAAm', 'bBAAAaaam', '.baaaamm.', '..mmmmm..');
    }
  }
  for (let y = -8; y <= 8; y++) {
    for (let x = -21; x <= 21; x++) {
      if ((x / 21) ** 2 + (y / 8) ** 2 > 1) continue;
      b.put(26 + x, y + 36, 'mmbOOobmO'[(x * x + 7 * y + 63) % 9]);
    }
  }
  stones(8, 15);
  for (const [ox, oy, h] of [[5, 35, 9], [17, 34, 3], [26, 34, 4], [32, 35, 10]]) {
    for (let x = 0; x < 14; x++) {
      const y = oy - Math.round((ox < 24 ? x : 13 - x) * h / 14);
      b.rect(x + ox, y, 1, 5, 'm');
      b.put(x + ox, y, 'B');
      b.put(x + ox, y + 1, x % 5 > 1 ? 'b' : 'a');
    }
  }
  function flame(cx, base, height, width, offset, colours) {
    for (let h = 0; h <= height; h++) {
      const t = h / height;
      const bend = Math.round(t * (2 + 3.6 * Math.sin(phase + offset - t * 6)) + Math.sin(phase * 2 + offset - t * 10));
      const r = Math.max(0, Math.round(width * (1 - t) ** 0.72 * (1 + 0.24 * Math.sin(offset + 2 * phase - t * 12))));
      for (let j = -r; j <= r; j++) {
        const k = Math.abs(j - 0.5) / width + t;
        b.put(cx + bend + j, base - h, colours[k > 1 ? 0 : k > 0.8 ? 1 : k > 0.54 ? 2 : 3]);
      }
    }
  }
  flame(16, 34, 18 + Math.round(5 * Math.sin(phase)), 7, 0, 'rOoy');
  flame(36, 36, 18 + Math.round(4 * Math.cos(phase)), 7, 2, 'OoyY');
  flame(26, 35, 30 + Math.round(4 * Math.cos(phase * 2)), 10, 4, 'OoyY');
  flame(19, 37, 13 + Math.round(3 * Math.sin(phase * 2)), 5, 1, 'oyYf');
  flame(32, 37, 15 + Math.round(4 * Math.sin(phase)), 6, 4, 'oyYf');
  flame(26, 38, 17 + Math.round(2 * Math.cos(phase + 2)), 7, 3, 'yYfz');
  for (let x = 0; x < 19; x++) {
    const y = 39 - Math.round(x / 4);
    b.rect(15 + x, y, 1, 5, 'm');
    b.put(15 + x, y, x % 5 ? 'o' : 'Y');
    b.put(15 + x, y + 1, x % 4 ? 'O' : 'b');
    b.put(15 + x, y + 3, x % 6 ? 'b' : 'm');
  }
  b.stamp(12, 38, '.tBBB.', 'tByBbm', 'BBtBbm', 'bBbbmm', '.bbmm.');
  stones(0, 7);
  return b.frame();
}

export const v_hearth = { emissive: 'oyYfz', frames: Array.from({ length: 12 }, (_, i) => hearth(i)) };
