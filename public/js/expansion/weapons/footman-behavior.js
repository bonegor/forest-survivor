import { weaponSfx } from '../../engine/audio.js';
import { TAU } from '../../engine/util.js';
import { stunFoe } from '../../game/effects.js';
import { slashFrame } from '../../game/fxsprites.js';
import { reachesBody, reachesFeet } from '../../game/hitbox.js';
import { recordHeroAttack } from '../../game/hero-animation.js';

const CUT_REACH = 34, CUT_HEIGHT = 7, CUT_TIME = 0.16;
// The shock's reach and how many more foes than the weapon's amount it can wound (survivors only:
// one it kills is free). 27 px and two more until 23 November 2026, when a rank of rats a step deep
// soaked it up and the Footman fell to the opening swarm in half his runs.
const SHOCK_REACH = 36, SHOCK_MORE = 4, SHOCK_TIME = 0.23, SHOCK_DELAY = 0.11;
// The shock's sector: SHOCK_ARC at shock 1, each 0.1 of the weapon's shock (its levels) adding
// 0.175 rad and a tenth to its reach, at most MAX_SHOCK_ARC.
// CUT_ARC: the steel's arc, as drawn and as it strikes (0.9 rad, the lead foe alone, until the
// second balance round of 23 November 2026); SWEEP_SHARE: what the foes beside the lead take of a
// blow.
const CUT_ARC = 1.3, SHOCK_ARC = 2.25, MAX_SHOCK_ARC = 2.9, SWEEP_SHARE = 0.58;
const STEEL = ['#575c74', '#8397a5', '#c0cbdc', '#e8f4ff'];
const BRONZE = ['#683e34', '#b87848', '#f5bf72', '#fff1cb'];

const ahead = (p) => p.face < 0 ? Math.PI : 0;
const enemy = (e) => !e.dead && !e.prop && e.spawnT <= 0.3;
// How far he looks for a foe to cut at, by himself or struck by hand (Weapon.reach): a hair past
// the steel's own reach, still well inside its lane.
const aimReach = (w) => CUT_REACH * w.s.area + 6;

function leadTarget(w, ang) {
  const { g, s } = w, p = g.player;
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const reach = CUT_REACH * s.area, halfWidth = 10 * s.area;
  const endX = p.x + dx * reach, endY = p.y + dy * reach;
  let first = null, closest = Infinity;
  for (const e of g.grid.foes(p.x, p.y, reach + halfWidth)) {
    if (!enemy(e)) continue;
    const x = e.x - p.x, y = e.y - p.y, distance = x * x + y * y;
    if (distance >= closest || x * dx + y * dy < 0) continue;
    if (!reachesFeet(e, p.x, p.y, endX, endY, halfWidth)
      && !reachesBody(e, p.x, p.y - CUT_HEIGHT, endX, endY - CUT_HEIGHT, halfWidth)) continue;
    if (!g.world.lineOfSight(p.x, p.y, e.x, e.y)) continue;
    first = e;
    closest = distance;
  }
  return first;
}

// Crates are collateral, never the lead target: they neither steal the
// first-foe cut nor create the creature-triggered rank shock.
function breakCutProps(w, ang) {
  const { g, s } = w, p = g.player, reach = CUT_REACH * s.area;
  const x = p.x + Math.cos(ang) * reach, y = p.y + Math.sin(ang) * reach;
  for (const e of g.grid.foes(p.x, p.y, reach + 10 * s.area)) {
    if (e.dead || !e.prop || !g.world.lineOfSight(p.x, p.y, e.x, e.y)) continue;
    if (reachesFeet(e, p.x, p.y, x, y, 10 * s.area) ||
        reachesBody(e, p.x, p.y - CUT_HEIGHT, x, y - CUT_HEIGHT, 10 * s.area)) {
      g.hitEnemy(e, s.dmg, { w });
    }
  }
}

function drawCut(ctx, cam, x, y, radius, arc, ang, progress, palette) {
  const angleIndex = Math.round(ang / TAU * 32);
  const frame = Math.min(5, Math.floor(progress * 6));
  const image = slashFrame(radius, arc, angleIndex, frame, 6, palette);
  const w = image.width * cam.S, h = image.height * cam.S;
  const sx = Math.round((x - cam.x) * cam.S - w / 2);
  const sy = Math.round((y - cam.y) * cam.S - h / 2);
  ctx.drawImage(image, sx, sy, Math.round(w), Math.round(h));
}

// A single impact through the lead foe's rank. The source ID is captured before it can
// die and its pooled object can be reused. Each other foe can take at most one shock hit.
class RankShock {
  constructor(w, first, ang) {
    this.w = w;
    this.sourceId = first.id;
    this.x = first.x;
    this.y = first.y;
    this.ang = ang;
    this.radius = SHOCK_REACH * w.s.area * w.s.shock;
    this.arc = Math.min(MAX_SHOCK_ARC, SHOCK_ARC + (w.s.shock - 1) * 1.75);
    this.limit = w.s.amount + SHOCK_MORE;
    this.damage = w.s.dmg * (w.def.evolved ? 0.66 : 0.58);
    this.knockback = w.s.kb * 0.55;
    this.t = 0;
  }

  update(dt) {
    const before = this.t;
    this.t += dt;
    if (before < SHOCK_DELAY && this.t >= SHOCK_DELAY) this.impact();
    return this.t < SHOCK_TIME;
  }

  impact() {
    const { w, x, y, radius } = this, g = w.g;
    const dx = Math.cos(this.ang), dy = Math.sin(this.ang);
    const hits = [];
    for (const e of g.grid.foes(x, y, radius)) {
      if (e.dead || e.spawnT > 0.3 || e.id === this.sourceId) continue;
      const ex = e.x - x, ey = e.y - y, gap = Math.hypot(ex, ey);
      const along = ex * dx + ey * dy;
      if (along <= 0 || gap > radius + e.hr || along < gap * Math.cos(this.arc / 2)) continue;
      if (!g.world.lineOfSight(x, y, e.x, e.y)) continue;
      if (e.prop) {
        g.hitEnemy(e, this.damage, { w });
        continue;
      }
      hits.push([gap, e]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    // A foe the shock kills does not use up the limit: only one left standing does.
    let left = this.limit;
    for (const [, e] of hits) {
      if (!left) break;
      g.hitEnemy(e, this.damage, { w, kb: this.knockback, kx: dx, ky: dy });
      if (!e.dead) left--;
    }
  }

  draw(ctx, cam) {
    drawCut(ctx, cam, this.x, this.y - 2, this.radius, this.arc, this.ang, this.t / SHOCK_TIME, BRONZE);
    // The delayed impact breaks forward through the next rank. Three short
    // bronze splinters stay inside its existing sector and vanish with it.
    if (this.t < SHOCK_DELAY) return;
    const progress = Math.min(1, (this.t - SHOCK_DELAY) / (SHOCK_TIME - SHOCK_DELAY)), S = cam.S;
    const size = Math.max(1, Math.round(S));
    ctx.save();
    ctx.globalAlpha *= 1 - progress;
    for (const offset of [-0.42, 0, 0.42]) {
      const dx = Math.cos(this.ang + offset), dy = Math.sin(this.ang + offset);
      const distance = this.radius * (0.3 + progress * 0.4);
      for (let i = 0; i < 4; i++) {
        const d = distance + i;
        ctx.fillStyle = i === 3 ? '#fff1cb' : '#b87848';
        ctx.fillRect(Math.round((this.x + dx * d - cam.x) * S),
          Math.round((this.y - 2 + dy * d - cam.y) * S), size, size);
      }
    }
    ctx.restore();
  }
}

// The lead foe outside a crypt (the hero himself never turns to it, rule 4): the nearest in reach
// on the side he faces, else the nearest on either side, so the pack that follows him is cut; else
// a broad body whose feet stand beyond that reach but whose bulk fills the lane ahead (a boss).
function aimFoe(w) {
  const { g } = w, p = g.player, reach = aimReach(w);
  return g.nearestEnemy(p.x, p.y, reach, e => (e.x - p.x) * p.face >= 0 && g.world.lineOfSight(p.x, p.y, e.x, e.y)) ||
    g.nearestEnemy(p.x, p.y, reach, e => g.world.lineOfSight(p.x, p.y, e.x, e.y)) || leadTarget(w, ahead(p));
}

export default {
  reach: aimReach,
  fire(w) {
    const { g } = w, p = g.player;
    const initial = w.hand ? p.strikeAng : ahead(p);
    const target = w.hand ? leadTarget(w, initial) : aimFoe(w);
    const ang = target && !w.hand ? Math.atan2(target.y - p.y, target.x - p.x) : initial;
    p.swing(ang);
    recordHeroAttack(w, ang);
    weaponSfx(w, 'slash', { pitch: 0.82, pan: Math.cos(ang) * 0.22 });
    cutInto(w, target, ang);
    if (w.hand || !target) return;
    // The back cut (outside a crypt): the nearest foe on the far side of him is cut too, and its
    // rank shocked, so the pack closing behind the line he breaks is broken as well. He does not
    // turn (rule 4).
    const back = g.nearestEnemy(p.x, p.y, aimReach(w), e => (e.x - p.x) * Math.cos(ang) + (e.y - p.y) * Math.sin(ang) < 0 &&
      g.world.lineOfSight(p.x, p.y, e.x, e.y));
    if (back) cutInto(w, back, Math.atan2(back.y - p.y, back.x - p.x));
  },
};

// One cut at ang: the steel's arc drawn, the boxes in it broken, the lead foe struck, staggered
// and its rank shocked, and every other foe in the arc as drawn struck too.
function cutInto(w, target, ang) {
  const { g, s } = w, p = g.player;
  let t = 0;
  g.effects.push({
    update(dt) { t += dt; return t < CUT_TIME; },
    draw(ctx, cam) { drawCut(ctx, cam, p.x, p.y - CUT_HEIGHT, CUT_REACH * s.area, CUT_ARC, ang, t / CUT_TIME, STEEL); },
  });
  breakCutProps(w, ang);
  if (!target) return;
  g.effects.push(new RankShock(w, target, ang));
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const dealt = g.hitEnemy(target, s.dmg, { w, kb: s.kb, kx: dx, ky: dy });
  if (dealt && !target.boss && !target.lord && !target.elite) stunFoe(target, s.dur);
  if (!w.hand) sweepArc(w, target, dx, dy);
}

// The rest of the arc (outside a crypt, where the cut is struck at one foe by hand): the foes
// beside the lead that the drawn steel passes through, up to the weapon's amount of those left
// standing (one it kills is free). Until the second balance round of 23 November 2026 the cut
// struck its lead alone, and the ring of rats and bats closing round him took the Footman in three
// of four Veteran nights he could not evolve it.
// Gathered first (a kill may split a slime and ask the grid again), nearest first; one list kept.
const swept = [];
let sweepX = 0, sweepY = 0;
const nearer = (a, b) => Math.hypot(a.x - sweepX, a.y - sweepY) - Math.hypot(b.x - sweepX, b.y - sweepY);
function sweepArc(w, lead, dx, dy) {
  const { g, s } = w, p = g.player, reach = CUT_REACH * s.area, cosHalf = Math.cos(CUT_ARC / 2);
  swept.length = 0;
  for (const e of g.grid.foes(p.x, p.y, reach)) {
    if (e === lead || !enemy(e)) continue;
    const x = e.x - p.x, y = e.y - p.y, gap = Math.hypot(x, y);
    if (gap > reach + e.hr || x * dx + y * dy < gap * cosHalf) continue;
    if (g.world.lineOfSight(p.x, p.y, e.x, e.y)) swept.push(e);
  }
  sweepX = p.x;
  sweepY = p.y;
  swept.sort(nearer);
  let left = s.amount;
  for (let i = 0; i < swept.length && left; i++) {
    const e = swept[i];
    if (e.dead) continue;
    g.hitEnemy(e, s.dmg * SWEEP_SHARE, { w, kb: s.kb * 0.55, kx: dx, ky: dy });
    if (!e.dead) left--;
  }
  swept.length = 0;
}
