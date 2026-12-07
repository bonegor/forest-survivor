import { PAL } from '../../../public/js/art/palette.js';
import { hexPack } from '../../../public/js/engine/pixels.js';

// Native leg paint from the low-ready drawGrip in ylva-grips.px.js. Both legs
// are painted first. Keeping their hidden pixels lets a shifted thigh emerge
// cleanly from beneath the skirt or the tail of an axe handle.
const paint = Object.fromEntries(Object.entries({
  B: PAL.v, L: PAL.k, C: '#285657', d: PAL.M, c: '#397773',
  M: PAL.m, N: PAL.b, O: PAL.B, o: PAL.t, G: PAL.Z,
}).map(([mark, hex]) => [mark, hexPack(hex)]));

const legs = [
  { x: 17, y: 29, rows: [
    '....BBBLL', '....CddCCB', '....CdddCB',
    '....LcdddC', '....LBcdddC', '...LMcBcdNL',
    '.LLNOM..cOOMM', 'LMNNML...MoOOM', 'LOOM......NoOM',
    'LNNL.......MOOM', 'LLLLL......LLLLL',
  ] },
  { x: 18, y: 29, rows: [
    '...BBBLL', '...CddCCB', '...CdddCB',
    '....CddC', '...LBCddC', '...LMcCNNM',
    '.LLNNMCOOM', 'LNONML.MoOM', 'LNNL....MOM',
    'LLLLL....MOMM', '.........LLLLL',
  ] },
  { x: 20, y: 28, rows: [
    '.BBBLL', '.CddCCB', '.CddCcB',
    '..CddC', '..CddC', '..LCdL',
    '.LMCNOM', 'LMNOMOM', 'LOOMMoM',
    'LNNL.MON', 'LLLLLMOOM', '.....LLLLL',
  ] },
  { x: 21, y: 28, rows: [
    'BBBLL', 'CddCCB', 'CddCCB',
    'CddCCB', '.CdCcB', '.CddC',
    '.CNNM', '.LMON', '.LMoM',
    '.LMON', '.LMOOM', '..LLLLL',
  ] },
  { x: 21, y: 28, rows: [
    'BBBLL', 'CddcCL', 'CddcCL',
    'CddcCL', 'CddcCL', 'CddcMML',
    '.LNMLNL', '.MoNNOL', 'LOoMOM',
    'MONLNNL', 'MOOMLLLL', 'LLLLL',
  ] },
  { x: 19, y: 28, rows: [
    '..BBBLL', '..CddcCL', '..CdGcCL',
    '..CdcLCCL', '..CdcLCCL', '..Cdc.LMML',
    '..LOc..LNM', '.LOoN..LOL', '.LOoM..LNM',
    '.MoN...LNNL', 'MOOM...LLLLL', 'LLLLL',
  ] },
  { x: 18, y: 28, rows: [
    '...BBBLL', '...BddcCL', '...BdGcCCL',
    '..BdGcLCCL', '..BdGc.LCCL', '..Bdc..LCML',
    '.LNOc...LNNL', '.LON....LONL', 'LOoM.....LNL',
    'MoN......LNNL', 'MOOM.....LLLLL', 'LLLLL',
  ] },
  { x: 16, y: 29, rows: [
    '.....BBBLL', '.....BddcBL', '....BcdGcCBL',
    '....BdGcBCCBL', '...BdGc..BCCL', '...LOc....LMML',
    '..LOOc.....LONL', '.LOoM.......LNL', 'MOoN.........LM',
    'MOOM.........LNLL', 'LLLLL........LLLLL',
  ] },
  { x: 16, y: 29, rows: [
    '.....BBBLL', '.....BddcCL', '....BcdGcCBL',
    '....BdGcLCCL', '....Bdc..LCCL', '...LNGc...LMML',
    '..LNOM....LNNL', 'LLOONM.....LONL', 'MooN........MNNL',
    'MOOM.........LNNL', 'LLLLL........LLLLL',
  ] },
  { x: 17, y: 29, rows: [
    '....BBBLL', '....BddcCL', '....BdGcCL',
    '...BddcLCCL', '...BdGcLCCL', '...LNc..LMML',
    '.LLNOM...LNL', 'LOOONM...LONL', 'MOOM......LNL',
    'LLLLL.....LNNL', '..........LLLLL',
  ] },
  { x: 19, y: 28, rows: [
    '..BBBLL', '..CddcCL', '..CdGcCL',
    '..CdGcCL', '..CdcLCL', '..CdcLCCL',
    '..LOM.LML', 'LLOoN.LNL', 'MoOoM.LOL',
    'MOOM...LL', 'LLLLL.LNNL', '......LLLLL',
  ] },
  { x: 21, y: 28, rows: [
    'BBBLL', 'CddCCB', 'CddCCB',
    'CddCCB', '.CdCCB', '.CNCCB',
    '.LNMML', 'LOoMNM', 'MoNLOL',
    'MOOMOM', 'LLLLLNL', '...LLLLL',
  ] },
  { x: 21, y: 28, rows: [
    'BBBLL', 'CddCCB', 'CddCcB',
    '.CddCB', '.CddC', '..CNL',
    '..LOON', '..LOoM', '.LMoN',
    '.LMOOM', '.LLLLLL', '.LLLLL',
  ] },
  { x: 20, y: 28, rows: [
    '.BBBLL', '.CddCCB', '.CdddCB',
    '..CddC', '..LCddC', '..LBCNM',
    '..LNCOOM', '.LNOMMoM', '.LNMLMON',
    'LNM..MOOM', 'LNNL.LLLLL', 'LLLLL',
  ] },
  { x: 18, y: 28, rows: [
    '...BBBLL', '...CddCCB', '...CdddCB',
    '....CddC', '...LBCddC', '...LBcCNNM',
    '...LNB.MOM', '..LNOB.MoOM', '.LNOL...MOON',
    'LNOM.....MOOM', 'LNNL.....LLLLL', 'LLLLL',
  ] },
  { x: 17, y: 29, rows: [
    '....BBBLL', '....CddCCB', '....CdddCB',
    '....LcdddC', '...LBBcdddC', '...LMcBcdNOM',
    '..LNNB..MOOOM', 'LLNOL...MNMOOM', 'LOOM.......NoN',
    'LNNL.......MOOM', 'LLLLL......LLLLL',
  ] },
];

// The four lowest rows of SLIM_COAT in drawGrip, aligned with the first
// painted hip row in every stride. Some tunic marks match the leg beneath.
const hem = ['.#######.', '#########', '#########', '.###.###.'];
const strikeLean = [0, -1, 0, 1, 1, 1];

function shiftStride(source, target, step, dx, lean) {
  const { x, y, rows } = legs[step];
  for (const [rowIndex, row] of rows.entries()) {
    for (let column = -1; column <= row.length; column++) {
      const px = x + column;
      const pos = (y + rowIndex) * source.w + px;
      const current = paint[row[column]] || 0;
      const shifted = paint[row[column - dx]] || 0;
      if (current === shifted || hem[rowIndex]?.[px - (19 + lean)] === '#') continue;
      // Preserve every overlapping hand or axe mark exactly as the production
      // cel has it. Only exposed leg paint and transparent neighbours move.
      if (source.d[pos] === current) target.d[pos] = shifted;
    }
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  const out = frames.map(({ w, h, d }) => ({ w, h, d: d.slice() }));
  if (dx === 0) return out;
  if ((dx !== -1 && dx !== 1) || frames[0].w !== 48 || frames[0].h !== 48 ||
      sprite.walk.length !== legs.length || sprite.attackWalk.length !== strikeLean.length)
    throw new Error('Expected the 48×48 Low Ready Ylva with 16 strides and six strike poses.');
  for (const [step, id] of sprite.walk.entries())
    shiftStride(frames[id], out[id], step, dx, 1);
  for (const [cut, strides] of sprite.attackWalk.entries()) {
    for (const [step, id] of strides.entries())
      shiftStride(frames[id], out[id], step, dx, strikeLean[cut]);
  }
  return out;
}
