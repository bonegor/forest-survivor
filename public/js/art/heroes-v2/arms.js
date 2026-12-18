// Two-bone arms are projected against the current shoulder and the real
// grip. Drawing the bracer after the pauldron keeps a bent elbow visible.
function crook(a, sx, sy, hx, hy, near) {
  const { x, y, hero, arms, prep, hit } = a;
  const dx = hx - sx, dy = hy - sy;
  if (a.pitch && !near) {
    // The upper arm and wrist foreshorten together under the stock.
    const elbow = Math.round(sx + .6 * dx + Math.min(3, Math.abs(dy) * .28));
    return [elbow, sy + Math.round(.46 * dy + 2 * Math.cos(a.pitch))];
  }
  if (!a.falling && near) {
    if (hero.kit === 'blade') {
      const push = a.bash ? 0 : hit;
      // A low guard tucks the elbow against the breastplate. Let it
      // travel with the hand as the blade extends beyond the shield.
      return [sx - (hero.highGuard ? 3 : 4) + Math.round(push * 7 - prep * 2), sy + 7];
    }
    if (hero.kit === 'knives') return [sx - 3, sy + 5 - Math.round(3 * hit)];
    if (hero.kit === 'axes') return [sx - 3, sy + 6 - Math.round(3 * hit)];
    if (hero.focus === 'flame') return [sx + 1, sy + 5 - Math.round(hit)];
    if (hero.kit === 'staff') return [sx - 4, sy + 6 - Math.round(hit * 3)];
    if (hero.kit === 'bow') {
      // The elbow comes level as the string hand draws to the chin.
      const draw = Math.max(prep, hit);
      return [x - 8 - Math.round(3 * draw + arms), y - 12 - Math.round(4 * draw)];
    }
    if (hero.kit === 'bolts') return [sx - 2, hy + 1];
  }
  if (!a.falling && !near) {
    if (hero.kit === 'knives' || hero.kit === 'axes') return [sx + 4 + Math.round(2 * hit), sy + 5 - Math.round(4 * hit + 2 * prep)];
    if (hero.focus === 'flame') return [sx + 6, sy + 8 - Math.round(1.5 * hit)];
    if (hero.kit === 'staff') return [sx + 6, sy + 3 - Math.round(hit * 3 + prep)];
    if (hero.kit === 'bow') return [hx - 6, hy + 1 - Math.round(hit + prep)];
    if (hero.kit === 'bolts') return [hx - 4, hy + 2];
  }
  // With the hand near the chest, show most of the arm in profile.
  // An extended arm has little projected bend. Favour the trailing
  // elbow on a cut, keeping the wrist free to turn above it.
  const bend = Math.max(0, 5 - Math.abs(dx) * .34 - Math.abs(dy) * .28);
  return [sx + Math.round(dx * .46 + (near ? -1 : 1) * Math.max(0, 2 - Math.abs(dx) * .16)),
    sy + Math.round(dy * .54 + bend)];
}

function pauldron({ stamp }, { hero, id }, x, y) {
  if (hero.dress === 'plate') {
    stamp(x - 5, y - 3, [
      '...knNNnnk', '..ngGGGGgnk', '.ngGwwGggNk', 'kNGGGggNNnk',
      'kgNggNNnnK', 'kNnnnnnKK', '.KgggNnn', '..KnnKK',
    ]);
    if (hero.helm === 'barrel') stamp(x - 5, y, ['.Bbbbbbbm', 'mBtBBBBbb', '.mBBbbbb', '..mmmmm']);
    if (hero.gilded || hero.helm === 'crest') stamp(x - 5, y + 1, ['7..89...7', '889zzY877', '.6778776']);
    if (hero.helm === 'open' || hero.helm === 'sallet') stamp(x - 4, y + 1, ['3..78..2', '33287221', '1233221']);
    return;
  }
  if (hero.floating) {
    stamp(x - 5, y - 3, id === 'rogue' ?
      ['....3332', '..2344322', '.33222221', '221118877', '11NggNNn', '.nNKnnn'] :
      ['.g...g', '.Gg.gGggNg', '.gGgNGGGGg', '..NgGggNNn', '.gGggNNnn', 'NgNNnn77', '.nn1176', '....66']);
    return;
  }
  if (hero.dress === 'hide') {
    stamp(x - 4, y - 3, hero.fur ? [
      '...G..g', '..GzGGGg', '.GzGzZGGg', 'gGGZgZgZn', '.gNgNgNNg', 'N.nN.nn',
    ] : [
      '...42.3', '..33443', '.34233332', '233322322', '32.21212', '2.1..1',
    ]);
    return;
  }
  if (hero.dress === 'robe') {
    stamp(x - 4, y - 3, [
      '...233332', '..33443322', '.873333222', '8767222211',
      '68762211', '.56111',
    ]);
    if (id === 'gravebinder') stamp(x - 6, y - 4, [
      '...NgN.g', '..NgnNgnN', '.gNNgNNnn', 'ngnnnnK77', 'nKKKn78l7', 'K.K..676', '.....65',
    ]);
    if (id === 'necromancer') stamp(x - 5, y - 6, ['7', '87...7', '786.78', '.77787', '.678876', '..56656']);
    return;
  }
  // Overlapping cuir bouilli scales with a brass pin. The light edge
  // traces the upper arm so it reads against a dark cloak or quiver.
  stamp(x - 4, y - 2, [
    '...mmmmm', '..bBttBBb', '.bBDBBbmb', 'mBBTbbmm', 'mbbbmm', '.mm',
  ]);
  if (hero.brim === 'wide') stamp(x - 5, y - 3, ['...NgGGg', '..NgGwwGN', '.nNGGGggN', 'NGgggNNnn', 'nNnNNnnn', '..gnnng']);
  if (hero.quiver) stamp(x - 4, y - 3, ['..223332', '.23333221', '32222111', '.1121']);
}

export function arm(pen, a, [hx, hy], near) {
  const { line, dot } = pen;
  const { hero, x, y, arms } = a;
  const plate = hero.dress === 'plate', metal = plate || hero.floating || a.id === 'boltguard';
  const sx = x + (near ? -5 : 5) - Math.round(arms), sy = y - 18;
  const [ex, ey] = crook(a, sx, sy, hx, hy, near);
  const shade = hero.fur ? 'B' : plate ? 'n' : '1';
  const sleeve = hero.fur ? 'S' : plate ? 'N' : '2';
  line(sx, sy, ex, ey, 'k', 6);
  line(sx, sy, ex, ey, shade, 4);
  line(sx, sy - 1, ex, ey - 1, sleeve, 2);
  if (near) pauldron(pen, a, sx, sy);

  const robe = hero.dress === 'robe';
  // Keep the staff sleeve in shade beneath the flame-bearing arm.
  const behind = !near && hero.focus === 'flame';
  const edge = metal ? 'K' : robe ? '1' : 'm';
  const middle = metal ? 'N' : behind ? 'n' : robe ? '2' : 'b';
  const high = metal ? 'g' : behind ? '2' : robe ? '3' : 'B';
  // Keep the outside keyline below the elbow and a single lit edge.
  line(ex, ey, hx, hy, 'k', 5);
  line(ex, ey, hx, hy, edge, 4);
  line(ex, ey, hx, hy, middle, 3);
  line(ex, ey - 1, hx, hy - 1, high);
  if (near && hero.kit === 'bow' && !a.falling) {
    // Shorten the leather to expose a cuff and tunic at the elbow.
    pen.stamp(ex - 2, ey - 2, ['.122', '1232', '221', '11']);
    const band = Math.round((ey + hy) / 2);
    pen.stamp(Math.round((ex + hx) / 2) - 1, band - 2, ['.m', 'mD', '.CB', '.bB', '..m']);
  }
  // A clasp arcs over the wrist, perpendicular to the long axis.
  const dx = ex - hx, dy = ey - hy, length = Math.hypot(dx, dy);
  if (length >= 4) {
    const u = dx / length, v = dy / length;
    const cx = hx + u * 3.5, cy = hy + v * 3.5;
    const lit = metal ? 'G' : hero.dress === 'robe' ? '8' : 'D';
    line(cx - v, cy + u, cx + v, cy - u, metal ? 'n' : robe ? '7' : 'b');
    dot(cx + Math.sign(dx) * v, cy - Math.abs(u), lit);
  }
}

// The thumb crosses the near edge of a handle. The first knuckle and
// fingertips are lit independently from the darker palm underneath.
export function hand({ stamp }, [x, y], a, near, dropped) {
  const { hero, flight, hit, id } = a;
  if (hero.dress === 'plate') {
    stamp(x - 3, y - 3, hero.highGuard && near && !dropped ?
      ['..kkkk', '.kNgGk', 'kNwGNnk', 'knNNgKk', 'kkKnNnk', '.kKKKk', '..kkk'] :
      ['..kkk', '.kNGGk', 'kNgGNNk', 'knNNnNk', '.KnNnK', '..kKK']);
  } else if (hero.floating) {
    stamp(x - 2, y - 2, ['.kkk', 'kNg8k', 'nNggn', 'kKnKk', '.kkk']);
  } else if (hero.kit === 'axes') {
    stamp(x - 2, y - 2, ['.mmm', 'mStsbm', 'BBtSBm', 'bBBSb', '.mmm']);
  } else if (!dropped && hero.kit === 'bow' && near) {
    stamp(x - 2, y - 2, flight >= 0 ?
      ['.....s', '..BtS', 'mBSst', '.bBmBT', '..mm'] :
      ['..mmm', '.BstBm', 'bStm', 'mBSBm', '.mmm']);
  } else if (!dropped && hero.kit === 'bolts') {
    stamp(x - 2, y - 2, near ?
      ['.mmmmm', 'mBStSB', 'mbBBtm', 'mbBBb', '.mmm'] :
      ['.m.mm', 'bStSt', 'bBSBm', 'mbBbm', '.mmm']);
  } else if (!dropped && hero.kit === 'staff' && near) {
    const bone = id === 'necromancer';
    stamp(x - 2, y - 2, bone ?
      ['...Z', 'g.zgg', 'nGNgN', '.nNg', '..K'] :
      hit || hero.focus === 'flame' ? ['....t', '.B.ts', 'mBSsb', '.bBb', '..m'] :
        ['.mmm', 'mBBtb', 'mbBBm', 'mmbm', '.mm']);
  } else {
    stamp(x - 2, y - 2, id === 'necromancer' ?
      ['.kkk', 'nGzZk', 'nngGk', 'gNNgk', '.kKk'] :
      ['.mmm', 'mStsm', 'mBBtm', 'mbBbm', '.mmm']);
  }
}
