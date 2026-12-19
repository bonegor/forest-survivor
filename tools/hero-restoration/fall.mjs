import { fromRows } from '../../public/js/engine/pixels.js';
import { plumedFallFrames } from '../../public/js/art/plumed-fall.js';
import { ink, paint, contours } from './inks.mjs';
import { face, dye } from './heads.mjs';
import { sword, scutum } from './gear.mjs';
import { register } from './register.mjs';

// The same roundel and inlaid star roll across the ground with the
// Plumed Knight's original shield pivot, bounce and contact sound.
function plumedFrames(standing) {
  const guard = fromRows(
    [
      '..#12#..',
      '.#34K2#.',
      '#3JTSH1#',
      '#2STSR1#',
      '#1SKSR1#',
      '#1LWLS1#',
      '#1SKSR1#',
      '.0SKSR1#',
      '.#HSRH0#',
      '..0RH1#.',
      '...01#..',
      '....#...',
    ],
    { ...dye, '#': ink }
  );
  return plumedFallFrames(standing, { guard });
}

// The classic rigs start with three swords trailing the rear foot.
// Let the new guard drop through a short arc to meet those blades at
// their old landing points. Each row is the quillons and the point.
const lowered = {
  sentinel: [
    [-3, -13, 10, -8],
    [-4, -12, 5, -3],
    [-6, -11, -3, -1],
    [-7, -11, -10, -1],
  ],
  paladin: [
    [-7, -12, 8, -14],
    [-8, -12, 6, -10],
    [-9, -12, 3, -6],
    [-10, -12, -2, -3],
    [-11, -12, -8, -2],
    [-12, -12, -13, -2],
  ],
  templar: [
    [-3, -12, 9, -6],
    [-4, -12, 6, -4],
    [-5, -12, 2, -2],
    [-6, -11, -3, -1],
    [-7, -11, -8, -1],
  ],
};
function loseGrip(a, i) {
  const { id, block, line } = a,
    blade = lowered[id]?.[i - 1];
  if (!blade) return;
  // Cut on the gap between the old blade and the greave.
  for (let y = -13; y < 0; y++) {
    let limit;
    if (id === 'sentinel') limit = y <= -11 ? -6 : -4;
    if (id === 'templar') limit = y < -9 ? -8 : y < -6 ? -7 : y < -4 ? -9 : -8;
    if (id === 'paladin') limit = y < -11 ? -11 : y < -5 ? -12 : y < -3 ? -14 : -15;
    block(-22, y, 23 + limit, 1, 0);
  }
  const [x, y, tx, ty] = blade,
    n = Math.hypot(tx - x, ty - y);
  const u = x - Math.round((2 * (tx - x)) / n),
    v = y - Math.round((2 * (ty - y)) / n);
  const elbow = id === 'sentinel' ? -5 : id === 'paladin' ? -10 : -7;
  line(elbow, -15, u, v, dye[1]);
  line(elbow - 1, -15, u - 1, v, dye[3]);
  sword(a, ...blade);
  // A tilted tip can throw a single highlight below ground.
  block(-23, 1, 45, 2, 0);
}

// Hand-off to the fully turned head as each figure begins to tip.
// Stop on a pose boundary so the face never flickers between treatments.
const bows = {
  knight: 0.6,
  archer: 0.45,
  mage: 0.7,
  rogue: 0.54,
  paladin: 0.72,
  necromancer: 0.55,
  berserker: 0.45,
  druid: 0.4,
  witchhunter: 0.7,
  templar: 0.54,
  footman: 0.6,
  thornkeeper: 0.45,
  gravebinder: 0.45,
  arcanist: 0.35,
  wraith: 0.68,
  sentinel: 0.62,
  swordbearer: 0.35,
  praetorian: 0.6,
  seraph: 0.65,
  boltguard: 0.55,
  marksman: 0.7,
};
function brace(a) {
  const { id, index, stamp } = a;
  if (id === 'knight') {
    const x = index < 4 ? 4 : index < 10 ? 5 : 6;
    const y = index < 4 ? -15 : index < 7 ? -14 : index < 10 ? -12 : -10;
    stamp(
      x,
      y,
      ['.#23#.', '#3JKJ1', '#2STS1', '#1SKR1', '#1LWL1', '#0SKR1', '.0SKR1', '.#HS1#', '..#GH.', '...#..'],
      dye
    );
  }
  if (id === 'praetorian') scutum(a, 5 + (index >= 8 ? 1 : 0), -18 + (index >= 10 ? 1 : 0));
  loseGrip(a, index);
  face(a);
}

export function falling(id, source, idle, plan) {
  const fall = source.fall;
  const frames = id === 'knight' ? plumedFrames(fall.gen()[0]) : fall.gen();
  const recognise = register(id, frames[0], fall.anchorY);
  const tipping = fall.frameAt(bows[id] ?? 0.58),
    landed = fall.frameAt(1.05);
  // The merchant and Ylva land on a wider canvas than their walking sheet.
  return frames.map((raw, i) => {
    const a = paint(raw, fall.anchorY, plan);
    if (raw === frames[0]) {
      a.buf.d.fill(0);
      const offset = (fall.anchorY - source.anchorY) * raw.w + (raw.w - idle.w) / 2;
      for (let row = 0; row < idle.h; row++) {
        const start = offset + row * raw.w;
        if (start >= 0 && start + idle.w <= a.buf.d.length)
          a.buf.d.set(idle.d.subarray(row * idle.w, (row + 1) * idle.w), start);
      }
      return a.buf;
    }
    if (i < tipping) brace({ ...a, id, index: i, ...recognise(raw), attack: -1, step: -1, idle: -1 });
    // Keep settled equipment identical through disintegration.
    if (i < landed) contours(a);
    return a.buf;
  });
}
