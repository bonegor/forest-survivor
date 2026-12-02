import { hexPack, makeBuf } from '../../js/engine/pixels.js';
import { line } from './reforged/rig-pixels.js';

export function refinedGaitTiming(id, source) {
  if (id === 'knight') return { motionRate: source.motionRate * 1.7 };
  if (id === 'rogue') return { motionRate: source.motionRate / 2 };
  return {};
}

const steel = ['#272532', '#413c50', '#5f6578', '#8b99a8', '#cbd2d0'].map(c => hexPack(c));
// At 17 poses per second the normal Knight travels 14.94 world pixels
// between opposite heel strikes. The ankle takes up fifteen native pixels.
const ankleX = [7, 3, 0, -4, -8, -5, 0, 5];
const ankleY = [45, 45, 45, 45, 44, 42, 42, 43];
const kneeX  = [5, 3, 2, 0, -1, 0, 4, 6];

function greave(out, phase, near, hipY) {
  const x = near ? 38 : 39, dx = ankleX[phase], y = ankleY[phase];
  const knee = [x + kneeX[phase], phase === 5 || phase === 6 ? 40 : 41];
  const ankle = [x + dx, y], hip = [x, hipY];
  const [dark, shadow, mid, light, glint] = steel;
  const stroke = (a,b,ox,colour) => line(out,[a[0]+ox,a[1]],[b[0]+ox,b[1]],colour);
  // Read the returning knee under the tabard. Each thigh, greave and heel
  // shares an endpoint, even as one knee passes in front of the other.
  for (const [a,b] of [[hip,knee],[knee,ankle]]) {
    stroke(a,b,-1,dark); stroke(a,b,0,near ? mid : shadow); stroke(a,b,1,dark);
  }
  // The patella is broader than the ankle. It overlaps the upper rim of
  // the greave, with a narrow light plane on the far side of the stride.
  stroke(hip,knee,-1,near ? mid : shadow);
  stroke(knee,ankle,0,near ? light : mid);
  out.d[knee[1]*out.w+knee[0]-1] = near ? glint : light;
  out.d[knee[1]*out.w+knee[0]+1] = near ? mid : shadow;
  out.d[(knee[1]+1)*out.w+knee[0]-1] = near ? light : mid;
  const toeRise = phase === 0 || phase === 7 ? 1 : 0;
  const heelRise = phase === 4 ? 1 : 0;
  const sole = Math.min(46,y+1);
  line(out, [ankle[0]-1,sole-heelRise], [ankle[0]+3,sole-toeRise], dark);
  line(out, [ankle[0]-1,sole-1-heelRise], [ankle[0]+2,sole-1-toeRise], near ? mid : shadow);
  out.d[(sole-1-heelRise)*out.w+ankle[0]-1] = near ? light : mid;
  if (heelRise) line(out,[ankle[0]+1,46],[ankle[0]+3,46],dark);
}

function knightLegs(frame, step) {
  const legs = makeBuf(frame.w, frame.h), hip = [38,39,38,37][step%4];
  greave(legs,(step+4)%8,false,hip);
  greave(legs,step,true,hip);
  return legs;
}

function isTabardOrCape(c) {
  const r = c & 255, g = c >>> 8 & 255, b = c >>> 16 & 255;
  return r > g * 1.35 && r > b * 1.25;
}

const capeSweep = [2,2,3,3,2,1,1,2];
const guardBob = [0,1,0,-1,0,1,0,-1];

export function knightGuard(idle, step, walking) {
  if (!walking) return breathingGuard('knight',idle,step,7);
  const out = knightLegs(idle,step);
  const dy = guardBob[step], swing = capeSweep[step];
  for (let y = 0; y < idle.h; y++) for (let x = 0; x < idle.w; x++) {
    const c = idle.d[y*idle.w+x]; if (!c) continue;
    const cloak = x < 34 && y >= 30 && isTabardOrCape(c);
    const skirt = y <= 40 && isTabardOrCape(c);
    const blade = y <= 40 && x >= 40 || y === 41 && x >= 42 && x <= 54 ||
      y === 42 && x >= 46 || y === 43 && x >= 51;
    const upper = y < 40 || cloak || skirt || blade;
    if (!upper) continue;
    const lift = dy;
    const offset = cloak ? -Math.round(swing*Math.min(1,(y-30)/9)) : 0;
    out.d[(y+lift)*out.w+x+offset] = c;
  }
  return out;
}

// The low sword and outer cloak have their own silhouettes. Keep them in
// front of the new greaves while removing the original atlas's walking feet.
export function knightStrikeStride(frame, step) {
  const out = knightLegs(frame,step);
  for (let y=0;y<frame.h;y++) for (let x=0;x<frame.w;x++) {
    const c=frame.d[y*frame.w+x]; if (!c) continue;
    const cloth = isTabardOrCape(c);
    if (y < 40 || x < 31 || x > 47 || cloth && y < 45) out.d[y*out.w+x]=c;
  }
  return out;
}

const ramp = value => Math.max(0,Math.min(1,value));

// Quiet, planted guards. At native resolution a one-pixel displacement of
// the entire bust can look like a jump. The hands and carried load move
// around their own shoulder, while the feet and eyes keep their registration.
export function breathingGuard(id, bind, step, length) {
  if (!step) return bind;
  const t = 2*Math.PI*step/length, breath = (1-Math.cos(t))/2;
  const follow = Math.sin(t), out = makeBuf(bind.w,bind.h);
  for (let y=0;y<bind.h;y++) for (let x=0;x<bind.w;x++) {
    let dx=0, dy=0;
    if (id === 'berserker') {
      const upper = ramp((35-y)/7)*ramp((y-13)/5);
      const left = ramp((21-x)/8), right = ramp((x-25)/7);
      dy = upper*(left*(breath+.42*follow)-right*(breath-.4*follow));
      dx = .75*follow*upper*ramp((y-17)/5)*ramp((28-y)/4);
    } else if (id === 'eanasir') {
      const left = ramp((40-x)/9)*ramp((y-28)/7)*ramp((51-y)/7);
      const right = ramp((x-39)/7)*ramp((y-26)/6)*ramp((43-y)/5);
      // The coiled cord has weight below the wrist. The small copper hand
      // answers slightly later, without translating the carved face or feet.
      dy = left*(breath+.38*follow)-right*(breath-.42*follow);
      dx = .82*follow*ramp((y-37)/9)*ramp((56-y)/6);
    } else {
      const cloak = ramp((35-x)/5)*ramp((y-29)/10);
      dx = -2*breath*cloak;
      dy = -.82*breath*ramp((x-37)/7)*ramp((y-26)/5)*ramp((43-y)/4);
    }
    const sx=x-Math.round(dx), sy=y-Math.round(dy);
    if (sx>=0 && sx<bind.w && sy>=0 && sy<bind.h) out.d[y*bind.w+x]=bind.d[sy*bind.w+sx];
  }
  return out;
}

const staffs = {
  mage:[33,37], arcanist:[32,39], druid:[51,40], thornkeeper:[50,39], gravebinder:[53,39],
};
const lightBow = new Set(['archer','marksman','trailblazer','witchhunter','boltguard']);
const casters = new Set([...Object.keys(staffs),'necromancer']);

// The lower six rows come directly from the measured heel/sole trajectory.
// Counter-rotation begins at the hip, following the transfer onto the
// opposite foot. In profile it turns the chest about one pixel at the collar.
export function carryStride(id,frame,step,ground) {
  if (id === 'rogue' || id === 'wraith' || id === 'eanasir') return frame;
  const phase = 2*Math.PI*step/16, gear = staffs[id];
  const lag = lightBow.has(id) ? .72 : casters.has(id) ? .42 : .58;
  const turn = Math.sin(phase-lag), hip = ground-(id === 'berserker' ? 7 : 9);
  const out = makeBuf(frame.w,frame.h);
  const offsets = gear && new Int8Array(frame.d.length);
  for (let y=0;y<frame.h;y++) for (let x=0;x<frame.w;x++) {
    const i = y*frame.w+x, c = frame.d[i]; if (!c) continue;
    const weight = Math.max(0,Math.min(1,(hip-y)/8));
    let shift = Math.round(turn*weight);
    if (gear) {
      // The tip and butt swing on opposite sides of the visible staff hand.
      // Limit the extra rotation to the exposed strip around its shaft.
      const [gx,grip]=gear, distance=Math.abs(x-gx);
      if (distance<5) {
        const handTurn = Math.max(-1.6,Math.min(1.6,(grip-y)*.085));
        const edge = Math.max(0,Math.min(1,(5-distance)/2));
        shift = Math.round(turn*(weight+handTurn*edge));
      }
    }
    out.d[i+shift] = c;
    if (offsets) offsets[i]=shift;
  }
  if (offsets) joinStaffPixels(frame, out, offsets, gear[0]);
  return out;
}

// When a one-pixel diagonal on a staff tilts, two neighbouring source
// texels can quantize to positions two columns apart. Fill the stretched
// bond from its own end colours, preserving leaves, lanterns and ferrules.
function joinStaffPixels(frame, out, offsets, centre) {
  const { w, h } = frame;
  for (let y=1;y<h;y++) for (let x=centre-6;x<=centre+6;x++) {
    const i=y*w+x, c=frame.d[i];
    if (c>>>24<90) continue;
    for (const [dx,dy] of [[-1,0],[-1,-1],[0,-1],[1,-1]]) {
      const j=i+dy*w+dx, previous=frame.d[j];
      if (previous>>>24<90) continue;
      const here=x+offsets[i], there=x+dx+offsets[j], distance=Math.abs(there-here);
      for (let k=1;k<distance;k++) {
        const py=y+Math.round(dy*k/distance), px=here+Math.sign(there-here)*k, at=py*w+px;
        if (out.d[at]>>>24<90) out.d[at]=k*2<=distance ? c : previous;
      }
    }
  }
}
