// Kessa Knucklebones, her embroidered hood, white braid and upturned palm.
// The front of the table crosses at row 20. The two ivory dice are cast
// by Village.drawDice over the felt, leaving her raised palm clear.
export const v_kessa = {
  palette: { q: '#30204a', p: '#514088', j: '#8264c2' },
  burst: false,
  frames: [
    [
      '.........C..........',
      '........tPTq........',
      '.......pjqqpq.......',
      '......pjpjpppq......',
      '.....jjjpqppppq.....',
      '....jjpCTttCpqpq....',
      '....jpTqGzGGtppq....',
      '...qpCggmSSbZCqq....',
      '...qTSSssSSSSgqq....',
      '...pCkzStSkzsGYq....',
      '....StssSSstBggq....',
      '....qSSbRBSBgGgqq...',
      '.....pGSSSBqgZgppq..',
      '.....pjqSTqqGGgqpqq.',
      '.....pjpbbpqgGqjppq.',
      '.....qjpTjjqGgqjpqq.',
      '....sqpppYCqgGpppqq.',
      '...SsSCTpppqtbppCTq.',
      '...sSSbtqpppgGqbSsS.',
      '...BbbppppqqqppbBbb.',
      '....qqqqpppppqqqq...',
      '.....qppppqqqqpq....',
      '.....qppqqqppppq....',
      '.....bBbbBBBbbbm....',
      '......bm......bm....',
      '.....mbm......mbm...',
    ],
    // A flick of the wrist as the dice leave the table.
    { from: 0, rows: {
      14: 's....pjpbbpqgGqjppq.',
      15: 's...sqjpTjjqGgqjpqq.',
      16: 'SsssSCpppYCqgGpppqq.',
      17: '.SSSBbtTpppqtbppCTq.',
      18: '..BbbbpqqpppgGqbSsS.',
    } },
    // Follow the throw and blink, then beckon the player over.
    { from: 0, rows: {
      9: '...pCmbStSmbsGYq....',
      15: '....sqjpTjjqGgqjpqq.',
      16: 'sSssSCpppYCqgGpppqq.',
      17: '.SSSBbtTpppqtbppCTq.',
      18: '..BbbbpqqpppgGqbSsS.',
    } },
    { from: 0, rows: {
      16: '.....qpppYCqgGpppqq.',
      17: '.s..ssCTpppqtbppCTq.',
      18: '.sSssSbpqpppgGqbSsS.',
      19: '..BBbbppppqqqppbBbb.',
    } },
  ],
  // The village clock starts Kessa 1.3 seconds in, at step 4 of the cast.
  idle: [0, 0, 0, 0, 1, 1, 2, 3, 3, 3, 3, 3, 3, 0, 0, 0],
  idleRate: 16 / (1.6 * 4.2),
};
