// Every hero shares one animation rule: only a manual crypt strike can replace
// idle/walk with attack poses. Automatic field weapons keep their combat effects.
import { faceAlong } from './facing.js';
import { WALK_ART_MOVE } from '../data/difficulty.js';
import { HEROES } from '../data/heroes.js';
import { clamp } from '../engine/util.js';

export const VERTICAL_AIM = Math.cos(Math.PI / 8);

// Player advances by seven steps per base-speed second and placeHero (hero-stage.js)
// samples the walk at 1.4 poses per step. Match the sheet's fps at the speed it was drawn for.
export function normalWalkRate(id, fps) {
  const speed = clamp(WALK_ART_MOVE * (HEROES[id]?.stats.speed || 1), 0.6, 1.6);
  return fps / (7 * 1.4 * speed);
}

export function recordHeroAttack(w, ang = w.g.player.aim) {
  if (w.g.mainWeapon?.() !== w || w.g.caveStrike) return;
  const g = w.g, p = g.player;
  // Keep successful release receipts for combat diagnostics, never pose selection.
  if (!g.nearestEnemy(p.x, p.y, w.reach)) return;
  p.heroAttack = { at: g.clock, ang, weapon: w };
}

export function heroAttackPose(g, spr, step) {
  if (!g.inCrypt) return null;
  const p = g.player;
  const clip = strikeClip(spr);
  if (!clip) return null;
  const preview = !!g.inCrypt.preview;
  if (p.strikeAt == null || g.clock < p.strikeAt) return null;
  const k = (preview ? 0 : clip.from) + Math.floor((g.clock - p.strikeAt) * spr.attackFps + 1e-6);
  const ang = p.strikeAng;
  // A steered attack keeps the current leg phase underneath its arms/equipment;
  // one struck as he steps out a stop plants him in the standing clip.
  const striding = p.walking && p.moving !== false;
  // Older optional sheets without a moving clip retain their ordinary gait.
  if (striding && !spr.attackWalk && !spr.floating) return null;
  if (k < 0 || k >= spr.attack.length) return null;
  const dy = Math.sin(ang);
  const face = faceAlong(p.face, Math.cos(ang), dy);
  if (face !== p.face) return null;
  const index = striding && spr.attackWalk ? spr.attackWalk[k][step % spr.walk.length] : spr.attack[k];
  let drawing = p.shieldBash ? spr.bashFrames?.[index] ?? index : index;
  const angled = spr.aimFrames?.[drawing];
  if (angled && Math.abs(dy) > Math.sin(Math.PI / 8)) {
    // The flip already takes care of left and right. Subdivide each
    // half-circle into up, up-diagonal, level, down-diagonal and down.
    const vertical = Math.abs(dy) > VERTICAL_AIM;
    drawing = angled[dy < 0 ? (vertical ? 0 : 1) : (vertical ? 3 : 2)];
  }
  return { frame: spr.frames[drawing], flip: p.face < 0 };
}

// Start at the release or the first pose of the strike itself.
export function strikeClip(spr) {
  if (!spr.attack?.length || !spr.attackFps) return null;
  const hit = spr.attackRelease ?? Math.floor(spr.attack.length / 2);
  const from = spr.attackStart ?? hit;
  const delay = (hit - from) / spr.attackFps;
  return { from, hit, delay };
}
