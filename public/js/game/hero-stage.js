// The hero's figure: where he stands on the screen this frame and in which picture (placeHero), that
// picture drawn (drawHeroFigure) and its glowing parts over it (drawHeroEmissive), at the run's camera
// (fitCam). The run draws him so (Game.placePlayer, Game.drawHero), and so do the menus that show him
// outside a run, on a HeroStage: the few things of a game his Player and his drawing read, no more.

import { heroSprite, TINTS, walkFrame, idleFrame } from '../engine/sprites.js';
import { outline, pack, rimRing } from '../engine/pixels.js';
import { view } from '../engine/view.js';
import { oathFlags } from '../data/oaths.js';
import { Player } from './player.js';
import { heroAttackPose } from './hero-animation.js';
import { HERO_BLINK } from './tuning.js';

// Where the hero stands on the screen and in which picture, for g's hero (g.player) at g.clock:
// p._rect, [X, Y, w, h, frame, flip, picture, alpha, sink, visibleH]. A blow struck by hand plays its attack's
// poses (heroAttackPose: in a crypt, or on the hero screen's plinth). On a Survival map's ground:
// frozen by a gust, his standing frame in the frozen foes' ice tint (TINTS.frozen), still; sliding on
// ice, his standing frame, no bob; wading in quicksand, walking on, sunk `sink` px into it
// (Player.sink, easing in and out), as many rows cut off his feet as he is drawn lower (heroImage),
// so his feet stay at the sand's top. Struck, his frame in TINTS.hurt (red, his colours and ink
// kept), whole; half seen on alternate 1/18 s only while more than HERO_BLINK of a grace is left.
export function placeHero(g, c) {
  const p = g.player;
  const S = c.S;
  const spr = heroSprite(p);
  const moving = p.walking;
  const frozen = !!p.held && p.held.kind === 'frost', still = frozen || !!p.slide;
  // Walk cycles step a little faster so planted feet slide less against the ground.
  const step = Math.floor(p.anim * (spr.walk ? 1.4 : 1) * spr.motionRate);
  // Standing always breathes; travelling always walks or floats. Only a manual
  // crypt strike can overlay attack arms/equipment on that shared locomotion.
  let fr = still ? idleFrame(spr, 0) : moving ? walkFrame(spr, step) : idleFrame(spr, Math.floor(p.idleAnim * spr.idleRate));
  const attackPose = still ? null : heroAttackPose(g, spr, step);
  if (attackPose) fr = attackPose.frame;
  const flip = attackPose ? attackPose.flip : p.face < 0;
  let img = p.flash > 0 ? fr.variant('hurt', TINTS.hurt, flip) : frozen ? fr.variant('frozen', TINTS.frozen, flip) : fr.get(flip);
  // Walk cycles carry their own body bob; two-frame sprites hop on alternate steps.
  const bob = spr.selfBob || still ? 0 : moving ? (spr.walk ? 0 : -(step % 2)) : Math.sin(p.idleAnim * 2) > 0.6 ? -1 : 0;
  // Higher-density art carries finer authored detail, not a larger world body.
  const density = spr.hires || 1, pixelScale = S / density;
  const w = img.width * pixelScale, h = img.height * pixelScale;
  const sink = Math.round(p.sink);
  // His place on the screen rounded first and his picture's offsets from it after, each on its
  // own, so he stands still on the screen as the camera follows him (Game.draw).
  const X = Math.round((p.x - c.x) * S) - Math.round(w / 2);
  const groundY = Math.round((p.y - c.y) * S);
  const Y = groundY - Math.round((spr.anchorY / density - bob + p.hop) * S) + Math.round(sink * S);
  // Sheets leave transparent rows below the boots. Set the sand line once
  // from the resting sole, allowing for hovering and the last outlined row.
  // It stays at ground level through the stride and a leap out of the sand.
  let visibleH = h;
  if (sink) {
    const sole = Math.round(idleFrame(spr, 0).box[3] * pixelScale);
    const surface = groundY + Math.max(0, sole - Math.round(spr.anchorY * pixelScale));
    visibleH = Math.min(h, surface - Y);
  }
  let alpha = 1;
  if (p.invuln > HERO_BLINK) alpha = g.settings?.softFlash ? 0.75 : Math.floor(p.invuln * 18) % 2 === 0 ? 0.45 : 1;
  if (p.ult && p.ult.type === 'shadowdance') alpha = g.settings?.softFlash ? 0.45 : 0.35 + 0.15 * Math.sin(g.clock * 20);
  p._rect = [X, Y, w, h, fr, flip, img, alpha, sink, visibleH];
}

// In a mob the hero catches a thin line of warm light, strongest at the helmet,
// with dark ink on the outside so it reads on snow as well as against dark robes.
// Cache the pair per pose. Nothing is painted into the hero's own silhouette.
export function crowdRim(buf) {
  const ring = rimRing(buf, '#fff3cf');
  for (let y = 0; y < ring.h; y++) {
    const col = y < ring.h * 0.45 ? pack(255, 247, 215) : y < ring.h * 0.72 ? pack(255, 221, 130) : pack(235, 155, 73);
    for (let i = y * ring.w; i < (y + 1) * ring.w; i++) if (ring.d[i]) ring.d[i] = col;
  }
  const rim = outline(ring, pack(22, 14, 36, 210));
  for (let y = 0; y < buf.h; y++) {
    for (let x = 0; x < buf.w; x++) if (buf.d[y * buf.w + x] >>> 24) rim.d[(y + 2) * rim.w + x + 2] = 0;
  }
  return rim;
}

export function drawCrowdRim(ctx, p, k) {
  const r = p._rect;
  if (!r || r[8] || p.ult?.type === 'shadowdance') return;
  const fr = r[4], img = fr.variant('crowd-rim', crowdRim, r[5]);
  const sx = r[2] / fr.w, sy = r[3] / fr.h;
  ctx.globalAlpha = k * r[7];
  ctx.drawImage(img, r[0] - 2 * sx, r[1] - 2 * sy, img.width * sx, img.height * sy);
  ctx.globalAlpha = 1;
}

// His picture where placeHero put it, at its alpha.
export function drawHeroFigure(ctx, p) {
  const r = p._rect;
  ctx.globalAlpha = r[7];
  heroImage(ctx, r[6], r);
  ctx.globalAlpha = 1;
}

// The glowing parts of his picture over it, unlit, if his frame has any; none once he has fallen.
export function drawHeroEmissive(ctx, p) {
  if (p.dead || !p._rect) return;
  const r = p._rect, fr = r[4];
  if (fr.em) heroImage(ctx, r[5] ? fr.emf : fr.em, r);
}

// A brief pair of trails rises at the change and falls just before it
// wears off. Read the pickup clock so pausing and refreshing are exact.
// Draw on the flanks, leaving the face and both hands in view.
export function drawWildSpores(ctx, p, cap, soft) {
  const age = cap.max - cap.t;
  if (age >= .6 && cap.t >= .8) return;
  const u = age < .6 ? age / .6 : 1 - cap.t / .8;
  const [left, top, width, height, fr, , , alpha, , visible] = p._rect;
  const scale = height / fr.h;
  const foot = Math.min(visible, heroSprite(p).anchorY * scale);
  const x = left + width / 2, y = top + foot;
  const unit = Math.max(1, Math.round(scale));
  const pairs = soft ? 3 : 5;
  const previousAlpha = ctx.globalAlpha, previousFill = ctx.fillStyle;
  for (let i = 0; i < pairs; i++) {
    const k = (u - i * .06) / (1 - (pairs - 1) * .06);
    if (k <= 0 || k >= 1) continue;
    const rise = age < .6 ? k : 1 - k;
    const spread = 12 + 9 * Math.sin(Math.PI * rise) + (i % 3) * 2;
    const yy = Math.round(y - (3 + 35 * rise) * scale);
    ctx.globalAlpha = Math.sin(k * Math.PI) * alpha * (soft ? .58 : .96);
    for (const sign of [-1, 1]) {
      const xx = Math.round(x + sign * spread * scale);
      ctx.fillStyle = i % 2 ? '#f7974e' : '#c783df';
      ctx.fillRect(xx - unit, yy, 3 * unit, unit);
      ctx.fillRect(xx, yy - unit, unit, 3 * unit);
      ctx.fillStyle = '#fff6cf';
      ctx.fillRect(xx, yy, unit, unit);
    }
  }
  ctx.globalAlpha = previousAlpha;
  ctx.fillStyle = previousFill;
}

// Charged Watchblade. The world effects go behind the hero, so this
// light belongs on the visible shield itself, after its emissive paint.
// Use the actual frame and flip (which include the attack and the hop).
export function drawBashLight(ctx, p, clock, softFlash) {
  const [left, top, width, height, fr, flip] = p._rect;
  const pin = fr.buf.bashLight;
  const x = pin ? pin[0] : fr.w / 2 + 8;
  const y = pin ? pin[1] : heroSprite(p).anchorY - 16;
  const cx = Math.round(left + (flip ? fr.w - x - .5 : x + .5) * width / fr.w);
  const cy = Math.round(top + (y + .5) * height / fr.h);
  const unit = Math.max(1, Math.round(width / fr.w));
  const beam = !softFlash && Math.sin(clock * 5) > .3 ? 4 : 3;
  const u = cx - Math.floor(unit / 2), v = cy - Math.floor(unit / 2);
  ctx.fillStyle = '#793825';
  ctx.fillRect(u - 2 * unit, v - 2 * unit, 5 * unit, 5 * unit);
  ctx.fillStyle = '#ffae28';
  ctx.fillRect(u - unit, v - 2 * unit, 3 * unit, 5 * unit);
  ctx.fillRect(u - 2 * unit, v - unit, 5 * unit, 3 * unit);
  ctx.fillStyle = '#fff6aa';
  ctx.fillRect(u - beam * unit, v, (2 * beam + 1) * unit, unit);
  ctx.fillRect(u, v - beam * unit, unit, (2 * beam + 1) * unit);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(u - unit, v, 3 * unit, unit);
  ctx.fillRect(u, v - unit, unit, 3 * unit);
}

// Cut the body and its glow at the same screen row. Derive the source
// height from that cut to preserve pixel scale even at fractional zoom.
function heroImage(ctx, img, r) {
  const visibleH = r[9] ?? r[3];
  if (visibleH === r[3]) {
    ctx.drawImage(img, r[0], r[1], r[2], r[3]);
    return;
  }
  if (visibleH > 0) ctx.drawImage(img, 0, 0, img.width, visibleH * img.height / r[3], r[0], r[1], r[2], visibleH);
}

// The run's camera fitted to the screen (Game.syncCam): zoomed out from the HUD scale, but never
// below one screen pixel per art pixel.
export function fitCam(c) {
  c.S = Math.max(1, view.S * view.zoom);
  c.W = (view.W * view.S) / c.S;
  c.H = (view.H * view.S) / c.S;
  c.pxW = view.pxW;
  c.pxH = view.pxH;
}

// A night sworn under no oath (data/oaths.js), as a hero outside a run is.
const NO_OATH = Object.freeze(oathFlags([], 's15'));
// heroAttackPose plays a strike's poses in a crypt, from its release frame; on the plinth
// (`preview`) from its first, so the whole swing shows.
const PLINTH = Object.freeze({ preview: true });

// A hero outside a run: a real Player (his stats, his gait, his strike) on the few things of a game
// he reads (his worn gear, the Cursed Skulls: none, the night's oaths: none, his pace) and drawn as
// the run draws him (placeHero reads the clock and the crypt's strike poses). The hero screen's plinth
// (ui/hero-showcase.js), the village (ui/village.js) and the gear tooltips' level-one stats
// (ui/gear-preview.js): every hero a menu shows is made here. No world, no audio, no dice; nothing
// of it is ever saved, and nothing that happens only in a run (a wound, fury) ever reaches him.
export class HeroStage {
  // gear: what he wears; meta: the Armory's (shared/profile.js metaBonuses); move: his pace
  // (data/difficulty.js moveFor, the Player's moveSpeed); strikes: whether a strike he is given
  // (Player.strike) plays its attack's poses, as on the plinth.
  constructor(heroId, gear, meta, { move = 1, strikes = false } = {}) {
    this.gear = gear;
    this.skulls = 0;
    this.oath = NO_OATH;
    this.move = move;
    this.time = 0; // the menu's own clock, set by the menu: what his animation and his strikes run by
    this.inCrypt = strikes ? PLINTH : null;
    this.cam = { x: 0, y: 0, S: 1, W: 1, H: 1, pxW: 1, pxH: 1 };
    this.player = new Player(this, heroId, meta);
  }

  get clock() {
    return this.time;
  }

  // His camera at the run's scale (fitCam), to set him beside the field at the size a run draws him.
  syncCam() {
    fitCam(this.cam);
  }

  // Where he stands on the screen and in which picture at the camera c (placeHero), as Game.placePlayer.
  placePlayer(c) {
    placeHero(this, c);
  }

  // Placed and drawn at the camera c; with glow, his glowing parts over him (the village draws
  // them, the plinth does not).
  draw(ctx, c, glow = false) {
    const p = this.player;
    placeHero(this, c);
    drawHeroFigure(ctx, p);
    if (glow) drawHeroEmissive(ctx, p);
  }
}
