// Indigo silk over Kessa's table. The die sewn into the valance is visible from across the square.
function canopy() {
  const w = 44, h = 47, rows = Array.from({ length: h }, () => Array(w).fill('.'));
  const put = (x, y, ink) => { rows[y][x] = ink; };
  for (const x of [3, w - 5]) {
    for (let y = 10; y < h; y++) {
      put(x, y, 'B'); put(x + 1, y, 'b');
      if (y === 17 || y === h - 4) { put(x, y, 'C'); put(x + 1, y, 'D'); }
    }
  }
  for (let y = 0; y < 15; y++) {
    const inset = Math.max(0, 7 - Math.floor(y / 1.4));
    for (let x = inset; x < w - inset; x++) {
      const seam = Math.floor((x - w / 2) / (5 + y / 9)) & 1;
      const bottom = 11 + (Math.floor(x / 6) & 1) * 2;
      if (y > bottom) continue;
      const ink = y === bottom ? 'C' : y >= 10 ? (seam ? 'p' : 'q') :
        y === 0 || y === 8 ? 'j' : (seam ? 'p' : 'j');
      put(x, y, ink);
    }
  }
  for (let y = 11; y < 17; y++) for (let x = 18; x < 25; x++) put(x, y, 'C');
  for (const [x, y] of [[19, 12], [23, 12], [21, 14], [19, 15], [23, 15]]) put(x, y, 'q');
  return { frames: [rows.map(row => row.join(''))] };
}
export const v_canopy = canopy();

// The two window boxes are also set along the lane beneath the traders' awnings.
export const v_flowers = { frames: [[
  '...P.i.........fYf...i.....',
  '.PiPi..l...P..YfYf..PiP....',
  '..eE....e.PiP..eE....eE..l.',
  '..Ee.el.E..Ee..Ee..Ee.e.E..',
  '.EeEee.EeeEeEeeEeeeEEeeEe..',
  'bbBBBBBBBBBBBBBBBBBBBBBBBBb',
  'bttbttttbttttbttttbttttbttb',
  '.bBbBBBBbBBBBbBBBBbBBBBbBb.',
  '.mbmbbbbmbbbbmbbbbmbbbbmbm.',
  '..mmmmmmmmmmmmmmmmmmmmmmm..',
]] };
