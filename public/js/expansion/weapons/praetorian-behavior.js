import { weaponSfx } from '../../engine/audio.js';
import { TAU } from '../../engine/util.js';
import { slashFrame } from '../../game/fxsprites.js';
import { recordHeroAttack } from '../../game/hero-animation.js';
import { reachesFeet, reachesBody } from '../../game/hitbox.js';
import { PC, P } from '../../game/particles.js';

const REACH = 33, HEIGHT = 8, CUT_TIME = 0.17, ARC = 0.94, MAX_CUTS = 6, MAX_WIDTH = 18;
const GUARD_RECOVERY = 0.72, GUARD_DURATION_CAP = 0.34, CHARGE_TIME = 1.9;
const STEEL = ['#333951', '#506c8a', '#95b4cb', '#d9ecff'];
const GOLD = ['#5e4350', '#b28042', '#ffc665', '#fff4ca'];

const ahead = (p) => p.face < 0 ? Math.PI : 0;
const cutReach = (w) => Math.min(72, REACH * w.s.area);
// How far he looks for a foe to cut at, by himself or struck by hand (Weapon.reach): a hair past
// the steel's own reach, still inside its lane.
const aimReach = (w) => cutReach(w) + 6;

function targets(w, angle) {
  const { g } = w, p = g.player;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const reach = cutReach(w), width = Math.min(MAX_WIDTH, w.s.width * w.s.area);
  const x = p.x + dx * reach, y = p.y + dy * reach;
  const found = [];
  for (const e of g.grid.foes(p.x, p.y, reach + width)) {
    if (e.dead || e.spawnT > 0.3) continue;
    const ex = e.x - p.x, ey = e.y - p.y;
    if (ex * dx + ey * dy < 0) continue;
    if (!reachesFeet(e, p.x, p.y, x, y, width) &&
        !reachesBody(e, p.x, p.y - HEIGHT, x, y - HEIGHT, width)) continue;
    if (!g.world.lineOfSight(p.x, p.y, e.x, e.y)) continue;
    found.push({ e, distance: ex * ex + ey * ey });
  }
  found.sort((a, b) => a.distance - b.distance);
  return found;
}

// Where the cut goes (the hero himself never turns to it, rule 4): the nearest foe in reach on the
// side he faces, else the nearest on either side, so the pack that follows a walking hero is cut.
function aimFoe(w) {
  const { g } = w, p = g.player, reach = aimReach(w);
  return g.nearestEnemy(p.x, p.y, reach, e => (e.x - p.x) * p.face >= 0 && g.world.lineOfSight(p.x, p.y, e.x, e.y)) ||
    g.nearestEnemy(p.x, p.y, reach, e => g.world.lineOfSight(p.x, p.y, e.x, e.y));
}

function ward(w, state) {
  const { g } = w, p = g.player, guard = state.guard;
  if (!guard || !guard.left || guard.until <= g.clock) return;
  for (const shot of g.eshots) {
    if (shot.dead || shot.life <= 0 || guard.seen.has(shot)) continue;
    const x = shot.x - p.x, y = shot.y - p.y;
    const reach = guard.reach + shot.r;
    const distance = Math.hypot(x, y);
    if (distance > reach || x * guard.dx + y * guard.dy < distance * 0.54) continue;
    if (x * shot.vx + y * shot.vy >= 0 || !g.world.lineOfSight(p.x, p.y, shot.x, shot.y)) continue;
    // Incoming fire empowers the next cut, but weapons never erase an enemy
    // missile. Count each passing shot once while this guard is active.
    guard.seen.add(shot);
    guard.left--;
    state.chargeUntil = g.clock + CHARGE_TIME;
    g.particles.burst(p.x + guard.dx * guard.reach, p.y + guard.dy * guard.reach, shot.z, 7, [PC.Y, PC.w], 45, 0.24, 1, P.FADE | P.GLOW, {});
    weaponSfx(w, 'hit', { pitch: 1.45, pan: guard.dx * 0.22 });
    if (!guard.left) return;
  }
}

function stateFor(w) {
  if (w.shieldward?.world !== w.g.world) {
    w.shieldward = { world: w.g.world, readyAt: 0, chargeUntil: 0, guard: null };
  }
  return w.shieldward;
}

class ShieldwardStroke {
  constructor(w, angle, guard, charged) {
    this.w = w;
    this.angle = angle;
    this.guard = guard;
    this.charged = charged;
    this.reach = cutReach(w);
    this.x = w.g.player.x;
    this.y = w.g.player.y;
    this.t = 0;
  }

  update(dt) {
    this.t += dt;
    const guarding = this.guard?.left > 0 && this.guard.until > this.w.g.clock;
    return !this.dead && (guarding || this.t < CUT_TIME);
  }

  draw(ctx, cam) {
    const { S } = cam, { g } = this.w, p = g.player;
    const cx = (this.x - cam.x) * S, cy = (this.y - HEIGHT - cam.y) * S;
    if (this.t < CUT_TIME) {
      const frame = Math.min(5, Math.floor(this.t / CUT_TIME * 6));
      const art = slashFrame(this.reach, ARC, Math.round(this.angle / TAU * 32), frame, 6, this.charged ? GOLD : STEEL);
      const w = art.width * S, h = art.height * S;
      ctx.drawImage(art, Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h));
      // The bright spine shows the narrow damaging lane. The slash stays at
      // its release point; walking away must not drag an already landed hit.
      if (frame < 3) {
        const dx = Math.cos(this.angle), dy = Math.sin(this.angle);
        ctx.fillStyle = this.charged ? '#fff4ca' : '#d9ecff';
        for (let d = 6; d <= this.reach; d++) {
          ctx.fillRect(Math.round(cx + dx * d * S), Math.round(cy + dy * d * S), S, 2 * S);
        }
      }
    }
    if (!(this.guard?.left > 0 && this.guard.until > g.clock)) return;
    const radius = this.guard.reach;
    for (let i = -4; i <= 4; i++) {
      const angle = this.angle + i * 0.24;
      const x = Math.round((p.x - cam.x + Math.cos(angle) * radius) * S);
      const y = Math.round((p.y - HEIGHT - cam.y + Math.sin(angle) * radius) * S);
      ctx.fillStyle = i % 2 ? '#95b4cb' : '#3c5275';
      ctx.fillRect(x, y - S, 2 * S, 3 * S);
    }
  }
}

export default {
  reach: aimReach,
  tick(w) {
    if (w.shieldward) ward(w, stateFor(w));
  },
  fire(w) {
    const { g, s } = w, p = g.player, state = stateFor(w);
    const first = w.hand ? null : aimFoe(w);
    const angle = w.hand ? p.strikeAng : first ? Math.atan2(first.y - p.y, first.x - p.x) : ahead(p);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const charged = state.chargeUntil > g.clock;
    state.chargeUntil = 0;
    let guard = null;
    if (g.clock >= state.readyAt) {
      state.readyAt = g.clock + GUARD_RECOVERY;
      state.guard = guard = {
        dx, dy, left: s.guard, seen: new Set(), reach: Math.min(40, 26 * s.area),
        until: g.clock + Math.min(GUARD_DURATION_CAP, s.dur),
      };
      ward(w, state);
    }
    p.swing(angle);
    recordHeroAttack(w, angle);
    weaponSfx(w, 'slash', { pitch: charged ? 1.12 : 0.88, pan: dx * 0.22 });
    g.effects.push(new ShieldwardStroke(w, angle, guard, charged));
    lane(w, angle, s.dmg * (charged ? 1 + s.reprisal : 1));
    if (w.hand) return;
    // The backcut (outside a crypt): the nearest foe on his other side takes a plain cut down its
    // own lane, so the ring behind him is cut too. He does not turn (rule 4).
    const back = g.nearestEnemy(p.x, p.y, aimReach(w), e =>
      (e.x - p.x) * dx + (e.y - p.y) * dy < 0 && g.world.lineOfSight(p.x, p.y, e.x, e.y));
    if (!back) return;
    const backAngle = Math.atan2(back.y - p.y, back.x - p.x);
    g.effects.push(new ShieldwardStroke(w, backAngle, null, false));
    lane(w, backAngle, s.dmg);
  },
};

// Every foe in the lane along angle, nearest first, up to the budget of those it leaves standing;
// a box in the lane is struck too and uses up none of it.
function lane(w, angle, damage) {
  const { g, s } = w, dx = Math.cos(angle), dy = Math.sin(angle);
  let left = Math.min(MAX_CUTS, s.amount + 1);
  for (const { e } of targets(w, angle)) {
    if (!e.prop && !left) continue;
    const kb = e.boss || e.elite || e.lord ? 0 : s.kb;
    g.hitEnemy(e, damage, { w, kb, kx: dx, ky: dy });
    if (!e.prop && !e.dead) left--; // a foe the cut kills does not use up the budget
  }
}
