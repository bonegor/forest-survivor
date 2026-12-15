// The horde's pressure kinds: a few of each in the later pockets (data/waves.js), each asking the
// hero to move another way, each told by its look before it does anything:
// - Bloater: bursts where it dies into a cloud of gas that bites whoever stands in it (GAS), so a
//   blade swung at it in the crowd costs; kill it from afar, or step out.
// - Shieldbearer: its tower shield takes `def.shield` of every blow that comes from the hero's side of
//   it (a blow's push, o.kx/ky, away from him); one from behind or without a push (a pierce, a burst
//   from beside it, a bolt from the sky) comes through whole.
// - Shaman: every `rally.every` s the horde about it (`rally.r`) runs `rally.haste` times as fast for
//   `rally.dur` s and mends `rally.heal` of its health: the one to kill first.
// - Gem Eater: runs for the soul gems lying within `eats.r` of it, eats them (swelling, GLUTTON, the
//   gem it holds shown over its head), and gives back what it ate as one gem where it falls (no
//   more: the horde drops only soul gems, the odd coin and fury orbs).
// The map kinds stand for none of them: every map's night has these four as they are.
import { faceAlong } from './facing.js';
import { sfx } from '../engine/audio.js';
import { buildSprite } from '../engine/sprites.js';
import { Ring } from './effects.js';
import { discSprite, groundRing } from './fxsprites.js';
import { PC, P } from './particles.js';
import { rand } from '../engine/util.js';

export const GAS = { r: 34, dur: 4, dmg: 4, tick: 0.5, grow: 0.3, arm: 0.5 };

// A foe the player can see, or nearly (the camera and 40 px about it, as hazards/gusts.js inView):
// only then is a Shaman's rally or a Gem Eater's gulp heard, so the ones off the screen don't fill
// the night.
const nearView = (c, e) => {
  return !!c && e.x > c.x - 40 && e.x < c.x + c.W + 40 && e.y > c.y - 40 && e.y < c.y + c.H + 40;
};
const panOf = (g, e) => Math.max(-1, Math.min(1, (e.x - g.player.x) / 200));
// What the two AIs return: a heading and a share of the monster's own speed. The one triple is
// reused by the next call, so Enemy.update reads it at once and never keeps it (as enemies.js AIM).
const AIM = [0, 0, 0];
// The foes about a rallying Shaman (shamanAI), reused: the rally only hastes and mends them, so
// nothing in its loop queries the grid again.
const NEAR = [];
function aim(d, k) {
  AIM[0] = d[0];
  AIM[1] = d[1];
  AIM[2] = k;
  return AIM;
}

// ------------------------------------------------------------------ bloater --

const GAS_COLORS = ['#9ee562', '#63c74d', '#3e8948'];

// Different silhouettes before and after the first bite. Both keep their
// ink outline in snow, sand and the dark, even with particles switched off.
let warningArt, poisonArt;
function gasSign(forming) {
  if (forming) return warningArt ??= buildSprite('gasWarning', { burst: false, frames: [[
    'YYY', 'wYY', 'YYY', 'YYY', '.y.', '...', '.Y.',
  ]] }).frames[0].c;
  return poisonArt ??= buildSprite('gasSkull', { burst: false, frames: [[
    '...lllll...', '.llwwwwwll.', '.lwwwwwwll.', 'lwwwlllllll', 'llkkklkkkll',
    'LlkkklkkklL', 'LlkklllkklL', '.elllkllle.', '...lklkl...', '...LkLkL...',
  ]] }).frames[0].c;
}

function centered(ctx, img, x, y, S) {
  const w = Math.round(img.width * S), h = Math.round(img.height * S);
  ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}

// A Bloater's gas where it burst (Game.killEnemy): grows over GAS.grow s, lies GAS.dur s; the hero in
// it is bitten every GAS.tick s (GAS.dmg as the night's monsters' blows grow), the first time only
// once it has swelled GAS.arm s (drawn paler till then), so a kill in sword reach can be stepped out
// of before it bites. No monster minds it.
export class Gas {
  constructor(g, x, y) {
    const warning = Math.max(g.diff.gasWarning || 0, GAS.arm);
    Object.assign(this, { g, x, y, t: 0, hitT: warning });
    // Same visible hazard description read by the bot as for a boss's Telegraph.
    this.o = { shape: 'circle', x, y, r: GAS.r, dur: warning };
  }

  update(dt) {
    const g = this.g, p = g.player;
    this.t += dt;
    this.hitT -= dt;
    const r = GAS.r * Math.min(1, this.t / GAS.grow);
    // Its clock rests only on a breath that landed: one refused by his grace or a dodge is tried
    // again the next frame, not lost for the whole tick.
    // On Normal overlapping clouds read as one pool. They share the gas
    // interval without granting extra immunity to monsters or their shots.
    const shared = g.diff.id === 'easy';
    if (this.hitT <= 0 && !(shared && p.gasUntil > g.clock) &&
        Math.hypot(p.x - this.x, (p.y - this.y) / 0.8) < r + p.r &&
        p.hurt(GAS.dmg * g.dmgScale, null, "a Bloater's gas") > 0) {
      this.hitT = GAS.tick;
      if (shared) p.gasUntil = g.clock + GAS.tick;
    }
    if (Math.random() < 6 * dt) g.particles.emit(this.x + rand(-r, r), this.y + rand(-r, r) * 0.8, 2, 0, -6, 0, 1, 1, PC.l, P.GLOW | P.FADE, 0);
    return this.t < GAS.dur;
  }

  drawGround(ctx, cam) {
    const S = cam.S, r = GAS.r * Math.min(1, this.t / GAS.grow), k = Math.min(1, (GAS.dur - this.t) / 0.8);
    const img = discSprite(Math.max(2, r), GAS_COLORS, 0.6);
    ctx.globalAlpha = (this.t < this.o.dur ? 0.19 : 0.38) * k;
    ctx.drawImage(img, (this.x - cam.x) * S - (img.width * S) / 2, (this.y - cam.y) * S - (img.height * S * 0.8) / 2, img.width * S, img.height * S * 0.8);
    ctx.globalAlpha = 1;
  }

  drawThreat(ctx, cam) {
    // Keep the boundary legible above bodies and dropped gems. On Normal show
    // the whole footprint while it forms, then change colour when it can bite.
    const forming = this.t < this.o.dur, r = GAS.r, ry = Math.round(r * 0.8);
    if (!nearView(cam, this)) return;
    const S = cam.S, x = (this.x - cam.x) * S, y = (this.y - cam.y) * S;
    const k = Math.min(1, (GAS.dur - this.t) / 0.65);
    ctx.globalAlpha = 0.58 * k;
    centered(ctx, groundRing(r + 1, ry + 1, '#181425', 3), x, y, S);
    ctx.globalAlpha = 0.9 * k;
    centered(ctx, groundRing(r, ry, forming ? '#fee761' : '#9ee562'), x, y, S);
    // The thin wave meets the rim at the instant the gas becomes harmful.
    if (forming) {
      const rx = Math.round(3 + (r - 3) * this.t / this.o.dur);
      ctx.globalAlpha = 0.65;
      centered(ctx, groundRing(rx, Math.round(0.8 * rx), '#fee761'), x, y, S);
    }
    ctx.globalAlpha = k;
    centered(ctx, gasSign(forming), x, y - ry * S, S);
    ctx.globalAlpha = 1;
  }
}

// --------------------------------------------------------------- shieldbearer --

// The first block commits the bearer to that side long enough to circle
// around it. More hits never refresh the timer. Enemy.data resets on reuse.
export const GUARD_TIME = 0.9;

export function braceShield(e, p) {
  const d = e.data;
  if (d.guardUntil > e.life) return;
  const x = e.x - p.x, y = e.y - p.y, distance = Math.hypot(x, y);
  if (!distance) return;
  d.guardX = x / distance;
  d.guardY = y / distance;
  d.guardUntil = e.life + GUARD_TIME;
  e.face = faceAlong(e.face, -x, -y);
}

// The push gives the direction of an incoming blow, except for a bolt
// from above whose random kick only determines where the foe lands.
export function shieldTakes(e, o, p) {
  const k = e.def.shield;
  if (!k || o.overhead || !(o.kx || o.ky)) return 1;
  const d = e.data, x = o.kx || 0, y = o.ky || 0, len = Math.hypot(x, y);
  if (d.guardUntil > e.life) return x * d.guardX + y * d.guardY > 0.5 * len ? 1 - k : 1;
  const hx = e.x - p.x, hy = e.y - p.y;
  return x * hx + y * hy > 0.5 * len * Math.hypot(hx, hy) ? 1 - k : 1;
}

// ------------------------------------------------------------------ shaman --

// A Shaman: it walks at the hero as any walker, and every rally.every s rallies the horde about it.
export function shamanAI(e, dt) {
  const g = e.g, R = e.def.rally;
  e.data.rallyT ??= rand(0.5, R.every); // rolled before the frozen check: seeded tests replay it
  // Frozen or stunned it neither rallies nor counts down: no rally bursts out of an ice block, as no
  // frozen caster's spell does.
  if (e.freezeT > 0 || e.stunT > 0) return [0, 0, 0];
  e.data.rallyT -= dt;
  if (e.data.rallyT <= 0) {
    e.data.rallyT = R.every;
    const near = g.grid.foes(e.x, e.y, R.r, NEAR);
    for (let i = 0; i < near.length; i++) {
      const f = near[i];
      // Never the Gilded Thief (always catchable: at least a fifth slower than the slowest hero)
      // nor a sleeper.
      if (f.dead || f.prop || f.boss || f.lord || f.elite || f.sealed || f.def.rally || f.def.ai === 'flee' || f.sleeping || f.dormant || Math.hypot(f.x - e.x, f.y - e.y) > R.r) continue;
      f.hasteT = Math.max(f.hasteT, R.dur);
      f.hasteK = R.haste;
      f.hp = Math.min(f.maxHp, f.hp + f.maxHp * R.heal);
    }
    g.effects.push(new Ring(g, e.x, e.y, 6, R.r, 0.5, '#9ee562', false, 2));
    // Its own grunts (engine/audio.js rally), not the hero's heal chime, and only from one he can
    // see.
    if (nearView(g.cam, e)) sfx('rally', { pan: panOf(g, e) });
  }
  return aim(g.world.steer(e, g.player), 1);
}

// ---------------------------------------------------------------- gem eater --

// A Gem Eater: at the nearest soul gem within eats.r if there is one, a little quicker (eats.pace),
// eating it on reaching it; else at the hero. It looks over every pickup each frame, so a gem as far
// as the nearest one so far on either axis alone is passed over before its distance is taken (that
// can't be nearer: the same gem is chosen, in the same order).
// It swells as it eats, so the fat one in a pack is the one to chase: its size (Enemy.resize:
// drawn, struck, its height) grows by the square root of the soul gems' worth in it over `per`, at
// most `most` again (half again at 900), its touch (r) its own still; each bite a gulp (a squash).
// What it ate shows over its head (enemies.js EATEN).
export const GLUTTON = { per: 60, most: 0.5 };
const TO = { x: 0, y: 0 };
export function gemEaterAI(e, dt) {
  const g = e.g, E = e.def.eats, list = g.pickups, ex = e.x, ey = e.y;
  if (e.freezeT > 0 || e.stunT > 0) return [0, 0, 0]; // frozen or stunned, it eats nothing
  let best = null, bd = E.r;
  for (let i = 0; i < list.length; i++) {
    const pk = list[i];
    if (pk.dead || pk.kind !== 'gem' || pk.pulled) continue;
    const dx = pk.x - ex, dy = pk.y - ey;
    if (dx >= bd || -dx >= bd || dy >= bd || -dy >= bd) continue;
    const d = Math.hypot(dx, dy);
    if (d < bd) {
      best = pk;
      bd = d;
    }
  }
  if (best && bd < e.r + 4) {
    best.dead = true;
    e.ate += best.value;
    e.data.size ??= e.scale; // its size as it came
    e.resize(e.data.size * (1 + Math.min(GLUTTON.most, Math.sqrt(e.ate) / GLUTTON.per)));
    e.squash = 1;
    // Its own gulp (engine/audio.js), not the hero's gem ding, and only from one he can see.
    if (nearView(g.cam, e)) sfx('gulp', { pan: panOf(g, e) });
  }
  if (!best) return aim(g.world.steer(e, g.player), 1);
  TO.x = best.x;
  TO.y = best.y;
  return aim(g.world.steer(e, TO), E.pace);
}
