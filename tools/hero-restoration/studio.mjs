// Artist's view of the old sheets and production input for the packed edition.
import { ART } from '../../public/js/art/defs.js';
import { HERO_ORDER } from '../../public/js/data/heroes.js';
import { colourPlan, paint, contours } from './inks.mjs';
import { EYES, register } from './register.mjs';
import { casters } from './casters.mjs';
import { ranged, shotOrigin } from './ranged.mjs';
import { gear } from './gear.mjs';
import { face, dye } from './heads.mjs';
import { falling } from './fall.mjs';

// Find the living green boss and rim of Maera's shield through the
// guard, sword sweep and bash. Do this once, off the gameplay thread.
function watchlight(a) {
  let best = -Infinity,
    pin;
  for (let j = -24; j <= -11; j++)
    for (let i = 3; i < 21; i++) {
      const c = a.read(i, j);
      if (!c) continue;
      const r = c & 255,
        g = (c >> 8) & 255,
        b = (c >> 16) & 255;
      const score = (g - b) * 2 + (g - r) + g + i * 4 - Math.abs(j + 17) * 5;
      if (score > best) {
        best = score;
        pin = [a.buf.w / 2 + i, a.anchor + j];
      }
    }
  if (!pin) throw Error('Missing shield on frame ' + a.index);
  return pin;
}

function posesFor(source) {
  const keys = new Map(),
    put = (index, record) => {
      if (!keys.has(index)) keys.set(index, record);
      const bash = source.bashFrames?.[index];
      if (bash != null && !keys.has(bash)) keys.set(bash, { ...record, bash: true });
    };
  source.idle.forEach((f, idle) => put(f, { idle }));
  source.walk.forEach((f, step) => put(f, { step }));
  source.attack.forEach((f, attack) => put(f, { attack }));
  source.attackWalk?.forEach((row, attack) => row.forEach((f, step) => put(f, { attack, step })));
  return keys;
}

// Garran's old stationary thrust was registered two or three pixels
// off the floor. The travelling strip also retained part of that rear
// leg above the gait. Align the hips and let the stride own both knees.
function plantedLunge(a) {
  const {
    buf: { w, d },
    anchor,
    attack,
    step,
    stamp,
  } = a;
  const stride = step >= 0;
  const shift = (stride ? 2 : attack >= 4 && attack <= 6 ? 2 : 3) * w + 4;
  const end = stride ? (anchor - 10) * w : d.length;
  const upper = d.slice(0, end - shift);
  d.fill(0, 0, stride ? (anchor - 8) * w : end);
  d.set(upper, shift);
  if (stride) {
    stamp(-2, -12, ['..#0122210#', '.#012333210', '.#12321221#', '00123211210', '...12#0011.'], dye);
  }
}

export function figures(id) {
  const source = ART[id],
    original = source.gen(),
    anchor = source.anchorY;
  const keys = posesFor(source);
  const origin = shotOrigin(id);
  const attackWalk =
    source.attackWalk ?? (source.floating ? source.attack.map((f) => source.walk.map(() => f)) : undefined);
  const aims = [],
    aimFrames = origin ? {} : undefined;
  if (origin)
    for (const phase of [source.attackRelease, source.attackRelease + 1]) {
      const frames = [source.attack[phase], ...attackWalk[phase]];
      for (const f of new Set(frames)) {
        if (aimFrames[f]) continue;
        aimFrames[f] = [-2, -1, 1, 2].map((aim) => original.length + aims.push({ index: f, aim }) - 1);
      }
    }
  const plan = colourPlan(id),
    track = register(id, original[source.idle[0]], anchor);
  const [cx, eyes] = EYES[id];
  function draw(index, aim = 0) {
    if (index >= original.length) ({ index, aim } = aims[index - original.length]);
    const raw = original[index],
      mark = track(raw);
    // The raised rail crosses two faces during wind-up. Track the hat
    // and helmet there, instead of anchoring to the eye-coloured metal.
    const pose = keys.get(index);
    if (id === 'footman' && (pose?.attack === 0 || pose?.attack === source.attack.length - 1)) {
      return draw(pose.step == null ? source.idle[0] : source.walk[pose.step]);
    }
    if (id === 'boltguard' && pose?.attack <= 1) mark.x = 4;
    if (id === 'swordbearer' && pose?.attack === 5) {
      mark.x = 1;
      mark.y = -25;
    }
    const a = {
      id,
      source,
      index,
      raw,
      ...paint(raw, anchor, plan),
      x: mark.x,
      y: mark.y,
      dx: mark.x - cx,
      dy: mark.y - eyes,
      idle: -1,
      step: -1,
      attack: -1,
      bash: false,
      ...pose,
      aim,
    };
    gear(a);
    ranged(a);
    casters(a);
    face(a);
    if (id === 'footman' && a.attack >= 0) plantedLunge(a);
    contours(a);
    if (id === 'sentinel') a.buf.bashLight = watchlight(a);
    return a.buf;
  }
  const fallen = () => falling(id, source, draw(source.idle[0]), plan);
  return {
    source,
    original,
    keys,
    draw,
    fallen,
    plan,
    attackWalk,
    aimFrames,
    aims,
    shotOrigin: origin,
    frameCount: original.length + aims.length,
  };
}

export const STUDIO = {};
for (const id of HERO_ORDER) {
  const s = ART[id];
  let sheet;
  STUDIO[id] = {
    ...s,
    drawFrame: (i) => (sheet ??= figures(id)).draw(i),
    get frameCount() {
      return (sheet ??= figures(id)).frameCount;
    },
    get aimFrames() {
      return (sheet ??= figures(id)).aimFrames;
    },
    get attackWalk() {
      return (sheet ??= figures(id)).attackWalk;
    },
    gen: () => Array.from({ length: STUDIO[id].frameCount }, (_, i) => STUDIO[id].drawFrame(i)),
  };
}
