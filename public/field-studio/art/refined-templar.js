import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { place, radians, stamp } from './reforged/rig-pixels.js';
import { carryStride } from './refined-gait.js';

const inks = {
  k:'231b2c', d:'443644', s:'696475', m:'9c9cac', h:'d4d0d0', w:'f6f1df',
  g:'ac773c', G:'e6ae51', H:'ffe5a4', l:'c7aa7c', i:'efe1b7',
};
const palette = Object.fromEntries(Object.entries(inks).map(([key, hex]) => [key,hexPack('#'+hex)]));
const tile = rows => fromRows(rows,palette);
const upperArm = tile(['.GHG.', 'GhhGk', '.smGk', '.hmsk', '.msdk', '..sdk']);
const vambrace = tile(['.sdk', 'dhms', 'khmd', '.hmd', '.Ggk']);
const fist = tile(['.Gg.', 'hmsk', '.sdk']);
const blade = tile(['....Ggsssss.....', '....GHkhwwwwwhh.', 'ggdkGGmhhhhhmmhk',
  '.kdkgGssmmmmssk.', '....Ggkddddkk...', '....g...........']);

// The sword arm normally conceals part of the plackart and the upper linen.
// Restore their overlap before placing the swinging arm on the breastplate.
const ribs = tile(['...kdmsh', '..kdmhhG', '..dsmhHG', '..kdmmsG', '..kddmsg',
  '...kssgg', '...kdggG', '..kdggGl', '..kdlili', '.kdliiil', 'kdliiiil', 'kdlillll']);
const standingEdge = [38,38,38,37,36,36,36,35,34,35,34,33,33,31,30,29,29,27];
const walkingEdge  = [38,38,38,37,37,36,36,36,35,36,35,34,32,32,31,30,29,27];
// Shoulder turn, elbow, wrist and blade pitch from the first cutting pose
// to the low return. Each elbow folds back under the same shoulder socket.
const cut = [
  [1,[42,39],[48,35],-46], [2,[45,39],[51,37],-12], [2,[45,40],[50,39],25],
  [2,[42,40],[46,42],52], [1,[39,40],[41,40],83], [0,[36,40],[37,41],112],
  [0,[35,40],[34,43],133],
];

function sleeve(out, part, start, end) {
  const dx=end[0]-start[0], dy=end[1]-start[1];
  stamp(out,part,place(...start,[2,0],Math.atan2(dy,dx)-Math.PI/2,1,Math.hypot(dx,dy)/(part.h-1)));
}

export function templarSlash(source, track, paint) {
  const {step,phase} = track, standing = step == null;
  const raw = source.gen()[standing ? source.idle[0] : source.walk[step]];
  const carried = paint(raw,standing ? 'idle' : 'walk');
  const body = { ...carried, d:carried.d.slice() };
  const dip = !standing && (step%8 < 2 || step%8 === 7) ? 1 : 0;
  const edge = standing ? standingEdge : walkingEdge;
  for (const [i, right] of edge.entries()) {
    const row = (35+dip+i)*body.w;
    body.d.fill(0,row+24,row+right+1);
  }
  stamp(body,ribs,place(33,35+dip,[0,0]));
  const [turn,elbow,hand,pitch] = cut[phase-4];
  const out = makeBuf(body.w,body.h);
  for (let y=0;y<body.h;y++) {
    const shift = Math.round(turn*Math.max(0,Math.min(1,(49-y)/9)));
    const row = y*body.w;
    out.d.set(body.d.subarray(row,row+body.w-shift),row+shift);
  }
  const shoulder = [37+turn,36+dip], joint=[elbow[0],elbow[1]+dip], grip=[hand[0],hand[1]+dip];
  sleeve(out,upperArm,shoulder,joint);
  sleeve(out,vambrace,joint,grip);
  stamp(out,blade,place(...grip,[2,2],radians(pitch)));
  stamp(out,fist,place(...grip,[1,1]));
  return standing ? out : carryStride('templar',out,step,source.anchorY);
}
