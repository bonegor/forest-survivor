import { frameSource } from './baked.js';

// Centres of the eyes in the original idle sheets. The roster and Codex
// share one native-pixel crop throughout a breath. Centring on the whole
// figure can otherwise cut off a face beside a large bow or a long cloak.
const faces = {
  knight: [42, 24], archer: [41, 34], mage: [44, 29], rogue: [53, 32],
  necromancer: [45, 31], paladin: [40, 31], druid: [43, 34], berserker: [25, 17],
  witchhunter: [40, 33], footman: [46, 30], marksman: [44, 34], templar: [42, 32],
  trailblazer: [40, 34], thornkeeper: [40, 30], wraith: [49, 33], gravebinder: [42, 29],
  arcanist: [45, 31], praetorian: [40, 33], seraph: [43, 31], boltguard: [43, 34],
  swordbearer: [41, 31], sentinel: [42, 31], eanasir: [40, 19],
};

// Garran's thrust was exported five pixels behind his guard and two or
// three above the ground. In moving strikes the bottom eight rows already
// hold his correctly planted stride. Move only the displaced part.
function plantedThrust(source) {
  const moving = new Set(source.attackWalk.flat());
  return frameSource(source.gen.frameCount, i => {
    const buf = source.gen.frame(i);
    const phase = source.attack.indexOf(i);
    if (phase < 0 && !moving.has(i)) return buf;
    const { w, d } = buf, pixels = d.slice();
    const end = phase < 0 ? (source.anchorY - 8) * w : d.length;
    const offset = (phase === 5 || phase === 6 ? 2 : 3) * w + 5;
    pixels.fill(0, 0, offset);
    pixels.set(d.subarray(0, end - offset), offset);
    return { ...buf, d: pixels };
  });
}

// The shield's green boss moves several pixels on a slash and a bash.
// Pin the charge flare to a visible part of it, once per decoded frame.
function shieldLight(source) {
  return frameSource(source.gen.frameCount, i => {
    const buf = source.gen.frame(i);
    let best = -Infinity, bashLight;
    for (let y = 32; y < 49; ++y) for (let x = 43; x < 61; ++x) {
      const colour = buf.d[y * buf.w + x];
      const light = colour === 0xff80ceb3 ? 3 : colour === 0xff6da65b ? 2 : colour === 0xff4f7337 ? 1 : 0;
      if (!light) continue;
      const score = light * 20 - Math.abs(y - 39) * 2 + x;
      if (score > best) {
        best = score;
        bashLight = [x, y];
      }
    }
    return { ...buf, bashLight };
  });
}

// The studio and the bake tools must still see the exact original sheets.
export function withHeroFraming(art) {
  const result = { ...art };
  for (const [id, [cx, eyes]] of Object.entries(faces)) {
    if (!art[id]) continue;
    result[id] = { ...art[id], portrait: { cx, eyes, top: eyes - 10 } };
  }
  if (result.footman) result.footman.gen = plantedThrust(art.footman);
  if (result.sentinel) result.sentinel.gen = shieldLight(art.sentinel);
  return result;
}
