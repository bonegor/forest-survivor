import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { place, radians, stamp } from './reforged/rig-pixels.js';

const ink = Object.fromEntries(Object.entries({
  k:'231e2f', d:'383146', m:'534c67', l:'777789', p:'694c76',
  a:'ae8c9b', s:'d5b29f', h:'eed3b5', v:'7132b2', w:'bf6ef5',
  t:'946c53', g:'5d976c', G:'a2df8d', W:'d9f6b8',
}).map(([key,hex])=>[key,hexPack('#'+hex)]));

// The rear hand rises from behind the book. Its sleeve and the violet
// crescent travel above the pages, leaving the other hand on the binding.
const reaches = [
  null,
  [42,32,['......kk','.....khk','....kask','..kkapk','kmpmmdk','mdmppdk','ddkkpk']],
  [41,30,['.................kk','...............kksh','.............kksak','.........kkkkpssk',
          '.......kklllmppk','....kkkllmmmpdk','..kllmmmppdmpdk','kllmppddk.klpdk','mdpddkk...kmpdk',
          'ddkk.......kpdk','............kk']],
  [41,32,['..............kk','............kksh','.........kkkassk','......kkkllmpsk',
          '...kkkllmmpmdk','..kllmmpddkpdk','kmlmppdk..kmdk','mdpddk.....kk','ddkk']],
  [42,33,['........kk','......kksh','.....kassk','...kkmppk','..klmppdk','kmlmpddk','ddkkkdk']],
];
const sleeves = reaches.map(part => part && {x:part[0], y:part[1], tile:fromRows(part[2],ink)});
const crescent = fromRows(['...v....','....wv..','.....wv.','..v...wv','...v...w','......vw','.....vw.','...vv...'],ink);
const sparks = fromRows(['...v','..w.','....','v...'],ink);

function conjure(guard, phase, dx, dy) {
  const sleeve = sleeves[phase];
  if (!sleeve) return guard;
  const arm = makeBuf(guard.w,guard.h);
  stamp(arm,sleeve.tile,place(sleeve.x+dx,sleeve.y+dy,[0,0]));
  const out = {...guard,d:guard.d.slice()};
  // Hide the root inside the cloak, and let the book and its holding fingers
  // occlude the sleeve wherever they overlap in this particular stance.
  for (let y=29+dy;y<=42+dy;y++) for (let x=40+dx;x<=60+dx;x++) {
    const i=y*out.w+x;
    if (arm.d[i] && !guard.d[i]) out.d[i]=arm.d[i];
  }
  if (phase===2) stamp(out,crescent,place(59+dx,26+dy,[0,0]));
  if (phase===3) stamp(out,sparks,place(58+dx,29+dy,[0,0]));
  return out;
}

// Nerezza rolls the full staff about the bracing hand. The crown and the
// ferrule sweep to opposite sides of the wrist as one piece of timber.
const staffAngles = [0,12,43,29,10];
const ward = fromRows(['...G','...G','..WG','..G.','.G..','g...'],ink);
function turnStaff(guard, phase, dx, dy, boots) {
  if (!staffAngles[phase]) return guard;
  const out={...guard,d:guard.d.slice()}, staff=makeBuf(guard.w,guard.h);
  const grip=[47+dx,38+dy], w=guard.w;
  for (let y=22;y<=55;y++) {
    let left, right;
    if (y<grip[1]-1) {
      // The skull and upper shaft are clear of the face in every gait pose.
      // Copy their outermost contiguous span, including its stepped rim.
      right=57;
      while (right>=46+dx && !guard.d[y*w+right]) right--;
      if (right<46+dx) continue;
      left=right;
      while (left>46+dx && guard.d[y*w+left-1]) left--;
    } else if (y<=grip[1]+3) {
      // The fingers conceal these four rows of shaft and remain on the arm.
      staff.d[y*w+grip[0]]=ink.t;
      staff.d[y*w+grip[0]+1]=ink.k;
      continue;
    } else {
      left=y>=52 ? 46 : 47;
      right=48;
      if (y<=42) {
        right=51;
        while (right>46 && !guard.d[y*w+right]) right--;
        left=right-1;
      }
    }
    for (let x=left;x<=right;x++) {
      const i=y*w+x, original=guard.d[i];
      if (!original) continue;
      staff.d[i]=original;
      // The native travelling cast exposes this same shin and boot without
      // the vertical staff. Restore the actual supporting ankle beneath it.
      out.d[i]=boots && y>=48 ? boots.d[i] : 0;
    }
    if (y>=grip[1]+4 && y<53 && staff.d[y*w+left]) staff.d[y*w+left]=ink.t;
  }
  const angle=radians(staffAngles[phase]);
  stamp(out,staff,place(...grip,grip,angle));
  // Put the pale knuckles in front of the turning wood.
  for (let y=grip[1]-1;y<=grip[1]+2;y++) for (let x=grip[0]-3;x<=grip[0]+1;x++) {
    const i=y*w+x;
    if (guard.d[i]) out.d[i]=guard.d[i];
  }
  if (phase===2) stamp(out,ward,place(grip[0]+12,grip[1]-11,[0,0]));
  return out;
}

export function graveCast(id, guard, phase, step, boots) {
  const dx=step==null ? 0 : Math.round(Math.sin(2*Math.PI*step/16-.42));
  const dy=step==null ? 0 : -Number(step%8>=3 && step%8<=5);
  return id==='gravebinder' ? turnStaff(guard,phase,dx,dy,boots) : conjure(guard,phase,dx,dy);
}
