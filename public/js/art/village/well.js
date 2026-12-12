// The wishing well. A high verdigris hood over a low, round stone rim, with
// a brass pulley, little oak bucket and cool blue reflections in the water.
// Footprint stays at the two bottom courses. The roof can overhang the paving.
import { board, peacock, shingles } from './workshop.js';

function well() {
  const b = board(32, 34);
  b.stamp(3, 19,
    '.......gGGGGGGGGggN.......',
    '....gGGNNNNNnNNNNnnngg....',
    '..gGGNnKKKKKKKKKKKKKNNgN..',
    '.gGNnKKuuuuuuuKKKKKKKKngN.',
    'gGgnKuuUuuUuuUUuuuuuuKKnNN',
    'GGNKuuuuUuuUccUuuXccuuKngN',
    'gGGnKuuUccXUUUUuUuUUuKnNNn',
    'NgGGgNnKuuuuuUuuuuKnNNgNnn',
    'nNNgGGGggNnnnnnNNgggNNnnnK',
    'nNnnNNggGGGGgGGggNNnnnnnKK',
    'NGNgggnnNNNNnNNNnnnNNNnNnK',
    'NgNgggNnGGggnNggnNNNNnnnnK',
    '.nnNNNnnNgNNnNNNnnNNnnnnK.',
    '.eEnngNgggnNNNNNnnNnEnKEe.',
    '...veEnNNNnNNnnnnnKEeEv...');
  for (const x of [3, 26]) {
    b.rect(x, 10, 4, 15, 'm');
    b.rect(x + 1, 10, 1, 14, 'B');
    b.rect(x + 2, 10, 1, 14, 'b');
    b.stamp(x, 12, 'CDDb', 'bHDm', 'mBBb', 'mDdm');
    b.stamp(x, 21, 'gNNn', 'nKnK');
  }
  b.stamp(6, 14,
    '.....mDDDDm..........',
    'tBttBTCtCtCtBBBBBBBb.',
    'bbBbbBCtCtCtbbbbbbbm.',
    'mmmmmDHDDDDHmmmmmmmm.');
  b.stamp(29, 15, 'gNn', '..n', '..N', '.DN', '.bb');
  b.rect(13, 17, 1, 4, 'C');
  b.stamp(10, 19, '...T...', '..G.N..', '.G...N.', 'gNggNnK', 'mtBBbbm', '.tBBbb.', '.gNNNn.', '.bbmbm.');
  shingles(b, 4, 11, 6, peacock);
  b.stamp(0, 10,
    'CMM333333333333333333333333332MC',
    'bDCCCCCCCCCCCCCCCCCDDDDDDDDDDDDb',
    '..bHbbHbbHbbHbbHbbHbbHbbHbbHbb..');
  b.stamp(4, 1, '.D...................D.', 'CtC.................CtC', '.tTTCCCCCCCCCCCCCCCDDb.');
  b.stamp(11, 0,
    '....yt....',
    '....td....',
    '...Bytb...',
    '...CBBb...',
    '..Ct11tb..',
    '.Ct2331tb.',
    'Ct233321tb',
    't22CTC112b',
    '212TyT2111',
    '11MCTC3211',
    '.22bbb11..');
  b.stamp(1, 25, '..eE...', '.LeEee.', 'eETiEeL', '.vPpeLe', '..EEEvE', '...ev.E', '...v...');
  b.stamp(22, 30, '..e...e.', '.reL.eLe', 'ePiEeEEe', 'EeveEv..');
  return b.prop('cX');
}
export const v_well = well();
