// V1 lives in ART, including its original playback clocks and field picks.
// These replacement sheets inherit combat events, not pixels, from V1.
import { ART } from '../defs.js';
import { POLISHED_HERO_ART } from '../heroes-v1/index.js';
import { idlePose } from '../idle-pose.js';
import { COSTUMES } from './costumes.js';
import { X, Y } from './ink.js';
import { STEPS, BREATHS, pose } from './motion.js';
import { grips, paintHero } from './figure.js';
import { verticalGrip } from './aim.js';
import { falling } from './fall.js';

const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

// Projectile kind and height of the shelf, rail or flame above the
// releasing hand. The Ranger's level arrow already starts at her bow in weapons.js.
const releases = {
  archer: ['arrow', 0],
  trailblazer: ['waylineArrow', 3],
  marksman: ['splitpin', 5],
  witchhunter: ['bolt', 4],
  boltguard: ['ratchetBolt', 5],
  mage: ['fireball', 1],
  rogue: ['dagger', 0],
};

function shotOrigin(id, make, clip) {
  if (!releases[id]) return;
  const [kind, above] = releases[id];
  const height = options => {
    const hand = grips(make(options))[kind === 'fireball' ? 0 : 1];
    return above - hand[1];
  };
  const vertical = (aim, step) => {
    const a = make({ attack: clip.attackRelease, aim, step });
    return verticalGrip(a, grips(a));
  };
  // The arms hold their release throughout the stride. Account for
  // the change in lean between a planted shot and a running shot.
  return { kind, ready: kind === 'arrow' ? 19 : height({}),
    strike: kind === 'arrow' ? 19 : height({ attack: clip.attackRelease }),
    up: vertical(-2), down: vertical(2), upWalk: vertical(-2, 0), downWalk: vertical(2, 0) };
}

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
  // Preserve the stride and release clock when the target is off-axis.
  // Just the release and its follow-through turn. A resting hand and
  // a weapon being reloaded go back on the neutral sheet.
  let aimFrames;
  if (releases[id]) {
    aimFrames = {};
    for (const i of [...attack, ...attackWalk.flat()]) {
      const { flight, hit } = make(keys[i]);
      if (flight >= 0 && hit >= .24) {
        aimFrames[i] = [-2, -1, 1, 2].map(aim => add({ ...keys[i], aim }));
      }
    }
  }
  const drawFrame = index => paintHero(make(keys[index]));
  return {
    idle, walk, attack, attackWalk, bashFrames, aimFrames, selfBob: true,
    attackStart: clip.attackStart, attackRelease: clip.attackRelease, attackFps: clip.attackFps,
    shotOrigin: shotOrigin(id, make, clip),
    // The wrist already draws the lash in manual combat. Keep a single
    // short extension for the field, where the stance stays in its walk.
    whipDrawReach: hero.kit === 'whip' ? 28 : undefined,
    body: clip.body, below: clip.below, floating: !!hero.floating, emissive: hero.glow,
    // Player advances 7 animation units per 70px. placeHero samples 1.4 steps per unit.
    motionRate: hero.floating ? clip.motionRate : STEPS * 70 / (7 * 1.4 * hero.stride),
    idleRate: hero.floating ? clip.idleRate : 5,
    anchorY: Y, outline: false, fall: falling(clip.fall, make),
    // A fixed window in the idle sheet. A wing, quiver or drawn bow
    // must not change the scale or registration of the face in the list.
    portrait: { cx: X, top: Y - 41, eyes: Y - 27 },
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
  const look = new URLSearchParams(search).get('heroes');
  if (look === 'v1') return {}; // untouched original source
  if (look === 'v2') return V2_HERO_ART; // preview the Wild Mushroom costumes
  return POLISHED_HERO_ART;
}
