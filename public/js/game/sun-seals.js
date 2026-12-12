// Three short detours before the Lich on Normal Sunscorch. The seals belong
// to the surface, so entering a crypt leaves both their places and their clock
// behind. Following them is optional. No drops, combat rolls or save fields.
import { sfx } from '../engine/audio.js';
import { buildSprite } from '../engine/sprites.js';
import { TAU } from '../engine/util.js';
import { Ring } from './effects.js';

export const SUN_SEALS = {
  at: [72, 136, 230], seconds: 14, reach: 15, heal: 0.3, protection: 25, wave: 100,
};

function canWalk(world, from, x, y, r) {
  const dx = x - from.x, dy = y - from.y, steps = Math.ceil(Math.hypot(dx, dy) / r);
  for (let i = 1; i < steps; i++) {
    if (!world.open(from.x + dx * i / steps, from.y + dy * i / steps, r)) return false;
  }
  return true;
}

// Give the first seal to the way the hero is walking. Spread the others around
// him, bending the triangle along a cliff if necessary. Check the walk from
// the hero and along each link, so he can take them in any order.
export function sealSites(world, p, round) {
  const sites = [], radius = 58 + 10 * round;
  for (let i = 0; i < 3; i++) {
    const aim = p.aim + i * TAU / 3;
    for (let k = 0; k < 48; k++) {
      const step = k % 24, angle = aim + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * TAU / 24;
      const r = k < 24 ? radius : 42;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const x = p.x + dx * r, y = p.y + dy * r;
      if (sites.some(s => Math.hypot(s.x - x, s.y - y) < 40)) continue;
      if (!world.open(x, y, 10) || world.patchDepth(x, y) > -8) continue;
      if (!canWalk(world, p, x, y, p.r) || sites.some(s => !canWalk(world, s, x, y, p.r))) continue;
      sites.push({ x, y, lit: false });
      break;
    }
  }
  return sites.length === 3 ? sites : null;
}

export class SunSeals {
  constructor() {
    this.next = 0;
    this.retry = 0;
    this.sites = null;
    this.missed = false;
    this.heals = new Map();
  }

  // The caravan also tends small wounds as the hero grows. Remember each
  // gain separately for the cards, even when one gem grants several levels.
  rally(p) {
    const level = p.level;
    if (level < 5 || level > 25 || level % 5 || this.heals.has(level)) return 0;
    const healed = p.heal(p.maxHp * 0.2, true);
    this.heals.set(level, healed);
    return healed;
  }

  // The developer clock skips missed encounters, just as it skips swarms.
  seek(time) {
    this.next = SUN_SEALS.at.filter(t => t <= time).length;
    this.retry = 0;
    this.sites = null;
    this.missed = false;
  }

  update(g) {
    const p = g.player, now = g.time, S = SUN_SEALS;
    if (!this.sites) {
      const due = S.at[this.next];
      if (due == null || now < due || now < this.retry) return;
      if (now >= due + S.seconds) {
        this.next++;
        return;
      }
      if (g.hintsHeld) return;
      this.sites = sealSites(g.world, p, this.next);
      if (!this.sites) {
        this.retry = now + 0.5;
        return;
      }
      this.next++;
      this.count = 0;
      this.start = now;
      this.end = now + S.seconds;
      sfx('sunrise');
    }
    if (now >= this.end) {
      this.missed = this.count < 3;
      this.sites = null;
      return;
    }
    if (this.count === 3) return;
    for (const s of this.sites) {
      if (s.lit || Math.hypot(s.x - p.x, s.y - p.y) > S.reach) continue;
      s.lit = true;
      this.count++;
      g.effects.push(new Ring(g, s.x, s.y, 3, 26, 0.36, '#fee761'));
      if (this.count < 3) {
        sfx('sunseal', { size: this.count });
        continue;
      }
      this.healed = p.heal(p.maxHp * S.heal, true);
      this.missed = false;
      p.addBuff('protection', S.protection);
      g.pushback(p.x, p.y, S.wave, 320);
      g.effects.push(new Ring(g, p.x, p.y, 8, S.wave, 0.65, '#2ce8f5', false, 3));
      sfx('suncrown');
      this.end = now + 2.4;
    }
  }

  // Only one edge arrow, to the nearest unlit seal.
  nearest(p) {
    let best = null, dist = Infinity;
    for (const s of this.sites) {
      if (s.lit) continue;
      const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
      if (d < dist) {
        best = s;
        dist = d;
      }
    }
    return best;
  }

  // The links lie on the sand, under the horde. Gold joins two lit seals.
  drawGround(ctx, c, time) {
    const S = c.S, px = Math.max(1, Math.round(S));
    for (let i = 0; i < 3; i++) {
      const a = this.sites[i], b = this.sites[(i + 1) % 3];
      const live = a.lit && b.lit;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (live ? 2 : 6));
      ctx.globalAlpha = this.alpha(time) * (live ? 0.95 : 0.65);
      for (let k = 1; k < n; k++) {
        const x = Math.round((a.x - c.x + (b.x - a.x) * k / n) * S);
        const y = Math.round((a.y - c.y + (b.y - a.y) * k / n) * S);
        ctx.fillStyle = live ? '#733e39' : '#262b44';
        ctx.fillRect(x - px, y - px, px * 2, px * 2);
        ctx.fillStyle = live ? '#fee761' : '#2ce8f5';
        ctx.fillRect(x, y - px, px, px);
      }
    }
    // A spent seal no longer covers creatures that step on it.
    ctx.globalAlpha = this.alpha(time);
    for (const s of this.sites) if (s.lit) {
      const img = sealArt(true);
      ctx.drawImage(img, Math.round((s.x - c.x - img.width / 2) * S), Math.round((s.y - c.y - img.height / 2) * S),
        Math.round(img.width * S), Math.round(img.height * S));
    }
    ctx.globalAlpha = 1;
  }

  alpha(time) {
    return Math.max(0, Math.min(1, (time - this.start) * 5, (this.end - time) * (this.count === 3 ? 0.6 : 2)));
  }

  // The sun floats over its shadow until touched. The gold impression stays
  // on the ground, so the two states differ in silhouette as well as colour.
  draw(ctx, c, time) {
    const S = c.S, t = time - this.start, px = Math.max(1, Math.round(S));
    ctx.globalAlpha = this.alpha(time);
    for (const s of this.sites) {
      if (s.lit) continue;
      const x = Math.round((s.x - c.x) * S), y = Math.round((s.y - c.y) * S);
      const img = sealArt(false), w = Math.round(img.width * S), h = Math.round(img.height * S);
      ctx.fillStyle = '#3e2731';
      ctx.fillRect(x - Math.round(6 * S), y, Math.round(13 * S), Math.round(2 * S));
      ctx.fillStyle = '#9ee7ff';
      ctx.fillRect(x - Math.round(4 * S), y, Math.round(9 * S), px);
      const lift = Math.round((13 + 2 * Math.sin(t * 4)) * S);
      ctx.drawImage(img, x - Math.round(w / 2), y - Math.round(h / 2) - lift, w, h);
      // Small motes rise past the tips of the sun. No random draws per frame.
      for (let i = 0; i < 4; i++) {
        const u = (t + i / 4) % 1;
        const mx = x + Math.round((i % 2 ? 1 : -1) * (10 + 3 * Math.sin(u * 5 + i)) * S);
        const my = y - Math.round((5 + 21 * u) * S);
        ctx.fillStyle = i % 2 ? '#ffffff' : '#fee761';
        ctx.fillRect(mx, my, px, px);
        if (u > 0.35 && u < 0.55) {
          ctx.fillRect(mx - px, my, 3 * px, px);
          ctx.fillRect(mx, my - px, px, 3 * px);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}

let sun, mark;
function sealArt(lit) {
  if (lit) return mark ??= buildSprite('litSeal', { burst: false, frames: [[
    '....yYYYy....', '..YYymmmmyY..', '.YmmmYmYmmmY.', 'YymYYYYYYYmyY',
    '.ymmmYmYmmmy.', '..ByymmmmyB..', '....ByyyB....',
  ]] }).frames[0].c;
  return sun ??= buildSprite('sunSeal', { burst: false, frames: [[
    '.........Y.........', '.........Y.........', '........yYy........',
    '...Y....yYy....Y...', '....YY..YYY..YY....', '....yYYYwwwYYYy....',
    '.....YYwcccwYY.....', '.....YwcuXucwY.....', '..yyYwcucwcucwYyy..',
    'YYYYYwcXwwwXcwYYYYY',
    '..yyYwcucwcucwYyy..', '.....YwcuXucwY.....', '.....yYYcccYYy.....',
    '....yyYYYYYYYyy....', '....yy..YyY..yy....', '...y....yYy....y...',
    '........yYy........', '.........y.........', '.........y.........',
  ]] }).frames[0].c;
}
