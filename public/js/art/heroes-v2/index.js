// V1 lives in ART, including its original playback clocks and field picks.
// These replacement sheets inherit combat events, not pixels, from V1.
import { ART } from '../defs.js';
import { idlePose } from '../idle-pose.js';
import { COSTUMES } from './costumes.js';
import { Y } from './ink.js';
import { STEPS, BREATHS, pose } from './motion.js';
import { paintHero } from './figure.js';
import { falling } from './fall.js';

const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

function costumeSheet(id, hero, clip) {
  const make = options => pose(id, hero, clip, options);
  const keys = [];
  const add = key => keys.push(key) - 1;
  const idle = list(BREATHS, i => add({ idle: i }));
  const walk = list(STEPS, step => add({ step }));
  // Some clips end on the quiet guard. Share that frame, right down to
  // its pivot, so the end of recovery cannot leave a residual lunge.
  const attack = clip.attack.map((source, index) => source === clip.idle[0] && index === clip.attack.length - 1
    ? idle[0] : add({ attack: index }));
  const attackWalk = list(attack.length, index => list(STEPS, step => add({ attack: index, step })));
  const bashFrames = clip.bashFrames && Object.fromEntries([...attack, ...attackWalk.flat()].map(
    i => [i, i === idle[0] ? idle[0] : add({ ...keys[i], bash: true })]));
  const drawFrame = index => paintHero(make(keys[index]));
  return {
    idle, walk, attack, attackWalk, bashFrames, selfBob: true,
    attackStart: clip.attackStart, attackRelease: clip.attackRelease, attackFps: clip.attackFps,
    // The wrist already draws the lash in manual combat. Keep a single
    // short extension for the field, where the stance stays in its walk.
    whipDrawReach: hero.kit === 'whip' ? 28 : undefined,
    body: clip.body, below: clip.below, floating: !!hero.floating, emissive: hero.glow,
    // Player advances 7 animation units per 70px. placeHero samples 1.4 steps per unit.
    motionRate: hero.floating ? clip.motionRate : STEPS * 70 / (7 * 1.4 * hero.stride),
    idleRate: hero.floating ? clip.idleRate : 5,
    anchorY: Y, outline: false, fall: falling(clip.fall, make),
    drawFrame, frameCount: keys.length, gen: () => list(keys.length, drawFrame),
  };
}

export const V2_HERO_ART = {};
for (const [id, hero] of Object.entries(COSTUMES)) {
  const sprite = costumeSheet(id, hero, ART[id]);
  V2_HERO_ART[id] = sprite;
  V2_HERO_ART[id + '_pose'] = idlePose({ ...sprite, gen: () => sprite.idle.map(sprite.drawFrame) });
}

// One explicit per-tab switch for visual comparisons. No save mutation.
export function gameHeroArt(search = '') {
  return new URLSearchParams(search).get('heroes') === 'v1' ? {} : V2_HERO_ART;
}
