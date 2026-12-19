// The landed lash keeps its collision path in world space.
import { weaponSfx } from '../engine/audio.js';
import { heroSprite } from '../engine/sprites.js';
import { reachesBody, reachesFeet } from './hitbox.js';
import { recordHeroAttack } from './hero-animation.js';
import { nearbyWeaponProp } from './weapon-targets.js';

const HEIGHT = 18, DURATION = 0.22;
export const whipReach = w => Math.min(100, 48 * w.s.area);

// The merchant can keep one clay seal open. Remember the creature's id as
// well as its pooled object, so a newly spawned enemy cannot inherit a debt.
class CopperSeal {
  constructor(g, foe) {
    this.g = g;
    this.foe = foe;
    this.id = foe.id;
    this.world = g.world;
    this.until = g.clock + 2.5;
  }
  active() {
    return !this.dead && this.g.world === this.world && this.g.clock < this.until &&
      !this.foe.dead && this.foe.id === this.id;
  }
  update() {
    if (this.active()) return true;
    if (this.g.copperSeal === this) this.g.copperSeal = null;
    return false;
  }
  draw(ctx, cam) {
    if (!this.active() || !this.g.inView(this.foe)) return;
    const { S } = cam;
    const x = Math.round((this.foe.x - cam.x) * S);
    const y = Math.round((this.foe.y - cam.y - this.foe.h - 5) * S);
    ctx.fillStyle = '#57332f'; ctx.fillRect(x - 4 * S, y - 3 * S, 8 * S, 6 * S);
    ctx.fillStyle = '#b86f50'; ctx.fillRect(x - 3 * S, y - 2 * S, 6 * S, 4 * S);
    ctx.fillStyle = '#ffd6a0'; ctx.fillRect(x - 2 * S, y - S, 3 * S, S); ctx.fillRect(x, y, S, 2 * S);
  }
}

export function privateCopperDamage(disc, foe) {
  const { g } = disc, seal = g.copperSeal;
  if (!seal || seal.foe !== foe || !seal.active()) return disc.dmg;
  if (g.player.dead || (g.inCrypt && !g.world.lineOfSight(g.player.x, g.player.y, foe.x, foe.y))) return disc.dmg;
  seal.dead = true;
  g.copperSeal = null;
  return disc.dmg * 1.5;
}

export class MerchantLash {
  constructor(w, angle, seals = true) {
    this.w = w;
    this.t = 0;
    this.sealed = !seals; // a backlash leaves the seal to the forward lash
    const p = w.g.player, reach = whipReach(w), dx = Math.cos(angle), dy = Math.sin(angle);
    this.dx = dx; this.dy = dy;
    // Keep the landed blow in world space; walking cannot drag it into new foes.
    this.x = p.x; this.y = p.y;
    this.points = [[0, 0], [reach * .28, -5], [reach * .58, -3], [reach, 0]]
      .map(([along, side]) => [p.x + dx * (along + 4) - dy * side, p.y + dy * (along + 4) + dx * side]);
    this.hit = new Set();
    this.strike();
  }

  draw(ctx, cam) {
    const { S } = cam, fade = Math.max(0, 1 - this.t / DURATION);
    const p = this.w.g.player, short = heroSprite(p)?.whipDrawReach;
    // In a crypt the hero's own lash frames (whipDrawReach) carry the complete loop on the moving
    // wrist. The open-field automatic weapon needs its own visual cue.
    if (short && this.w.g.inCrypt) return;
    let points = this.points;
    if (short) {
      // The coiled leather only rolls a few links past the hand. Its opening
      // curl folds back toward the wrist as the actor gathers the next loop.
      const x = p.x - 6 * p.face, y = p.y, reach = short * (.4 + .6 * fade);
      points = [[0,0],[.4,-2],[.76,-1],[1,1],[.84,3]].map(([u,side]) => [
        x + this.dx * reach * u - this.dy * side, y + this.dy * reach * u + this.dx * side,
      ]);
    }
    ctx.save();
    ctx.globalAlpha = fade;
    // Native integer clusters, a dark core and copper edge, no smooth strokes.
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let j = 0; j <= steps; j++) {
        const x = Math.round(ax + (bx - ax) * j / steps - cam.x) * S;
        const y = Math.round(ay + (by - ay) * j / steps - HEIGHT - cam.y) * S;
        ctx.fillStyle = '#4a2c29';
        if (short) ctx.fillRect(x, y, S, 2 * S);
        else ctx.fillRect(x - S, y - S, 3 * S, 3 * S);
        ctx.fillStyle = this.w.evolved ? '#feae34' : '#c28569'; ctx.fillRect(x, y, S, S);
      }
    }
    if (!short && this.t < .1) {
      const [tx, ty] = this.points.at(-1), x = Math.round(tx - cam.x) * S, y = Math.round(ty - HEIGHT - cam.y) * S;
      ctx.fillStyle = '#ead4aa'; ctx.fillRect(x - 3 * S, y, 7 * S, S); ctx.fillRect(x, y - 3 * S, S, 7 * S);
    }
    ctx.restore();
  }
  strike() {
    const { w } = this, { g } = w, radius = 7 * Math.min(2, w.s.area);
    let claimant = null, farthest = -Infinity;
    for (const e of g.grid.foes(this.x, this.y, whipReach(w) + 12)) {
      if (e.dead || this.hit.has(e.id) || e.spawnT > .3 || !g.inView(e)) continue;
      if (!g.world.lineOfSight(this.x, this.y, e.x, e.y)) continue;
      let contact = false;
      for (let i = 1; i < this.points.length && !contact; i++) {
        const [ax, ay] = this.points[i - 1], [bx, by] = this.points[i];
        contact = reachesBody(e, ax, ay - HEIGHT, bx, by - HEIGHT, radius) || reachesFeet(e, ax, ay, bx, by, radius);
      }
      if (!contact) continue;
      this.hit.add(e.id);
      g.hitEnemy(e, w.s.dmg, { w, type: 'normal', kb: w.s.kb, kx: this.dx, ky: this.dy });
      const along = (e.x - this.x) * this.dx + (e.y - this.y) * this.dy;
      if (!e.dead && !e.prop && along > farthest) { claimant = e; farthest = along; }
    }
    if (!this.sealed && claimant) {
      this.sealed = true;
      if (g.copperSeal) g.copperSeal.dead = true;
      g.copperSeal = new CopperSeal(g, claimant);
      g.effects.push(g.copperSeal);
    }
  }

  update(dt) {
    this.t += dt;
    if (this.t < .09) this.strike();
    return !this.dead && this.t < DURATION;
  }
}

export const MERCHANT_WHIP = {
  // The real reach grows with area; the default getter in Weapon adds aim slack.
  fire(w) {
    const { g } = w, p = g.player;
    const target = g.nearestEnemy(p.x, p.y, whipReach(w), e => g.inView(e) && g.world.lineOfSight(p.x, p.y, e.x, e.y)) || nearbyWeaponProp(w, whipReach(w));
    if (!target && !w.hand) return false;
    const angle = w.hand ? p.strikeAng : Math.atan2(target.y - p.y, target.x - p.x);
    recordHeroAttack(w, angle);
    g.effects.push(new MerchantLash(w, angle));
    // The backlash (outside a crypt): the nearest foe on his other side is cracked as well, so the
    // first wave cannot close in on his flank while the lash is out front. He does not turn.
    if (!w.hand) {
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const back = g.nearestEnemy(p.x, p.y, whipReach(w), e => (e.x - p.x) * dx + (e.y - p.y) * dy < 0 &&
        g.inView(e) && g.world.lineOfSight(p.x, p.y, e.x, e.y));
      if (back) g.effects.push(new MerchantLash(w, Math.atan2(back.y - p.y, back.x - p.x), false));
    }
    weaponSfx(w, 'slash', { pitch: w.evolved ? 1.3 : 1.55 });
  },
};
