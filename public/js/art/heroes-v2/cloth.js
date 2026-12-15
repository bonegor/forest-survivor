// The cloth is drawn in strips so the hem can lag a planted shoulder.
export function mantle(pen, a) {
  const { hero, x, y, walking, phase } = a;
  const { line, stamp } = pen;
  if (hero.wings) wings(pen, a);
  const height = hero.cloak || (hero.dress === 'coat' ? 13 : 0);
  for (let i = 0; i < height; i++) {
    const t = i / height;
    const wind = Math.sin(phase - 3 * t);
    const flutter = Math.round(((walking ? 6 : 1) + 2.4 * wind) * t - (a.tipping || 0) * t * 7);
    const edge = x - 5 - Math.round(t * 6) - flutter;
    const row = y - 20 + i;
    const back = i < height - 2 ? x + 3 - Math.round(3 * t) : edge + 4;
    line(edge, row, back, row, i > height - 3 ? '1' : '0');
    if (i < height - 1) line(edge, row, edge + 3, row, '2');
    if (i < height - 4) line(edge, row, edge + 1, row, i < 7 ? '3' : '1');
    if (i > 3 && i < height - 2) line(edge + 5, row, edge + 6, row, '1');
    if (i === height - 3 && hero.gilded) line(edge, row, back, row, '7');
  }
  if (a.id === 'trailblazer') {
    // One long side of the kerchief streams behind the arrows.
    const tip = [x - (walking ? 20 : 16), y - (walking ? 19 : 13) + Math.round(2 * Math.sin(phase - 1))];
    const scarf = [[x, y - 20], [x - 9, y - 19], [tip[0] + 3, tip[1] - 1], tip];
    pen.path(scarf, '6', 4);
    pen.path(scarf, '7', 3);
    pen.path(scarf, '8');
  }
  if (hero.quiver) {
    stamp(x - 11, y - 26, [
      'z..z',
      'Gz.Gz.z',
      '.G.Gb.G',
      '.b.Gb.b',
      '..b.b.b',
      '.78886',
      '.67776',
      '..bbB6',
      '..bbB6',
      '...bB6',
      '...bb6',
    ]);
  }
  if (['paladin', 'marksman', 'seraph', 'berserker', 'witchhunter', 'gravebinder'].includes(a.id)) {
    const tail = Math.round(2 * Math.sin(phase - .3));
    const dx = walking ? -5 : -1 + Math.round((a.tipping || 0) * 6);
    const lock = [[x - 3, y - 27], [x - 6, y - 23], [x - 7 + dx, y - 21 + tail], [x - 9 + dx, y - 17 + tail]];
    pen.path(lock, '!', 5);
    pen.path(lock, '@', 4);
    pen.path(lock, '$', 2);
    if (a.id === 'berserker') stamp(lock[2][0] - 2, lock[2][1], ['.8888', '.6776']);
  }
}

function wings({ line, stamp }, { x, y, phase, walking, tipping = 0 }) {
  const beat = Math.round(Math.sin(phase) * (walking ? 3 : 1.6));
  const top = y - 28 + beat;
  stamp(x + 2, top + 2, ['...z', '..zG', '.zGG', 'zGwz', 'zGz', 'ZGz', 'NgG']);
  for (let i = 4; i >= 0; i--) {
    const start = [x - 7, top + 3 + i * 2];
    const end = [x - 22 + i * 3 + Math.round(8 * tipping), top + 10 + i * 2 - beat + Math.round(6 * tipping)];
    line(...start, ...end, 'n', 3);
    line(...start, ...end, 'g', 2);
    line(start[0], start[1] - 1, end[0], end[1] - 1, i < 2 ? 'z' : 'G', 2);
    line(start[0], start[1] - 1, end[0], end[1] - 2, 'z');
    stamp(end[0] - 2, end[1] - 2, ['..z', '.zzG', 'zGg', 'gg']);

  }
  stamp(x - 13, top - 1, [
    '.....zz',
    '....zwwz',
    '..zzwwwGz',
    '.zwwwzzGGz',
    'zwwzGGGGGz',
    'wwzGzzGGGg',
    'wzGzGGggNN',
    'zGzGggNNN',
    'GgGgNNNn',
  ]);
}

export function mist({ line, dot }, a) {
  const { phase, x, y, walking, id } = a;
  const veil = id === 'rogue';
  const drift = walking ? 10 : 4;
  // Wrap the body in a single curling, tapered silhouette. No boot pixels.
  for (let i = 0; i < 14; i++) {
    const u = i / 13, row = y - 19 + i;
    const ripple = Math.sin(phase - 4 * u);
    const mid = x - Math.round((drift + 4) * u ** 1.4 - 2 * u * ripple);
    const width = Math.round(5 + 2 * Math.sin(Math.PI * u) - 5 * u ** 3);
    line(mid - width, row, mid + width, row, '0');
    if (width > 1) line(mid - width + 1, row, mid + width - 1, row, '1');
    if (width > 2) line(mid - 1, row, mid + width - 2, row, '2');
    if (width > 4) dot(mid + width - 2, row, veil ? '3' : '7');
  }
  for (let i = 0; i < 18; i++) {
    const u = i / 17;
    const left = x - 4 - i + Math.round((a.tipping || 0) * i * .72);
    const top = y - 21 + Math.round((walking ? 1 : 7) * u + Math.sin(phase - 6 * u) * 1.6);
    const depth = Math.round((veil ? 8 : 13) * (1 - u) + 1);
    line(left, top, left, top + depth, '1');
    line(left, top, left, top + Math.round(depth / 3), '2');
    if (i < 16) dot(left, top + depth - 1, veil ? '6' : '7');
    if (!veil && u > .3 && u < .8) dot(left, top + 2, '7');
  }
}

export function boots({ line, stamp }, leg, hero) {
  const { hip, joint, ankle, toe, near } = leg;
  const [x, y] = ankle, [kx, ky] = joint;
  const metal = hero.dress === 'plate', stone = hero.dress === 'stone';
  const upper = stone ? '2' : near ? 'n' : 'K';
  const light = stone ? '4' : metal ? 'G' : 'B';
  const shade = stone ? '2' : metal ? 'n' : 'm';
  line(...hip, ...joint, 'k', 5);
  line(...joint, ...ankle, 'k', 5);
  line(...hip, ...joint, upper, 4);
  line(...joint, ...ankle, shade, 3);
  line(kx - 1, ky, x - 1, y, near ? light : shade);
  if (metal || stone) {
    stamp(kx - 2, ky - 1, stone ? ['2343', '2332', '.11'] :
      near ? ['.GGg', 'gwwGg', 'nNGg', '.nn'] : ['.ggN', 'nGGgn', 'nNNn', '.KK']);
  } else {
    stamp(kx - 2, ky, near ? ['bBBb', 'mbbm'] : ['mbbm', 'mmmm']);
  }
  // Ankle and toe share an edge even on the first frame of heel lift.
  const pad = stone ? ['2332', '23432', '122221'] :
    metal ? near ? ['nNgn', 'nGGGg', 'KNgNNn'] : ['KNNn', 'nNggN', 'Knnnnn'] :
      near ? ['mbBb', 'mbBBb', 'mbbbbm'] : ['mmbm', 'mmbbb', 'KmmmmK'];
  stamp(x - 1, y - Math.max(0, toe), pad);
  if (toe > 0) stamp(x + 2, y + 2, [shade + shade]);
  if (toe < 0) stamp(x + 2, y, [light + shade]);
}
