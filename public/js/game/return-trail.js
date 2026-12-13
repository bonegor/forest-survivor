// Short world-space history. Recording on simulation ticks avoids both a
// stationary afterimage while paused and lines from the previous pool owner.
const STEPS = 8;
export function beginTrail(p) {
  if (!p.pathXY) p.pathXY = new Float32Array(STEPS * 2);
  p.pathCount = p.pathNext = 0;
  p.pathTime = -1;
}

export function recordTrail(p) {
  if (p.t - p.pathTime < 1 / 75) return;
  p.pathTime = p.t;
  p.pathXY[p.pathNext] = p.x;
  p.pathXY[p.pathNext + 1] = p.y - p.z;
  p.pathNext = (p.pathNext + 2) % (2 * STEPS);
  if (p.pathCount < STEPS) p.pathCount++;
}

export function drawReturnTrail(p, ctx, cam, sx, sy) {
  const scale = cam.S, soft = p.g.settings?.softFlash;
  const back = p.t >= p.out;
  const edge = p.pull ? '#ffdd71' : back ? '#90fff8' : '#cce0ff';
  const unit = Math.max(1, Math.round(scale * p.scale));
  let x = sx, y = sy;
  for (let a = 0; a < p.pathCount; a++) {
    const idx = (p.pathNext - 2 * (a + 1) + 2 * STEPS) % (2 * STEPS);
    const tx = (p.pathXY[idx] - cam.x) * scale, ty = (p.pathXY[idx + 1] - cam.y) * scale;
    const dx = tx - x, dy = ty - y;
    const count = Math.min(12, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / unit));
    const k = 1 - a / STEPS;
    ctx.globalAlpha = k * (soft ? 0.3 : 0.56);
    ctx.fillStyle = a < 4 ? edge : p.pull ? '#f89444' : '#679bc9';
    const width = Math.max(1, Math.round(unit * 2.5 * k));
    for (let j = 0; j < count; j++) {
      ctx.fillRect(Math.round(x + dx * j / count - width / 2), Math.round(y + dy * j / count - width / 2), width, width);
    }
    x = tx;
    y = ty;
  }
  // Opposite edges catch light in sequence. A single star opens as the
  // blade hangs at the turn. No extra light-map pass or screen flash.
  const turn = Math.max(0, 1 - Math.abs(p.t - p.out) / 0.16);
  const reach = scale * p.scale * (p.pull ? 8 : 7);
  for (let i = 0; i < 10; i++) {
    const a = p.rot - i * 0.17;
    const dx = Math.round(reach * Math.cos(a)), dy = Math.round(reach * Math.sin(a));
    ctx.globalAlpha = (1 - 0.08 * i) * (soft ? 0.52 : 0.85);
    ctx.fillStyle = i ? edge : '#fffcec';
    ctx.fillRect(Math.round(sx + dx), Math.round(sy + dy), unit, unit);
    ctx.fillRect(Math.round(sx - dx), Math.round(sy - dy), unit, unit);
  }
  if (!soft && turn > 0) {
    ctx.globalAlpha = turn;
    ctx.fillStyle = '#fffdec';
    const r = Math.round(turn * 5 * unit), tx = Math.round(sx + reach * 0.8), ty = Math.round(sy - reach * 0.8);
    ctx.fillRect(tx - r, ty, 2 * r + unit, unit);
    ctx.fillRect(tx, ty - r, unit, 2 * r + unit);
  }
  ctx.globalAlpha = 1;
}
