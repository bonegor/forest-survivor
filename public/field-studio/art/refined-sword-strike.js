import { hexPack, fromRows } from '../../js/engine/pixels.js';
import { place, stamp, radians } from './reforged/rig-pixels.js';
import { underArm } from './refined-sword-plates.js';
import { martialSwordStrike } from './refined-martial-strike.js';
import { plateLoad, plateStance } from './refined-armoured-gait.js';

const swordStyles = {
  seraph:      { shoulder:[35,38], guard:[39,42,-39], colours:'332937 6b5344 998663 d2bc88 e7dfbb fff2c5 b98d43', length:17, wide:true },
  swordbearer: { shoulder:[34,38], guard:[32,43,20], colours:'282736 4a4558 757488 a9adb7 cbd0ce f1efe0 c79860', length:18, wide:true },
};
const rgb = x => hexPack('#' + x);
const longswords = new Map();
function equipment(id) {
  if (longswords.has(id)) return longswords.get(id);
  const style = swordStyles[id], [k,s,m,h,H,w,g] = style.colours.split(' ').map(rgb);
  const palette = { k,s,m,h,H,w,g }, n=style.length - 7;
  const steel = [
    '....g' , '....gk'+'s'.repeat(n-3), '.skkgk' + 'H'.repeat(n - 2) + 'wwhhh',
    'gsssgg' + 'h'.repeat(n) + 'mmk', '....gk'+(style.wide ? 'm'.repeat(n-2)+'kk' : 'k'.repeat(n-2)), '....g',
  ];
  const result = {
    sleeve: fromRows(['.mms','mhms','hmms','.msk','.ssk'],palette),
    bracer: fromRows(['.hh.','hHms','mhhk','smms','.ss.'],palette),
    glove: fromRows(['.mh.','mhhs','.msk'],palette),
    blade: fromRows(steel,palette),
  };
  longswords.set(id,result);
  return result;
}
const fillColours = Object.fromEntries(Object.entries(underArm).map(([id, part]) =>
  [id, part.colours.split(' ').map(rgb)]));

// The walking donor cuts the shield and hip at row 48 to uncover the
// advancing thigh. The shield always passes in front of that thigh. Complete
// its turned lower lip, including the little reflection on the outer bevel.
const swordbearerRim = fromRows([
  'KSHMMsK', 'KSMmsK', '.KsMhK', 'KKsSK', '.KsK',
], Object.fromEntries(Object.entries({
  K:'201a2b', s:'454457', S:'75798c', M:'8a929f', m:'667183', H:'adb4bc', h:'a3a7ae',
}).map(([key,hex]) => [key,rgb(hex)])));
// The crossguard passes clear of the visor on the high cut. The closing
// gauntlet comes back under its pauldron, with the blade across the thighs.
const swordbearerCut = [
  [[38,36],[46,32],-55], [[40,36],[48,34],-35], [[42,38],[50,37],-12],
  [[42,39],[48,39],12], [[40,41],[45,42],35], [[37,42],[41,44],49],
  [[35,42],[38,44],43], [[33,42],[35,43],36], [[31,42],[33,43],28],
  [[30,41],[32,43],20],
];

function swordbearerBody(body, guard, phase, step) {
  const plated = { ...guard, d:guard.d.slice() };
  // Uncover only the hand and low resting blade. Keep the standing helmet,
  // shoulder, shield and legs through the strike and back into guard.
  const armAndBlade=[[27,34],[26,34],[26,34],[25,35],[25,36],[25,39],[25,42],[26,45],[26,47],
    [27,49],[29,50],[34,51],[39,52],[43,54],[47,56]];
  for(const [row,[left,right]] of armAndBlade.entries()) {
    const at=(38+row)*body.w;
    plated.d.set(body.d.subarray(at+left,at+right+1),at+left);
  }
  stamp(plated,swordbearerRim,place(44,45,[0,0]));
  const advance = [0,1,1,2,2,1,1,0,0,0][phase-7];
  const { turn, dip } = plateLoad(step);
  return { out:plateStance('swordbearer',plated,step,{advance,bared:true}), dx:advance+turn, dy:dip };
}
const paintedBodies = new WeakMap();
function exposedBody(frame, id, idle, paint) {
  let bodies = paintedBodies.get(idle);
  if (!bodies) {
    bodies = new WeakMap();
    paintedBodies.set(idle, bodies);
  }
  if (bodies.has(frame)) return bodies.get(frame);
  const { x, y, rows } = underArm[id], fill = fillColours[id];
  const raw = { ...frame, d:frame.d.slice() };
  for (const [row, pixels] of rows.entries()) {
    for (let i = 0; i < pixels.length; i++) {
      const key = pixels[i];
      if (key === '.') continue;
      raw.d[(y+row)*frame.w+x+i] = key === '-' ? 0 : fill[key.charCodeAt(0)-97];
    }
  }
  const body = paint(raw);
  bodies.set(frame, body);
  return body;
}

function link(out,tile,from,to) {
  const dx=to[0]-from[0], dy=to[1]-from[1];
  stamp(out,tile,place(...from,[1,0],Math.atan2(dy,dx)-Math.PI/2,1,Math.hypot(dx,dy)/(tile.h-1)));
}
// During contact the gauntlet crosses the shield. The shield remains in the
// far hand: it only travels independently on the Sentinel's bash.
function swordPose(id,k) {
  if (id === 'swordbearer') return swordbearerCut[k-7];
  const {shoulder:[x,y],guard:[gx,gy,rest]}=swordStyles[id];
  const keys=[
    [[x+2,y-3],[x+7,y-6],-53], [[x+4,y-2],[x+10,y-3],-18],
    [[x+5,y],[x+11,y+1],2], [[x+5,y+2],[x+10,y+4],19],
    [[x+4,y+3],[x+8,y+6],34], [[x+3,y+4],[x+6,y+7],49],
  ];
  if(k<=12)return keys[k-7];
  const t=(k-12)/5,e=keys[5][0],w=keys[5][1];
  const mix=(a,b)=>Math.round(a+(b-a)*t);
  return [[mix(e[0],gx-2),mix(e[1],gy-1)],[mix(w[0],gx),mix(w[1],gy)],mix(49,rest)];
}
export function armouredSwordStrike(id,source,track,idle,paint) {
  const martial = id === 'paladin' || id === 'praetorian';
  if ((!martial && !swordStyles[id]) || track.phase < 7 || track.phase > 16) return;
  const k=track.phase,frames=source.gen();
  const key=id==='sentinel' && track.step!=null ? source.attackWalk[8][track.step] : source.attack[8];
  const body = exposedBody(frames[key], id, idle, paint);
  if (martial) return martialSwordStrike(id, source, track, idle, paint, body);
  const posed = id === 'swordbearer' ? swordbearerBody(body,paint(idle,'idle'),k,track.step) : null;
  let out = posed?.out ?? { ...body, d:body.d.slice() };
  const {sleeve,bracer,glove,blade}=equipment(id), [e,g,angle]=swordPose(id,k);
  const shift = xy => posed ? [xy[0]+posed.dx,xy[1]+posed.dy] : xy;
  const elbow=shift(e),grip=shift(g);
  link(out,sleeve,shift(swordStyles[id].shoulder),elbow);
  link(out,bracer,elbow,grip);
  stamp(out,blade,place(...grip,[2,3],radians(angle)));
  stamp(out,glove,place(...grip,[1,1]));
  return out;
}
