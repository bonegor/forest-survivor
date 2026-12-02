import { HERO_ART } from '../../js/art/heroes.js';
import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { plumedFallFrames } from '../../js/art/plumed-fall.js';
import { cut } from '../../js/art/hero-fall.js';
import { casterFall } from '../../js/art/caster-falls.js';
import { rangerFall } from '../../js/art/ranger-fall.js';
import { shadowFall } from '../../js/art/shadow-fall.js';
import { paladinFall, witchHunterFall } from '../../js/art/martial-falls.js';
import { recruitFall } from '../../js/art/recruit-falls.js';
import { recruitPoses } from '../../js/art/recruit-fall-poses.js';
import { merchantFall } from '../../js/art/eanasir-fall.js';
import { merchantFallParts } from '../../js/art/eanasir-source.js';
import { merchantFallSurfaces, merchantSurfaces } from './refined-merchant.js';
import { refineFrame } from './refinement.js';
import { settleRefinedHover } from './refined-motion.js';
import { wraithCowl } from './refined-wraith.js';
import { shadeCarry } from './refined-dual-wield.js';
import { berserkerCollar } from './refined-axes.js';
import { refineHead } from './refined-faces.js';
import { carriedSword, pilgrimSword } from './refined-carried-swords.js';
import { druidMantle } from './refined-druid.js';

const caches = new Map();
const knightPalette = Object.fromEntries(Object.entries({
  K:'282433',B:'303440',S:'515466',m:'8596a5',M:'b9c9c8',W:'e7e8db',
  E:'242632',I:'718a99',s:'b9896a',f:'ecc09a',R:'bd4741',p:'943740',
  r:'65333b',b:'46303a',g:'987848',G:'cfac70',i:'ece0bf',
}).map(([key,hex])=>[key,hexPack('#'+hex)]));
const knightGear = {
  palette:knightPalette,
  blade:fromRows(['..Gg','..rb','..rb','..gb','.gGGg','..MWm','..MWm',
    '..MWm','..MWm','..mMM','..mMM','..mMM','..mMS','...M'],knightPalette),
  guard:fromRows(['..Bmm','.SMMMm','SMRRRmB','mRRpRRmB','SRRiprmB','SRiiirmB',
    'BRiRiRmB','.SRRpRmB','.SRRpRmB','..SRpmB','...SmB','....B'],knightPalette),
};
const rigs = {
  knight: source => ({gen:()=>plumedFallFrames(source.gen()[source.idle[0]],knightGear)}),
  archer: rangerFall, rogue: shadowFall, paladin: source => paladinFall(source, pilgrimSword), witchhunter: witchHunterFall,
  mage: source => casterFall('mage', source, undefined, { x: 38, angle: -82, end: 1.36 }),
  druid: source => casterFall('druid', source, undefined, { x: 40, angle: 79, end: 1.48 }),
  necromancer: source => casterFall('necromancer', source, boundBook),
};
for (const id of ['marksman', 'templar', 'trailblazer', 'thornkeeper', 'wraith',
  'gravebinder', 'arcanist', 'praetorian', 'boltguard', 'swordbearer']) {
  rigs[id] = source => recruitFall(id, source);
}

// Keep the full hooked point on the released knife. The shallow cuff below
// the hilt stays with the forearm as the open hand turns back to the shoulder.
const wraithFall = recruitPoses.wraith;
rigs.wraith = source => recruitFall('wraith',source,{
  ...wraithFall,
  headSpan:[35,54],
  shoulder:[45,38],
  arm:[[36,45,50],[39,46,52],[41,48,57],[43,49,55],[45,51,52]],
  gear:[{...wraithFall.gear[0],settle:{end:.99,angle:-133,pivot:[31,48]}},
    {...wraithFall.gear[1],settle:{end:1.16,angle:43,pivot:[58,38]},rows:[
    [38,57,58],[39,56,58],[40,54,57],[41,53,57],[42,53,56],[43,53,55],[44,54,54],
  ]}],
});

// Cassian's gladius and scutum land on their broad faces.
const praetorianFall = recruitPoses.praetorian;
rigs.praetorian = source => recruitFall('praetorian',source,{
  ...praetorianFall, gear:[
    {...praetorianFall.gear[0],angle:-22,rows:[
      [42,32,33],[45,30,36],[46,29,40],[47,29,43],[48,29,47],[49,37,50],
      [50,41,51],[51,44,54],[52,48,56],[53,55,55],
    ]},
    {...praetorianFall.gear[1],angle:77},
  ],
});
// The blade catches on its point first. The pommel then rolls down until
// the longsword lies on its side alongside the grounded heater.
const templarFall = recruitPoses.templar;
rigs.templar = source => recruitFall('templar',source,{
  ...templarFall, gear:[
    {...templarFall.gear[0], settle:{end:1.13,angle:58,pivot:[26,52]}}, templarFall.gear[1],
  ],
});
// Sylva's lower bow limb and Rowan's staff butt touch before the rest of
// the wood rolls down. Rowan's long crown needs room to land past his hand.
for (const [id, landing] of [
  ['trailblazer', { settle: { end: 1.38, angle: 91, pivot: [45,52] } }],
  ['thornkeeper', { x: 48, angle: 27, settle: { end: 1.62, angle: 85, pivot: [47,55] } }],
  ['arcanist', { x: 31, angle: -26, settle: { end: 1.41, angle: -83, pivot: [32,55] } }],
  ['gravebinder', { x: 48, angle: 34, settle: { end: 1.51, angle: 82, pivot: [47,55] } }],
  ['boltguard', { settle: { end: 1.29, angle: 2, pivot: [52,44] } }],
]) {
  const fall = recruitPoses[id];
  rigs[id] = source => recruitFall(id, source, { ...fall, gear: fall.gear.map(item => ({ ...item, ...landing })) });
}
// The outside bevel follows the shield when it leaves Leopold's arm. Include
// its dark right edge between the crown and toe as well as the bright face.
const swordbearerFall = recruitPoses.swordbearer;
rigs.swordbearer = source => recruitFall('swordbearer',source,{
  ...swordbearerFall,
  gear:[swordbearerFall.gear[0],{...swordbearerFall.gear[1],rows:[
    [35,44,50],[36,43,51],[37,43,52],[38,42,52],[44,42,52],[45,43,52],
    [46,44,51],[47,44,50],[48,45,50],[49,45,49],[50,45,49],
  ]}],
});
function boundBook(standing) {
  const x = 43, y = 35;
  const buf = cut(standing, y, [[44,49],[43,50],[43,50],[43,50],[43,49],
    [43,49],[43,49],[43,49],[44,48],[44,48]]);
  // Continue the cover behind the fingers so the dropped book has no hand
  // painted on it. The actual hand is drawn by the rig.
  for (let row = 4; row <= 7; row++) {
    for (let col = 0; col <= 2; col++) buf.d[row * buf.w + col] = buf.d[3 * buf.w + col];
  }
  return { x, y, buf };
}

function merchantPieces(idle, standing, materials) {
  const pieces = merchantFallParts();
  for (const part of Object.values(pieces)) {
    const { x, y, buf } = part;
    const dyed = refineFrame(materials, buf, buf);
    // Behind the belt and beard, overlapping layers carry their own shadows.
    // Only bring across a stitch if it belonged to this visible surface.
    for (let i = 0; i < buf.d.length; i++) {
      const p = (y + Math.floor(i / buf.w)) * idle.w + x + i % buf.w;
      if (buf.d[i] && buf.d[i] === idle.d[p]) dyed.d[i] = standing.d[p];
    }
    part.buf = dyed;
  }
  return merchantFallSurfaces(pieces);
}

function prepare(id, spec, idle, frame) {
  const hero = HERO_ART[id], rig = rigs[id];
  if (rig || id === 'eanasir') {
    // Pose the painted fabric, face and equipment together. Rivets rotate with
    // the shield and hems can fold beneath the torso during the collapse.
    const painted = refineFrame(spec, idle, idle), materials = { ...spec, patches: [] };
    const standing = id === 'eanasir' ? merchantSurfaces(painted) : refineHead(id, painted, idle);
    const atRest = id === 'knight' || id === 'praetorian' ? carriedSword(id,standing) :
      id === 'druid' ? druidMantle(standing) : id === 'wraith' ? wraithCowl(standing) : standing;
    const source = { anchorY: hero.anchorY, idle: [0], gen: () => [atRest] };
    const fall = id === 'eanasir' ? merchantFall(source, () => merchantPieces(idle, standing, materials)) : rig(source);
    return { sequence: fall.gen(), materials };
  }

  // Hand-authored death sheets sometimes have more room for dropped weapons.
  // Translate the standing reference onto that canvas, including its panel
  // coordinates. The palette now also covers both outer strips of the atlas.
  const dx = (frame.w - idle.w) / 2, dy = hero.fall.anchorY - hero.anchorY;
  if (dx === 0 && dy === 0) return { spec, idle };
  const rest = makeBuf(frame.w, frame.h);
  for (let y = 0; y < idle.h; y++) {
    const yy = y + dy;
    if (yy >= 0 && yy < rest.h) rest.d.set(idle.d.subarray(y * idle.w, (y + 1) * idle.w), yy * rest.w + dx);
  }
  return { spec: { ...spec, patches: spec.patches.map(p => ({ ...p, x: p.x + dx, y: p.y + dy })) }, idle: rest };
}

export function refinedFallFrame(id, spec, frame, index, idle) {
  let byIdle = caches.get(id);
  if (!byIdle) caches.set(id, byIdle = new WeakMap());
  let prepared = byIdle.get(idle.d);
  if (!prepared) {
    prepared = prepare(id, spec, idle, frame);
    byIdle.set(idle.d, prepared);
  }
  if (!prepared.sequence) {
    const painted = refineFrame(prepared.spec, frame, prepared.idle, { pose: 'fall' });
    return id === 'berserker' ? berserkerCollar(painted,frame) : painted;
  }
  let posed = prepared.sequence[index];
  if (id === 'rogue' && index === 0) posed = shadeCarry(posed);
  if (id === 'archer' || id === 'rogue') {
    // These two rigs draw the discarded bow or daggers from separate authored
    // pieces. Dye their original pixels without applying the cloth finish twice.
    const material = refineFrame(prepared.materials, frame, idle);
    posed = { ...posed, d: posed.d.map((colour, i) => colour === frame.d[i] ? material.d[i] : colour) };
  }
  return settleRefinedHover(id, posed, index);
}
