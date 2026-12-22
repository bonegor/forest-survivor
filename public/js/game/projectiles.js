// Player projectiles and enemy missiles.

import { SPR, heroSprite } from '../engine/sprites.js';
import { beginTrail, recordTrail, drawReturnTrail } from './return-trail.js';
import { weaponSfx } from '../engine/audio.js';
import { rand, TAU, lerp, clamp } from '../engine/util.js';
import { shadowSprite, glow, weaponGlowStrength, crescentSprite } from './fxsprites.js';
import { PC, P } from './particles.js';
import { explode } from './effects.js';
import { fireballFrame, fxFrames, vfxBurst } from './fxart.js';
import { WEAPON_SPRITES } from '../data/weapons.js';
import { reachesFeet, reachesBody, spriteRadius } from './hitbox.js';
import { VERTICAL_AIM } from './hero-animation.js';
import { faceAlong } from './facing.js';

const pool = [];

export function spawnProjectile(g, o) {
  const p = pool.pop() || new Projectile();
  p.init(g, o);
  g.projectiles.push(p);
  return p;
}

// What every one of the Shadow's spinning blades is.
const BLADE = { kind: 'dagger', sprite: WEAPON_SPRITES.shadowblade, z: 7, r: 3, spin: 22 };

// One of the Shadow's spinning blades (Shadow Blade, Shadowstrike):
// through everything in its path, his crits keener with an evolved one's critBonus.
export function shadowBlade(g, w, x, y, ang, dmg, life) {
  return spawnProjectile(g, {
    ...BLADE, x, y, ang, speed: 330 * w.s.speed, life, dmg,
    pierce: w.s.pierce || 99, kb: w.s.kb, w, crit: w.s.critBonus || 0.05, trail: w.evolved ? PC.P : null,
  });
}

// One of the blades of Shadow Dance, his ultimate (effects.js ShadowDance): no weapon's, of a
// strength of its own, and like every ultimate's blow it charges no fury (noFury: Game.hitEnemy).
export function danceBlade(g, x, y, ang) {
  return spawnProjectile(g, { ...BLADE, x, y: y - 1, ang, speed: 300, life: 0.6, dmg: 18, pierce: 2, kb: 0.4, crit: 0.35, trail: PC.P, noFury: true });
}

export function releaseProjectile(p) {
  p.g = null;
  p.w = null;
  p.onLand = null;
  p.onHit = null;
  p.wicked = null;
  pool.push(p);
}

// The sparks of a missile's blow (Projectile.update): a wisp's in its trail's colour, made once
// for each colour, and any other's.
const HIT_SPARKS = [PC.w, PC.G];
const WISP_SPARKS = new Map();
const wispSparks = (trail) => WISP_SPARKS.get(trail) || WISP_SPARKS.set(trail, [PC.w, trail]).get(trail);

// The grid's answer for a missile's blows (Projectile.update), one list for every missile: only
// Game's updateList moves a missile on, never anything its blows set off (a kill's blast asks the
// grid into a list of its own), so no other missile's blows refill it mid-loop.
const NEAR = [];

// Missiles drawn turning, or round, whatever way they fly (draw): struck with as a disc as wide as
// they are drawn at any turn. Any other with a sprite points the way it flies, a bar as long and
// as thick as it is drawn (Projectile.shape).
const ROUND = new Set(['axe', 'spiral', 'glaive', 'flask', 'wisp']);

const GLOWS = {
  fireball: ['#f77622', 30, 'fire', 46],
  shard: ['#2ce8f5', 14, 'cyan', 22],
  wave: ['#feae34', 34, 'holy', 40],
  spiral: ['#c0cbdc', 12, null, 0],
};

// These weapons keep their original collision sprite; only their rendered
// silhouette differs. This also keeps pooled projectiles free of extra state.
const DISPLAY_SPRITES = {
  splitpin: 'splitpin_bolt', splitpinShard: 'splitpin_shard', ratchetBolt: 'ratchet_bolt',
  waylineArrow: 'wayline_anchor',
};

export class Projectile {
  init(g, o) {
    this.g = g;
    this.kind = o.kind;
    if (o.kind === 'glaive' && !g.headless) beginTrail(this);
    this.sprite = o.sprite ? SPR[o.sprite] : null;
    this.x = o.x;
    this.y = o.y;
    this.z = o.z ?? 6;
    if (o.ang !== undefined) {
      this.vx = Math.cos(o.ang) * o.speed;
      this.vy = Math.sin(o.ang) * o.speed;
      this.ang = o.ang;
    } else {
      this.vx = o.vx || 0;
      this.vy = o.vy || 0;
      this.ang = Math.atan2(this.vy, this.vx);
    }
    this.life = o.life;
    this.max = o.life;
    this.r = o.r ?? 3;
    this.dmg = o.dmg ?? 0;
    this.damageAt = o.damageAt || null;
    this.pierce = o.pierce ?? 0;
    // A shot that carries on through a foe it kills without spending pierce on it (the Marksman's
    // splinters); every other shot spends one on each foe it strikes.
    this.carry = !!o.carry;
    this.kb = o.kb ?? 1;
    this.w = o.w || null;
    this.type = o.type || 'normal';
    this.grav = o.grav || 0;
    this.spin = o.spin || 0;
    this.rot = rand(TAU);
    this.scale = o.scale || 1;
    this.explodeR = o.explodeR || 0;
    this.slow = o.slow || 0;
    this.slowT = o.slowT || 0;
    this.freeze = o.freeze || 0;
    this.shatter = o.shatter || 0;
    this.crit = o.crit || 0;
    this.trail = o.trail ?? null;
    this.noFury = !!o.noFury; // an ultimate's (danceBlade): its blows charge no fury
    this.ult = !!o.ult; // an ultimate's (Purge's bolts): its blows count as its own (Game.hitEnemy)
    // bane more on a foe wicked(e) takes (the Witch Hunter's bolts); onHit(this, e) after each blow.
    this.bane = o.bane || 0;
    this.wicked = o.wicked || null;
    this.onHit = o.onHit || null;
    this.trailT = 0;
    this.hitCd = o.hitCd || 0;
    if (!this.hits) this.hits = new Set();
    this.hits.clear();
    this.dead = false;
    this.t = 0;
    this.sx = o.x;
    this.sy = o.y;
    this.tx = o.tx;
    this.ty = o.ty;
    this.onLand = o.onLand || null;
    this.a0 = o.a0 || 0;
    this.v0 = o.speed || 0;
    // Sample the hand at launch only. A second weapon, an ultimate's own
    // volley or a splinter shed on impact doesn't leave this grip.
    this.launchShift = this.launchLift = 0;
    const p = g.player;
    const origin = !g.headless && this.w && heroSprite(p)?.shotOrigin;
    if (origin && origin.kind === this.kind && g.mainWeapon?.() === this.w && !o.radial) {
      const sink = Math.round(p.sink || 0);
      this.launchLift = (g.inCrypt ? origin.strike : origin.ready) - this.z - sink;
      if (g.inCrypt && p.strikeAt != null) {
        const dy = Math.sin(p.strikeAng);
        if (Math.abs(dy) > VERTICAL_AIM && Math.sin(this.ang) * dy > .75 &&
            faceAlong(p.face, Math.cos(p.strikeAng), dy) === p.face) {
          const walk = p.walking && p.moving !== false;
          const [x, y] = dy < 0 ? (walk ? origin.upWalk : origin.up) : (walk ? origin.downWalk : origin.down);
          this.launchShift = p.face * x;
          // The Ranger's arrow already starts a shaft's length ahead.
          if (this.kind !== 'arrow') this.launchLift = -y - this.z - sink;
        }
      }
    }
    this.out = o.out || 0;
    this.discCue = o.leadDisc ? 1 : 0;
    this.pull = o.pull || 0;
    this.glowSpec = o.glow || null;
    this.target = null;
    // A bow fires away from its release position. A tall monster behind the
    // archer must not catch a forward arrow merely because its drawn head
    // overlaps the arrow's elevated body sweep (especially while aiming down).
    this.forwardFrom = o.forwardFrom || null;
    this.farshot = !!o.farshot;
    this.extraPierce = false;
    this.retarget = 0;
    this.shape();
  }

  // Hold the launch point through the grip, then ease onto the original
  // path. Never move a hitbox, a wall check or the origin of an explosion.
  get launchWeight() {
    const u = clamp((this.t * this.v0 - 22) / 44, 0, 1);
    return 1 - u * u * (3 - 2 * u);
  }

  get drawX() { return this.launchShift ? this.x + this.launchShift * this.launchWeight : this.x; }
  get drawHeight() { return this.launchLift ? this.z + this.launchLift * this.launchWeight : this.z; }

  // Its shape as drawn (hitbox.js): hl either side of its centre along its flight and hw to
  // either side of that, never less than its r on the ground. A crescent (wave) is drawn r wide.
  shape() {
    this.hl = 0;
    this.hw = this.r;
    if (this.kind === 'fireball') this.hw = Math.max(this.r, spriteRadius({ frames: fxFrames('fx_fireball') }));
    else if (!this.sprite || this.kind === 'wave') return;
    else if (ROUND.has(this.kind) || this.spin) this.hw = Math.max(this.r, spriteRadius(this.sprite) * this.scale);
    else {
      const b = this.sprite.frames[0].box;
      this.hl = ((b[2] - b[0]) / 2) * this.scale;
      this.hw = Math.max(this.r, ((b[3] - b[1]) / 2) * this.scale);
    }
  }

  update(dt) {
    const g = this.g;
    // Where it was (the hits sweep from there: hitbox.js), and whether it has flown into a wall.
    const ox = this.x, oy = this.y, oz = this.z;
    let wall = false;
    this.t += dt;
    this.life -= dt;
    switch (this.kind) {
      case 'flask': {
        const u = Math.min(1, this.t / this.max);
        this.x = lerp(this.sx, this.tx, u);
        this.y = lerp(this.sy, this.ty, u);
        this.z = 6 + 150 * u * (1 - u);
        this.rot += this.spin * dt;
        if (u >= 1) {
          this.dead = true;
          if (this.onLand) this.onLand(this.x, this.y);
        }
        return !this.dead;
      }
      case 'spiral': {
        const p = g.player;
        const R = 8 + 95 * this.t * (this.w ? Math.sqrt(this.w.s.area) : 1);
        const a = this.a0 + this.t * 4.4;
        this.x = p.x + Math.cos(a) * R;
        this.y = p.y + Math.sin(a) * R * 0.9;
        this.rot += this.spin * dt;
        break;
      }
      case 'glaive': {
        if (!g.headless) recordTrail(this);
        // Out along the throw, slowing to a stop, then back to the hand.
        const p = g.player;
        this.rot += this.spin * dt;
        if (this.t < this.out) {
          const k = 1 - this.t / this.out;
          this.x += this.vx * k * dt;
          this.y += this.vy * k * dt;
        } else {
          const dx = p.x - this.x, dy = p.y - 2 - this.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 8) {
            if (this.discCue) weaponSfx(this.w, 'glaiveCatch');
            return false;
          }
          if (this.discCue === 1) {
            // Only the leading disc of each volley makes a returning rush.
            this.discCue = 2;
            weaponSfx(this.w, 'glaiveBack', {
              pan: Math.max(-0.65, Math.min(0.65, -dx / 130)),
              flightTime: Math.sqrt(2 * (d - 8) / (3 * this.v0)),
            });
          }
          const sp = this.v0 * Math.min(1.4, (this.t - this.out) * 3);
          this.vx = (dx / d) * this.v0;
          this.vy = (dy / d) * this.v0;
          const step = Math.min(d, sp * dt);
          this.x += (dx / d) * step;
          this.y += (dy / d) * step;
        }
        if (this.pull) {
          for (const pk of g.pickups) {
            if (pk.kind === 'gem' && !pk.pulled && Math.abs(pk.x - this.x) < 20 && Math.abs(pk.y - this.y) < 20) {
              pk.pulled = true;
              pk.speed = 0;
            }
          }
        }
        break;
      }
      case 'wisp': {
        // Drift out, then home on the nearest foe not yet struck.
        this.retarget -= dt;
        const tg = this.target;
        if (!tg || tg.dead || this.hits.has(tg.id) || this.retarget <= 0) {
          this.target = g.nearestEnemy(this.x, this.y, 220, (e) => !this.hits.has(e.id));
          this.retarget = 0.3;
        }
        const sp = this.v0 * Math.min(1.6, 0.35 + this.t * 1.6);
        if (this.target && this.t > 0.2) {
          const want = Math.atan2(this.target.y - this.y, this.target.x - this.x);
          let da = want - this.ang;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          this.ang += Math.max(-7 * dt, Math.min(7 * dt, da));
        } else this.ang += Math.sin(this.t * 5 + this.a0) * 2 * dt;
        this.vx = Math.cos(this.ang) * sp;
        this.vy = Math.sin(this.ang) * sp;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.z = 9 + Math.sin(this.t * 7 + this.a0) * 1.5;
        break;
      }
      case 'axe':
        this.vy += this.grav * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rot += this.spin * dt;
        break;
      default: {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rot += this.spin * dt;
        const entry = g.world.wallEntry?.(ox, oy, this.x, this.y);
        if (entry != null) {
          this.x = lerp(ox, this.x, entry);
          this.y = lerp(oy, this.y, entry);
          wall = true;
        } else if (!g.world.wallEntry) wall = g.world.solid(this.x, this.y);
        break;
      }
    }

    // Trails.
    this.trailT -= dt;
    if (this.trailT <= 0) {
      if (this.kind === 'fireball') {
        this.trailT = 0.016;
        g.particles.emit(this.drawX + rand(-2, 2), this.y + rand(-2, 2), this.drawHeight, rand(-10, 10), rand(-10, 10), rand(10, 30), rand(0.2, 0.4), rand(1, 2.4), rand() < 0.5 ? PC.o : PC.y, P.GLOW | P.FADE | P.SHRINK, 2);
      } else if (this.kind === 'shard') {
        this.trailT = 0.04;
        g.particles.emit(this.x, this.y, this.z, 0, 0, rand(-5, 5), 0.25, 1, PC.c, P.GLOW | P.FADE, 0);
      } else if (this.kind === 'wave') {
        this.trailT = 0.02;
        g.particles.emit(this.x + rand(-6, 6), this.y + rand(-6, 6), this.z, rand(-15, 15), rand(-15, 15), rand(0, 20), 0.35, 1, rand() < 0.5 ? PC.Y : PC.y, P.GLOW | P.FADE, 3);
      } else if (this.trail !== null) {
        this.trailT = 0.025;
        g.particles.emit(this.drawX, this.y, this.drawHeight, 0, 0, 0, 0.18, 1, this.trail, P.FADE | (this.trail === PC.c || this.trail === PC.P || this.glowSpec ? P.GLOW : 0), 0);
      } else this.trailT = 1;
    }

    if (this.farshot && this.trail !== PC.c &&
        Math.hypot(this.x - this.forwardFrom[0], this.y - this.forwardFrom[1]) >= 80) this.trail = PC.c;
    // Collision with enemies (hitbox.js): every foe whose feet it passed over on its way here
    // from (ox, oy), or whose body as drawn its own shape as drawn (z up) crossed on the way.
    if (this.dmg > 0) {
      const ux = Math.cos(this.ang) * this.hl, uy = Math.sin(this.ang) * this.hl;
      const ax = ox - ux, ay = oy - oz - uy, bx = this.x + ux, by = this.y - this.z + uy;
      // The arrow appears a shaft's length ahead. Cover the tail as it
      // leaves the bow too, or a small foe touching the archer can be
      // skipped depending on aim. The launch plane still excludes rear hits.
      const release = this.forwardFrom && this.t === dt;
      const fromX = release ? ax : ox, fromY = release ? oy - uy : oy;
      const far = Math.hypot(this.x - ox, this.y - oy) / 2 + this.hl + this.hw + Math.max(this.z, oz);
      const mx = (ox + this.x) / 2, my = (oy + this.y) / 2;
      const cands = g.grid.foes(mx, my, far, NEAR);
      for (let i = 0; i < cands.length; i++) {
        const e = cands[i];
        if (e.dead || (e.x - mx) ** 2 + (e.y - my) ** 2 > (far + e.reach) ** 2) continue;
        if (this.forwardFrom && (e.x - this.forwardFrom[0]) * Math.cos(this.ang) + (e.y - this.forwardFrom[1]) * Math.sin(this.ang) < -1e-7) continue;
        if (!reachesFeet(e, fromX, fromY, this.x, this.y, this.r) && !reachesBody(e, ax, ay, bx, by, this.hw)) continue;
        // A wide shaft or a tall target can overlap the far side of the impact
        // tile. A foe reachable before the wall can still take the hit.
        if (wall && g.world.wallEntry?.(ox, oy, e.x, e.y) != null) continue;
        if (this.hitCd) {
          // By the game's clock, which runs on in a crypt where the night's stands still.
          if (e.hitT[this.w.src] > g.clock) continue;
          e.hitT[this.w.src] = g.clock + this.hitCd;
        } else {
          if (this.hits.has(e.id)) continue;
          this.hits.add(e.id);
        }
        const sp = Math.hypot(this.vx, this.vy) || 1;
        const damage = this.damageAt ? this.damageAt(this, e) : this.dmg;
        const dealt = g.hitEnemy(e, this.bane && this.wicked(e) ? damage * (1 + this.bane) : damage, {
          w: this.w, type: this.type, kb: this.kb, kx: this.vx / sp, ky: this.vy / sp, crit: this.crit,
          slow: this.slow, slowT: this.slowT, freeze: this.freeze, shatter: this.shatter, noFury: this.noFury, ult: this.ult,
        });
        if (this.onHit) this.onHit(this, e);
        // A silver bolt's hit (the Silver Crossbow's; the Purifier's burst, onHit, has its own): a
        // small silver star where it strikes, pointing the way it flies (Sprite Fusion's impact,
        // baked: vfx.js). Only a picture.
        else if (this.kind === 'bolt') vfxBurst(g, 'vfx_silver_small', this.x, this.y - this.drawHeight, { flip: Math.cos(this.ang) < 0, cap: 6, span: 0.3 });
        if (this.kind === 'fireball') {
          this.impact();
          return false;
        }
        if (this.kind === 'wisp') g.particles.burst(this.x, this.y, this.z, 5, wispSparks(this.trail), 60, 0.3, 1, P.GLOW | P.FADE);
        else g.particles.burst(this.x, this.y, this.drawHeight, 3, HIT_SPARKS, 50, 0.2, 1, P.FADE);
        if (this.extraPierce && dealt > 0 && !e.prop) {
          g.stats.longPierces = (g.stats.longPierces || 0) + 1;
          if (g.clock >= (g.nextPierceWord || 0)) {
            g.numbers.text(e.x, e.y - e.h - 6, 'LONG PIERCE', 'frost');
            g.nextPierceWord = g.clock + 1;
          }
        }
        if (!(this.carry && e.dead) && --this.pierce < 0) {
          if (this.farshot && !this.extraPierce &&
              Math.hypot(e.x - this.forwardFrom[0], e.y - this.forwardFrom[1]) >= 80) {
            this.extraPierce = true;
            continue;
          }
          this.dead = true;
          return false;
        }
      }
    }

    if (wall) {
      this.impact();
      return false;
    }
    if (this.life <= 0) {
      if (this.kind === 'fireball') this.impact();
      return false;
    }
    return !this.dead;
  }

  impact() {
    const g = this.g;
    this.dead = true;
    if (this.kind === 'fireball') {
      explode(g, this.x, this.y, this.explodeR, this.dmg, this.w, 'fire');
    } else {
      g.particles.burst(this.x, this.y, this.drawHeight, 5, [PC.G, PC.g, PC.w], 40, 0.25, 1, P.FADE, {});
    }
  }

  draw(ctx, cam) {
    const S = cam.S;
    const sx = (this.drawX - cam.x) * S, sy = (this.y - cam.y) * S;
    if (sx < -60 || sy < -60 || sx > cam.pxW + 60 || sy > cam.pxH + 60) return;
    const spun = this.kind === 'axe' || this.kind === 'spiral' || this.kind === 'glaive';
    if (spun || this.kind === 'flask' || this.kind === 'fireball') {
      const sh = shadowSprite(spun ? 8 * this.scale : 6);
      const groundY = this.kind === 'axe' ? this.y + 6 : this.y;
      ctx.globalAlpha = 0.5;
      ctx.drawImage(sh, Math.round(sx - (sh.width * S) / 2), Math.round((groundY - cam.y) * S - (sh.height * S) / 2), sh.width * S, sh.height * S);
      ctx.globalAlpha = 1;
    }
    let img;
    if (this.kind === 'glaive') drawReturnTrail(this, ctx, cam, sx, sy - this.z * S);
    switch (this.kind) {
      case 'wave': {
        const ai = Math.round((this.ang / TAU) * 32) & 31;
        img = crescentSprite(this.r, ai, ['#ffffff', '#fee761', '#feae34', '#f77622']);
        const a = Math.min(1, this.life / 0.15);
        ctx.globalAlpha = a;
        drawCentered(ctx, img, sx, sy - this.z * S, S);
        ctx.globalAlpha = 1;
        return;
      }
      case 'fireball':
        img = fireballFrame(this.t, this.ang);
        break;
      case 'axe':
      case 'spiral':
      case 'glaive':
      case 'flask':
        img = this.sprite.frames[0].rotated(this.rot, 16);
        break;
      case 'wisp':
        img = this.sprite.frames[Math.floor(this.t * 10 + this.a0) % this.sprite.frames.length].c;
        break;
      default:
        // A spinning blade turns as it flies; anything else points the way it goes.
        const display = SPR[DISPLAY_SPRITES[this.kind]] || this.sprite;
        img = this.spin ? display.frames[0].rotated(this.rot, 16) : display.frames[0].rotated(this.ang, 32);
    }
    drawCentered(ctx, img, sx, sy - this.drawHeight * S, S * this.scale);
  }

  drawGlow(ctx, cam) {
    const gl = this.glowSpec || GLOWS[this.kind];
    if (!gl && !(this.kind === 'arrow' && this.trail === PC.c)) return;
    const S = cam.S;
    const sx = (this.drawX - cam.x) * S, sy = (this.y - this.drawHeight - cam.y) * S;
    const [color, size] = gl || ['#2ce8f5', 12];
    // The crescent keeps its actual hit radius. Its halo fades with the
    // art and spreads less intensely when a whole volley fills the screen.
    const wave = this.kind === 'wave';
    const s = size * S * (wave ? Math.min(2.15, this.r / 11) : 1);
    const strength = wave ? weaponGlowStrength(this.g, this.r / 12) * clamp(this.life / 0.15, 0, 1) : 1;
    if (wave) ctx.globalAlpha = strength;
    ctx.drawImage(glow(color), sx - s / 2, sy - s / 2, s, s);
    if (wave) ctx.globalAlpha = 1;
    if (gl && gl[2]) this.g.light(this.drawX, this.y, gl[3], gl[2], 0.9 * strength);
  }
}

function drawCentered(ctx, img, sx, sy, scale) {
  const w = img.width * scale, h = img.height * scale;
  ctx.drawImage(img, Math.round(sx - w / 2), Math.round(sy - h / 2), Math.round(w), Math.round(h));
}

// ------------------------------------------------------------- enemy fire --

// The foes' shots are drawn over everything, unlit (Game.draw), a quarter bigger than their
// sprites (SHOT_GROW), and scale times that again. Most hit within r of the hero's feet; a
// shot with a reach hits as it is drawn (EnemyShot.touches). Each breaks on a wall but one that
// flies through (through: the Lich's skulls, which he throws as he floats over them, and the Thorn
// Queen's thorns, thrown as she floats), and ends in a burst of its own colours (burst; violet,
// SHOT_BURST, for the rest). Whether it flies through is its kind's, so a boss's that does is a
// kind of its own: a caster of the horde throws one that breaks where his base's would (the
// Thorn Witch's thorn on a crypt's wall, as the Cultist's bolt). An orb (upright) has no heading,
// so it is drawn as it was drawn, never turned: turned a pixel at a time, the Cultist's round orb
// snaps to a white plus on a magenta square, a health pack's mark on a foe's shot, and the crypt's
// fireball to a plus as well.
const SHOT_GROW = 1.25;
// The least of its size a shot of a boss's volley is drawn at, leaving his chest (EnemyShot.bloom).
const BLOOM_LEAST = 0.4;
const SHOT_BURST = [PC.P, PC.i, PC.p];
export const SHOT_LOOK = {
  // In the later waves dozens can converge. Give the core a narrow halo
  // so their combined light doesn't wash out a path through the volley.
  darkbolt: { sprite: 'darkbolt', glow: '#901e47', halo: 16, light: 'purple', radius: 21, brightness: .45,
    scale: 1.5, upright: true, cuttable: true },
  // The Bone King's: tumbling bones with burning gold at the knobs, so they can't hide in the
  // dark or the horde. A sprite of their own size, drawn only the quarter bigger (19 px long), so
  // a ring of them never stacks into a checkerboard of slabs. A bone hits wherever it crosses the
  // hero's body: a bar 9 px either side of its drawn centre, 4 px thick, turning with it.
  bone: { sprite: 'bone', glow: '#feae34', light: 'gold', spin: 14, reach: 9, r: 4 },
  skullbolt: { sprite: 'skullbolt', glow: '#9ee562', light: 'green', through: true, cuttable: true },
  firebolt: { sprite: 'firebolt', glow: '#f77622', light: 'fire', cuttable: true },
  cryptfireball: { sprite: 'fireball', glow: '#f77622', light: 'fire', scale: 1.5, r: 4, upright: true, burst: [PC.o, PC.y, PC.Y], cuttable: true },
  pqc: { sprite: 'copper_disc', glow: '#e4a672', light: 'gold', spin: 16, r: 5, burst: [PC.t, PC.o, PC.Y] },
  // The lord's volley crosses the Ranger's arrows. Keep it distinct at a glance,
  // without throwing three overlapping pools of red light on the trap warnings.
  arrow: { sprite: 'crypt_arrow', glow: '#79132b', light: null, cuttable: true, burst: [PC.r, PC.i, PC.y, PC.Y] },
  // The Survival maps'. The Frost Witch's, in the Cultist's place: his big, slow orb in
  // black ice round a cold heart, spiked with rime, dark enough to read on snow, bursting in ice;
  // upright, so the rime stays on its upper facets.
  iceshard: { sprite: 'iceshard', glow: '#2ce8f5', light: 'cyan', scale: 1.5, upright: true, burst: [PC.w, PC.X, PC.c], cuttable: true },
  // The Thorn Witch's: a thorn off a glowing rosebud, a little smaller than the Cultist's orb (the
  // Queen's, the same thorn, come in rings of sixteen), bursting in petals and leaf; it breaks on a
  // wall as his orb does (she is his recolour, and plays as he does).
  thornbolt: { sprite: 'thornbolt', glow: '#f6757a', light: 'red', scale: 1.25, burst: [PC.i, PC.P, PC.L], cuttable: true },
  // The Thorn Queen's (data/enemies.js thornqueen bolt): the Witch's thorn, but through walls as the
  // Lich's skulls (she fights as he does).
  queenthorn: { sprite: 'thornbolt', glow: '#f6757a', light: 'red', scale: 1.25, through: true, burst: [PC.i, PC.P, PC.L] },
};

// The hero's body as a shot that hits as drawn sees it: an upright bar from 4 to 26 px above
// the feet, 6 px thick (the heroes stand 30 to 38 px tall).
export const HERO_BODY = { foot: 4, top: 26, r: 6 };

// The shortest distance between segments AB and CD (0 where they cross).
function segmentGap(ax, ay, bx, by, cx, cy, dx, dy) {
  const side = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  if (side(ax, ay, bx, by, cx, cy) > 0 !== side(ax, ay, bx, by, dx, dy) > 0 && side(cx, cy, dx, dy, ax, ay) > 0 !== side(cx, cy, dx, dy, bx, by) > 0) return 0;
  const toSeg = (px, py, x1, y1, x2, y2) => {
    const vx = x2 - x1, vy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(px - x1 - t * vx, py - y1 - t * vy);
  };
  return Math.min(toSeg(ax, ay, cx, cy, dx, dy), toSeg(bx, by, cx, cy, dx, dy), toSeg(cx, cy, ax, ay, bx, by), toSeg(dx, dy, ax, ay, bx, by));
}

export class EnemyShot {
  constructor(g, x, y, ang, speed, dmg, kind, opts = {}) {
    this.g = g;
    this.x = x;
    this.y = y;
    this.z = opts.z ?? 8;
    this.vx = Math.cos(ang) * speed;
    this.vy = Math.sin(ang) * speed;
    this.ang = ang;
    this.dmg = dmg;
    this.kind = kind;
    this.look = SHOT_LOOK[kind];
    this.size = SHOT_GROW * (this.look.scale || 1);
    this.r = opts.r ?? this.look.r ?? 3;
    this.life = opts.life ?? 4;
    this.rot = ang; // a tumbling shot sets off end first, along its flight
    this.dead = false;
    this.accel = opts.accel || 0;
    this.homing = opts.homing || 0;
    this.by = opts.by || null; // its shooter's, as the results name it (names.js shotName)
    this.boss = opts.boss || null; // a boss's name alone, for the results' wounds (names.js bossOf)
    this.swept = opts.swept === true; // fast crypt shots test the space crossed, not only the endpoint
    // A crypt lord's shot (Enemy.caster): it tells its shooter, while it is still that foe, when a
    // wall took it (wallShots up one) or when it struck or flew past the hero (back to none).
    this.shooter = opts.shooter || null;
    this.shooterId = this.shooter ? this.shooter.id : 0;
    // A boss's volley (bosses.js ring and fan): the turn from one shot to the next, and how far
    // out from his chest it set off, for how big it is drawn as the volley spreads (bloom).
    this.gap = opts.gap || 0;
    this.x0 = x - Math.cos(ang) * (opts.out || 0);
    this.y0 = y - Math.sin(ang) * (opts.out || 0);
  }

  update(dt) {
    const g = this.g, p = g.player;
    this.life -= dt;
    if (this.homing) {
      const want = Math.atan2(p.y - this.y, p.x - this.x);
      let d = want - this.ang;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.ang += Math.max(-this.homing * dt, Math.min(this.homing * dt, d));
      const sp = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(this.ang) * sp;
      this.vy = Math.sin(this.ang) * sp;
    }
    if (this.accel) {
      const k = 1 + this.accel * dt;
      this.vx *= k;
      this.vy *= k;
    }
    this.rot += (this.look.spin || 0) * dt;
    const steps = this.swept ? Math.max(1, Math.ceil(Math.hypot(this.vx, this.vy) * dt / 4)) : 1;
    const S = this.shooter && this.shooter.id === this.shooterId ? this.shooter : null;
    for (let i = 0; i < steps; i++) {
      this.x += this.vx * dt / steps;
      this.y += this.vy * dt / steps;
      if (g.world.solid(this.x, this.y) && !this.look.through) {
        this.dead = true;
        // Short of him, a wall took it; past him, it was a clean miss.
        if (S) {
          const ax = p.x - this.x0, ay = p.y - this.y0;
          S.wallShots = (this.x - this.x0) * ax + (this.y - this.y0) * ay >= ax * ax + ay * ay ? 0 : S.wallShots + 1;
        }
      }
      if (!this.dead && this.touches(p)) {
        const damage = p.hurt(this.dmg, null, this.by, this.boss, 'projectile');
        if (damage > 0 && this.kind === 'pqc') g.infestCopper();
        if (damage > 0 || !p.untouchable) this.dead = true;
        if (S) S.wallShots = 0;
      }
      if (this.dead) break;
    }
    if (S && !this.dead && this.life <= 0) S.wallShots = 0; // a clean miss past him
    if (this.dead || this.life <= 0) {
      g.particles.burst(this.x, this.y, this.z, 6, this.look.burst || SHOT_BURST, 40, 0.3, 1, P.FADE | P.GLOW, {});
      return false;
    }
    return true;
  }

  // Whether it touches the hero. Most shots: within r of the feet. One with a reach, as it is
  // drawn: a bar `reach` either side of its drawn centre, at its drawn turn, within r of the
  // hero's body (from HERO_BODY.foot to HERO_BODY.top above the feet, HERO_BODY.r thick).
  touches(p) {
    const reach = this.look.reach;
    if (!reach) {
      const rr = this.r + p.r;
      return (p.x - this.x) ** 2 + (p.y - this.y) ** 2 < rr * rr;
    }
    const n = this.look.spin ? 16 : 32, a = (Math.round(((this.look.spin ? this.rot : this.ang) / TAU) * n) / n) * TAU;
    const dx = Math.cos(a) * reach, dy = Math.sin(a) * reach, y = this.y - this.z;
    const d = segmentGap(this.x - dx, y - dy, this.x + dx, y + dy, p.x, p.y - HERO_BODY.top, p.x, p.y - HERO_BODY.foot);
    return d < this.r + HERO_BODY.r;
  }

  // How big it is drawn, of its size, as its volley spreads: a boss's ring or fan sets off all
  // from his chest, and drawn whole there its shots would be one black-outlined knot over him for
  // a third of a second. Drawn no wider than the room between it and the next (its gap, that far
  // out from his chest), the volley opens like a flower, one shot from the first frame. Only a
  // picture: each hits by its full size (touches), from where it set off. One that hits as drawn
  // (reach) is drawn whole.
  bloom() {
    if (!this.gap || this.look.reach) return 1;
    const across = SPR[this.look.sprite].frames[0].h * this.size;
    const d = Math.hypot(this.x - this.x0, this.y - this.y0);
    return Math.min(1, Math.max(BLOOM_LEAST, (d * this.gap) / across));
  }

  draw(ctx, cam) {
    const S = cam.S;
    const f = SPR[this.look.sprite].frames[0];
    const img = this.look.spin ? f.rotated(this.rot, 16) : this.look.upright ? f.c : f.rotated(this.ang, 32);
    drawCentered(ctx, img, (this.x - cam.x) * S, (this.y - this.z - cam.y) * S, S * this.size * this.bloom());
  }

  drawGlow(ctx, cam) {
    if (!this.look.glow) return;
    const S = cam.S, k = this.size;
    const s = (this.look.halo ?? 20) * S * k * this.bloom();
    ctx.drawImage(glow(this.look.glow), (this.x - cam.x) * S - s / 2, (this.y - this.z - cam.y) * S - s / 2, s, s);
    if (this.look.light) this.g.light(this.x, this.y, (this.look.radius ?? 30) * k, this.look.light, this.look.brightness ?? .8);
  }
}
