import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { cut } from '../../js/art/hero-fall.js';
import { place, stamp } from './reforged/rig-pixels.js';

const steel = Object.fromEntries(Object.entries({
  k:'343744', s:'506171', m:'879ba7', M:'667887', H:'becccd', W:'e2e4d7',
  b:'5f433e', B:'95644a', g:'bb945a', G:'e7c780',
}).map(([ink,hex])=>[ink,hexPack('#'+hex)]));

// Each blade is painted along its projected diagonal. The near face of the
// fuller is darker than the cutting ridge, which tapers into a single point.
const knight = fromRows([
  'mm', 'WWmmmm', 'MMWWWHmmm', 'kkMMMMHHHsss', '..kkkkMMMHHHs',
  '......kkkMMMHHmm', '.........kkkMMkkms', '................k',
],steel);
const gladius = fromRows([
  'mm', 'WWmmmm', 'MMWWWHmmm', 'kkMMMMHHHmmss', '..kkkkMMMHHHHsss',
  '......kkkMMMMHHHs', '.........kkkkMMMHHmm', '.............kkkMMkkms',
  '....................k',
],steel);
const band = fromRows(['...G','..Gg','kBGg','BBbG','.bbg','.g'],steel);

// Keep the bronze hilt, shaded blade and point on one pivot in the hand.
const gladiusTile = makeBuf(4+gladius.w,2+gladius.h);
stamp(gladiusTile,band,place(0,0,[0,0]));
stamp(gladiusTile,gladius,place(4,2,[0,0]));
export const carriedGladius = {
  art:gladiusTile, grip:[1,3], tip:[24,10], restAngle:Math.atan2(7,23)*180/Math.PI,
};

export function pilgrimSword(standing) {
  const art = cut(standing,41,[[27,30],[27,30],[27,30],[27,29],[26,28],[25,27],
    [24,27],[23,26],[23,25],[22,24],[22,23]]);
  return { art, grip:[8,1], tip:[0,10], landedAngle:9, restAngle:Math.atan2(9,-8)*180/Math.PI };
}

export function carriedSword(id,guard) {
  const out = {...guard,d:guard.d.slice()};
  if (id === 'knight') {
    stamp(out,knight,place(37,36,[0,0]));
  } else {
    stamp(out,gladiusTile,place(31,43,[0,0]));
  }
  return out;
}
