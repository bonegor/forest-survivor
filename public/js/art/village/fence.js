// The village palisade (game/village.js lays a piece every 16 px round the town's edge): sharpened
// stakes of weathered brown timber, split and greyed here and there, lashed together by two runs of
// hemp rope, their feet sunk in tufts of grass. Frame 0 is a plain run of four stakes, each 3 px
// wide with a 1 px gap, the last gap at the right edge, so pieces laid 16 px apart join into one
// unbroken fence. Frame 1 is the post end that closes a run at a corner or beside the gate's gap:
// the same outer stakes, so it joins a run on either side, round a stout squared post with a cut
// top, the ropes wound round it and knotted, the knot's tail hanging. The light falls from the
// upper left, as on the other props, so each stake's left face is lit and its right in shade. It
// has no light of its own. The sprite builder adds the one-pixel outline, which also inks the gaps
// between the stakes.
export const v_fence = {
  frames: [
    [
      '.....t..........',
      '....tBm......t..',
      '.t..Bbm.....tBm.',
      'tBm.BAm..t..Bbm.',
      'Bbm.Bbm.tBm.Bmm.',
      'CCDHCCDHCCDHCCDH',
      'bmm.bmm.bmm.bmm.',
      'BAm.Bbm.BAm.Bbm.',
      'Bbm.Bbm.Bbm.Bmm.',
      'Bbm.BAm.Bbm.Bmm.',
      'DCDHCCDHCDCHCCDH',
      'bmm.bmm.bmm.bmm.',
      'BbmeBbm.BbmeBbm.',
      'bmmEbmmebmmEbmme',
    ],
    [
      '....ttTTttb.....',
      '....BBBbbmm.....',
      '....BBAbbmm.....',
      '.t..BBAbbmm.....',
      'tBm.BBbbbmm..t..',
      'CCDHCCCDDDHHCCDH',
      'bmm.bbbCDmm.bmm.',
      'Bbm.BBbbDmm.Bbm.',
      'BAm.BBbbHmm.Bmm.',
      'Bbm.BBAbbmm.Bbm.',
      'DCDHCCCDDDHHCDCH',
      'bmm.bbbbmmm.bmm.',
      'BbmeBBbbbmmeBAm.',
      'bmmEmbbmmmmebmmE',
    ],
  ],
};
