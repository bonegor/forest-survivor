// Quiet, world-anchored details for the two mountain passes. These live below
// the actors and never change terrain, collision, loot or the gameplay RNG.
import { hash2 } from '../../engine/util.js';
import { sampleField, SURFACE, TMAX } from './terrain.js';
import { blobSdf } from './shapes.js';

const MAX_TRACKS = 96;
const mod = (x, n) => ((x % n) + n) % n;
const onGround = (tc, x, y) => sampleField(tc, tc.open, x, y, TMAX) > 5
  && sampleField(tc, tc.patch, x, y, -TMAX) < -3;

// Boot prints alternate across the direction of travel. Distance, rather than
// elapsed time, sets their spacing; standing, sliding and hovering leave none.
export class PassageTracks {
  constructor(snow) {
    this.snow = snow;
    this.marks = [];
    this.last = null;
    this.distance = 0;
    this.foot = 1;
  }
  update(dt, player, surfaceAt, wind = 0, active = true) {
    for (const mark of this.marks) mark.life -= dt * (1 + wind * 1.8);
    this.marks = this.marks.filter(mark => mark.life > 0);
    const last = this.last;
    this.last = { x: player.x, y: player.y };
    if (!last) return;
    const dx = player.x - last.x, dy = player.y - last.y, d = Math.hypot(dx, dy);
    // Discontinuous moves (crypt returns, teleports) must never draw a trail.
    if (!active || d > 40 || !player.walking || player.dead || player.leap || player.slide || player.id === 'rogue' || player.hero?.floating) {
      this.distance = 0;
      return;
    }
    if (d < 0.01) return;
    this.distance += d;
    if (this.distance < 10) return;
    this.distance %= 10;
    const x = player.x - dy / d * 2 * this.foot, y = player.y + dx / d * 2 * this.foot;
    this.foot *= -1;
    const surface = surfaceAt(x, y);
    if (surface !== SURFACE.GROUND && surface !== SURFACE.ROAD) return;
    if (this.marks.length === MAX_TRACKS) this.marks.shift();
    this.marks.push({ x, y, horizontal: Math.abs(dx) > Math.abs(dy), life: 22 });
  }
  draw(ctx, cam) {
    const S = cam.S;
    for (const m of this.marks) {
      if (m.x < cam.x - 4 || m.y < cam.y - 4 || m.x > cam.x + cam.W + 4 || m.y > cam.y + cam.H + 4) continue;
      const x = Math.round((Math.round(m.x) - cam.x) * S), y = Math.round((Math.round(m.y) - cam.y) * S);
      ctx.globalAlpha = Math.min(1, m.life / 8) * (this.snow ? 0.35 : 0.24);
      ctx.fillStyle = this.snow ? '#6d8fa8' : '#806047';
      ctx.fillRect(x, y, (m.horizontal ? 3 : 2) * S, (m.horizontal ? 2 : 3) * S);
      ctx.globalAlpha *= 0.8;
      ctx.fillStyle = this.snow ? '#ffffff' : '#ffe0a6';
      ctx.fillRect(x, y + (m.horizontal ? 2 : 3) * S, 2 * S, S);
    }
    ctx.globalAlpha = 1;
  }
}

// A few low streamers cross the ground in each visible chunk. Clipped against
// the cached collision fields, so no sand blows across water and no snow line
// cuts through a cliff. Weather Off also disables these extra gusts.
export function drawPassageWind(ctx, cam, time, tc, snow, wind, seed) {
  const S = cam.S;
  ctx.fillStyle = snow ? '#ffffff' : '#ffe4b2';
  for (let k = 0; k < 3; k++) {
    const h = hash2(tc.cx * 3 + k, tc.cy, seed + 601);
    const phase = mod(time * 0.11 + h * 7, 1);
    if (phase > 0.72) continue;
    // Each streamer travels only while faded in. Avoid modulo-wrapping a live
    // stroke to the opposite edge of a chunk when the weather changes.
    const x = tc.x0 + h * 175 + phase * (snow ? 82 : 65);
    const y = tc.y0 + mod(hash2(tc.cx, tc.cy * 3 + k, seed + 602) * 256 + Math.sin(time * 0.6 + h * 12) * 3, 256);
    const alpha = Math.sin(phase / 0.72 * Math.PI) * (snow ? 0.2 : 0.16) * (1 + wind * 0.5);
    ctx.globalAlpha = alpha;
    for (let j = 0; j < 11; j++) {
      const wx = Math.floor(x + j * 2), wy = Math.floor(y - Math.sin(j * 0.2 + h * 5) * 2);
      if (wx < tc.x0 || wx >= tc.x0 + 256 || wy < tc.y0 || wy >= tc.y0 + 256 || !onGround(tc, wx, wy)) continue;
      ctx.fillRect(Math.round((wx - cam.x) * S), Math.round((wy - cam.y) * S), S * (j % 3 ? 2 : 1), S);
    }
  }
  ctx.globalAlpha = 1;
}

// Sunlight catches still water and ice without turning either into a flashing
// game effect. Each glint fades over seconds, at a fixed point in the world.
export function drawPoolLight(ctx, cam, time, p, snow) {
  const S = cam.S, seed = Math.floor(p.x + p.y * 7);
  const color = snow ? '#f5feff' : '#c1f3e5';
  ctx.fillStyle = color;
  for (let i = 0; i < (snow ? 4 : 7); i++) {
    const phase = mod(time * 0.14 + hash2(seed, i, 73), 1);
    if (phase > 0.55) continue;
    const x = p.x + (hash2(seed, i, 74) - 0.5) * p.r * 1.4;
    const y = p.y + (hash2(seed, i, 75) - 0.5) * p.r * 1.1;
    if (blobSdf(p, x, y) < 4) continue;
    const X = Math.round((Math.round(x) - cam.x) * S), Y = Math.round((Math.round(y) - cam.y) * S);
    ctx.globalAlpha = Math.sin(phase / 0.55 * Math.PI) * (snow ? 0.5 : 0.35);
    ctx.fillRect(X - 2 * S, Y, (snow ? 5 : 7) * S, S);
    if (snow) ctx.fillRect(X, Y - S, S, 3 * S);
    else ctx.fillRect(X + 4 * S, Y + 2 * S, 3 * S, S);
  }
  ctx.globalAlpha = 1;
}
