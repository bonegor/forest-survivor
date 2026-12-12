// Small neighbours. Positions and animation follow the village's
// clock alone. None of these figures enter the collision or interaction list.
import { packedPalette } from '../art/palette.js';
import { fromRows, makeBuf, blit, outline } from '../engine/pixels.js';
import { Frame } from '../engine/sprites.js';
import { shadowSprite } from './fxsprites.js';

const ink = packedPalette();
const frame = (...rows) => new Frame(fromRows(rows, ink));
const paint = (buf, x, y, ...rows) => blit(buf, fromRows(rows, ink), x, y);
const finish = buf => new Frame(outline(buf, ink.k));

// Ginger tabby. The hooked white tip sways independently of the haunches.
// In a stride the opposite pairs of paws pass each other under the belly.
function tabby(step, blink = false) {
  const b = makeBuf(21, 16), sit = step < 0, up = !sit && step % 4 === 2 ? 1 : 0;
  if (sit) {
    paint(b, 7, 7, '....dyFyo', '...yyFydot', '..FFyoyyzz', '.yodyyytzz', 'FyydooyTzz', 'oyyooddTzz', 'odyyydoTzT', '.dddydbTzT', '..Tzz.bzzT');
    paint(b, 2, step === -1 ? 10 : 9, ...(step === -1
      ? ['.zT', 'Tz', 'yd', 'Fyddo', '.ooyFyo', '...ddd']
      : ['zT', 'zT', '.yd', '.Fo', '..yddo', '...oFyo', '....dd']));
  } else {
    const stride = [-2, -1, 0, 1, 2, 1, 0, -1];
    for (const [hip, offset] of [[8, 4], [14, 0], [7, 0], [15, 4]]) {
      const phase = (step + offset) % 8, dx = stride[phase], lift = phase >= 1 && phase <= 3 ? 1 : 0;
      const far = hip === 8 || hip === 14;
      paint(b, hip + Math.round(dx / 2), 11 - up, far ? 'bb' : 'od', far ? 'BS' : 'yd', far ? 'BS' : 'od');
      paint(b, hip + dx, 14 - lift, far ? 'Bb' : 'dt', far ? 'TS' : 'zz');
    }
    paint(b, 1, 1 - up, ...(step < 4
      ? ['.Tz', 'zT', 'Fo', 'yd', '.od', '.oy', '..Fy', '...do', '....yo']
      : ['..Tz', '.Tz', '.oF', '.Fy', '.yd', '.oo', '..Fy', '...do', '....yo']));
    paint(b, 5, 7 - up, '.yyFFyyFyyy', 'Fydyodydoyo', 'yyoyyoyyyytt', 'oyyyyyyyTzzz', '.dooodTzzzz', '..ddTTTTT');
  }
  paint(b, 10, 1 - up, 'F.......d', 'Fyd...doo', 'FiyFooyio', 'oyFyodyyo', 'dyoyyoyyd',
    blink ? 'oyFyFyFyo' : 'oykFyFyko', blink ? 'dkkFytykk' : 'dykFytykz', '.Tzzzmzz', '..Tzzzz');
  // Sea-green collar and little bell.
  paint(b, 11, 10 - up, 'vMMMcM', '....Y');
  return finish(b);
}
const CAT = [tabby(-1), tabby(-2), tabby(-1, true), tabby(-2, true), ...Array.from({ length: 8 }, (_, i) => tabby(i))];
const HEART = frame('.kk.kk.', 'kirkrRk', 'krrrrRk', '.krrRk.', '..kRk..', '...k...');

// A red-combed hen with a dark tail. The peck is a bow through the neck
// and shoulders, with the beak touching the ground on the second pose.
function hen(step) {
  const b = makeBuf(16, 13), bend = Math.max(0, step - 3);
  const up = !bend && step % 2 ? 1 : 0;
  paint(b, 6, 9, 'd', 'd', 'y', step === 1 ? '' : 'Fy');
  paint(b, 9, 9, 'd', 'd', 'y', step === 3 ? '' : 'Fy');
  paint(b, 0, 3 - up - bend, 'MM', 'vMZK', '.KMMn', 'Knvnv', '..vvKK');
  paint(b, 2, 5 - up, '...zzzzzz', '.TTzTzzzzz', 'TzzzzTzzzz', '.TTTTSzTzz', '..SSSTTTT', '....SCS');
  if (bend === 2) paint(b, 10, 6, '...rR', '.zzrir', 'zzzzTR', 'TzzzkT', 'TTzzzT', '.TR.Fy', '....y');
  else paint(b, 8 + bend, 1 + bend * 2 - up, '.r.r', '.irrR', 'TzzzT', 'Tzzkz', 'TzzzFy', 'TzTR', 'TT.R');
  return finish(b);
}
const HEN = Array.from({ length: 6 }, (_, i) => hen(i));
const CHICK = [
  frame('..kkk..', '.kYYyk.', 'kYYykFk', 'kYfyok.', '.kyyk..', '..kFk..'),
  frame('..kkk..', '.kYYyk.', 'kYYykFk', 'kYfyok.', '.kyyk..', '.kFk...'),
];

// Walk the south rim of the square, then settle and watch a visitor. No
// hidden animation state, so turning around never restarts a step.
export function catPose(t, hx, hy) {
  const pass = t % 12, right = pass < 6, phase = pass % 6;
  const distance = Math.max(0, phase - 3) * 8, progress = right ? distance : 24 - distance;
  const x = 217 + progress, y = 195 + progress / 8;
  const greeting = !distance && Math.hypot(hx - x, hy - y) < 27;
  const blink = (greeting ? phase % 1.5 : phase) > (greeting ? 1.22 : 2.77);
  const pose = distance ? 4 + Math.floor(distance) % 8 : Math.floor(phase * (greeting ? 4 : 2)) % 2 + (blink ? 2 : 0);
  return { x, y, pose, flip: greeting ? hx < x : distance ? !right : right, greeting };
}

// Follow the same rounded path by distance travelled. Each bird keeps its
// place even when the hen pauses at a patch of grain or rounds the end.
const LAP = 2 * (17 + 8 * Math.PI), TRAIL = [0, 19, 30];
export function birdPose(t, bird) {
  const pass = (t + 1.4) % 16, beat = pass % 4;
  const travel = (Math.floor(pass / 4) + Math.min(1, beat / 2.8)) * LAP / 4;
  const at = (travel + LAP - TRAIL[bird]) % LAP;
  const back = at >= LAP / 2, leg = at % (LAP / 2), dir = back ? -1 : 1;
  const a = Math.max(0, leg - 17) / 8;
  const x = 338.5 + dir * (Math.min(leg, 17) - 8.5 + 8 * Math.sin(a));
  const y = 197 - dir * 8 * Math.cos(a);
  const peck = beat < 2.8 ? 0 : (beat - 2.8) % 0.6;
  const pose = bird ? Math.floor(travel * 1.5 + bird) % 2 :
    peck > 0.08 && peck < 0.38 ? (peck > 0.15 && peck < 0.3 ? 5 : 4) : Math.floor(travel * 0.72) % 4;
  return { x, y, pose, flip: dir * Math.cos(a) < 0 };
}

function pet(ctx, x, y, S, pose, frames, size) {
  const img = frames[pose.pose].get(pose.flip), shade = shadowSprite(size);
  const px = x + Math.round(pose.x * S), py = y + Math.round(pose.y * S);
  ctx.drawImage(shade, px - Math.round(size / 2) * S, py - S, size * S, shade.height * S);
  ctx.drawImage(img, px - Math.round(img.width / 2) * S, py - (img.height - 1) * S, img.width * S, img.height * S);
}

// Chimney mouths in town pixels. The inn and the smith have hotter fires.
const STACKS = [[227, 29, 1], [97, 28, 0.65], [319, 32, 0.7], [87, 169, 0.9]];
const PUFFS = [
  frame('.GG.', 'GZZg', '.gg.'),
  frame('..GGG..', '.GZZZG.', 'GZZZZgg', '.ggggg.'),
  frame('....GGG....', '...GZZZG...', '.GGZZZZZGG.', 'GZZZZZZZZZg', '.ggggggggg.', '...ggggg...'),
  frame('.....GGGG....', '..GGGZZZZG...', '.GZZZZZZZZGG.', 'GZZZZZZZZZZZg', 'gggggZZZZZgg.', '..gggggggg...', '.......gg....'),
];

function smoke(ctx, x, y, S, t) {
  for (const [cx, cy, heat] of STACKS) {
    const time = t * (0.25 + 0.11 * heat) + cx * 0.028;
    for (let i = 0; i < 8; i++) {
      const age = (time + i / 8) % 1;
      const dx = age * (17 * age + 3 * Math.sin(t * 1.4 + age * 8));
      const img = PUFFS[Math.min(3, Math.floor(age * 5))].get(i % 2);
      ctx.globalAlpha = 0.55 * heat * (1 - age) * Math.min(1, age * 25);
      ctx.drawImage(img, x + Math.round(cx + dx - img.width / 2) * S,
        y + Math.round(cy - 33 * age - img.height / 2 + 1) * S, img.width * S, img.height * S);
    }
  }
  ctx.globalAlpha = 1;
}

// After the counters, before lighting and the hero.
export function drawVillageLife(ctx, c, t, hero, village, settings = {}, tabby = null) {
  const S = c.S, x = Math.round((village.mx - c.x) * S), y = Math.round((village.my - c.y) * S);
  if (settings.weather !== false) smoke(ctx, x, y, S, settings.softFlash ? t * 0.5 : t);
  const cat = tabby || catPose(t, hero.x - village.mx, hero.y - village.my);
  pet(ctx, x, y, S, cat, CAT, 13);
  if (cat.petAge < 1.5) {
    for (let i = 0; i < 3; i++) {
      const age = cat.petAge - i * 0.18;
      if (age < 0 || age > 1.14) continue;
      const dx = (i - 1) * 8, lift = settings.softFlash ? 0 : Math.round(12 * age);
      ctx.globalAlpha = Math.min(1, (1.14 - age) * 3);
      ctx.drawImage(HEART.c, x + Math.round(cat.x - 3 + dx) * S, y + Math.round(cat.y - 24 - lift) * S, 7 * S, 6 * S);
    }
    ctx.globalAlpha = 1;
  } else if (cat.greeting) {
    const lift = settings.softFlash ? 0 : Math.round(Math.sin(t * 4));
    ctx.drawImage(HEART.c, x + (cat.x - 3) * S, y + (cat.y - 25 - lift) * S, 7 * S, 6 * S);
  }
  for (let i = 0; i < 3; i++) pet(ctx, x, y, S, birdPose(t, i), i ? CHICK : HEN, i ? 5 : 10);
}

// An occasional bright spark escapes the logs. These are unlit, like the
// hearth's baked coals, with no additive blend or full-screen flash.
export function drawVillageSparks(ctx, c, t, village, settings = {}) {
  if (settings.softFlash || settings.weather === false) return;
  const S = c.S, x = Math.round((village.mx + 284 - c.x) * S), y = Math.round((village.my + 211 - c.y) * S);
  for (let i = 0; i < 7; i++) {
    const age = (t * (0.62 + i * 0.05) + i * 0.41) % 1;
    const dx = (i - 3) * 0.8 + age * (3 + 3 * Math.sin(age * 7 + i));
    ctx.globalAlpha = Math.min(1, (1 - age) * 1.8);
    ctx.fillStyle = age < 0.32 ? '#fee761' : age < 0.72 ? '#feae34' : '#f77622';
    ctx.fillRect(x + Math.round(dx) * S, y - Math.round(age * (15 + i * 2)) * S, S, S);
  }
  ctx.globalAlpha = 1;
}
