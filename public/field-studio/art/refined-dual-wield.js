// The spectral heroes carry their second knife through an independent wrist path.
import { fromRows, hexPack } from '../../js/engine/pixels.js';
import { place, stamp, radians } from './reforged/rig-pixels.js';

function tile(rows, colours) {
  const palette = Object.fromEntries(Object.entries(colours).map(([key, rgb]) => [key, hexPack('#' + rgb)]));
  return fromRows(rows, palette);
}

const shadowSleeve = tile(['.iss', 'imms', '.mms', '.sss', '.ss.'],
  { s:'221e30', i:'757286', m:'524b61' });
const wraithSleeve = tile(['.iss', 'imms', '.mms', '.sss', '.ss.'],
  { s:'201d34', i:'787e94', m:'4e536d' });
const shadeHand = tile(['.ii', 'ihs', '.ss'], { i:'a69da9', h:'7b7181', s:'302a3c' });
const wraithHand = tile(['.ii', 'ihs', '.ss'], { i:'a1a5b7', h:'777e93', s:'302e43' });

// The glint follows one side of a hooked knife, leaving an unbroken dark spine.
// Two staggered rows of spine keep the bottom contour when the hooked edge
// turns through a shallow diagonal against the snow.
const shadeKnife = tile(['.......kww', '...khhhlwk', '.bkmhhllmk', 'brrkddkkk.', '...kkkk...'],
  { k:'272439', d:'484a60', r:'69606d', b:'443e53', m:'687582', h:'a7bbc3', l:'c8d5d3', w:'dddeda' });
const shadeGuard = tile(['.....h.', '...mhlk', '.bmhhl.', 'brrkk..'], { k:'302c43', r:'5b5367', b:'443e53', m:'697181', h:'939ca9', l:'b2bac0' });
const wraithKnife = tile(['.........h', '.......hwk', '..mhhllwk.', 'brrmhhkk..', '.k.kkk....'],
  { k:'303048', r:'69647b', b:'454054', m:'667182', h:'a6aec3', l:'d6d7de', w:'ede7df' });

// In the low guard the reverse grip is silhouetted against the mantle. The
// knife needs its own hooked point, shaded spine and brass quillon there.
// The hood seam tracks the slight changes of height in the native glide.
const restKnife = tile(['......kmk','......bgk','....mkGGk','.....nngk',
  '....hhnk.','...hhsk..','..hhsk...','.hnsk....','nsk......'],
  {k:'292b40',m:'636675',b:'7c6250',g:'aa7e52',G:'e6c286',n:'dddeda',h:'a7bbc3',s:'667389'});
const glint = hexPack('#a9e3ce') & 0xffffff;
export function shadeCarry(frame) {
  const eye = frame.d.findIndex(ink => (ink & 0xffffff) === glint);
  if (eye < 0) return frame;
  const x = eye % frame.w - 14, y = Math.floor(eye / frame.w) + 4;
  const out = {...frame, d:frame.d.slice()};
  for (let dy=0; dy<restKnife.h; dy++) for (let dx=0; dx<restKnife.w; dx++) {
    const at = (y+dy)*frame.w+x+dx, ink = restKnife.d[dy*restKnife.w+dx], alpha = frame.d[at] >>> 24;
    if (ink && alpha) out.d[at] = (alpha<<24) | (ink&0xffffff);
  }
  return out;
}

function limb(out, skin, from, to) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const angle = Math.atan2(dy, dx) - Math.PI / 2;
  stamp(out, skin, place(...from, [1, 0], angle, 1, Math.hypot(dx, dy) / (skin.h - 1)));
}

function rearArm(out, skin, hand, weapon, pivot, shoulder, elbow, grip, angle) {
  limb(out, skin, shoulder, elbow);
  limb(out, skin, elbow, grip);
  stamp(out, weapon, place(...grip, pivot, radians(angle)));
  stamp(out, hand, place(...grip, [1, 1]));
}

// Coordinates are on the source sheet, before the registered hover lift.
// Shoulder, elbow, wrist, and blade rotation follow separate lead/return arcs.
// The lead hand strikes first. The second knife crosses below it, then
// turns beside the hip as the elbow draws back into the floating guard.
const shadePoses = [
  [[45,36],[42,38],[42,40],132], [[45,36],[41,38],[40,41],157],
  [[45,36],[41,37],[39,40],172], [[47,36],[42,39],[40,42],2],
  [[47,36],[43,41],[45,46],41],  [[46,36],[48,42],[53,46],58],
  [[46,36],[45,42],[48,45],80],  [[45,36],[43,40],[43,43],103],
  [[45,36],[42,38],[42,40],132],
];
const wraithPoses = [
  [[41,39],[38,41],[36,44],120], [[42,39],[38,40],[35,43],147],
  [[42,39],[38,40],[34,42],165], [[43,39],[39,42],[36,44],143],
  [[44,38],[39,41],[39,42],-4],  [[44,38],[41,42],[44,46],43],
  [[43,39],[45,43],[49,47],54],  [[42,39],[43,43],[46,46],70],
  [[43,39],[40,42],[39,44],96],  [[41,39],[38,41],[36,44],120],
];

// The former wrist sat over a shaded fold inside each body's silhouette.
// Restore its cloth plane as the blade leaves it, keeping the original alpha.
const shadeFold = ['...mm.', '..mms.', '.mmss.', '.msss.', '.msss.', '.mssd.', '.ssdd.', '.sdd..', '.ddd..'];
const wraithFold = ['......ssm', '.....ssmm', '....ssmm.', '...ssmm..', '..ssmm...', '.ssmm....',
  '.ssmm....', '.ssmm....', 'dssmm....', 'dssm.....', 'dssm.....'];
const shadeFoldX = [40,39,39,41,41,40,40,40,40];
const wraithFoldX = [32,34,34,34,34,34,34,34,34,32];
const shadeCloth = { d:hexPack('#272237'), s:hexPack('#343045'), m:hexPack('#494257') };
const wraithCloth = { d:hexPack('#252337'), s:hexPack('#322e47'), m:hexPack('#433c55') };
function restoreFold(out, x, y, rows, ink) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const colour = ink[row[dx]];
      if (colour === undefined) continue;
      const offset = (y + dy) * out.w + x + dx, alpha = out.d[offset] & 0xff000000;
      if (alpha) out.d[offset] = alpha | (colour & 0xffffff);
    }
  });
}

export function refinedPairedStrike(id, frame, track, paint) {
  const out = paint(frame);
  const phase = track.phase, shade = id === 'rogue';
  // The opening and closing attack slots share the actual edge-on guard drawing.
  if (shade && (phase === 0 || phase === shadePoses.length - 1)) return shadeCarry(out);
  if (shade) restoreFold(out, shadeFoldX[phase], 36, shadeFold, shadeCloth);
  else restoreFold(out, wraithFoldX[phase], 39, wraithFold, wraithCloth);
  const [shoulder, elbow, grip, angle] = (shade ? shadePoses : wraithPoses)[phase];
  const knife = shade ? (phase === 7 ? shadeGuard : shadeKnife) : wraithKnife;
  rearArm(out, shade ? shadowSleeve : wraithSleeve, shade ? shadeHand : wraithHand,
    knife, [1,3], shoulder, elbow, grip, angle);
  return out;
}
