// Sunlight falls from the upper left, as on the rims of the dunes and glaciers.
// Flatten the actual sprite onto the ground once, at art resolution. A cast
// can extend past its owner's chunk, so draw it when the ground is assembled.
import { makeBuf, hexPack } from '../engine/pixels.js';
import { bufToCanvas } from '../engine/sprites.js';

const INK = hexPack('#24203d');
const casts = new WeakMap();

export function projectShadow({ w, h, d }) {
  // Some sheets leave a transparent margin under the boots or tent posts.
  let base = h - 1;
  while (base > 0 && !d.subarray(base * w, (base + 1) * w).some(Boolean)) base--;
  const out = makeBuf(w + Math.ceil(h * 0.6), 2 + Math.floor(base * 0.32));
  out.lift = h - 1 - base;
  for (let y = 0; y <= base; y++) {
    const height = base - y;
    const at = Math.floor(height * 0.32) * out.w + Math.round(height * 0.6);
    for (let x = 0; x < w; x++) {
      if (!d[y * w + x]) continue;
      out.d[at + x] = INK;
      out.d[at + x + out.w] = INK;
    }
  }
  return out;
}

export function drawSunlight(ctx, c, world, reach) {
  const g = world.g, S = c.S;
  const clear = 1 - (g.weather?.shown ? g.weather.now.haze || 0 : 0);
  ctx.globalAlpha = 0.11 + 0.18 * clear;
  world.forEachVisible(c, reach, chunk => {
    for (const p of chunk.props) {
      const { w, h } = p.spr, x = p.x - w / 2 - c.x, y = p.y - c.y;
      if (h < 6 || y > c.H + 2 || x > c.W || x + w + h * 0.6 < 0 || y + h * 0.32 < -2) continue;
      // Use the resting pose, so lit braziers don't cast a moving flame.
      const fr = p.spr.frames[0];
      let cast = casts.get(fr);
      if (!cast) {
        const pixels = projectShadow(fr.buf);
        cast = { img: bufToCanvas(pixels), lift: pixels.lift };
        casts.set(fr, cast);
      }
      ctx.drawImage(cast.img, Math.round(x * S), Math.round((y - 1 - cast.lift) * S), cast.img.width * S, cast.img.height * S);
    }
  });
  if (clear > 0 && g.settings.weather !== false) {
    ctx.globalAlpha = 0.17 * clear;
    drawFlight(ctx, c, world.start, g.time);
  }
  ctx.globalAlpha = 1;
}

// Hawks high above the road. Only the shadows pass across the field. The
// primary feathers fold in on the upstroke, the pair then glide for a while.
const WING = [
  [6, 14], [6, 14], [6, 13], [7, 13], [7, 13], [8, 12], [8, 12],
  [8, 12], [7, 12], [6, 11], [5, 10], [4, 9], [4, 7], [3, 5],
];
const wings = [];
function silhouette(fold) {
  if (wings[fold]) return wings[fold];
  const b = makeBuf(21, 29);
  const row = (y, left, right) => b.d.fill(INK, y * b.w + left, y * b.w + right + 1);
  for (let i = 0; i < WING.length; i++) {
    const [l, r] = WING[i], dy = Math.round((i + 1) * (1 - 0.14 * fold));
    const bend = Math.floor(i * fold / 11);
    row(14 - dy, l + bend, r + bend);
    row(14 + dy, l + bend, r + bend);
  }
  row(14, 1, 19);
  for (const side of [-1, 1]) {
    row(14 + side, 1, 17);
    row(14 + 2 * side, 0, 3);
    row(14 + 3 * side, 0, 1);
  }
  return (wings[fold] = bufToCanvas(b));
}

const BEAT = [0, 1, 2, 3, 4, 3, 1, 0];
function drawFlight(ctx, c, origin, time) {
  // World coordinates, independent of camera motion and combat rolls.
  const S = c.S, left = origin.x - c.x + time * 112 - 360;
  const top = origin.y - c.y - 78 + 20 * Math.sin(time * 0.55);
  for (let x = left - Math.floor((left + 26) / 3700) * 3700; x < c.W + 80; x += 3700) {
    for (let y = top - Math.floor((top + 68) / 720) * 720; y < c.H + 30; y += 720) {
      for (let i = 0; i < 2; i++) {
        const beat = Math.floor((time + i * 0.48) * 14) % 38;
        const f = silhouette(BEAT[beat] || 0);
        const dx = x - i * 49, dy = y + i * 39 + Math.sin(time * 1.6 + i) * 3;
        ctx.drawImage(f, Math.round(dx * S), Math.round(dy * S), f.width * S, f.height * S);
      }
    }
  }
}
