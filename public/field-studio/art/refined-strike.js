import { HERO_ART } from '../../js/art/heroes.js';
import { hexPack, fromRows } from '../../js/engine/pixels.js';
import { rangerShot } from './refined-ranger.js';
import { watchbladeSheet } from './refined-sentinel.js';
import { strikeClip } from '../../js/game/hero-animation.js';
import { line, stamp, place, radians } from './reforged/rig-pixels.js';

// Each entry supplies [playback phase, source drawing, insert]. Insertion
// preserves the Ranger's original release and lowered bow on either side of
// the new recoil. Replacement splits a held drawing into separate poses.
const additionalBeats = {
  footman: [[7,6,true],[8,6,true],[9,6,true]],
  berserker: [[6,5],[7,5],[8,5],[9,5],[10,5]],
  templar: [[7,6,true],[8,6,true],[9,6,true],[10,6,true]],
  knight: [[8,8],[9,9],[11,11]], eanasir: [[5,4]], archer: [[3,2,true],[5,4,true]],
};
const strikeSequences = new WeakMap();
function strikeSequence(id, source) {
  if (strikeSequences.has(source)) return strikeSequences.get(source);
  const attack = source.attack.slice();
  const attackWalk = source.attackWalk?.map(row => row.slice()) ?? attack.map(key => source.walk.map(() => key));
  const extras = [], beats = additionalBeats[id] ?? [];
  const base = beats.length ? (source.frames?.length ?? source.gen().length) : 0;
  for (const [phase, drawing, insert] of beats) {
    const standing = base + extras.length;
    extras.push({ sourceIndex: source.attack[drawing], phase });
    const walking = source.walk.map((_, step) => {
      const index = base + extras.length;
      extras.push({ sourceIndex: source.attackWalk[drawing][step], phase, step });
      return index;
    });
    if (insert) {
      attack.splice(phase, 0, standing);
      attackWalk.splice(phase, 0, walking);
    } else {
      attack[phase] = standing;
      attackWalk[phase] = walking;
    }
  }
  // Keep the second axe's crossing cut and the merchant's gathering whip
  // before returning to the exact carried weapons and ongoing foot phase.
  const preserveReturn = id === 'berserker' || id === 'eanasir';
  const last = preserveReturn ? attack.length : attack.length - 1;
  attack[last] = source.idle[0];
  attackWalk[last] = source.walk;
  const result = { attack, attackWalk, extras, base };
  strikeSequences.set(source, result);
  return result;
}
export function refinedStrikeExtras(id, source) {
  if (id === 'sentinel') return watchbladeSheet(source).extras;
  return additionalBeats[id] ? strikeSequence(id, source).extras : [];
}

// An articulated sheet can have additional drawn beats between a native
// contact and the carried guard. Use its registered timeline for interpolation.
export function refinedJointedClip(id, index, original) {
  const {pose,phase,step} = refinedStrikeTrack(id,index,original);
  if (pose !== 'attack') return;
  const source = HERO_ART[id], release = source.attackRelease;
  const last = strikeSequence(id,source).attack.length - 1;
  const attack = phase <= release ? .5 * phase / release : .5 + .5 * (phase-release) / (last-release);
  return {attack, walk:step == null ? null : step/source.walk.length};
}

export function refinedStrikeClips(id, source) {
  const { attack, attackWalk } = strikeSequence(id, source);
  const { from, hit, delay } = strikeClip(source);
  const last = attack.length - 1;
  const secondsToGuard = .25;
  const rate = (last - from) / secondsToGuard;
  if (hit === from) return { attack, attackWalk, attackFps: rate };

  // With a leading cut, the contact must still coincide with the game's
  // damage event. Use whole subdivisions of the native clock so the lead
  // keeps its exact duration. Spend the remaining time on the withdrawal.
  const attackFps = Math.ceil(rate / source.attackFps) * source.attackFps;
  const contactTick = Math.round(delay * attackFps);
  const guardTick = Math.round(secondsToGuard * attackFps);
  const phases = Array.from({ length: from }, (_, i) => i);
  for (let tick = 0; tick <= guardTick; tick++) {
    const phase = tick < contactTick
      ? from + Math.floor(tick * (hit - from) / contactTick)
      : hit + Math.floor((tick - contactTick) * (last - hit) / (guardTick - contactTick));
    phases.push(phase);
  }
  return { attack: phases.map(i => attack[i]), attackWalk: phases.map(i => attackWalk[i]),
    attackFps, attackStart: from, attackRelease: from + contactTick };
}
export function refinedStrikeTrack(id, index, original) {
  if (!additionalBeats[id]) return original;
  const sequence = strikeSequence(id, HERO_ART[id]);
  const extra = sequence.extras[index - sequence.base];
  if (extra) return { pose: 'attack', phase: extra.phase, step: extra.step };
  if (id === 'archer' && original.pose === 'attack' && original.phase === 3) return {...original, phase: 4};
  if (id !== 'knight' || original.pose !== 'attack') return original;
  return { ...original, phase: ({ 9:7, 11:10, 13:12 })[original.phase] ?? original.phase };
}

const tone = x => hexPack('#'+x);
const swatch = obj => Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,tone(v)]));
const knifeInk = swatch({ k:'353342',s:'596473',m:'8899a6',h:'bcc8cb',w:'e7e8db',g:'bc9960',d:'725945' });
const knightSword = fromRows(['....g', '....gksssss','kdkkghhwwwwwwwhhh', 'gdddgmmhhhhhhhmmk',
  '....gkmmmmmmsskk','....gk'],knifeInk);
const knightHand = fromRows(['.hh.','hwsk','.ss.'],knifeInk);
const knightSleeve = fromRows(['.shh.', 'mhwmk', 'mhmss', '.msdk', '.ssdk'],knifeInk);
const knightBracer = fromRows(['.ss.', 'khmk','kwhs','.hms','.sdk'],knifeInk);
// Chest, skirt and far greave behind the original low guard blade.
const knightUnderBlade = [
  [34, 'mmsksms'], [34, 'ssmsstmms'], [34, '.smstttsss'],
  [35, 'ssstttsskss'], [37, 'sskktsksk'], [40, '..ksmk'], [41, 'ksmk'],
];
const knightLining=swatch({ m:'818c9a',s:'535363',k:'302c38',t:'973c37' });
const knightBeats=[
  [[41,30],[48,29],-36], [[42,31],[49,30],-15],
  [[42,33],[48,32],3], [[42,34],[47,34],18],
  [[40,35],[44,35],30], [[39,35],[41,35],29], [[37,34],[38,35],25],
];
function slash(frame,k,step) {
  const out={...frame,d:frame.d.slice()}, bob=step==null?0:[0,1,0,-1,0,1,0,-1][step%8];
  const [elbow,grip,angle]=knightBeats[k-6], lift=([x,y])=>[x,y+bob];
  knightUnderBlade.forEach(([left,row],j)=>[...row].forEach((ink,i)=>{
    out.d[(35+j+bob)*out.w+left+i]=knightLining[ink]??0;
  }));
  for(const [part,start,end] of [[knightSleeve,[35,31],elbow],[knightBracer,elbow,grip]]) {
    const a=lift(start),b=lift(end);
    const dx=b[0]-a[0],dy=b[1]-a[1];
    stamp(out,part,place(...a,[2,0],Math.atan2(dy,dx)-Math.PI/2,1,Math.hypot(dx,dy)/(part.h-1)));
  }
  stamp(out,knightSword,place(...lift(grip),[2,3],radians(angle)));
  stamp(out,knightHand,place(...lift(grip),[1,1]));
  return out;
}

const crossbows = { witchhunter:[53,36], marksman:[53,39], boltguard:[55,38] };
const woodInk=swatch({ t:'835b43',h:'c49665',c:'a9a087',s:'715f54',k:'3b3037',f:'ba8863',w:'dcc29b',e:'d5d9ce' });
function shootTrailBow(frame) {
  const out={...frame,d:frame.d.slice()};
  // The arrow has left the fingers. The cord returns to its braced height
  // beside the stave while the shooting hand recoils behind the cheek.
  line(out,[47,31],[48,38],woodInk.c);line(out,[48,40],[45,46],woodInk.c);
  line(out,[38,38],[41,38],woodInk.k);line(out,[38,37],[40,37],woodInk.f);
  const y=39, x=49;
  // One instant of the nock crossing the belly of the bow, with the point
  // already clear of the forward horn. Gameplay owns its subsequent flight.
  line(out,[x-1,y-1],[x+8,y-1],woodInk.k);line(out,[x,y],[x+8,y],woodInk.h);
  line(out,[x+7,y-1],[x+10,y-1],woodInk.e);
  out.d[(y-1)*out.w+x]=woodInk.w;
  const rear=[32,38], near=[38,36];
  line(out,rear,near,woodInk.k);
  line(out,[rear[0]+1,rear[1]],near,woodInk.f);
  out.d[(near[1]-1)*out.w+near[0]]=woodInk.w;
  return out;
}
const verdant=swatch({k:'234131',s:'407043',m:'72a859',h:'b8d783',w:'e9dfa0',a:'c4a054',b:'755843'});
const leaf=fromRows(['....h','..hhm','.hmms','mmsk.','sk...'],verdant);
function thornkeeperCast(frame,k) {
  const out={...frame,d:frame.d.slice()};
  // The lower hand braces the pole. As the upper wrist drives forward, the
  // long upper section turns farther than the grip.
  const pivot=[49,39], copy=frame.d;
  const rise = k===2?7:4;
  for(let y=20;y<38;y++) {
    // On the return the willow leaves fold to the left of the lantern.
    // Carry their full outline with the pole, down to the bracing fingers.
    const cut=y<34 ? (k===3 ? 45 : 47) : (k===3 ? 47 : 48);
    const dx=Math.round((pivot[1]-y)/18*rise);
    const row=y*out.w;
    for(let x=cut;x<59;x++) if(copy[row+x]>>>24)out.d[row+x]=0;
    for(let x=cut;x<59;x++) if(copy[row+x]>>>24)out.d[row+x+dx]=copy[row+x];
  }
  line(out,[49,39],[50,36],verdant.b);line(out,[50,38],[51,36],verdant.a);
  if(k===2)stamp(out,leaf,place(61,24,[0,3]));
  return out;
}
// The chest finishes its recoil before the planted heel moves. The last
// withdrawing wrist is still forward of its usual carry by two native pixels.
const returnPivots={
  witchhunter:[39,38], marksman:[41,39], boltguard:[41,39],
  thornkeeper:[43,38], trailblazer:[39,39],
};
function recoilToCarry(id,rest) {
  const [cx,cy]=returnPivots[id], out={...rest,d:rest.d.slice()};
  const bent=(y)=>Math.min(1,Math.max(0,(cy+12-y)/8));
  for(let y=14;y<=cy+11;y++) for(let x=12;x<rest.w-3;x++) {
    // Inverse sample so the contracting cuff and the sleeve share a seam.
    const upper=bent(y), hand=Math.max(0,Math.min(1,(x-cx+2)/8));
    const height=Math.max(0,1-Math.abs(y-cy)/12);
    const sx=x-Math.round(upper*(.65+1.7*hand*height));
    const sy=y+Math.round(upper*height*hand);
    out.d[y*rest.w+x]=rest.d[sy*rest.w+sx];
  }
  return out;
}
export function detailStrike(id, draw, track, guard, source) {
  const k=track.phase, last=source.attack.length-1;
  if(id==='knight' && k>=6 && k<=12)return slash(guard(),k,track.step);
  if(id==='trailblazer' && k===source.attackRelease)return shootTrailBow(draw());
  if(id==='archer' && k>=2 && k<=5)return rangerShot(guard(),k,track.step);
  if(returnPivots[id] && k===last-1)return recoilToCarry(id,guard());
  const rest=crossbows[id];
  if(rest && k===2) {
    const frame=draw(),out={...frame,d:frame.d.slice()},[x,y]=rest;
    line(out,[x-2,y],[x+5,y],woodInk.k);line(out,[x,y-1],[x+5,y-1],woodInk.h);
    line(out,[x+5,y-1],[x+7,y-1],woodInk.e);
    return out;
  }
  if(id==='thornkeeper'&&(k===2||k===3))return thornkeeperCast(draw(),k);
  return draw();
}
