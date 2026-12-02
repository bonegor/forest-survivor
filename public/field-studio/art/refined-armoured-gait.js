// A carried sword extends across both cuisses on three of these drawings.
// Keep the scabbard, skirts, blade and shield as a single upper-body layer;
// the two greaves march underneath them, from a common pair of hip sockets.
import { fromRows, hexPack, makeBuf } from '../../js/engine/pixels.js';
import { place, stamp } from './reforged/rig-pixels.js';

const suits = {
  paladin: {
    hip:36, reach:5, shades:['302331','5d494d','8b7373','b7a39a','dfc9a7'],
    skirt:[[30,41],[30,41],[30,41],[31,41],[34,40],[37,40]], shield:[[42,47],[42,47],[43,47],[44,47]],
    blade:[[23,29],[22,28],[22,27],[21,26],[20,25],[20,25]],
  },
  praetorian: {
    hip:36, reach:6, shades:['231d2b','4a4355','717181','a7a5b0','cbc7c5'],
    skirt:[[24,40],[24,40],[25,39],[27,38],[28,31]], shield:[[41,49],[41,49],[41,49],[41,49],[41,49],[41,49],[41,49],[42,48],[42,48],[43,47]],
    blade:[[28,40],[28,43],[29,47],[34,50],[38,52],[41,55],[43,57],[50,56]],
  },
  swordbearer: {
    hip:37, reach:6, shades:['23212f','464656','6c7484','9ca9b4','cdd5d3'],
    skirt:[[32,42],[33,41]], shield:[[42,51],[43,51],[44,50],[45,49],[45,48]],
    blade:[[29,46],[29,48],[32,50],[38,51],[43,52],[47,53],[49,56]],
  },
};

const ankleReach = [6,5,3,2,0,-1,-3,-5,-6,-6,-5,-3,-1,2,4,5];
const sole = [55,55,55,55,55,55,55,55,55,54,53,52,52,52,53,54];
const kneeward = [4,4,3,3,2,1,0,-1,-2,-2,-1,1,3,4,5,5];
const kneeLift = [0,0,1,1,1,0,0,0,0,-1,-1,-2,-2,-2,-1,-1];
for (const suit of Object.values(suits)) {
  suit.ink = suit.shades.map(c=>hexPack('#'+c));
  const [k,s,m,h,l] = suit.ink;
  suit.boot = [
    fromRows(['.ksmk..','ksmmsk.','kksssks'],{k,s,m}),
    fromRows(['.kmhk..','kshhlmk','kkmmssk'],{k,s,m,h,l}),
  ];
}

export function plateLoad(step) {
  if (step == null) return {turn:0, dip:0};
  const turn = Math.round(Math.sin(step*Math.PI/8)*.9);
  const half = step%8, dip = Number(half>=1 && half<=3);
  return {turn,dip};
}

// Expand the chest and roll the shield at the breath peak. Inverse sampling
// keeps the shoulder joined to the gorget while the visor and soles stay still.
export function plateIdle(id,bind,phase,length) {
  if (!phase) return bind;
  const hip=suits[id].hip, t=2*Math.PI*phase/length, rise=(1-Math.cos(t))*.5;
  const ramp=value=>Math.max(0,Math.min(1,value));
  const out=makeBuf(bind.w,bind.h);
  for(let y=0;y<bind.h;y++) for(let x=0;x<bind.w;x++) {
    const chest=ramp((y-32)/5)*ramp((51-y)/7);
    const shield=ramp((x-hip-3)/5)*ramp((y-31)/5)*ramp((54-y)/6);
    const hand=ramp((hip-x)/6)*ramp((y-34)/6)*ramp((52-y)/4);
    const lift=Math.round(rise*Math.max(chest*.76,shield*.97,hand*.86));
    const turn=Math.round(.77*Math.sin(t)*shield);
    const sx=x-turn, sy=y+lift;
    if(sx>=0 && sx<bind.w && sy<bind.h) out.d[y*bind.w+x]=bind.d[sy*bind.w+sx];
  }
  return out;
}
function greave(out,suit,step,front,dip) {
  const phase=(step+(front?0:8))%16, cx=suit.hip+(front?-1:1);
  const offset=Math.round(ankleReach[phase]*suit.reach/6);
  const hip=[cx,44+dip], knee=[cx+kneeward[phase],49+kneeLift[phase]+dip], ankle=[cx+offset,sole[phase]-2];
  const [edge,shadow,mid,light,glint]=suit.ink;
  // Overlapping rows give the flared knee a broad plate, the greave a lit
  // ridge and the ankle a narrower socket even when the shin slants sharply.
  function plate(a,b,thigh) {
    for(let y=a[1];y<=b[1];y++){
      const t=(y-a[1])/Math.max(1,b[1]-a[1]);
      const x=Math.round(a[0]+(b[0]-a[0])*t), i=y*out.w+x;
      out.d[i-2]=edge;
      out.d[i-1]=front ? (thigh?mid:light) : mid;
      out.d[i]=front ? (thigh?light:mid) : shadow;
      out.d[i+1]=shadow;
      out.d[i+2]=edge;
    }
  }
  plate(hip,knee,true); plate(knee,ankle,false);
  const k=knee[1]*out.w+knee[0];
  out.d[k-2]=shadow;out.d[k-1]=front?glint:light;out.d[k]=front?light:mid;
  out.d[k+1]=mid;out.d[k+2]=edge;
  stamp(out,suit.boot[Number(front)],place(ankle[0],sole[phase]-2,[2,0]));
}
// The lower edge of the armour follows the pelvis; the shoulder and shield
// turn a little further over the supporting boot. Read from the standing
// drawing so a moving shield never acquires the old atlas's sliced-off toe.
export function plateStance(id,body,step,{advance=0,settle=0,bared=false}={}) {
  const suit=suits[id], walk=step!=null, {turn,dip}=plateLoad(step);
  if (!walk && !advance && !settle) return body;
  const out=makeBuf(body.w,body.h);
  if (walk) {
    greave(out,suit,step,false,dip);
    greave(out,suit,step,true,dip);
  }
  const inRange=(x,pair)=>pair && x>=pair[0] && x<=pair[1];
  for(let y=0;y<body.h;y++){
    const weight=Math.max(0,Math.min(1,(51-y)/12));
    const dx=Math.round((turn+advance)*weight), dy=Math.round((dip+settle)*weight);
    for(let x=0;x<body.w;x++){
      const c=body.d[y*body.w+x]; if (!(c>>>24)) continue;
      const row=y-46;
      if(walk && row>=0 && !inRange(x,suit.skirt[row]) && !inRange(x,suit.shield[row]) &&
          (bared || !inRange(x,suit.blade[row]))) continue;
      out.d[(y+dy)*out.w+x+dx]=c;
    }
  }
  return out;
}
