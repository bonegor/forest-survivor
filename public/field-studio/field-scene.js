import { Game } from '../js/game/game.js';
import { strikeClip } from '../js/game/hero-animation.js';
import { BASE_SPEED } from '../js/game/player.js';
import { Pickup } from '../js/game/pickups.js';
import { view } from '../js/engine/view.js';
import { SPR } from '../js/engine/sprites.js';
import { FIELD_HERO_PICKS } from '../js/art/field-picks.js';
import { defaultProfile, metaBonuses } from '../js/shared/profile.js';
import { proposalSource, proposalSprite } from './runtime.js';
import { applyGemFamily } from './art/crystals.js';

export const FIELD_W = 196, FIELD_H = 80;
export const TIER_VALUES = [1, 5, 25, 100];
const isBash = motion => motion === 'bash' || motion === 'walk-bash';
const isStrike = motion => motion === 'strike' || motion === 'walk-strike' || isBash(motion);
const isTravel = motion => motion === 'walk' || motion === 'walk-strike' || motion === 'walk-bash';
const usesRefinedMotion = (hero, look) => look === 'refined' || (look === 'original' && FIELD_HERO_PICKS[hero] === 'refined');

function lastStrike(clock, elapsed, period) {
  const cycles = Math.floor(elapsed / period + 1e-8);
  return Math.min(clock, clock - elapsed + cycles * period);
}

function untilNextPose(phase, rate) {
  // The game floors the phase. Land just inside the next frame even when
  // floating-point multiplication rounds its exact boundary down.
  return (Math.floor(phase + 1e-8) + 1 + 1e-8 - phase) / rate;
}

export class FieldScene {
  constructor(hero, map, gems) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = FIELD_W;
    this.canvas.height = FIELD_H;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    Object.assign(view, { W: FIELD_W, H: FIELD_H, S: 1, zoom: 1,
      pxW: FIELD_W, pxH: FIELD_H, canvas: this.canvas, ctx: this.ctx });
    this.game = new Game({ hero, map, mode: 's15', diff: 'easy', seed: 731, crypts: false,
      settings: { numbers: false, shake: false, weather: false, softFlash: true }, meta: metaBonuses(defaultProfile()) });
    const g = this.game, p = g.player;
    this.hero = hero;
    this.gems = gems;
    this.variants = new Map();
    this.original = SPR[p.hero.sprite];
    this.proposalBase = gems ? this.original : proposalSource(hero);
    p.flash = p.invuln = 0;
    p.x += 52;
    p.y += 52;
    g.syncCam();
    g.snapCam();
    g.cam.y -= 7;
    if (gems) {
      p.y -= 5;
      g.pickups = TIER_VALUES.map((value, i) =>
        new Pickup(g, 'gem', p.x + (i - 1.5) * 31, p.y + 14, value, { pop: false, t: 0 }));
    }
    // Crypt strikes use the same field renderer. Only the pose lookup needs crypt context.
    g.placePlayer = (camera) => {
      const was = g.inCrypt;
      if (isStrike(this.motion)) g.inCrypt = { preview: !this.playableStrike };
      try { Game.prototype.placePlayer.call(g, camera); }
      finally { g.inCrypt = was; }
    };
  }

  advance(dt, motion, facing, replay = false) {
    const g = this.game, p = g.player;
    if (motion !== this.motion || replay) {
      this.motionStart = g.time;
      // Changing the arm action must not restart a foot already in mid-step.
      if (replay || !isTravel(motion) || !isTravel(this.motion)) p.anim = 0;
      p.idleAnim = 0;
    }
    this.motion = motion;
    p.face = facing;
    p.dead = motion === 'fall';
    p.moving = isTravel(motion);
    g.time += dt;
    if (dt > 0 && !p.dead) p.advanceAnimation(dt, p.moving ? p.moveSpeed * dt : 0);
    else p.walking = p.moving;
    const age = g.time - this.motionStart;
    const sheet = this.proposalBase || this.original;
    if (isStrike(motion) && sheet.attack?.length) {
      const period = sheet.attack.length / sheet.attackFps + 0.26;
      p.strike(facing < 0 ? Math.PI : 0, lastStrike(g.time, age, period), isBash(motion));
    } else p.strikeAt = null;
    if (p.dead) g.deathT = age % (g.deathTiming.end + 1);
    for (const pickup of g.pickups) pickup.t = g.time;
  }

  stepDuration(look) {
    const sprite = this.variants?.get(look) || this.original;
    const p = this.game.player;
    if (this.motion === 'walk' || ((usesRefinedMotion(this.hero, look) || sprite.strikeSkip) && isTravel(this.motion))) {
      const scale = 1.4 * sprite.motionRate;
      const nextFoot = untilNextPose(p.anim * scale, 7 * p.moveSpeed / BASE_SPEED * scale);
      if (this.motion === 'walk') return nextFoot;
      // The weapon and feet have separate clocks. A slow bow release can
      // span several steps, and pausing can land between either set of poses.
      const elapsed = this.game.time - this.motionStart;
      const nextWeapon = untilNextPose(elapsed * sprite.attackFps, sprite.attackFps);
      return Math.min(nextFoot, nextWeapon);
    }
    if (isStrike(this.motion)) return 1 / sprite.attackFps;
    if (this.motion === 'fall') return 1 / 24;
    return untilNextPose(p.idleAnim * sprite.idleRate, 1.6 * sprite.idleRate);
  }

  frameDuration(look) {
    const s = this.variants.get(look) || this.original;
    if (this.motion === 'fall') return 1 / 24;
    const walkRate = isTravel(this.motion) ? 7 * 1.4 * this.game.player.moveSpeed / BASE_SPEED * s.motionRate : 0;
    return 1 / Math.max(walkRate, isStrike(this.motion) ? s.attackFps : 1.6 * s.idleRate);
  }

  gameplayStrikeAt() {
    if (!isStrike(this.motion)) return undefined;
    const clip = strikeClip(this.original);
    if (!clip) return undefined;
    // Let the original finish before the shared next click. The shorter
    // alternatives spend the saved time in their ordinary guard or gait.
    const period = (this.original.attack.length - clip.from) / this.original.attackFps + .25;
    return lastStrike(this.game.clock, this.game.time - this.motionStart, period);
  }

  paint(target, look, groundMark = false, strikeAt) {
    const g = this.game, key = g.player.hero.sprite;
    const sheetStrike = g.player.strikeAt;
    const dead = g.player.dead, deathT = g.deathT;
    if (this.gems) applyGemFamily(g, look);
    else {
      if (!this.variants.has(look)) {
        const sprite = look === 'original' ? this.original : proposalSprite(this.hero, look, this.proposalBase);
        this.variants.set(look, sprite);
      }
      SPR[key] = this.variants.get(look);
    }
    try {
      let replayFade = 0;
      const refined = !this.gems && usesRefinedMotion(this.hero, look);
      if (dead && this.motion === 'fall' && refined) {
        // After the soul leaves, dim the field, restore the living guard in
        // the dark and let it settle before the next hit flash.
        const end = g.deathTiming.end, elapsed = g.time - this.motionStart;
        g.deathT = elapsed % (end + 1);
        const hold = g.deathT - end;
        if (hold >= .4) g.player.dead = false;
        replayFade = Math.max(0, 1 - Math.abs(hold - .4) / .2);
      }
      // Use the same first swing and recovery that a button press plays in
      // the crypt. Older comparison sheets can still show their full windup.
      if (strikeAt === undefined && SPR[key].strikeSkip) strikeAt = this.gameplayStrikeAt();
      this.playableStrike = isStrike(this.motion) && (refined || strikeAt !== undefined);
      if (this.playableStrike) {
        const sprite = SPR[key], clip = strikeClip(sprite);
        if (strikeAt !== undefined) {
          // A single, synchronised input for the strike-timing comparison.
          g.player.strikeAt = strikeAt;
        } else if (clip) {
          // The final drawing is already the ordinary guard. Measure its hold
          // in seconds so a sparse bow sheet repeats at the same pace as a cut.
          const period = (sprite.attack.length - 1 - clip.from) / sprite.attackFps + .25;
          g.player.strikeAt = lastStrike(g.clock, g.time - this.motionStart, period);
        }
      }
      // Each comparison keeps its own hit pose and facing through the death flash.
      if (g.player.dead && this.motion === 'fall') g.placePlayer(g.cam);
      g.draw(this.ctx);
      if (g.player.dead && this.motion === 'fall') g.hud.drawDepartingSoul(this.ctx);
      g.hud.drawNames(this.ctx, FIELD_W, FIELD_H);
      const ctx = target.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const x = (FIELD_W - target.width) >> 1, y = (FIELD_H - target.height) >> 1;
      ctx.drawImage(this.canvas, x, y, target.width, target.height, 0, 0, target.width, target.height);
      if (groundMark) {
        const gx = Math.round((g.player.x - g.cam.x) * g.cam.S) - x;
        const gy = Math.round((g.player.y - g.cam.y) * g.cam.S) - y;
        ctx.fillStyle = '#84e8d8';
        ctx.fillRect(gx - 16, gy, 5, 1);
        ctx.fillRect(gx + 12, gy, 5, 1);
        ctx.fillRect(gx, gy, 1, 2);
      }
      if (replayFade > 0) {
        ctx.fillStyle = 'rgba(10,13,17,' + replayFade + ')';
        ctx.fillRect(0, 0, target.width, target.height);
      }
    } finally {
      this.playableStrike = false;
      g.player.strikeAt = sheetStrike;
      g.player.dead = dead;
      g.deathT = deathT;
      if (!this.gems) SPR[key] = this.original;
    }
  }
}
