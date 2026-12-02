import { fromRows, hexPack } from '../../js/engine/pixels.js';
import { place, stamp } from './reforged/rig-pixels.js';

const ink = Object.fromEntries(Object.entries({
  d:'172c25', s:'365138', m:'607449', l:'849364', f:'a3aa76',
  o:'271e23', t:'764936', p:'bb805b', h:'dfb38a',
  k:'234131', v:'407043', g:'72a859', b:'b8d783',
}).map(([key, value]) => [key, hexPack('#' + value)]));

function cloakEdge(frame, y) {
  for (let x=24; x<39; x++) if (frame.d[y*frame.w+x] >>> 24) return x;
  return 39;
}

export function druidMantle(frame) {
  const out = { ...frame, d:frame.d.slice() };
  // The cowl overlaps the mantle. Carry one long fold from under its lip
  // into the hanging panel, preserving the existing scallops at the hem.
  const shoulder = cloakEdge(frame,38)+6, hem = cloakEdge(frame,51)+2;
  const fold = ['smd','smd','smd','mld','mls','mls','mls','lms','lms','mms','msd','msd','sd','sd'];
  fold.forEach((row,i) => {
    const x = Math.round(shoulder+(hem-shoulder)*i/(fold.length-1)), y=38+i;
    for (let j=0;j<row.length;j++) {
      const p=y*frame.w+x+j;
      if (frame.d[p] >>> 24) out.d[p]=ink[row[j]];
    }
  });
  return out;
}

// The staff hand stays closed around its shaft. The other hand uncurls
// above it, turns the palm up at release and folds back into the mantle.
const castingArms = {
  1: [39,37,['......ooo','....oohpo','..ofllppo','osmlmtoo','dssdso','ddd']],
  2: [40,34,['...............oo','..............oho','............oopto',
             '.........ooohhpo','.......olllppoo','....oolmlmtoo','..ofllmmsso',
             'osmlmmssd','dssssdd','ddd']],
  3: [40,35,['.............oo','............opo','.........ooohpo','.......olllppoo',
             '.....ofmlmtoo','..ofllmmsso','osmlmmssd','dssssdd','ddd']],
  4: [39,37,['........oo','......oopo','....oflppo','..oflmtoo','osmlmsso','dsssdd','ddd']],
};
const arms = Object.fromEntries(Object.entries(castingArms).map(([phase,[x,y,rows]]) =>
  [phase,{x,y,tile:fromRows(rows,ink)}]));
const leaf = fromRows(['....b','..bbg','.bggv','ggvk.','vk...'],ink);

export function druidCast(guard, phase, step) {
  const arm = arms[phase];
  if (!arm) return guard;
  const out = { ...guard, d:guard.d.slice() };
  // Register the cuff to the upper body's caster gait. The scalloped cape
  // edge moves separately when the shoulder rises on the two passing steps.
  const dx = step == null ? 0 : Math.round(Math.sin(2*Math.PI*step/16-.42));
  const dy = step == null ? 0 : -Number(step%8 >= 3 && step%8 <= 5);
  stamp(out,arm.tile,place(arm.x+dx,arm.y+dy,[0,0]));
  // The closed fingers remain visible beneath the casting forearm.
  for (let y=40; y<=41; y++) for (let x=46; x<=51; x++) {
    const p=(y+dy)*out.w+x+dx, c=guard.d[p], red=c&255, green=c>>>8&255;
    if (red>130 && red-green>45) out.d[p]=c;
  }
  if (phase === 2 || phase === 3) {
    const x = phase === 2 ? 59 : 62, y = phase === 2 ? 32 : 30;
    stamp(out,leaf,place(x+dx,y+dy,[0,0]));
  }
  return out;
}
