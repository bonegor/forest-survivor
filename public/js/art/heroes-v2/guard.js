// Each shield has a frontal device and a narrower side view. The arm
// raises the rim and turns it away as the sword passes underneath.
const shields = {
  heater: [
    '.....NgGGgN',
    '...ngGGwwGGgN',
    '.nGGgNNnnnNgGN',
    'nGGNKnngnnnKggN',
    'gGNKKnGwGnKKNgN',
    'ggGgNKgwgKNgGgN',
    'NgNwGGGwGGGwNnN',
    'NgNnGwwwGwGnNnN',
    'NgKnnnGwGnnKnNn',
    '.gKnnngwgnnKnN',
    '.NgKKnGwGnKKNN',
    '..gNKKngnKKnN',
    '..NgNKKKKKnNN',
    '...NgNnKnnNN',
    '....NggNngN',
    '.....nNGNn',
    '.......N',
  ],
  round: [
    '.....NgGGg',
    '...NgGwwGGgn',
    '..NgGNHDbHnGN',
    '.ngGbbmbBmbbgn',
    '.NwbbBmBBmbbNg',
    'nGGbbbnggNbmbgN',
    'nGNbmNgwGGNmbgN',
    'gCDbmNGgNNnmbCN',
    'NgNmbnNNNnKmbNn',
    'ngnbbbKnnKmbbNK',
    '.NgbbBmbBmbbNn',
    '.nGNbbmbmbmNgK',
    '..nNggHDHHggK',
    '...KnNggggnK',
    '.....KnnnK',
  ],
  cross: [
    '..8.........8',
    '.8Y8...9...8Y8',
    '.9z899YzY998z9',
    '78988rr9rr88876',
    '78Rrrr9z9rrrR76',
    '78RrrR8Y8RrrR76',
    '78R8Y9YzY9Y8R76',
    '78RrrR8Y8RrrR76',
    '68RRrR8Y8RrRR76',
    '.78RRR7Y7RRR76',
    '.68Rmm7y7mmR76',
    '..87Rm7y7mR76',
    '..687R7y7R776',
    '...687717776',
    '....6877776',
    '.....67776',
    '.......6',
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

// A broad raised rim seen obliquely has a dark back and a narrow
// sliver of its field still visible. The centre carries its own device.
const raised = {
  heater: ['....ngGN', '...nGwgN', '..nGgnKgN', '.nGgnnGgN', '.nGgnNGgN', '.NGgNGwgN',
    '.NgngGwNN', '.ngngGwNn', '.ngnnngNn', '..gnKnNN', '..NgKnNn', '...NgNN', '....NN'],
  round: ['...ngGGg', '..ngGGggN', '.nGgNbmbN', '.ngNbmbbN', 'nggNbnggnN', 'ngNbNgGgNN',
    'ngNbnNgNnN', 'ngNbmnKKnN', '.gNNbmbbn', '.ngNbmbbn', '..NggggN', '...nNNn'],
  cross: ['..8....Y', '.8Y8..9z8', '.78Y88Y87', '.678rR9y7', '.678Rr9y7', '.67889Y97',
    '.678rR9y7', '.678RR7y7', '.678mR7y7', '..678m776', '..678776', '...6876', '....66'],
  votive: ['...689887', '..68YzzC7', '.678TzRr7', '.678CzRr7', '.678Crrr7', '.678CRRr7',
    '.678CTRr7', '.678CzRr7', '.678CTRr7', '..67CCRr6', '..67DCC6', '...6776', '....66'],
  tower: ['.67888Y87', '.67Yyyrr7', '.67yRrrR7', '.67yrYyR7', '.67yRryy7', '.67yRRrY7',
    '.67YYY9z7', '.67yRRrY7', '.67yRryy7', '.67yryyR7', '.67yRrrR7', '.67yrrrR7', '.67888887', '..666666'],
  sun: ['.....Y', '.Y..9z9.Y', '..989898', '.78UuYu87', '.98U9z9U8', '89cYzzzY98',
    '.88U9z9U8', '.78UuYu87', '..989898', '.Y..898.Y', '.....8'],
  kite: ['...nGwwGg', '..nGgggNn', '.nGN3u98N', '.ngN3u9YN', '.ngN29Y8N', '.nNN287uN',
    '.nNN22TGn', '.nNN12CGn', '..gN11Gn', '..nN11Nn', '...gNnN', '...nNN', '....N'],
  watch: ['...DCTTCD', '..DCzzTzD', '.HCTEelTzH', '.HCeEelTzH', '.HCeEelTzH', '.HCeelzzlH',
    '.HCellzTzH', '.HCeEelTlH', '.HCEeelTeH', '..DCeEeeH', '..HDDCCDH', '....HHH'],
};

export function shield({ stamp }, [x, y], hero, turned = false) {
  const pattern = (turned ? raised : shields)[hero.shield];
  const w = Math.max(...pattern.map(row => row.length));
  stamp(x - Math.floor(w / 2), y - Math.floor(pattern.length / 2), pattern);
}

// The elbow draws back on anticipation. Keep the point in front of
// the knight even when his shield arm leads a bash.
export function swordPose({ hero, bash, arms, prep, hit, follow }) {
  const { guard, grip, liftHand, reach, highGuard } = hero;
  const push = bash ? 0 : hit;
  const tuck = bash ? hit : prep;
  if (highGuard) {
    return {
      u: -grip - .6 * arms + (grip + 3) * push - 2 * tuck,
      v: -liftHand - (16 - liftHand) * push + tuck,
      angle: guard + (-.34 - guard) * push + .055 * tuck,
      length: reach,
    };
  }
  return {
    u: -grip - arms + (grip + 5) * push * push - 3 * tuck,
    v: -liftHand - (12 - liftHand) * push + tuck + follow,
    angle: guard * (1 - Math.min(1, push * 4)) * (1 - .6 * tuck) + .05 * follow,
    length: reach + 3 * push,
  };
}

// Rasterise the two faces of a blade inside a single silhouette. Coordinates
// are measured along and perpendicular to the line from fist to point.
export function blade(pen, [x, y], angle, hero, length = 16) {
  const { dot, line } = pen;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const gold = hero.gilded || hero.helm === 'crest', knife = hero.kit === 'knives';
  const at = (u, v = 0) => [x + u * dx - v * dy, y + u * dy + v * dx];
  const guard = knife ? 3 : hero.highGuard ? 5 : 4;
  const light = gold ? '9' : knife ? '8' : 'G', mid = gold ? '7' : knife ? '6' : 'N', dark = gold ? '6' : 'n';
  // A dark wrapped grip between the glove, collar and distinct pommel.
  const pommel = knife ? -3 : hero.highGuard ? -6 : -5;
  line(...at(pommel), ...at(guard), 'k', 3);
  line(...at(pommel), ...at(guard), dark);
  const [px, py] = at(pommel);
  if (hero.highGuard) {
    pen.stamp(px - 2, py - 2, ['..kkk', '.kkkkk', 'kkkkkk', 'kkkkkk', '.kkkk', '..kk']);
  }
  pen.stamp(px - 1, py - 1, knife ? ['.g', 'nN'] : gold ?
    ['.7Y7', '68z7', '6776', '.66'] :
    ['.ngn', 'nGGN', 'nNNn', '.Kn']);
  if (!knife) dot(...at(3), mid);

  const left = Math.min(x, x + length * dx), top = Math.min(y, y + length * dy);
  const right = Math.max(x, x + length * dx), bottom = Math.max(y, y + length * dy);
  const width = knife ? 1 : hero.highGuard ? 1.8 : hero.shield === 'round' || hero.shield === 'tower' ? 1.70 : 1.5;
  const icy = hero.shield === 'kite' || knife;
  const [bevel, edge] = hero.bladeRamp ?? 'MX';
  for (let j = Math.floor(top) - 3; j <= bottom + 3; j++) {
    for (let i = Math.floor(left) - 3; i <= right + 3; i++) {
      const along = (i - x) * dx + (j - y) * dy;
      const across = (j - y) * dx - (i - x) * dy;
      const radius = Math.min(width, .46 + (length - along) * (hero.highGuard ? .24 : .40));
      // Ink only the part across the coat. The sprite outline supplies
      // the outer edge, so the point tapers to a single lit pixel.
      const border = hero.highGuard && along > 13 ? 0 : 1;
      if (along < guard || along > length || Math.abs(across) > radius + border) continue;
      const shine = along > length - 4 || along < guard + 4 || (hero.highGuard && along > 16 && along < 20);
      const c = along > length - 1 ? 'w' : across < -.25 ? (shine ? 'w' : icy ? edge : 'G') :
        across < .4 ? (icy ? edge : 'g') : icy ? bevel : 'N';
      dot(i, j, Math.abs(across) > radius ? 'k' : c);
    }
  }

  // Snap the last two facets together even on shallow diagonals.
  line(...at(length - 1.5), ...at(length), 'w');

  // Swept quillons leave the index knuckle visible on the near side.
  const span = knife ? 2 : hero.highGuard ? 5 : 3;
  const sweep = hero.highGuard ? -1 : gold || hero.shield === 'kite' || knife ? 1 : 0;
  const cross = [at(guard + sweep, -span), at(guard, -2), at(guard, 2), at(guard + sweep, span)];
  pen.path(cross, 'k', 3);
  pen.path(cross, mid, 2);
  pen.path(cross.slice(0, 3), light);
  dot(...cross[0], 'w');
  if (!knife) {
    if (hero.highGuard) {
      pen.path([at(guard - 1, -3), at(guard, 0), at(guard - 1, 3)], dark);
      dot(...at(guard, -4), 'w');
      dot(...at(guard, 4), light);
    }
    dot(...cross[3], light);
    line(...at(guard, -1), ...at(guard, 1), dark, 2);
    dot(...at(guard, -1), light);
    const jewel = hero.shield === 'watch' ? 'l' : icy || hero.wings ? 'c' : gold ? 'r' : 'G';
    dot(...at(guard), jewel);
    dot(...at(guard + 1), light);
    if (hero.highGuard) {
      line(...at(guard, -1), ...at(guard + 2, -1), 'w');
      line(...at(guard + 1), ...at(guard + 2), gold ? '8' : icy ? edge : 'G');
      dot(...at(guard - 1, 0), mid);
    }
  }
}

// Forged eye, rivet and a hooked bearded bit. The empty cutout below
// the socket separates the bright steel edge from the dark oak haft.
const bit = [
  '...G',
  '..GwwGgN',
  '.GwGGGggNnnNg',
  '.wGGggNNgNgGN',
  'wGGggNnnGTgNn',
  'wGggNnnnNgnnK',
  'GGgNnK..KnK',
  'gGGNn',
  '.gGGn',
  '.ngGG',
  '..KngG',
];

// Carry the near axe low with its cutting edge forward. The lead
// axe is cocked high for a downward cut. Both bits stay in front of
// the knuckles even during anticipation and the return.
export function axePose({ arms, prep, hit, follow }) {
  return [2.78 - .10 * arms - .19 * prep + .14 * hit - .09 * follow,
    .25 + .12 * arms - .14 * prep + 1.16 * hit + .41 * follow];
}

export function axe(pen, [x, y], angle, mirror) {
  const { line } = pen;
  const dx = Math.sin(angle), dy = Math.cos(angle);
  const at = u => [x + u * dx, y - u * dy];
  const [cx, cy] = at(10);
  line(...at(-4), ...at(11), 'k', 4);
  line(...at(-4), ...at(11), 'b', 2);
  line(...at(-3), ...at(10), 'B');
  line(...at(-5), ...at(-4), 'D', 2);
  line(...at(6), ...at(7), 'N', 2);
  // Rotate both cutting edge and poll about the socket.
  for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) {
    const u = Math.round((mirror ? -1 : 1) * (i * dy + j * dx)) + 9;
    const v = Math.round(j * dy - i * dx) + 4;
    const key = bit[v]?.[u];
    if (key && key !== '.') pen.dot(cx + i, cy + j, key);
  }
}
