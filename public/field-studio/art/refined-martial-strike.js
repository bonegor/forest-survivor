import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { line, place, point, radians, stamp } from './reforged/rig-pixels.js';
import { plateStance, plateLoad } from './refined-armoured-gait.js';
import { carriedGladius, pilgrimSword } from './refined-carried-swords.js';

function inks(entries) {
  return Object.fromEntries(Object.entries(entries).map(([key, hex]) => [key, hexPack('#' + hex)]));
}

const pilgrim = inks({
  k:'352735', d:'694b43', m:'997858', h:'d4b083', g:'bd8d4c', G:'eed191',
  s:'837d87', v:'a7a4a8', l:'d8d2c6', w:'f9efe0', t:'f5bd59',
  f:'594851', n:'60413f', c:'94504a', r:'b76351', u:'8e6a4a',
});
const legion = inks({
  k:'272738', d:'4b465a', m:'807c8d', h:'b6b3c2', g:'a37547', G:'e4c181',
  s:'55596b', v:'999eac', l:'ced0d1', w:'edf0e6', t:'d8e0dc',
  r:'693f45', a:'995545', b:'392f3a',
});

// With the rear arm raised, the silver cuirass and red sash become a
// continuous plane from the shoulder down to the overlapping brass tasset.
const pilgrimCoat = fromRows([
  '...dmm......', '..dmhhsvvl..', '.dmhsvvllvs.', '.kmmfvvllvs.',
  '.kdffsvvvss.', '..kdffssvss.', '..kffmnnsnf.', '..kngGGGgnn.',
  '..knnugccrnd', '.kdsguuncrnd', '.kshgunncrnd', '.ksgdun.crn.',
  '.kmgdn..crn.', '.kddn...ncn.', '........ncn.', '.........n..',
], pilgrim);
const marshal = {
  point: pilgrim.t,
  arm: fromRows(['.ggg.','ghGmd','hmmkd','.mdk.','.ddk.'], pilgrim),
  bracer: fromRows(['.Gg.','hhmd','mvmd','mgdk','.dk.'], pilgrim),
  hand: fromRows(['.GGd','hmmd','.mdk'], pilgrim),
  shoulder: [33,36], shieldPin: [45,40],
  // Per-row ownership of the resting sword arm, blade and its shadow.
  armTop: 37, armMask: [[29,34],[29,34],[29,34],[27,34],[26,34],[26,33],[26,32],
    [26,32],[24,30],[23,29],[22,28],[22,27],[21,26],[21,25],[21,24],[20,25]],
  shieldTop: 34, shieldMask: [[43,46],[42,47],[42,48],[42,48],[42,48],[41,48],[42,48],
    [42,48],[42,48],[42,48],[42,48],[42,47],[43,48],[43,47],[44,47],[44,47]],
  // Torso travel (x,y), shield travel (x,y,roll), elbow, wrist, blade pitch.
  // The hand goes over the shield and follows the cut all the way past the
  // leading knee. The point continues down and back into her low guard.
  poses: [
    [[0,-1],[0,0,-5],[38,34],[45,30],-74],
    [[2,-1],[0,0,-6],[41,33],[48,32],-44],
    [[3,0],[1,0,-8],[44,34],[51,33],-12],
    [[4,1],[1,1,-9],[44,37],[49,40],27],
    [[4,2],[1,1,-8],[43,40],[46,43],51],
    [[3,2],[1,1,-6],[41,41],[46,42],73],
    [[2,1],[1,1,-3],[38,41],[43,42],92],
    [[1,1],[0,0,-2],[35,41],[38,42],108],
    [[1,0],[0,0,0],[32,40],[33,42],122],
    [[0,0],[0,0,0],[30,39],[30,42],131],
  ],
};

const praetor = {
  point: legion.t,
  arm: fromRows(['.hhs.','hwhmk','hvmsk','.amrk','.rdb.'], legion),
  bracer: fromRows(['.gdk','hmss','mvsk','mssk','.dgk'], legion),
  hand: fromRows(['.hg.', 'garb', '.ark', '..bk'], legion),
  shoulder: [33,38],
  armTop: 38, armMask: [[28,34],[28,34],[28,34],[28,34],[28,34],[28,35],
    [28,36],[28,37],[28,39],[29,41],[30,43],[34,45],[37,47],[39,49],[43,49]],
  // The edge is already clearing the upper scutum on the first playable
  // beat. The forward shoulder drives it down past the boss. After the
  // follow-through the elbow folds inward with the point held low.
  poses: [
    [[0,-1],[0],[38,37],[46,33],-64],
    [[1,-1],[1],[40,38],[48,35],-42],
    [[3,0],[2],[42,38],[51,37],-12],
    [[4,1],[2],[45,39],[51,39],18],
    [[4,1],[2],[43,40],[48,40],33],
    [[3,1],[2],[39,41],[44,41],35],
    [[2,1],[1],[36,42],[40,42],32],
    [[1,0],[1],[33,42],[37,44],26],
    [[0,0],[0],[31,42],[35,45],22],
    [[0,0],[0],[30,42],[33,46],18],
  ],
};

// The resting gladius crosses the lower bronze rim. The underlying boot
// and that rim belong to the current gait, while the original attack donor
// holds a raised scutum. Rebuild only the narrow band covered by the blade.
const scutumHem = fromRows(['kG......','kGGg....','.kGgnd..','.kGmnd..'],
  inks({ k:'0e0c14', G:'bb9453', g:'876641', m:'8c743f', n:'353f47', d:'292f3c' }));
function recoverScutum(body, carried) {

  for (let y=45; y<=52; y++) {
    const i=y*body.w+42;
    body.d.set(carried.d.subarray(i,i+7), i);
  }
  stamp(body,scutumHem,place(41,48,[0,0]));
}

const caches = new WeakMap();
const pilgrimShields = new WeakMap();
function shieldFromGuard(idle,paint) {
  if (pilgrimShields.has(idle)) return pilgrimShields.get(idle);
  const guard = paint(idle,'idle'), shield = makeBuf(8,16);
  for (const [row,[left,right]] of marshal.shieldMask.entries()) {
    const start = (marshal.shieldTop+row)*guard.w;
    for (let x=left; x<=right; x++) shield.d[8*row+x-41] = guard.d[start+x];
  }
  pilgrimShields.set(idle,shield);
  return shield;
}
function pieces(model, idle, paint, bare) {
  if (caches.has(idle)) return caches.get(idle);
  const carried = paint(idle,'idle'), body = { ...carried,d:carried.d.slice() };

  model.armMask.forEach(([left,right], row) => {
    const start = (model.armTop + row) * body.w;
    body.d.set(bare.d.subarray(start + left, start + right + 1), start + left);
  });
  if (model === praetor) recoverScutum(body,carried);
  model.shieldMask?.forEach(([left,right], row) => {
    const start = (model.shieldTop + row) * body.w;
    body.d.fill(0,start+left,start+right+1);
  });
  if (model === marshal) {
    // Preserve the polished central rib and the red front of the coat.
    // The near arm has uncovered the plate to their left.
    for (let y=0; y<pilgrimCoat.h; y++) for (let x=0; x<pilgrimCoat.w; x++) {
      const ink=pilgrimCoat.d[y*pilgrimCoat.w+x], at=(34+y)*body.w+29+x;
      if (ink && (x<(y<7?8:6) || body.d[at]>>>24<128)) body.d[at]=ink;
    }
  }
  const result = { body, sword: model === marshal ? pilgrimSword(carried) : carriedGladius };
  caches.set(idle,result);
  return result;
}
function sleeve(out, tile, a, b) {
  const dx=b[0]-a[0], dy=b[1]-a[1];
  stamp(out,tile,place(...a,[2,0],Math.atan2(dy,dx)-Math.PI/2,1,Math.hypot(dx,dy)/(tile.h-1)));
}

export function martialSwordStrike(id, source, track, idle, paint, bare) {
  const model = id === 'paladin' ? marshal : praetor;
  const step = track.step, { body, sword } = pieces(model,idle,paint,bare);
  const [travel,brace,elbow,wrist,pitch] = model.poses[track.phase-7];
  const advance=Math.round(travel[0]*.5), settle=Number(travel[1]>1);
  const base=plateStance(id,body,step,{advance,settle,bared:true});
  const out={...base,d:base.d.slice()};
  const { turn:gaitX, dip } = plateLoad(step);
  if (model === marshal) {
    const [sx,sy] = model.shieldPin;
    stamp(out,shieldFromGuard(idle,paint),place(sx+brace[0]+gaitX,sy+brace[1]+dip,[4,6],radians(brace[2])));
  }
  const shoulder = [model.shoulder[0]+advance+gaitX,model.shoulder[1]+settle+dip];
  const joint = [elbow[0]+gaitX,elbow[1]+dip], grip = [wrist[0]+gaitX,wrist[1]+dip];
  sleeve(out,model.arm,shoulder,joint);
  sleeve(out,model.bracer,joint,grip);
  const blade = place(...grip,sword.grip,radians(pitch-sword.restAngle));
  stamp(out,sword.art,blade);
  if (model === marshal && track.phase <= 12) {
    // At full extension the broadside shows a narrow shadow under the
    // cutting ridge. Keep it continuous where the polished steel meets snow.
    const a = radians(pitch), co = Math.cos(a), si = Math.sin(a);
    const bevel = (distance,side) => [grip[0]+distance*co-side*si,grip[1]+distance*si+side*co];
    line(out,bevel(3.5,1.3),bevel(10.5,1.3),pilgrim.f);
    line(out,bevel(3.5,0),bevel(9,0),pilgrim.l);
  }
  // The single sharpened tip can fall between inverse samples on a diagonal.
  const [tx,ty] = point(blade,sword.tip).map(Math.round);
  out.d[ty*out.w+tx] = model.point;
  stamp(out,model.hand,place(...grip,[1,1]));
  return out;
}
