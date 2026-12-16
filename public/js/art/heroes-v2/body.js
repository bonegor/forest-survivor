// The inside of the coat and the two tassets overlap the hips. The belt,
// collar and near pauldron turn with the shoulders instead of the legs.
export function torso({ stamp, line }, a) {
  const { x, y, hero, swing, phase, base } = a;
  const sway = Math.round(swing), chest = x - sway;
  if (hero.dress === 'stone') return;
  if (hero.dress === 'robe') {
    // The hem drags behind the hips, while the collar and sash follow
    // the chest. Draw folds as one piece so no gaps open at full stride.
    const inset = a.id === 'gravebinder' || a.id === 'necromancer';
    const robe = [
      '..122233211223211',
      '..123332211223221',
      '..1233222111223211',
      '.12332212112223321',
      '.12322212221122321',
      '.132221122217722211',
      '1232221122178672221',
      '12221112216667622211',
      '22211122166898662221',
      '12122277767787677776',
      '18777656665555566665',
    ];
    for (let i = 0; i < robe.length; i++) {
      const wind = a.walking ? Math.round((3 + Math.sin(phase - 2)) * i / 10) : 0;
      // A robe folds under the hips on landing. A flared hem would
      // become the lowest point on the side and prop the body up.
      const shift = -Math.round((a.tipping || 0) * i * .16);
      const ox = -9 - wind + shift, row = base - 13 + i;
      stamp(ox, row, [robe[i]]);
      if (!inset) line(ox + 12, row, ox + 12, row, i === 9 ? '9' : i < 10 ? '8' : '6');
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
    // A projecting breastplate with a bright keel and two overlapping
    // belly lames. The far side drops into the shadow of the shield.
    stamp(chest - 7, y - 22, [
      '..KKnnNNNNnnnK',
      '.nNggNnnKnnnNgN',
      '.gGGGGggNGGGGggn',
      '.NgGGGwwGGwwGgNn',
      '.nNGGGGGGwwGgNNn',
      '..ngGGggGGggNnn',
      '..nNNgggGGgNnnK',
      '..KnnnNNggNnnK',
      '...NGgNNNNngNK',
      '...nNNgggggNnK',
      '...KnnNNNNNnK',
      '....NNngggNn',
    ]);
    if (hero.helm === 'barrel') {
      stamp(chest - 4, y - 20, [
        'bBtBbbbbtb',
        'bBbbmmmbbBb',
        'mBbbbbmbbBb',
        '.BtbBbmbBbm',
        '.bBbtBbBbm',
        '.bmbBbtbbm',
        '.bbmmbtBbm',
        '..bmmmbBtm',
      ]);
    } else if (hero.helm === 'cross') {
      stamp(chest - 3, y - 21, ['CzzzzzCzzC', 'DCTzRRzzD', 'DCTzrrzzD', 'DTRrrrrRD', 'DDTzrrzzD', 'DCTzRRzzD', '.DCTRTzD', '.DCTRTzD']);
      stamp(chest - 2, base - 12, ['DCCTTTCD', 'DCCCTTCD', 'DCCTTCD', 'DCTrrTD', 'HCrRrC', '.DTrCD', '.HCCD', '..HD']);
    } else if (hero.helm === 'crest') {
      stamp(chest - 4, y - 21, ['b788888876', 'bB77yy7776', '.bb7Y7y77b', '.bB7yYy77b', '.bB77Y77B', '.Bb67776b', '..bB77B6', '..bb76b6']);
    } else if (hero.gilded) {
      stamp(chest - 4, y - 20, ['78......89', '878....887', '6788..8876', '..678Y876', '...79z87', '....8Y7', '.....77', '.....76']);
      stamp(chest, base - 12, ['677876', '612316', '612316', '612316', '.6886', '..66']);
    } else if (hero.helm !== 'visor') {
      stamp(chest - 3, y - 21, ['2222....12', '3333222212', '.22333332', '..677332', '...7822', '....2']);
    } else {
      stamp(chest - 3, y - 20, ['nNG.....GN', '.nNGwwwGN', '..KnNGGN', '....nGN', '.....g']);
    }
  } else if (hero.floating) {
    stamp(chest - 7, y - 22, [
      '..3321111111122',
      '.223332111112332',
      '2112223333333221',
      '1111122222222111',
      '1112211111112111',
      '.11132222223321',
      '.11112332233211',
      '..111122332211',
      '..112211221121',
      '...1122221121',
      '...111122221',
    ]);
    stamp(chest - 3, y - 18, a.id === 'rogue' ?
      ['8888877776', '.67788876', '...66676', '.....66'] :
      ['gGg.....GN', '.NgGgggGN', '..nNgGgn', '...n7X7', '....67', '.....6']);
    stamp(chest - 6, y - 13, [
      '11nnnNNNnNNn', 'nnNNggNnN8GN', 'KNnKKKKnN7N', '.1112221nn',
    ]);
    return;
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
    } else {
      line(chest - 3, y - 19, chest + 4, y - 13, 'b', 2);
      line(chest - 3, y - 19, chest + 4, y - 13, 'B');
      stamp(chest, y - 17, ['77', '87']);
    }
  }
  if (hero.dress === 'robe') {
    stamp(chest - 7, y - 22, [
      '23.........32',
      '2332.....23322',
      '13333322333211',
      '1188833333876',
      '.16678888766',
      '...1667X766',
      '....16686',
    ]);
  }
  if (hero.dress === 'coat') {
    stamp(chest - 6, y - 22, [
      '.311......3', '.2343....32', '11233323321', '22112233211', '2111bB2211', '.1121bB21',
    ]);
  }
  if (hero.fur) {
    stamp(chest - 4, y - 22, [
      'NGGgSssTTTsGz', 'gzGZBsssTsSGG', 'nNGggBssTBbGN', '.ngGTbBsBbgN', '..bBssBmmbb', '...bBBtBbbb',
    ]);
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
  const sx = x + side * (plate ? 5 : 4) - Math.round(arms), sy = y - 18;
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
  if (hero.floating) {
    line(...elbow, hx, hy, 'K', 4);
    line(elbow[0], elbow[1] - 1, hx, hy - 1, 'N', 2);
    if (near) stamp(sx - 5, sy - 3, a.id === 'rogue' ?
      ['...223333', '..23343222', '.332222211', '22111Nggn', '11NNggNn', '.nNKnnn'] :
      ['.g...g', '.Gg.gGggNg', '.gGgNGGGGg', '..NgGggNNn', '.gGggNNnn', 'NgNNnn77', '.nn1176', '....66']);
    return;
  }
  if (!near) {
    if (hero.kit === 'bow') line(sx + 1, sy + 1, hx - 1, hy, '7', 2);
    return;
  }
  if (plate) {
    // Break the forearm into a vambrace and a separate cuff. A heavy
    // shadow below the pauldron keeps the hand apart from the blade.
    line(...elbow, hx, hy, 'n', 4);
    line(elbow[0] - 1, elbow[1], hx - 1, hy, 'g', 2);
    line(elbow[0] - 1, elbow[1], hx - 1, hy, 'G');
    stamp(sx - 5, sy - 4, [
      '....nNNgNn',
      '..ngGGwwGGn',
      '.nGGwwGGGggN',
      'nGGwwGGggNNn',
      'gGGGGggNNnnK',
      'NgngNNnnngnK',
      'nNgggggNNnK',
      '.KnNNNnnnK',
      '...KKKnK',
    ]);
    if (hero.helm === 'barrel') stamp(sx - 4, sy, ['..BbbbbB', '.BbtBbbbtb', 'mBtbbbbbb', '.bmmmmbm']);
    if (hero.gilded || hero.helm === 'crest') stamp(sx - 5, sy, ['8..89...87', '89zzY99877', '6778887776']);
    if (hero.helm === 'open' || hero.helm === 'sallet') stamp(sx - 4, sy, ['3..78...32', '3328722221', '123333221', '.1222211']);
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
    if (hero.dress === 'robe') {
      stamp(sx - 4, sy - 3, [
        '...233332', '..33443322', '.873333222', '8767222211',
        '68762211', '.56111',
      ]);
      if (a.id === 'gravebinder') stamp(sx - 6, sy - 4, [
        '...NgN.g', '..NgnNgnN', '.gNNgNNnn', 'ngnnnnK77', 'nKKKn78l7', 'K.K..676', '.....65',
      ]);
      if (a.id === 'necromancer') stamp(sx - 5, sy - 6, ['7', '87...7', '786.78', '.77787', '.678876', '..56656']);
    }
    if (hero.quiver || hero.brim) {
      stamp(sx - 4, sy - 2, [
        '...BBttB', '..BttBBbb', '.bBBBBbbm', 'mbbbCbbmm', 'mmbbbmm',
      ]);
      if (hero.brim === 'wide') stamp(sx - 5, sy - 3, ['...NgGGg', '..NgGwwGN', '.nNGGGggN', 'NGgggNNnn', 'nNnNNnnn', '..gnnng']);
      if (hero.quiver) stamp(sx - 4, sy - 3, ['.34323332', '23333211', '.112211', '...2']);
    }
  }
}

export function hand({ stamp }, [x, y], hero) {
  const plate = hero.dress === 'plate';
  stamp(x - 2, y - 2, plate ? ['.KnK', 'kgGgk', 'kNgNk', 'knNNk', '.kkk'] :
    hero.dress === 'stone' ? ['.111', '12332', '13342', '12221', '.111'] :
    hero.floating ? ['.kkk', 'knNgk', 'kKNnk', 'kKnnk', '.kkk'] :
      ['.mmm', 'mSttm', 'mBSsm', 'mbBBm', '.mmm']);
}
