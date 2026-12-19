// The original art and clip timing stay in ART. The restored edition
// changes the drawn pixels and adds pitched releases to the same poses.
import { ART } from '../defs.js';
import { idlePose } from '../idle-pose.js';
import { ATLAS, INK } from './atlas.js';

function decode(sheet, index, d = new Uint32Array(sheet.w * sheet.h)) {
  const [base, spans] = sheet.frames[index];
  if (base !== -1) decode(sheet, base, d);
  const bytes = atob(spans);
  let p = 0;
  for (let i = 0; i < bytes.length;) {
    p += bytes.charCodeAt(i++) | (bytes.charCodeAt(i++) << 8);
    const end = p + bytes.charCodeAt(i++);
    while (p < end) d[p++] = sheet.palette[bytes.charCodeAt(i++)];
  }
  const buf = { w: sheet.w, h: sheet.h, d, ink: INK };
  if (sheet.pins) buf.bashLight = sheet.pins[index];
  return buf;
}

function clips(source, sheet, glow) {
  const drawFrame = (i) => decode(sheet, i);
  const frameCount = sheet.frames.length;
  return {
    ...source,
    glow,
    frameCount,
    drawFrame,
    outline: false,
    gen: () => Array.from({ length: frameCount }, (_, i) => drawFrame(i)),
  };
}

export const POLISHED_HERO_ART = {};
for (const [id, data] of Object.entries(ATLAS)) {
  const { main, fall, glow, ...details } = data;
  const source = ART[id];
  const sprite = {
    ...clips(source, main, glow),
    ...details,
    fall: clips(source.fall, fall, glow),
  };
  // Her shield settles across the former soul pin. Release the spirit
  // from her tunic behind it so it never rises out of the abandoned gear.
  if (id === 'sentinel') sprite.fall.wisp = { ...source.fall.wisp, offsetX: 0 };
  // The flying heroes have a single release pose per phase. It already
  // includes the cloak. Route walking shots to that same pose at any step.
  if (!sprite.attackWalk && sprite.floating) {
    sprite.attackWalk = sprite.attack.map((index) => sprite.walk.map(() => index));
  }
  POLISHED_HERO_ART[id] = sprite;
  POLISHED_HERO_ART[id + '_pose'] = idlePose({
    ...sprite,
    gen() {
      const idle = [];
      for (const i of sprite.idle) idle[i] = sprite.drawFrame(i);
      return idle;
    },
  });
}
