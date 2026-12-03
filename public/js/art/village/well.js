// The village well at the plaza's centre (game/village.js places it): a round stone well under a
// little shingled roof on two posts, a windlass with its rope wound round it and a crank at the
// right post, and a bucket hanging over the dark water. The light falls from the upper left, as
// on the other props, so the left faces are lit and the right ones in shade; moss and grass at
// its foot tie it to the ground. It has no light of its own. The sprite builder adds the
// one-pixel outline round the 24 x 24 drawing; the rope ('T') is left out of it, so the line
// hanging from the windlass stays a thin line and the gap under the roof stays open.
export const v_well = {
  thin: 'T',
  frames: [[
    '......bttttttttttb......',
    '.....BtBbtBBbtBBmbb.....',
    '....bbbbbbbbbbbmmmmm....',
    '...BtBbtBBbtBBbBbbmbb...',
    '..bbbbbbbbbbbbbmmmmmmm..',
    '.BtBbtBBbtBBbtBBbBbbmbb.',
    'bbbbbbbbbbbbbbbmmmmmmmmm',
    '..Bb................Bb..',
    '..BbBttBBTtTtTtBBBbbBbQQ',
    '..BbbbbbbtTtTtTbbbmmBb.Q',
    '..Bb........T.......Bb.W',
    '..Bb.......QTQ......Bb..',
    '..Bb......QGQQW.....Bb..',
    '..Bb......tBBbm.....Bb..',
    '..Bb..gGGGWQQWVggN..Bb..',
    '..BbGgnnnnBtBbmnnnNNBb..',
    '..gGGKKKvvvbbmvvKKKgNN..',
    '..gGGgKvuUuvvvuuvKggNN..',
    '..gGGGGGGGGGgggggNNnnn..',
    '..NNNNNNNNNNNNNnnnnnnK..',
    '..NgGGngGGgngggNngNNNn..',
    '..nNggnNggNnNgNNnNNnnK..',
    '..NgnggeNngNeNnNNennnK..',
    '...EeNeEenNEeEnNEeEnE...',
  ]],
};
