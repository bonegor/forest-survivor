const shields = {
  heater: [
    '....kggk',
    '..kgGwwGgk',
    '.kGGGggGGgk',
    '.kGnNNNNngk',
    '.kGwGnnGwgk',
    '.kGgwGGwgNk',
    '.kGwggggwNk',
    '.kgNgwwgNNk',
    '.kgNNGGNNNk',
    '..kgNggNNk',
    '..kGgNNNgk',
    '...kGgNgk',
    '....kGgk',
    '.....kk',
  ],
  round: [
    '....kGGggk',
    '..kGGgNNggNk',
    '.kGgN1N11NgNk',
    '.kGN3213221Nk',
    'kGg122232221Nk',
    'kGN232nGN121Nk',
    'kgN123GwGn12Nk',
    'kgN123ngN221Nk',
    'kNN232111212nk',
    '.knN2312211nk',
    '.kNgN2211NNnk',
    '..knNggggNnk',
    '....knnnnk',
  ],
  cross: [
    '....k99k',
    '..k89zz98k',
    '.k98299289k',
    'k8812992187k',
    'k8722992277k',
    'k8899zz9997k',
    'k8722992276k',
    'k8712992176k',
    'k8712992176k',
    '.k71298216k',
    '.k86187176k',
    '..k861176k',
    '...k8776k',
    '....k86k',
    '.....kk',
  ],
  votive: [
    '..k8888888k',
    '.k89zzzzz98k',
    '.k8GD77DG88k',
    '.k8gD77Dg77k',
    '.k8D7777D77k',
    '.k8D9889D77k',
    '.k8gD88Dg77k',
    '.k8gD88Dg77k',
    '.k7ND88DN76k',
    '..k7D77D76k',
    '..k87DD776k',
    '...k77776k',
    '....k876k',
    '.....k6k',
  ],
  tower: [
    '..k78888887k',
    '.k8999999987k',
    '.k9822222277k',
    '.k9823221277k',
    '.k8821822277k',
    '.k8828982277k',
    '.k8889z98877k',
    '.k8828982277k',
    '.k7822821277k',
    '.k7821811277k',
    '.k7821812177k',
    '.k7811711177k',
    '.k7711111176k',
    '.k7778888876k',
    '..k66666666k',
  ],
  sun: [
    '.....9',
    '...k787k',
    '..k88188k',
    '.k8728277k',
    '.k8289827k',
    'k9889z9889k',
    '.k7289827k',
    '.k7728277k',
    '..k88177k',
    '...k787k',
    '.....7',
  ],
  kite: [
    '....kGGGk',
    '..kGGwwwGGk',
    '.kGg33233gGk',
    'kGg2299922gNk',
    'kGg2899922gNk',
    'kGg2299922gNk',
    'kgg2992992gNk',
    'kgg2922292gNk',
    '.kg2211122Nk',
    '.kN2111112Nk',
    '..kN21112Nk',
    '..kN21112Nk',
    '...kg212Nk',
    '....kg2nk',
    '.....kNk',
  ],
  watch: [
    '...kgGGGgk',
    '.kgGGwwwGGgk',
    'kGg3322223gNk',
    'kG3222z2222Nk',
    'kG322zzz222Nk',
    'kg22zzTzz22Nk',
    'kg222zzz222Nk',
    'kg1222z2221nk',
    '.kg1222221nk',
    '.kgg11111NNk',
    '..kngggggnk',
    '....knnnk',
  ],
};

export function shield({ stamp }, [x, y], hero) {
  const pattern = shields[hero.shield];
  const w = Math.max(...pattern.map(row => row.length));
  stamp(x - Math.floor(w / 2), y - Math.floor(pattern.length / 2), pattern);
}

// Rasterise the two faces of a blade inside a single silhouette. Coordinates
// are measured along and perpendicular to the line from fist to point.
export function blade(pen, [x, y], angle, hero, length = 16) {
  const { dot, line } = pen;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const gold = hero.gilded || hero.helm === 'crest', knife = length < 12;
  const at = (u, v = 0) => [x + u * dx - v * dy, y + u * dy + v * dx];
  const guard = knife ? 2 : 3;
  const light = gold ? '9' : 'G', mid = gold ? '7' : 'N';
  line(...at(-4), ...at(4), 'k', 3);
  line(...at(-4), ...at(4), mid);
  dot(...at(-4), light);
  const left = Math.min(x, x + length * dx), top = Math.min(y, y + length * dy);
  const right = Math.max(x, x + length * dx), bottom = Math.max(y, y + length * dy);
  for (let j = Math.floor(top) - 3; j <= bottom + 3; j++) {
    for (let i = Math.floor(left) - 3; i <= right + 3; i++) {
      const along = (i - x) * dx + (j - y) * dy;
      const across = (j - y) * dx - (i - x) * dy;
      const radius = Math.min(knife ? 1 : 1.53, (length + 1 - along) * .5);
      if (along < guard || along > length + .65 || Math.abs(across) > radius + .9) continue;
      const c = across < -.25 ? 'w' : across < .55 ? 'G' : 'g';
      dot(i, j, Math.abs(across) > radius ? 'k' : c);
    }
  }
  line(...at(guard, -guard), ...at(guard, guard), 'k', 3);
  line(...at(guard, -guard), ...at(guard, guard), light, 2);
  line(...at(guard, 0), ...at(guard, guard), mid);
  dot(...at(guard, -1), 'w');
}

export function axe(pen, [x, y], angle, mirror) {
  const { line } = pen;
  const dx = Math.sin(angle), dy = Math.cos(angle);
  const cx = x + Math.round(8 * dx), cy = y - Math.round(8 * dy);
  line(x - dx * 3, y + dy * 3, cx + dx, cy - dy, 'k', 3);
  line(x - dx * 3, y + dy * 3, cx + dx, cy - dy, 'B');
  const edge = [
    'w',
    'wGg....g',
    'zGGGggGG',
    'zGggnGgn',
    'zGgNnggN',
    'wGgn..N',
    'wGg',
    'Gg',
  ];
  // Rotate about the bit's socket, including across the follow-through.
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const u = Math.round((mirror ? -1 : 1) * (i * dy + j * dx)) + 6;
    const v = Math.round(j * dy - i * dx) + 3;
    const key = edge[v]?.[u];
    if (key && key !== '.') pen.dot(cx + i, cy + j, key);
  }
}
