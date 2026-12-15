// The inside of the coat and the two tassets overlap the hips. The belt,
// collar and near pauldron turn with the shoulders instead of the legs.
export function torso({ stamp, line }, a) {
  const { x, y, hero, swing, phase, base } = a;
  const sway = Math.round(swing), chest = x - sway;
  if (hero.dress === 'stone') return;
  if (hero.dress === 'robe') {
    for (let i = 0; i < 10; i++) {
      const row = base - 12 + i;
      const wind = a.walking ? Math.round((3 + Math.sin(phase - 2)) * i / 9) : 0;
      const start = -4 - Math.round(i / 2) - wind + Math.round((a.tipping || 0) * i * .65);
      const end = 5 + Math.floor(i / 3) - wind;
      line(start, row, end, row, i === 9 ? '6' : '1');
      line(start, row, start + 2, row, i === 8 ? '8' : '2');
      line(start + 4, row, end - 3, row, i === 8 ? '7' : '0');
      line(end - 2, row, end, row, i === 8 ? '8' : '2');
      line(1 - wind, row, 2 - wind, row, '6');
      if (i < 9) line(2 - wind, row, 3 - wind, row, '8');
    }
  } else if (!hero.floating) {
    stamp(-6 - sway, base - 12, [
      '.122231122321',
      '.122231122321',
      '1232311122321',
      '123211.1223321',
      '12211...11221',
      '111.......11',
    ]);
  }
  if (hero.dress === 'plate') {
    stamp(chest - 6, y - 21, [
      '..1nnnKKKnn.',
      '.NggGGGgggNn',
      '.ggGGGGwwGGgN',
      'nggGGwwwGGGGN',
      'nNggGGGGGGggn',
      'nNNgggggggNn',
      '.nnNGGGGgNn',
      '.KnnNgggNnn',
      '.nNggNNgNgN',
      '..nnNNNNnn',
    ]);
    if (hero.gilded) stamp(chest - 3, y - 20, ['78......87', '.788..887', '..678976', '....67', '....78', '.....7']);
    else if (hero.helm === 'barrel') stamp(chest - 3, y - 19, [
      '333332221', '232322211', '232322211', '232322211', '232322211', '133222211',
    ]);
    else if (a.id !== 'knight') stamp(chest - 1, y - 19, ['33...3', '.32332', '..222', '...2']);
    else stamp(chest - 1, y - 18, ['gN...G', '.gggG', '..NG', '..NG']);
  } else if (hero.dress === 'hide') {
    stamp(chest - 6, y - 21, [
      '..1111mm1111',
      '.233322STTs21',
      '2322221sTss12',
      '2112221sssS12',
      '.12b211SsS112',
      '.122bB11S112',
      '.1222bB21122',
      '.12222bB2221',
      '..11112bB11',
      '..112211b21',
    ]);
  } else {
    stamp(chest - 6, y - 21, [
      '..1111kk111',
      '.23332111121',
      '233333221121',
      '322233333321',
      '211222222211',
      '.11212221121',
      '.12211211221',
      '.12221122221',
      '..122112221',
      '..11222211',
    ]);
    if (hero.dress === 'robe') {
      stamp(chest - 4, y - 20, ['.88......8', '.678....87', '..678..87', '...67887', '....7X7', '.....8', '.....7', '.....7']);
    } else if (!hero.floating) {
      line(chest - 3, y - 19, chest + 4, y - 13, 'b', 2);
      line(chest - 3, y - 19, chest + 4, y - 13, 'B');
      stamp(chest, y - 17, ['77', '87']);
    }
  }
  stamp(Math.round(chest / 2) - 5, y - 13, [
    'mbbbbb7887bm',
    'mmmbbb7667mm',
    '.mmmm67776m',
  ]);
}

export function arm({ line, stamp }, a, hand, near) {
  const { hero, x, y, arms } = a;
  const plate = hero.dress === 'plate', bare = hero.fur;
  const side = near ? -1 : 1;
  const sx = x + side * 4 - Math.round(arms), sy = y - 18;
  const [hx, hy] = hand;
  const elbow = [Math.round(sx * .66 + hx * .34 + side * 2), Math.round((sy + hy) / 2) + (hy < sy ? 3 : 1)];
  const sleeve = bare ? 'S' : plate ? 'n' : '1';
  const base = bare ? 's' : plate ? 'N' : '2';
  line(sx, sy, ...elbow, 'k', 5);
  line(...elbow, hx, hy, 'k', 5);
  line(sx, sy, ...elbow, sleeve, 4);
  line(sx, sy - 1, ...elbow, near ? base : sleeve, 2);
  line(...elbow, hx, hy, plate ? 'n' : 'm', 3);
  line(elbow[0], elbow[1] - 1, hx, hy - 1, plate ? 'g' : bare ? 'B' : 'b');
  if (!near) {
    if (hero.kit === 'bow') line(sx + 1, sy + 1, hx - 1, hy, '7', 2);
    return;
  }
  if (plate) {
    stamp(sx - 4, sy - 3, [
      '...NGGgN',
      '..gGwwGGg',
      '.gGwwGGggN',
      'nGgGGggNNn',
      'nNNggNNnnK',
      'KngGGGgnK',
      '..nnnnnK',
    ]);
    if (hero.helm === 'barrel') stamp(sx - 3, sy, ['..23332', '32t222t2', '.111111']);
    if (hero.gilded || hero.helm === 'crest') stamp(sx - 4, sy + 1, ['7..89...7', '.7898877']);
  } else if (hero.dress === 'hide') {
    stamp(sx - 4, sy - 3, hero.fur ? [
      '...G..g',
      '..GzGGGg',
      '.GzGzZGGg',
      'gGGZgZgZn',
      '.gNgNgNNg',
      'N.nN.nn',
    ] : [
      '...42.3',
      '..33443',
      '.34233332',
      '233322322',
      '32.21212',
      '2.1..1',
    ]);
  } else {
    stamp(sx - 3, sy - 2, ['..3332', '.344333', '23333221', '22222111', '.112211', '..111']);
    if (hero.dress === 'robe') stamp(sx - 3, sy - 1, ['.78', '78', '8', '6']);
  }
}

export function hand({ stamp }, [x, y], hero) {
  const plate = hero.dress === 'plate';
  stamp(x - 2, y - 2, plate ? ['.kkk', 'kNgNk', 'kNgNk', 'knnnk', '.kkk'] :
    hero.dress === 'stone' ? ['.111', '12332', '13342', '12221', '.111'] :
    hero.floating ? ['.kkk', 'knNgk', 'kKNnk', 'kKnnk', '.kkk'] :
      ['.mmm', 'mSttm', 'mBSsm', 'mbBBm', '.mmm']);
}
