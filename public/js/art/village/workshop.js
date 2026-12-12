// The fair's copper trim, glazed shingles and lanterns. Author in whole pixels
// once, then let the usual sprite builder outline and light the resulting rows.
// Three shades bridge the master palette's dark spruce (v) and verdigris (M).
export const verdigris = { 1: '#19445a', 2: '#22667a', 3: '#2b9290' };

export function board(w, h) {
  const rows = Array.from({ length: h }, () => Array(w).fill('.'));
  const put = (x, y, ink) => { rows[y][x] = ink; };
  const rect = (x, y, width, height, ink) => {
    for (let i = y; i < y + height; i++) rows[i].fill(ink, x, x + width);
  };
  // Transparent pixels leave the lower layer intact.
  const stamp = (x, y, ...art) => art.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) if (row[j] !== '.') put(x + j, y + i, row[j]);
  });
  const frame = () => rows.map(row => row.join(''));
  const prop = (emissive = '') => ({ palette: verdigris, burst: false, emissive, frames: [frame()] });
  return { w, h, put, rect, stamp, frame, prop };
}

// The flame is centred on the glow in the village's lighting pass.
export function lantern(b, x, y, length = 2) {
  b.rect(x, y - 4 - length, 1, length, 'D');
  b.stamp(x - 2, y - 4,
    '..C..',
    '.CBb.',
    'tDDDm',
    'boYob',
    'byfym',
    'byYom',
    'mBBbm',
    '.bmb.',
    '..D..');
}

// Rounded, staggered scales in broad courses. Alternate the shine of adjacent
// tiles, with a large shadow down the right slope and a dark lip under the eave.
export function shingles(b, top, bottom, inset, palette) {
  const [ink, shade, mid, light, gleam] = palette;
  for (let y = top; y <= bottom; y++) {
    const row = y - top, trim = Math.round(inset * (bottom - y) / (bottom - top));
    const course = Math.floor(row / 4), edge = row % 4;
    for (let x = trim; x < b.w - trim; x++) {
      const col = x + 3 * (course % 2), tile = Math.floor(col / 6), dx = col % 6;
      const shadow = x > b.w * 0.72 + (bottom - y) / 5;
      const patina = (tile + course * 3) % 7;
      const face = shadow || patina === 0 ? shade : patina === 4 ? light : mid;
      const lip = shadow || patina === 0 ? mid : patina === 4 ? gleam : light;
      const gap = dx === 0 || dx === 5;
      const c = edge === 3 ? (gap ? shade : ink)
        : edge === 2 ? (gap ? ink : lip) : dx === 0 ? shade : face;
      b.put(x, y, c);
    }
    b.put(trim, y, light);
    b.put(b.w - trim - 1, y, ink);
  }
  b.rect(inset, top, b.w - inset * 2, 1, light);
  b.rect(0, bottom, b.w, 1, ink);
}

export const peacock = 'K123M';
