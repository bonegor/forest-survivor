// Kessa Knucklebones, the village's old dice-woman (SPEC2 5.7, 5.9): wiry and stooped on a stool,
// seen three-quarter from the front and facing left, in a patched indigo hooded shawl with a grey
// braid over her shoulder and a cord of bone dice round her neck. Her barrel-top table (v_table) is
// drawn in front of her, so her lap and stool below row 20 sit behind its board.
export const v_kessa = {
  // Indigo for the shawl, deep to light, laid over three violet keys this sprite alone uses.
  palette: { q: '#28264f', p: '#3d3c7c', j: '#5b5aa6' },
  // She never dies in a burst, so her indigo stays off the particle list (engine/sprites.js buildSprite).
  burst: false,
  frames: [
    // Two bone dice rest on her open palm.
    [
      '....................',
      '...........qq.......',
      '.........qqjq.......',
      '.......qqjjjpq......',
      '......qjjjjpppq.....',
      '.....qjjpppppppq....',
      '....qjjpppppppqq....',
      '....qpqqqqqppppq....',
      '....qhhSshhqpppppq..',
      '....SSkSSShgqppppq..',
      '...sssSSSShZgqbBpq..',
      '....bbSSShqgZqBbppq.',
      '.....SSSqbpZgpppppq.',
      '....qZbzzbZgZpppppqq',
      '...qjjpZzppZgppnNppq',
      '...qqqqqpppgrppNnpqq',
      's.z.z.HHIqqqZpppqpq.',
      'SssssSHHHIIIHqqq.q..',
      '.SSS.IHHHIIIHHHI....',
      '....IIHHHHIIHHHHI...',
      '...IIHHHIIIHHHHII...',
      '...IHHHIIIbBBBBBb...',
      '..hhIIII..bbbbbbm...',
      '..hhh......b...b....',
      '...........b...b....',
      '..........mb...bm...',
    ],
    // A flick of the wrist: the dice jump from her palm.
    { from: 0, rows: {
      13: '..z.qZbzzbZgZpppppqq',
      14: 'z..qjjpZzppZgppnNppq',
      16: '......HHIqqqZpppqpq.',
    } },
    // They land again, on other faces.
    { from: 0, rows: {
      16: 'sz.z..HHIqqqZpppqpq.',
    } },
    // Her fist closes over them.
    { from: 0, rows: {
      16: '..sS..HHIqqqZpppqpq.',
      17: '.SssSSHHHIIIHqqq.q..',
      18: '..SS.IHHHIIIHHHI....',
    } },
  ],
  // Rests with the dice shown, throws, lets them lie, then holds them shut a beat longer.
  idle: [0, 0, 1, 2, 2, 3, 3, 3],
  idleRate: 2,
};
