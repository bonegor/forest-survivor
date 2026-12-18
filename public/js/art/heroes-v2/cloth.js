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
    if (hero.dress === 'coat' && i >= 7) {
      // The split tail curves up on the windward side.
      const end = back - 2 + (i % 3 === 0 ? 1 : 0);
      if (i < height - 2) line(edge + 1, row, edge + 4, row, '1');
      if (i < height - 4) line(edge, row, edge + 1, row, '3');
      if (i === height - 3) line(edge + 2, row, end, row, a.id === 'marksman' ? '6' : 'm');
    }
  }
  if (a.id === 'trailblazer') {
    // The two kerchief tails have different lengths and pass behind
    // the quiver. Keep the notch open against the cloak, even at rest.
    const tip = [x - (walking ? 23 : 18), y - (walking ? 19 : 14) + Math.round(1.7 * Math.sin(phase - 1))];
    const fold = [x - 10, y - 19];
    const scarf = [[x, y - 20], fold, [tip[0] + 5, tip[1] - 2], tip];
    const under = [fold, [tip[0] + 6, tip[1] + 1], [tip[0] + 3, tip[1] + 4]];
    pen.path(under, '5', 3);
    pen.path(under, '7');
    pen.path(scarf, '5', 3);
    pen.path(scarf, '7', 2);
    pen.path(scarf.slice(1,3), '8');
  }

  if (hero.quiver) {
    stamp(x - 14, y - 31, [
      'z...G', 'Gz..zG..G', '.Gg..G..g', '.Bg..D..B',
      '..b..D..B', '..B..b..b', '...b.b.b', '..DCCTCCD',
      '..BbDDDDH', '...bBbbbm', '...bBbbbb', '....bBbbb',
      '....bBtbb', '.....bBbb', '.....bbbb',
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

// Curved primary feathers overlap from the trailing edge up. Keep the
// root planted on the shoulder and carry the beat out into the tips.
function wings({ path, stamp }, { x, y, phase, walking, tipping = 0 }) {
  const beat = Math.sin(phase) * (walking ? 4 : 2);
  const point = (u, v) => [
    x + u + Math.round((-u - 3) * .35 * tipping),
    y + v + Math.round((beat + 6 * tipping) * (-u - 3) / 23),
  ];
  for (let i = 4; i >= 0; i--) {
    const end = point(-26 + i * 3, -21 + i * 3);
    const top = [
      point(-5, -24 + i),
      point(-13 + i, -30 + i * 3),
      point(-20 + i * 2, -23 + i * 3),
      [end[0] + 2, end[1]],
      end,
    ];
    const under = top.map(([u, v]) => [u + 1, v + 1]);
    path(under.slice(0, -1), 'n', 4);
    path(under.slice(0, -1), 'g', 3);
    path(top.slice(0, -1), i < 3 ? 'G' : 'g', 3);
    path(top.slice(1, -1), i < 3 ? 'z' : 'G', 2);
    stamp(end[0] - 2, end[1] - 1, ['...zzz', 'zzzzGG', '.GGGgg', '....g']);
  }
  stamp(...point(-19, -32), [
    '.....zzzz',
    '....zwwwwzz',
    '...zwwwzzwwz',
    '..zwwzzGGzzwz',
    '.zwwzGGzzGGGz',
    'zwzzGzzGGzzzGg',
    'zGGzzGGzzGGGGg',
    'gzzGGzzGGggGg',
    'ggGzzGGggNNg',
    '.ggGGggNNng',
    '..ggggNNn',
  ]);
}

// Both spirits stay connected to their shroud, even through the fastest
// turn. The cowl leads the motion and the hem trails it by half a cycle.
export function mist({ line, dot }, a) {
  const { phase, x, y, walking, id, tipping = 0 } = a;
  const veil = id === 'rogue';
  const span = (veil ? 18 : 20) + (walking ? 6 : 0) - Math.round(tipping * 13);
  for (let i = 0; i <= span; i++) {
    const t = i / span, col = x - 3 - i;
    const wave = Math.sin(phase - 5 * t);
    const fold = Math.sin(Math.PI * t);
    const rise = (walking ? -3 : 3) * t + (veil ? 4 : -2) * fold;
    const edge = y - 22 + Math.round(rise + 2.2 * t * wave);
    const hem = Math.round((veil ? 10 : 14) * (1 - t ** 1.8) + 2 * fold);
    const low = Math.min(y - 7, edge + hem - (veil ? 0 : (i % 6) >> 1));
    line(col, edge, col, low, '0');
    if (low - edge >= 2) line(col, edge + 1, col, low - 1, '1');
    const lip = Math.round((low - edge) * .28);
    line(col, edge, col, edge + lip, '2');
    if (i < span - 1) dot(col, edge, veil ? '3' : '4');
    if (!veil && lip > 1) dot(col, edge + 1, '3');
    if (lip > 0) dot(col, edge + lip, veil ? '1' : '7');
    if (low - edge > 5) dot(col, low - 2, veil ? '2' : '5');
  }
  // The tail curls under the sash. Its lit edge describes the turn.
  const length = Math.min(span, (veil ? 18 : 19) + (walking ? 3 : 0));
  for (let i = 0; i <= length; i++) {
    const t = i / length, col = x + 5 - i;
    const lift = Math.sin(phase - 4 * t);
    const bottom = y - 12 + Math.round(6 * Math.sin(t * Math.PI * .83) + t * lift);
    const thickness = Math.round((veil ? 9 : 11) * (1 - t ** 1.4));
    line(col, bottom - thickness, col, bottom, '1');
    if (thickness > 2) line(col, bottom - thickness + 1, col, bottom - 2, '2');
    if (thickness > 1) dot(col, bottom - 1, veil ? '3' : '7');
    if (!veil && i > 2 && i < 10) dot(col, bottom - 2, '6');
  }
}

// The far boot is in shade, but the ridge and toe cap need to stand
// against the dark outline at one pixel per art pixel.
const shoes = {
  stone: [['2332','23432','122221'], ['1232','12332','112221']],
  iron: [['NGgN','NgGGgN','nnNNNnn'], ['nNNn','nNggNn','KnnNnn']],
  hide: [['bBBb','mbBBtb','mmbbbbm'], ['mbbb','mbBBbb','mmmbbm']],
};
export function boots({ line, stamp }, leg, hero) {
  const { hip, joint, ankle, toe, near } = leg;
  const [x, y] = ankle, [kx, ky] = joint;
  const metal = hero.dress === 'plate', stone = hero.dress === 'stone';
  const thigh = stone ? '2' : near ? 'n' : 'K';
  const light = stone ? '4' : metal ? (near ? 'g' : 'N') : (near ? 'B' : 'b');
  const shade = stone ? '2' : metal ? 'n' : 'm';
  // Wide at the hip, tapered above the greave. The leading knee folds
  // on the returning step instead of reducing the hip to a point.
  line(...hip, ...joint, 'k', 6);
  line(...joint, ...ankle, 'k', 5);
  line(...hip, ...joint, thigh, 4);
  line(hip[0] - 1, hip[1], kx - 1, ky, near ? (stone ? '3' : 'N') : thigh, 2);
  line(...joint, ...ankle, shade, 3);
  line(kx - 1, ky, x - 1, y, light);
  if (metal || stone) {
    stamp(kx - 2, ky - 1, stone ? ['2343', '2332', '.11'] :
      near ? ['.gGg', 'NgGGg', 'nNgNn', '.nnn'] : ['.Ngn', 'nNggN', 'nnNNn', '.Knn']);
    if (metal) stamp(x - 1, y - 2, near ? ['gNNn', 'ggNn'] : ['Nnn', 'gNn']);
  } else {
    stamp(kx - 2, ky - 1, near ? ['mbbbb', 'bBBtb', 'mbBbm'] : ['mmmbb', 'mbBbb', 'mmbbm']);
    stamp(x - 2, y - 1, near ? ['mbBbm', 'mbBmm'] : ['mbbbm', 'mmbmm']);
  }
  const pad = (stone ? shoes.stone : metal ? shoes.iron : shoes.hide)[near ? 0 : 1];
  if (toe < 0) {
    // Landing on the heel. Only the toe is lifted.
    stamp(x - 1, y - 1, ['....' + light, pad[0] + pad[1].slice(4), pad[1], pad[2].slice(0, 3)]);
  } else {
    stamp(x - 1, y - toe, pad);
    if (toe) stamp(x + 2, y + 2, [pad[2].slice(3, 6)]);
  }
}
