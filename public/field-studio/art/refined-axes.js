import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { place, radians, stamp, line } from './reforged/rig-pixels.js';

// The exposed coat was traced from Ylva's native low-ready costume with both
// arms lifted. A star keeps the painted texel from the ongoing carrying pose.
// Letters restore the cloth that was underneath a hand, haft or shoulder.
const chest = [
  '..*******.......', '..**********a...', '..*******bc*d...', '.e********cfe...',
  '.e********dfge..', '...********ggd..', '.....*******h...', '.....e******i...',
  '......*******...', '.....*********..', '.....*********..', '......***.***...',
];
const inks = cols => Object.fromEntries(Object.entries(cols).map(([k,c]) => [k,hexPack('#'+c)]));
const cloth = inks({ a:'733e39', b:'44444e', c:'45645c', d:'2c4542', e:'181425',
  f:'9e8c60', g:'397773', h:'715f4d', i:'212732' });
const cheek = hexPack('#f4bf8f'), neckShade = hexPack('#55323a'), neckLight = hexPack('#8d5447');

// The two open texels below the cheek belonged to the missing neck. Follow
// the cheek wherever the authored fall places it, including on its wider sheet.
export function berserkerCollar(frame, source = frame) {
  const { w,d } = frame;
  for (let p=w+2; p<d.length-2*w; p++) {
    const at=p+w;
    if (source.d[p]!==cheek || d[at] || d[at-1] || !d[at+1] || !d[at-2] || !d[at+w]) continue;
    d[at-1]=neckShade;
    d[at]=neckLight;
  }
  return frame;
}
const axeRows = [
  '.......kk.', '..ss..kmh.', '.smsvdmhc.', '.shvmmmcdk', '..svdmmcdk',
  '..woKvdmck', '..wo..svck', '..wo...sck', '..wo.....', '..wr.....',
  '..wo.....', '..wo.....', '..wr.....', '..r......',
];
const axes = [
  fromRows(axeRows,inks({ k:'292936', K:'48585c', s:'495a64', v:'697779', m:'78898c', h:'9daaa4',
    c:'8d9e9e', d:'d0d3be', w:'714a3d', o:'96684c', r:'513b36' })),
  fromRows(axeRows,inks({ k:'282735', K:'4c555c', s:'586871', v:'77898a', m:'95a3a2', h:'a4afac',
    c:'b4bdb6', d:'d7d8c4', w:'78513e', o:'aa7e55', r:'563b35' })),
];
const muscle = [
  inks({ dark:'4f3838', skin:'9d644f', light:'c28c68', wrap:'64473b', cuff:'86614a', hand:'bd9370' }),
  inks({ dark:'513438', skin:'c1825d', light:'e5a679', wrap:'6d4738', cuff:'a67a53', hand:'d6a47c' }),
];

// Elbow, knuckles and rotation around the grip. The lead axe contacts first,
// the wolf-mantled arm cuts across the belt a beat later. Neither axe crosses
// the boot line. The last wrist positions converge on the ongoing low guard.
const beats = [
  [[18,26,16,28,-12], [27,26,29,28,20]],
  [[16,23,15,21, -6], [27,23,29,20, 0]],
  [[16,22,15,20, -8], [28,22,31,20,18]],
  [[16,24,14,23,-25], [29,23,32,22,48]],
  [[16,25,15,25, -5], [29,25,33,25,86]],
  [[16,26,15,29,  8], [29,27,32,28,108]],
  [[19,28,20,31, 78], [28,28,30,29,105]],
  [[21,28,24,30,106], [27,28,29,30, 82]],
  [[20,27,23,28, 93], [27,27,29,29, 54]],
  [[18,27,19,29, 53], [27,26,29,29, 32]],
  [[18,27,16,29,  8], [27,26,29,29, 20]],
];
function arm(out, far, joint, pose, dx, dy, pelt) {
  const i = far ? 0 : 1, ink = muscle[i];
  const [ex,ey,hx,hy,angle] = pose;
  const pt = (x,y) => [x+dx,y+dy];
  const elbow = pt(ex,ey), fist = pt(hx,hy), shoulder = pt(...joint);
  const [fx,fy] = fist;
  for (const [a,b,c,h] of [[shoulder,elbow,ink.skin,ink.light],[elbow,fist,ink.wrap,ink.cuff]]) {
    line(out,[a[0],a[1]+1],[b[0],b[1]+1],ink.dark);
    line(out,[a[0]-1,a[1]],[b[0]-1,b[1]],ink.dark);
    line(out,a,b,c);
    line(out,[a[0],a[1]-1],[b[0],b[1]-1],h);
  }
  if (pelt) {
    for (let y=20; y<=25; y++) for (let x=18; x<=21; x++) {
      const at=(y+dy)*out.w+x+dx;
      if (pelt[at]) out.d[at]=pelt[at];
    }
  }
  stamp(out,axes[i],place(fx,fy,[2,10],radians(angle),far ? -1 : 1,1));
  line(out,[fx-1,fy],[fx+1,fy],ink.skin);
  out.d[(fy-1)*out.w+fx]=ink.hand;
  out.d[(fy+1)*out.w+fx]=ink.dark;
}

// Plant the bearing sole, then roll off the toe. The raised leg folds at the
// knee and returns under the coat before reaching the next heel contact.
const footX = [6,5,4,2,1,-1,-2,-4,-5,-5,-4,-3,-1,1,3,5];
const footY = [39,39,39,39,39,39,39,39,39,38,37,36,36,36,37,38];
const kneeX = [3,3,2,2,1,0,0,-1,-2,-1,0,1,2,3,4,4];
const boot = inks({ edge:'261d2a', far:'754b43', farRim:'a56d52', near:'aa674d', cuff:'dea17b', sole:'3b2932' });

function walkingLeg(out, step, near, hipY) {
  const x = near ? 25 : 22, i = (step + (near ? 0 : 8)) % 16;
  const hip = [x,hipY], knee = [x+kneeX[i],35-(i>=10 && i<=13 ? 1 : 0)];
  const ankle = [x+footX[i], footY[i]-1];
  for (const [a,b] of [[hip,knee],[knee,ankle]]) {
    line(out,[a[0]-1,a[1]],[b[0]-1,b[1]],boot.edge);
    line(out,[a[0]+1,a[1]],[b[0]+1,b[1]],boot.edge);
    line(out,a,b,near ? boot.near : boot.far);
  }
  line(out,[hip[0]+1,hip[1]],[knee[0]+1,knee[1]],near ? boot.cuff : boot.farRim);
  line(out,[knee[0],knee[1]+1],[ankle[0]+1,ankle[1]],near ? boot.near : boot.far);
  out.d[knee[1]*out.w+knee[0]]=near ? boot.cuff : boot.farRim;
  const [ax,ay]=ankle, y=footY[i], raisedHeel=i>=7 && i<=11;
  line(out,[ax-1,ay],[ax+2,ay],near ? boot.near : boot.far);
  line(out,[ax-1,y-Number(raisedHeel)],[ax+3,y],boot.edge);
  out.d[(y-1)*out.w+ax+1]=near ? boot.cuff : boot.farRim;
}

const band = [
  [16,25],[16,26],[16,27],[16,27],[16,27],[17,27],
  [17,26],[19,26],[20,26],[19,26],[19,26],[20,27],[20,28],
];
const strideDip = step => Number([1,2,3,9,10,11].includes(step));
const strideSway = step => Math.round(.8 * Math.sin(step * Math.PI / 8));

export function berserkerWalk(bind,step) {
  const out=makeBuf(bind.w,bind.h), dx=strideSway(step), dy=strideDip(step);
  walkingLeg(out,step,false,31+dy);
  walkingLeg(out,step,true,31+dy);
  const phase=step*Math.PI/8, swing=Math.cos(phase);
  // Crop each guard axe and hand as one piece so the haft does not shear
  // when the shoulders turn against the feet.
  for (const [side,shoulder] of [[-1,[20,23]],[1,[26,23]]]) {
    const sleeve=makeBuf(bind.w,bind.h);
    for(let y=20;y<=32;y++) {
      const [l,r]=band[y-20];
      for(let x=side<0 ? 0 : r+1; x<(side<0 ? l : bind.w);x++) {
        const at=y*bind.w+x; sleeve.d[at]=bind.d[at];
      }
    }
    // The rear pommel joins the wrap on a single diagonal in the standing
    // pose. Carry the shaded cuff through the joint as the wrist rotates.
    if (side < 0) sleeve.d[31*bind.w+17] = bind.d[31*bind.w+16];
    stamp(out,sleeve,place(shoulder[0]+dx,shoulder[1]+dy,shoulder,radians(side*swing*9)));
  }
  for(let y=10;y<=32;y++) {
    const [l,r]=y<20?[0,bind.w-1]:band[y-20];
    for(let x=l;x<=r;x++){
      const c=bind.d[y*bind.w+x]; if(c)out.d[(y+dy)*out.w+x+dx]=c;
    }
  }
  return out;
}

export function berserkerStrike(bind, {phase,step}) {
  const out=makeBuf(bind.w,bind.h);
  const walking=step!=null, dx=walking?strideSway(step):0, by=walking?strideDip(step):0;
  if (walking) {
    walkingLeg(out,step,false,31+by);
    walkingLeg(out,step,true,31+by);
  } else {
    out.d.set(bind.d.subarray(33*out.w),33*out.w);
  }
  for(let x=20; x<=28; x++) out.d[(32+by)*out.w+x+dx]=bind.d[32*out.w+x];
  for(let y=10;y<20;y++)for(let x=14;x<=29;x++) out.d[(y+by)*out.w+x+dx]=bind.d[y*out.w+x];
  chest.forEach((row,y) => [...row].forEach((key,x) => {
    const at=(20+y)*out.w+14+x;
    if (key!=='.') out.d[at+by*out.w+dx]=key==='*' ? bind.d[at] : cloth[key];
  }));
  for (const x of [23,24,25]) out.d[(20+by)*out.w+x+dx]=bind.d[20*out.w+x];
  const [rear,lead] = beats[phase];
  const pelt = out.d.slice();
  arm(out,true,[20,23],rear,dx,by,pelt);
  for (let y=10; y<=20; y++) for (let x=16; x<=28; x++) {
    const at=(y+by)*out.w+x+dx;
    if (pelt[at] && (y<20 || x>=22)) out.d[at]=pelt[at];
  }
  arm(out,false,[25,23],lead,dx,by);
  if (phase>=3 && phase<=6) {
    // The shoulders carry into the blow. The shift ends at the waist, so
    // the feet keep their walking phase through impact.
    for(let y=10+by; y<=29+by; y++) {
      out.d.copyWithin(y*out.w+1,y*out.w,(y+1)*out.w-1);
      out.d[y*out.w]=0;
    }
  }
  return out;
}
