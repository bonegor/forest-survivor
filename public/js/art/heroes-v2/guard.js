// The broad faces read at a distance. Each device has its own dark
// field, rolled rim and silhouette, even in the blue light of the camp.
const shields = {
  heater: [
    '......NgGGg',
    '....NGwwwGGgN',
    '..NGwGgNNngGgN',
    '.NGGNnnNNnKNgN',
    '.NGnKKngGNKKgN',
    '.NgwGgnGGngwGN',
    '.NgNGwwGwwwggN',
    '.NgngGGwGGgNgn',
    '.NgKnNwGwNnNgn',
    '.ngnNggGggnNgK',
    '..gNnnNGNnnNn',
    '..ngNnNgNnNgn',
    '...ngNnNnNgK',
    '....ngNnNgK',
    '.....nGGgK',
    '......nNK',
    '.......K',
  ],
  round: [
    '.....NgGGgN',
    '...NgGwwGGggn',
    '..NgGDHbbHbNgN',
    '.ngGbbBbbBbbgN',
    '.NwbbBbbmBbbNgN',
    'nGGbbbnGGNbmbgN',
    'nGNbmNgwGGNmbgN',
    'ngDbmNGgNNnmbDN',
    'ngNbbNggNnKmbNn',
    'ngnmbbKnNnmbbNK',
    '.gNmBbbbmBbmNn',
    '.nGNbbmbmbmNgK',
    '..nNggHbbHggK',
    '...KnNggggnK',
    '.....KnnnK',
  ],
  cross: [
    '...7.......7',
    '..8Y8..9..8Y8',
    '.89z899Y998z98',
    'k8922rr9rr2287',
    'k882rR9z9Rr287',
    'k87r2R8Y8R2276',
    'k878Y9YzY9Y876',
    'k87r2R8Y8R2276',
    'k682RR8Y8RR186',
    '.782RR7Y7RR77',
    '.687mR7y7Rm76',
    '..87R17y7R17',
    '..687R181r76',
    '...68711176',
    '....787776',
    '.....6866',
    '......66',
  ],
  votive: [
    '...67888888876',
    '..78YzzzzzzY87',
    '.78YCCCrrCCCy7',
    '.78CTzRrrRzzC7',
    '.78CzzRrrRzzC7',
    '.78CrRrrrrRrC7',
    '.68CzRRrrRRzC6',
    '.68CTzRrrRzTC6',
    '.67CTzRrrRzTC6',
    '.67DCzRrrRzCD6',
    '.67DCTRRRRTCD6',
    '..77DCRRRRCD76',
    '..67DCTrRTCD6',
    '...67DCTTCD76',
    '....678DD876',
    '.....67Y876',
    '.......76',
  ],
  tower: [
    '..b7888888887b',
    '.b8Yyyyyyyyyy7b',
    '.7yRrrrrrrrRryb',
    '.7yRrrRRRRrrRyb',
    '.7yrYrrRRrryr7b',
    '.7yRyyyRRyyyR7b',
    '.7yRryyryyyrR7b',
    '.7yRRrrYyRrRR7b',
    '.78RrrYzYyRrR7b',
    '.678yYzYYyyyy6b',
    '.67RRryYyyRRR6b',
    '.67RryryyrRrR6b',
    '.67RyyyRRyyyR6b',
    '.67RyrRmmRryR6b',
    '.67RRRmRRmRRR6b',
    '.67RmRRRRRRmR6b',
    '.67y8888888886b',
    '..b6777777776b',
    '....bbbbbmbb',
  ],
  sun: [
    '.......Y',
    '..Y...9z9...Y',
    '...988989889',
    '...78uUcUu87',
    '..78uUuYuUu87',
    '..98Uu9z9uU89',
    '.Y9ccYzzzYcc9Y',
    '..88Uu9z9uU88',
    '..78uUuYuUu87',
    '...78uUcUu87',
    '...988989889',
    '..Y...898...Y',
    '.......8',
  ],
  kite: [
    '.....NgGGGGgN',
    '...nGGwwwGGGGg',
    '..NGG33333332gn',
    '.nGG32u98u223gN',
    '.nG32u9Y98u22gN',
    '.nG3u99Y898u2gn',
    '.ng29Y8C78982gn',
    '.nN287uGgu682gK',
    '.ng22uTGguu21NK',
    '..gN22CGgu21nn',
    '..nN221Gg211NK',
    '...gN11G211nN',
    '...nN211112nK',
    '....Ng1111nN',
    '.....NgnNgn',
    '......NgNn',
    '.......NN',
    '.......K',
  ],
  watch: [
    '.....HDCCTCD',
    '...DCTzzTCCCDH',
    '..DCeEeeleEeeD',
    '.DCeEEelTEEeeDH',
    '.CTEEElTzTEEECH',
    '.CTEeelTzleeeCH',
    '.DTEelzzzzlleDH',
    '.DCelzzzTzzzEDH',
    '.HCEeeeTzleEeDH',
    '.HDeEEEllEEEvHH',
    '..DEEEEeTEvvDH',
    '..HDeEEvevvDH',
    '...HDCDEvDCH',
    '.....HHDDHH',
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
  const guard = knife ? 3 : 4;
  const light = gold ? '9' : 'G', mid = gold ? '7' : 'N', dark = gold ? '6' : 'n';
  line(...at(-5), ...at(guard), 'k', 3);
  line(...at(-5), ...at(guard), dark, knife ? 1 : 2);
  if (knife) {
    line(...at(-5), ...at(-5), mid, 2);
    dot(...at(-5, -.8), light);
  } else {
    line(...at(-5), ...at(-5), 'k', 4);
    line(...at(-5), ...at(-5), mid, 3);
    dot(...at(-5, -1), light);
    dot(...at(-5, 1), dark);
    line(...at(-4), ...at(-1), mid);
  }
  const left = Math.min(x, x + length * dx), top = Math.min(y, y + length * dy);
  const right = Math.max(x, x + length * dx), bottom = Math.max(y, y + length * dy);
  for (let j = Math.floor(top) - 3; j <= bottom + 3; j++) {
    for (let i = Math.floor(left) - 3; i <= right + 3; i++) {
      const along = (i - x) * dx + (j - y) * dy;
      const across = (j - y) * dx - (i - x) * dy;
      const radius = Math.min(knife ? 1 : 1.32, (length + 1 - along) * .38);
      if (along < guard || along > length + .65 || Math.abs(across) > radius + 1.12) continue;
      const shine = along > length - 5 || along < guard + 5;
      const c = across < -.25 ? (shine ? 'w' : 'G') : across < .4 ? (knife ? 'X' : 'g') : 'N';
      dot(i, j, Math.abs(across) > radius ? 'k' : c);
    }
  }
  const span = knife ? 2 : 4;
  line(...at(guard, -span), ...at(guard, span), 'k', knife ? 3 : 4);
  line(...at(guard, -span), ...at(guard, span), mid, 2);
  line(...at(guard, -span), ...at(guard, 1), light);
  dot(...at(guard, -span), 'w');
  if (!knife) {
    dot(...at(guard, span), light);
    line(...at(guard + 1, -span), ...at(guard + 1, span - 1), light);
    line(...at(guard, -1), ...at(guard, 1), dark, 2);
    dot(...at(guard, -1), light);
    dot(...at(guard), gold ? 'r' : 'w');
  }
}

export function axe(pen, [x, y], angle, mirror) {
  const { line } = pen;
  const dx = Math.sin(angle), dy = Math.cos(angle);
  const cx = x + Math.round(8 * dx), cy = y - Math.round(8 * dy);
  line(x - dx * 3, y + dy * 3, cx + dx, cy - dy, 'k', 3);
  line(x - dx * 3, y + dy * 3, cx + dx, cy - dy, 'B');
  const edge = [
    '..G',
    '.GwGGgN',
    '.wGGGgNgGgg',
    'GwGggNNDGNn',
    'wGGgnnNDgNn',
    'wGgNnggngg',
    'GGgNNnnn',
    'gGgNN',
    'ngGg',
    '.nG',
    '..g',
  ];
  // Rotate about the bit's socket, including across the follow-through.
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const u = Math.round((mirror ? -1 : 1) * (i * dy + j * dx)) + 7;
    const v = Math.round(j * dy - i * dx) + 4;
    const key = edge[v]?.[u];
    if (key && key !== '.') pen.dot(cx + i, cy + j, key);
  }
}
