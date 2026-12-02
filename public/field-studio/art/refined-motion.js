// Assemble the First refinement's native gait and strike poses around the
// shared world anchor used by idle, manual strikes and mixed locomotion.
import { HERO_ART } from '../../js/art/heroes.js';
import { makeBuf } from '../../js/engine/pixels.js';
import { plateIdle, plateStance } from './refined-armoured-gait.js';
import { carriedSword } from './refined-carried-swords.js';
import { merchantSurfaces, merchantWhipFrame } from './refined-merchant.js';
import { refinedStrikeClips } from './refined-strike.js';
import { watchbladeSheet } from './refined-sentinel.js';
import { berserkerCollar, berserkerStrike, berserkerWalk } from './refined-axes.js';
import { refinedPairedStrike, shadeCarry } from './refined-dual-wield.js';
import { wraithCowl } from './refined-wraith.js';
import { druidMantle } from './refined-druid.js';
import { breathingGuard, carryStride, knightGuard, knightStrikeStride, refinedGaitTiming } from './refined-gait.js';

const tracks = new Map();
const heavySwords = new Set(['paladin', 'praetorian', 'seraph', 'swordbearer', 'sentinel']);
const pairedBlades = new Set(['rogue', 'wraith']);

export function refinedClips(id, source) {
  const clips = { ...refinedGaitTiming(id, source), ...refinedStrikeClips(id, source) };
  if (id === 'sentinel') clips.bashFrames = watchbladeSheet(source).bashFrames;
  if (id === 'eanasir') clips.whipDrawReach = 9;
  return clips;
}

export function refinedTrack(id, index) {
  if (!tracks.has(id)) {
    const source = HERO_ART[id], poses = new Map();
    for (const [phase, key] of source.idle.entries()) poses.set(key, { pose: 'idle', phase });
    for (const [phase, key] of source.walk.entries()) poses.set(key, { pose: 'walk', phase });
    source.attack.forEach((key, phase) => poses.set(key, { pose: 'attack', phase }));
    source.attackWalk?.forEach((row, phase) => row.forEach((key, step) =>
      poses.set(key, { pose: 'attack', phase, step })));
    tracks.set(id, poses);
  }
  return tracks.get(id).get(index) || { pose: 'idle', phase: 0 };
}

// At the boot line both translations are zero. A head or a cuirass can lift
// during recovery without picking both feet up with it. Inverse sampling keeps
// the joints connected as the rows between the waist and boots stretch.
function registerBody(frame, dx, dy, waist, floor, bootX = 0, bootY = 0) {
  const out = makeBuf(frame.w, frame.h);
  for (let y = 0; y < frame.h; y++) {
    const weight = Math.max(0, Math.min(1, (floor + bootY - y) / (floor + bootY - waist - dy)));
    const sy = y - Math.round(bootY + (dy - bootY) * weight);
    const shift = Math.round(bootX + (dx - bootX) * weight);
    if (sy < 0 || sy >= frame.h) continue;
    const left = Math.max(0, -shift), right = Math.min(frame.w, frame.w - shift);
    out.d.set(frame.d.subarray(sy * frame.w + left, sy * frame.w + right), y * frame.w + left + shift);
  }
  return out;
}

function translate(frame, dx, dy) {
  return registerBody(frame, dx, dy, 0, frame.h, dx, dy);
}

export function settleRefinedHover(id, frame, index) {
  if (id !== 'rogue' && id !== 'wraith') return frame;
  const lift = Math.max(0, (id === 'wraith' ? 4 : 3) - Math.floor(index / 2));
  return lift ? translate(frame, 0, -lift) : frame;
}

function phaseFrame(source, track, phase) {
  const index = track.step == null ? source.attack[phase] : source.attackWalk[phase][track.step];
  return source.gen()[index];
}

export function registerRefinedPose(id, frame, track, paint, showCarriedSword = true) {
  const source = HERO_ART[id];
  if (id === 'berserker') {
    const raw = source.gen()[source.idle[0]];
    const rest = berserkerCollar(paint(raw,'idle'),raw);
    if (track.pose === 'attack') return berserkerStrike(rest,track);
    if (track.pose === 'walk') return berserkerWalk(rest,track.phase);
    return breathingGuard(id,rest,track.phase,source.idle.length);
  }
  if (track.pose !== 'attack' && ['paladin','praetorian','swordbearer'].includes(id)) {
    let guard = paint(source.gen()[source.idle[0]],'idle');
    if (id === 'praetorian' && showCarriedSword) guard = carriedSword(id,guard);
    return track.pose === 'walk' ? plateStance(id,guard,track.phase) : plateIdle(id,guard,track.phase,source.idle.length);
  }
  if (track.pose === 'attack' && heavySwords.has(id) && track.phase === 6) {
    frame = phaseFrame(source, track, 7);
  }
  if (id === 'thornkeeper' && track.pose === 'attack' && track.phase < 2) {
    // Rock from the upright grip through the half-raised pole to release.
    frame = track.phase === 0 ? source.gen()[track.step == null ? source.idle[0] : source.walk[track.step]]
      : phaseFrame(source, track, 3);
  }
  if (id === 'eanasir' && track.pose === 'attack') return merchantWhipFrame(source, track, paint);
  frame = track.pose === 'attack' && pairedBlades.has(id)
    ? refinedPairedStrike(id, frame, track, paint) : paint(frame);
  if (id === 'druid' && track.pose !== 'attack') {
    const pose = track.pose === 'walk' ? carryStride(id,frame,track.phase,source.anchorY) : frame;
    return druidMantle(pose);
  }
  if (id === 'knight' && (track.pose === 'walk' || track.pose === 'idle')) {
    const guard = paint(source.gen()[source.idle[0]]);
    return knightGuard(showCarriedSword ? carriedSword(id,guard) : guard,track.phase,track.pose === 'walk');
  }
  if (id === 'rogue' || id === 'wraith') {
    // The original attack was registered to a grounded stance, while the glide
    // was registered higher. The trailing cloth stays clear of the soil.
    const lift = id === 'wraith' ? 4 : 3;
    if (id === 'rogue' && track.pose !== 'attack') frame = shadeCarry(frame);
    if (id === 'wraith') frame = wraithCowl(frame, track.pose, track.phase);
    if (track.pose === 'walk') return id === 'wraith' ? translate(frame, 0, -2) : frame;
    return translate(frame, 0, -lift);
  }
  if (id === 'eanasir') {
    if (track.pose === 'idle') {
      const rest = merchantSurfaces(paint(source.gen()[source.idle[0]]));
      return breathingGuard(id,rest,track.phase,source.idle.length);
    }
    return merchantSurfaces(frame);
  }
  if (track.pose === 'walk') return carryStride(id,frame,track.phase,source.anchorY);
  if (track.pose !== 'attack') return frame;
  const k = track.phase, walking = track.step != null;
  if (id === 'trailblazer' && !walking) return translate(frame, 0, 1);
  if (id === 'templar') return registerBody(frame, -2, 0, 43, 55, walking ? 0 : -2);
  if (id === 'witchhunter') return registerBody(frame, k < 2 ? -1 : 0, k < 2 ? -2 : -1, 41, 55);
  if (id === 'knight') {
    const posed = registerBody(frame, 0, -1, 36, 46);
    return walking ? knightStrikeStride(posed,track.step) : posed;
  }
  return frame;
}
