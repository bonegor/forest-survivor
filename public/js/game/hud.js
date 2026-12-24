// In-game HUD, drawn into the low-res UI canvas (1 unit = 1 art pixel).

import { drawText, textCanvas, textWidth, fitText, wrapText, GLYPH_H } from '../engine/font.js';
import { logo, padlock } from '../ui/ui.js';
import { SPR, heroPose, heroSprite, buildSprite } from '../engine/sprites.js';
import { input, padKey } from '../engine/input.js';
import { STAIR_CATCHES } from '../engine/encounters.js';
import { fmtTime, fmtNum, clamp, makeCanvas, hexToRgb, TAU, ease } from '../engine/util.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { isCopper } from '../data/copper.js';
import { FILLERS } from '../data/passives.js';
import { RARITIES, itemName, cryptArmFor, LORD_DROPS } from '../shared/items.js';
import { blessingTypes, drawLoadout, loadoutItems, loadoutLayout } from './loadout.js';
import { drawPotions, potionBox, drawPotionButton, drawStallLabel } from './loot/potion-hud.js';
import { view } from '../engine/view.js';
import { ringSprite } from './fxsprites.js';
import { FLASH_SOFT, DAWN_COUNT } from './tuning.js';
import { ARRIVAL, LOW_HP, CARD_END, stirY } from './arrival.js';
import { ULT_LAUNCH, COMET } from './ultimate.js';
import { WARN } from './events.js';
import { THIEF } from './enemies.js';
import { faceAttack } from './facing.js';
import { LOW_HEALTH } from './player.js';
import { phaseMarks } from './bosses.js';
import { SUN_SEALS } from './sun-seals.js';

const ORB_R = 21, ORB_S = ORB_R * 2 + 6;

// A one-time hint can explain an entire ability. On a tall phone use the spare height
// for the last few words. Keep both plates inside the top third even with two hints.
function fitCaption(r, words, width, maxLines) {
  if (r.words === words && r.width === width && r.maxLines === maxLines) return;
  r.words = words;
  r.width = width;
  r.maxLines = maxLines;
  let lines = [];
  if (words && maxLines > 1 && textWidth(words) > width) {
    lines = wrapText(words, width);
    if (lines.length > maxLines) {
      lines.splice(maxLines - 1, Infinity, lines.slice(maxLines - 1).join(' '));
    } else {
      // Narrow just enough to balance the lines without adding a row. Do this
      // once per notice or resize, never on every frame of the fade.
      let lo = Math.floor(width / lines.length), hi = width;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        const attempt = wrapText(words, mid);
        if (attempt.length > lines.length) lo = mid + 1;
        else { hi = mid; lines = attempt; }
      }
    }
  } else if (words) lines = [words];
  r.sw = 0;
  for (let i = 0; i < lines.length; i++) {
    lines[i] = fitText(lines[i], width);
    r.sw = Math.max(r.sw, textWidth(lines[i]) + 2);
  }
  r.lines = lines;
  r.sub = lines[0] || '';
}

// Each brass stop catches on the same frame as the corresponding sound. The
// filled centre also gives muted play a distinct signal at both points.
function stairMeter(ctx, x, y, w, h, k, color) {
  const fill = Math.round(w * clamp(k, 0, 1));
  ctx.fillStyle = '#3a4466';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, fill, h);
  if (fill) {
    ctx.fillStyle = '#fff3cf';
    ctx.fillRect(x + fill - 1, y, 1, h);
  }
  for (const point of STAIR_CATCHES) {
    const cx = x + Math.round(point * w);
    ctx.fillStyle = '#181425';
    ctx.fillRect(cx - 2, y, 5, h);
    ctx.fillStyle = k >= point ? '#ffca68' : '#997950';
    ctx.fillRect(cx - 1, y, 3, h);
    ctx.fillRect(cx, y - 1, 1, h + 2);
    ctx.fillStyle = k >= point ? '#fffbea' : '#20172b';
    ctx.fillRect(cx, y, 1, h);
  }
}
// The fury orb's three states: filling; ALMOST from `almost`% (its rim glows and pulses, the
// liquid shines `glow` of a full orb's); FULL (a chime and a ring bursting out of it for `burst` s
// when it fills: Player.addFury, then the key to press).
export const FURY_ORB = { almost: 85, glow: 0.45, burst: 0.55 };
// What blows just took off the hero's health, in the bar under him (Hud.trackHp): an amber span, as
// a boss's bar shows his, held `hold` s after the last blow, then easing away (`ease` of it left a
// frame at 60 fps). No number: damage numbers never show on the hero.
export const HP_TRAIL = { hold: 0.35, ease: 0.9, color: '#feae34' };

// An orb's shape, the same for every orb and every frame: what each pixel of its square is. The
// glass's rims never change, so only the liquid inside is painted again each frame.
const OUT = 0, INK = 1, RIM_LIT = 2, RIM_DARK = 3, LIQUID = 4;
const RIMS = [null, [24, 20, 37], [254, 174, 52], [190, 74, 47]];
const SHAPE = new Uint8Array(ORB_S * ORB_S);
// Over the liquid, the glass: 0 clear, 1 its sheen (lightens), 2 its shaded edge (darkens).
const GLASS = new Uint8Array(ORB_S * ORB_S);
{
  const s = ORB_S, R = ORB_R, cx = s / 2, cy = s / 2;
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const p = y * s + x, dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy);
      if (r > R + 2.5) SHAPE[p] = OUT;
      else if (r > R + 1.5) SHAPE[p] = INK;
      else if (r > R + 0.5) SHAPE[p] = dx + dy < 0 ? RIM_LIT : RIM_DARK;
      else if (r > R - 0.5) SHAPE[p] = INK;
      else {
        SHAPE[p] = LIQUID;
        // The sheen, a crescent up on the lit side: its circle less the same circle moved about 2 px
        // toward the middle (a whole lightened disc reads as a sticker on the glass).
        const hx = dx + R * 0.38, hy = dy + R * 0.42;
        if (Math.hypot(hx, hy) < R * 0.28 && Math.hypot(hx - 1.3, hy - 1.5) >= R * 0.28) GLASS[p] = 1;
        else if (r > R - 2.5 && dx + dy > R * 0.6) GLASS[p] = 2;
      }
    }
  }
}

// Four brass clasps outside the glass, in slate for a locked skill. Keep the
// painted orb independent of its mount and use its mask to spare all liquid.
let brass, slate;
function orbMount(locked) {
  const cached = locked ? slate : brass;
  if (cached) return cached;
  const s = ORB_S, c = makeCanvas(s, s), g = c.getContext('2d');
  const clasp = [
    '............',
    '...kk.......',
    '..kYyk......',
    '.kYynk..kkk.',
    '.kybnkkkynyk',
    '..knnbyybkk.',
    '...kkYnykk..',
    '....kyYyk...',
    '...kybyk....',
    '...knkk.....',
    '...kyk......',
    '....k.......',
  ];
  const ink = locked
    ? { k: '#181425', y: '#5a6988', Y: '#8b9bb4', b: '#3a4466', n: '#262b44' }
    : { k: '#181425', y: '#feae34', Y: '#ffeda7', b: '#81503a', n: '#3a4466' };
  for (let y = 0; y < clasp.length; y++) for (let x = 0; x < clasp[y].length; x++) {
    const color = ink[clasp[y][x]];
    if (!color) continue;
    g.fillStyle = color;
    for (const i of [x, s - 1 - x]) for (const j of [y, s - 1 - y]) {
      if (SHAPE[j * s + i] !== LIQUID) g.fillRect(i, j, 1, 1);
    }
  }
  if (locked) slate = c;
  else brass = c;
  return c;
}
// The liquid's tones, by depth from the surface (an orb's own colours), and the dark above it.
const DEEP = 0, MID = 1, TOP = 2, FOAM = 3, EMPTY = 4;
const EMPTY_RGB = [13, 11, 20];
// This frame's surface height and rising bubbles, column by column (Orb.render).
const WAVE = new Float64Array(ORB_S), BUBBLE = new Uint8Array(ORB_S);

// Liquid orb rendered per-pixel into a small canvas.
class Orb {
  constructor(colors) {
    this.colors = colors.map(hexToRgb);
    const s = ORB_S;
    this.c = makeCanvas(s, s);
    this.g = this.c.getContext('2d');
    this.img = this.g.createImageData(s, s);
    this.shown = 1;
    // Each tone (deep, mid, top, foam, then the empty dark) under clear glass, its sheen and its
    // shaded edge, as red, green, blue; and the same lit by the glow of a full orb, each frame. The
    // sheen lifts the liquid a third toward white, the empty dark only a little (a third of the way
    // would make a grey moon on every empty or low orb).
    const rgb = [...this.colors, EMPTY_RGB];
    this.tones = new Float64Array(rgb.length * 9);
    rgb.forEach((col, k) => {
      for (let ch = 0; ch < 3; ch++) {
        const c = col[ch], i = k * 9 + ch;
        this.tones[i] = c;
        this.tones[i + 3] = c + (255 - c) * (k === EMPTY ? 0.08 : 0.35);
        this.tones[i + 6] = c * 0.75;
      }
    });
    this.lit = new Uint8ClampedArray(this.tones.length);
    // The rims once, and the whole orb opaque: the square outside it stays clear.
    const d = this.img.data;
    for (let p = 0; p < s * s; p++) {
      if (SHAPE[p] === OUT) continue;
      const col = RIMS[SHAPE[p]];
      if (col) {
        d[p * 4] = col[0];
        d[p * 4 + 1] = col[1];
        d[p * 4 + 2] = col[2];
      }
      d[p * 4 + 3] = 255;
    }
  }

  // glow: how much the liquid shines, pulsing (0 none; the fury orb's ALMOST and FULL:
  // FURY_ORB.glow).
  // The liquid eases toward its level by time: 15% of the way a frame at 60 fps, at any frame rate.
  render(frac, t, glow, dt = 1 / 60) {
    this.shown += (frac - this.shown) * (1 - Math.pow(0.85, dt * 60));
    const s = ORB_S, R = ORB_R, cy = s / 2;
    const d = this.img.data, tones = this.tones, lit = this.lit;
    const level = cy + R - 2 * R * clamp(this.shown, 0, 1);
    const shine = 40 * glow * (0.5 + 0.5 * Math.sin(t * 8));
    for (let k = 0; k < tones.length; k++) lit[k] = glow ? Math.min(255, tones[k] + shine) : tones[k];
    // The surface's swell calms as the orb nears empty: at nought no stray liquid shows at its foot.
    const swell = Math.min(1, this.shown * 8);
    for (let x = 0; x < s; x++) {
      WAVE[x] = (Math.sin(x * 0.45 + t * 3) * 1.1 + Math.sin(x * 0.2 - t * 2) * 0.8) * swell;
      BUBBLE[x] = Math.floor((t * 7 + x * 13) % 9) === 0 ? 1 : 0;
    }
    // The tones by depth over the liquid there is, at least half an orb's: a low orb darkens toward
    // its foot as a full one does (by the whole orb's depth it would be all foam and top, paler than
    // full), and a sliver of one still never goes all to the deepest.
    const deep = Math.max(R, cy + R - level);
    for (let y = 0; y < s; y++) {
      const depth = (y - level) / deep;
      const tone = depth < 0.08 ? FOAM : depth < 0.3 ? TOP : depth < 0.65 ? MID : DEEP;
      // Rising bubbles.
      const bubbles = Math.floor(y + t * 20) % 11 === 0;
      for (let x = 0; x < s; x++) {
        const p = y * s + x;
        if (SHAPE[p] !== LIQUID) continue;
        const k = y + 0.5 > level + WAVE[x] ? (bubbles && BUBBLE[x] ? FOAM : tone) : EMPTY;
        const j = k * 9 + GLASS[p] * 3, i = p * 4;
        d[i] = lit[j];
        d[i + 1] = lit[j + 1];
        d[i + 2] = lit[j + 2];
      }
    }
    this.g.putImageData(this.img, 0, 0);
    return this.c;
  }
}

// A crisp ring of radius r round (cx, cy) on the HUD.
function orbRing(ctx, cx, cy, r, color) {
  const img = ringSprite(r, color);
  ctx.drawImage(img, Math.round(cx - img.width / 2), Math.round(cy - img.height / 2));
}

// The fury orb not open yet (Player.ultLocked): the same glass, opaque as every other piece of the
// HUD, in quiet slate rims round a flat dark inside with its shaded edge, no sheen and no liquid;
// its padlock goes over it. Made once.
let LOCKED_ORB = null;
function lockedOrb() {
  if (LOCKED_ORB) return LOCKED_ORB;
  const s = ORB_S, c = makeCanvas(s, s), g = c.getContext('2d'), img = g.createImageData(s, s), d = img.data;
  const cols = [null, RIMS[INK], hexToRgb('#5a6988'), hexToRgb('#3a4466'), hexToRgb('#1d1928')];
  for (let p = 0; p < s * s; p++) {
    const col = cols[SHAPE[p]];
    if (!col) continue;
    const k = GLASS[p] === 2 ? 0.75 : 1;
    d[p * 4] = col[0] * k;
    d[p * 4 + 1] = col[1] * k;
    d[p * 4 + 2] = col[2] * k;
    d[p * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return (LOCKED_ORB = c);
}

// A won night's banner in logo letters (layoutBanners), the results' victory ramp.
const DAWN_LOGO = ['#ffffff', '#fee761', '#feae34', '#f77622', '#be4a2f'];
// The clock's colours (drawTop): under a minute left, past a Ranked best, else; made once.
const CLOCK_GOLD = ['#ffffff', '#fee761', '#feae34'], CLOCK_GREEN = ['#ffffff', '#9ee562', '#63c74d'], CLOCK_PLAIN = ['#ffffff', '#ffffff', '#c0cbdc'];

// A dark backing behind a line (the banners', the stir's): w by h at x, y, stepped at its
// ends, in the caller's alpha.
function stepBacking(ctx, x, y, w, h) {
  ctx.fillStyle = '#181425';
  ctx.fillRect(x + 2, y, w - 4, 1);
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
  ctx.fillRect(x + 2, y + h - 1, w - 4, 1);
}

// Skip the faint fringe of the hero's menu pose. Its original pixels
// give us the exact alpha without a GPU readback during the first ultimate.
const SOLID = new WeakMap();
function solidRows(frame) {
  let r = SOLID.get(frame);
  if (r) return r;
  const { w, h, d } = frame.buf;
  let top = h, bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((d[y * w + x] >>> 24) < 128) continue;
      top = Math.min(top, y);
      bottom = y;
      break;
    }
  }
  r = bottom < 0 ? { bottom: h - 1, h } : { bottom, h: bottom - top + 1 };
  SOLID.set(frame, r);
  return r;
}

// The ultimate's name for its cut-in, never drawn below its own size (a fraction drops rows and
// columns of its letters): the logo if it fits w across, else on two lines split nearest the middle
// if they fit h; the same with the bold logo at half the size; else the bold text itself.
const ULT_COLORS = ['#ffffff', '#fee761', '#f6757a', '#be4a2f', '#73172d'];
const ultLogos = new Map();
function ultLogo(text, w, h) {
  const key = `${text}|${w}|${h}`;
  let c = ultLogos.get(key);
  if (c) return c;
  const words = text.split(' ');
  for (const font of ['normal', 'bold']) {
    const make = (s) => logo(s, ULT_COLORS, '#181425', font);
    c = make(text);
    if (c.width <= w) break;
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = make(words.slice(0, i).join(' ')), b = make(words.slice(i).join(' '));
      if (!best || Math.max(a.width, b.width) < Math.max(best[0].width, best[1].width)) best = [a, b];
    }
    // Each logo carries its outline and shadow below its letters: the second line tucks 3 px up.
    if (best && Math.max(best[0].width, best[1].width) <= w && best[0].height + best[1].height - 3 <= h) {
      c = makeCanvas(Math.max(best[0].width, best[1].width), best[0].height + best[1].height - 3);
      const g = c.getContext('2d');
      g.drawImage(best[1], Math.round((c.width - best[1].width) / 2), best[0].height - 3);
      g.drawImage(best[0], Math.round((c.width - best[0].width) / 2), 0);
      break;
    }
    c = null;
  }
  c ??= textCanvas(text, ULT_COLORS.slice(0, 3), '#181425', null, 'bold');
  ultLogos.set(key, c);
  return c;
}

// The edge markers' arrows and the crypt's aim chevron in whole pixels, never a rotated path (its
// edges come out as half-tone pixels on the HUD's canvas, then blown up S×S): for each of TURNS
// headings, the runs of ink and of colour round the point they are drawn at. inside(u, v), in the
// shape's own frame (u along its heading): 2 its colour, 1 its ink, 0 clear; any clear pixel beside
// its colour is ink too, so the rim is closed all round.
const TURNS = 32;
function bakeTurns(inside, reach) {
  const n = 2 * reach, turns = [];
  for (let i = 0; i < TURNS; i++) {
    const a = (i / TURNS) * TAU, cs = Math.cos(a), sn = Math.sin(a), at = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const px = x - reach + 0.5, py = y - reach + 0.5;
        at[y * n + x] = inside(px * cs + py * sn, -px * sn + py * cs);
      }
    }
    const col = (x, y) => x >= 0 && y >= 0 && x < n && y < n && at[y * n + x] === 2;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) if (!at[y * n + x] && (col(x - 1, y) || col(x + 1, y) || col(x, y - 1) || col(x, y + 1))) at[y * n + x] = 1;
    }
    const runs = [[], []];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; ) {
        const k = at[y * n + x];
        let e = x + 1;
        while (e < n && at[y * n + e] === k) e++;
        if (k) runs[k - 1].push(x - reach, y - reach, e - x);
        x = e;
      }
    }
    turns.push(runs);
  }
  return turns;
}
const turnOf = (a) => ((Math.round((a / TAU) * TURNS) % TURNS) + TURNS) % TURNS;
// A baked shape at heading a, round the context's origin: its ink, then its colour.
function drawTurn(ctx, turns, a, color) {
  const [ink, col] = turns[turnOf(a)];
  ctx.fillStyle = '#181425';
  for (let i = 0; i < ink.length; i += 3) ctx.fillRect(ink[i], ink[i + 1], ink[i + 2], 1);
  ctx.fillStyle = color;
  for (let i = 0; i < col.length; i += 3) ctx.fillRect(col[i], col[i + 1], col[i + 2], 1);
}
// The triangle from (tip, 0) back to (back, ±half).
const inTriangle = (u, v, tip, back, half) => u <= tip && u >= back && Math.abs(v) <= (half * (tip - u)) / (tip - back);
let ARROWS = null, CHEVRONS = null;
// The marker's arrow: its point 4 px ahead, 3 back, 6 wide, in an ink rim a pixel or two round it.
const arrows = () => (ARROWS ??= bakeTurns((u, v) => (inTriangle(u, v, 4, -3, 3) ? 2 : inTriangle(u, v, 6, -4, 5) ? 1 : 0), 7));
// The aim chevron: (-2, -4) to (3, 0) to (-2, 4), a pixel thick in a pixel of ink.
function segDist(u, v, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, k = clamp(((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(u - x0 - k * dx, v - y0 - k * dy);
}
const chevrons = () => (CHEVRONS ??= bakeTurns((u, v) => {
  const d = Math.min(segDist(u, v, -2, -4, 3, 0), segDist(u, v, 3, 0, -2, 4));
  return d < 0.8 ? 2 : d < 1.5 ? 1 : 0;
}, 7));

// A ring w px wide round (cx, cy), rx across and ry down, in whole pixels: a run or two a row.
function ringBand(ctx, cx, cy, rx, ry, w) {
  const ix = rx - w, iy = ry - w;
  for (let y = -ry; y < ry; y++) {
    const yc = y + 0.5, ox = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yc / ry) ** 2)));
    if (ox <= 0) continue;
    const inx = Math.abs(yc) < iy ? Math.round(ix * Math.sqrt(1 - (yc / iy) ** 2)) : 0;
    if (inx <= 0) ctx.fillRect(cx - ox, cy + y, 2 * ox, 1);
    else {
      ctx.fillRect(cx - ox, cy + y, ox - inx, 1);
      ctx.fillRect(cx + inx, cy + y, ox - inx, 1);
    }
  }
}

// Where a line of text drawn at y ends, its outline and all.
const lineBottom = (y) => y + GLYPH_H + 1;
// Boss health belongs beside the foe, leaving the top edge to the clock.
const BAR_W = (W) => Math.min(72, W - 24);
const BAR_NAME = ['#fee761', '#feae34', '#be4a2f'];
export const BAR_FALL = { hold: 0.8, flash: 0.15, drop: 0.7, pieces: 22 };
// The experience bar's wrap, so a level gained never snaps the bar down to what is left: levels
// gained at once run it to its end at `fill` bars a second, flash it white for `flash` s (FLASHES:
// SOFT: FLASH_SOFT) and start it again from nought, one by one; within a level it eases to the
// hero's at `ease` a second; of a burst of many (the developer's +10) only the last `most` are run.
export const XP_WRAP = { fill: 5, flash: 0.1, ease: 17, most: 3 };
function barFrame(ctx, x, y, w) {
  ctx.fillStyle = '#181425';
  ctx.fillRect(x - 2, y - 2, w + 4, 10);
  ctx.fillStyle = '#3e2731';
  ctx.fillRect(x, y, w, 6);
}
// The phase notches at a quarter, a half and three quarters.
function barNotches(ctx, x, y, w) {
  ctx.fillStyle = '#181425';
  for (let q = 1; q < 4; q++) ctx.fillRect(x + Math.round((w * q) / 4), y, 1, 6);
}

// The clock the HUD shows, and the pause screen with it: a timed run's time left; Ranked's and a
// Dungeon Run's time so far.
export const clockCountsDown = (g) => g.mode !== 'dungeon' && g.mode !== 'ranked';
export const clockTime = (g) => (clockCountsDown(g) ? Math.max(0, g.duration - g.time) : g.time);
// The clock as it is read, in whole seconds (the HUD's and the pause's): a countdown rounds up, as
// the sun-seal's and the ultimate's do, so it reads 00:00 only when the time is up and not for the
// whole of its last second; a clock counting up shows the seconds gone.
export const clockShown = (g) => (clockCountsDown(g) ? Math.ceil(clockTime(g)) : clockTime(g));
// Overtime: a Survival run past its time with the map's final boss still to fall (Game.update's
// 'Time survived!'). The clock has nothing left to count, so it says what is left to do.
export const inOvertime = (g) => g.mode === 's15' && g.time >= g.duration && !g.finalBossDefeated && !g.levelComplete;

// The markers at the screen's edge: an arrow, and beside it, on the inner side, the icon of what it
// points at, so that colour is not all that tells a boss from a Shrine of Might, or a chest from the
// thief. The arrow keeps within MARK_R of where it stands (its tip, its bob, rounding); the icon's
// middle is MARK_IN further in. The band's edges go round from the top: top, right, bottom, left.
const MARK_R = 9, MARK_IN = 11;
const IN_X = [0, -1, 0, 1], IN_Y = [1, 0, -1, 0];
// A boss off the screen shows his health on his marker (Hud.pointer's hp): a bar 18×4 with its frame,
// MARK_BAR_W of it his health, its top-left this far from the icon's middle by the edge it stands on:
// under the icon at the top and the sides (slid inward there, clear of the arrow's reach and bob),
// over it at the bottom.
const MARK_BAR_W = 16, BAR_DX = [-9, -15, -9, -3], BAR_DY = [5, 5, -9, 5];
// The icons: 6×6, 8×8 with the outline. A shrine's gem (#) is its shrine's colour.
const MARK_ART = {
  sun: ['..YY..', '.cwwc.', 'YwYYwY', 'YwYYwY', '.cwwc.', '..YY..'],
  boss: ['.zzzz.', 'zzzzzz', 'zxzzxz', 'zxzzxz', '.zzzz.', '.zkkz.'],
  chest: ['.bbbb.', 'bBBBBb', 'yyYYyy', 'bByyBb', 'bBBBBb', 'bbbbbb'],
  coin: ['.yyyy.', 'yYYYyo', 'yYyyyo', 'yYyyyo', 'yyyyoo', '.oooo.'],
  crypt: ['.NNNN.', 'NNppNN', 'NpPPpN', 'NpPPpN', 'NpPPpN', 'NNNNNN'],
  stairs: ['....GG', '....Gg', '..GGgg', '..Gggg', 'GGgggg', 'Gggggg'],
  shrine: ['..##..', '.#w##.', '..##..', '.GGgg.', '.Gggg.', 'GGgggg'],
  warn: ['..oo..', '.okko.', '.okko.', 'ookkoo', 'oooooo', 'ookkoo'], // an event coming: a warning triangle
  // Nanni's stall (game/stall.js): a red and cream chequered awning on two posts, gold on the counter
  // under it, so that it is no chest's box though its arrow is the chest's colour.
  stall: ['rTrTrT', 'TrTrTr', '.b..b.', '.byYb.', 'bBBBBb', '.m..m.'],
  // A boss's trophy left lying (Game.takeTrophy): its horned, red-eyed skull on its stone plinth, as
  // it stands on the ground (i_trophy), not the boss's bare skull.
  trophy: ['T....T', 'TzzzzT', 'zxzzxz', '.zzzz.', 'GGGGGG', 'NNNNNN'],
};
const SHRINE_GEMS = { fury: 'r', haste: 'c', fortune: 'y', wisdom: 'j', protection: 'L' };
let MARKS = null;
function marks() {
  if (MARKS) return MARKS;
  const icon = (rows) => buildSprite('mark', { frames: [rows] }).frames[0].c;
  MARKS = { shrine: {} };
  for (const [id, rows] of Object.entries(MARK_ART)) if (id !== 'shrine') MARKS[id] = icon(rows);
  for (const [id, gem] of Object.entries(SHRINE_GEMS)) MARKS.shrine[id] = icon(MARK_ART.shrine.map((r) => r.replaceAll('#', gem)));
  return MARKS;
}

// This frame's band the markers stand on, and the boxes ([x, y, w, h]) they keep off
// (Hud.markerBand); where a marker stands (placeMarker). Reused from frame to frame.
const BAND = { top: 0, right: 0, bottom: 0, left: 0 };
const KEEP = [];
let keepN = 0;
function keep(x, y, w, h) {
  const k = (KEEP[keepN++] ??= [0, 0, 0, 0]);
  k[0] = x;
  k[1] = y;
  k[2] = w;
  k[3] = h;
}
const SPOT = { x: 0, y: 0, edge: 0 };

// The point u of the way round the band, clockwise from its top-left corner, into SPOT.
function bandPoint(u) {
  const b = BAND, w = b.right - b.left, h = b.bottom - b.top, round = 2 * (w + h);
  u = ((u % round) + round) % round;
  if (u < w) (SPOT.x = b.left + u), (SPOT.y = b.top), (SPOT.edge = 0);
  else if (u < w + h) (SPOT.x = b.right), (SPOT.y = b.top + u - w), (SPOT.edge = 1);
  else if (u < 2 * w + h) (SPOT.x = b.right - (u - w - h)), (SPOT.y = b.bottom), (SPOT.edge = 2);
  else (SPOT.x = b.left), (SPOT.y = b.bottom - (u - 2 * w - h)), (SPOT.edge = 3);
}

// Whether a marker standing at SPOT, arrow and icon (and its health bar, a boss's: bar), is clear of
// every box it keeps off.
function spotClear(bar = false) {
  const e = SPOT.edge, x = SPOT.x, y = SPOT.y, ix = x + IN_X[e] * MARK_IN, iy = y + IN_Y[e] * MARK_IN;
  let x0 = Math.min(x - MARK_R, ix - 5), x1 = Math.max(x + MARK_R, ix + 5);
  let y0 = Math.min(y - MARK_R, iy - 5), y1 = Math.max(y + MARK_R, iy + 5);
  if (bar) {
    const bx = ix + BAR_DX[e], by = iy + BAR_DY[e];
    x0 = Math.min(x0, bx - 1);
    x1 = Math.max(x1, bx + 19);
    y0 = Math.min(y0, by - 1);
    y1 = Math.max(y1, by + 5);
  }
  for (let i = 0; i < keepN; i++) {
    const k = KEEP[i];
    if (x0 < k[0] + k[2] && x1 > k[0] && y0 < k[1] + k[3] && y1 > k[1]) return false;
  }
  return true;
}

// Where the marker toward HUD point (sx, sy) stands, into SPOT: where the line from the band's
// middle toward it crosses the band, or, if that is on something it keeps off, the nearest spot
// along the band that is not. bar: it carries a boss's health bar too (spotClear).
function placeMarker(sx, sy, bar = false) {
  const b = BAND, w = b.right - b.left, h = b.bottom - b.top;
  const a = Math.atan2(sy - (b.top + b.bottom) / 2, sx - (b.left + b.right) / 2), c = Math.cos(a), s = Math.sin(a);
  const kx = w / 2 / Math.abs(c || 1e-6), ky = h / 2 / Math.abs(s || 1e-6);
  let u;
  if (kx < ky) u = c > 0 ? w + h / 2 + s * kx : 2 * w + (3 * h) / 2 - s * kx;
  else u = s > 0 ? w + h + w / 2 - c * ky : w / 2 + c * ky;
  bandPoint(u);
  if (spotClear(bar)) return;
  for (let d = 1; d < w + h; d++) {
    bandPoint(u + d);
    if (spotClear(bar)) return;
    bandPoint(u - d);
    if (spotClear(bar)) return;
  }
  bandPoint(u);
}

// Whether a foe stands where the hero has seen: in a crypt or on a Dungeon Run floor, a tile of the
// fog he has lit (Dungeon.seenAt), and in a crypt with no wall between them now (Game.inView);
// anywhere in the forest.
const seenBy = (g, e) => (!g.world.seenAt || g.world.seenAt(e.x, e.y)) && g.inView(e);

// Whether world point (wx, wy) stands far enough in on a W × H screen that no edge marker points at
// it (Hud.pointer).
function markOn(g, wx, wy, W, H) {
  const cam = g.cam, z = cam.S / view.S, sx = (wx - cam.x) * z, sy = (wy - cam.y) * z;
  return sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8;
}

// A boss's trophy this near (world px) a chest still lying there shares the chest's marker: the two
// lie side by side (Game.bossDefeated), and two markers would stand on one another.
const TROPHY_BY = 48;
function chestBy(g, t) {
  for (const pk of g.pickups) if (pk.kind === 'chest' && !pk.dead && Math.abs(pk.x - t.x) < TROPHY_BY && Math.abs(pk.y - t.y) < TROPHY_BY) return true;
  return false;
}

// The elites named this frame (the nearest the hero), and how far each is (squared).
const NAMED = 3;
const NEAR = new Array(NAMED).fill(null), NEAR_D = new Float64Array(NAMED);

// Puts `thing`, d (squared) from the hero, into the nearest-first list `into` (how far each is in
// `dist`), which holds n now and into.length at most: one no nearer than a full list's last stays
// out. Returns how many the list holds after.
function nearest(into, dist, n, thing, d) {
  const most = into.length;
  if (n === most && d >= dist[most - 1]) return n;
  let i = n < most ? n++ : most - 1;
  for (; i > 0 && dist[i - 1] > d; i--) {
    into[i] = into[i - 1];
    dist[i] = dist[i - 1];
  }
  into[i] = thing;
  dist[i] = d;
  return n;
}

// Over a foe's head, in HUD pixels (overHead).
const AT = { x: 0, y: 0 };
// How much higher a flyer's head is, in world px: it is drawn off the ground and bobs (enemies.js
// HOVER, up 6 and bob 2), and its name and bar would otherwise sit on its body.
const FLY_LIFT = 8;
// What the elites' names keep off this frame (drawNames): the bars, the hero and the names placed
// before, each [x, y, w, h]. Reused from frame to frame.
const TAKEN = [];
let takenN = 0;
// A piece of gear's name on the ground (drawNames): its plate's foot this many world px over where
// it lies, clear of its icon and its bob; and the text's settings, one object for every frame. Only
// the GEAR_MOST pieces nearest the hero are named, so that a pile's names do not bury the fight:
// GEAR and GEAR_D hold them this frame, and how far each is (squared).
const GEAR_LABEL = 19;
const GEAR_TEXT = { align: 'center', color: '' };
const GEAR_MOST = 4;
const GEAR = new Array(GEAR_MOST).fill(null), GEAR_D = new Float64Array(GEAR_MOST);
const [CHEST_TIP, SHORT_CHEST_TIP] = ['Walk here to upgrade', 'Free upgrade']
  .map(text => ({ text, width: textWidth(text) + 10 }));
// A Dungeon Run floor's seal over its frozen guardian (Hud.drawSeal): the ice's cyan.
const SEAL_TEXT = { align: 'center', color: '#2ce8f5' };
function take(x, y, w, h) {
  const r = (TAKEN[takenN++] ??= [0, 0, 0, 0]);
  r[0] = x;
  r[1] = y;
  r[2] = w;
  r[3] = h;
}
function untaken(x, y, w, h) {
  for (let i = 0; i < takenN; i++) {
    const r = TAKEN[i];
    if (x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]) return false;
  }
  return true;
}

// The build as the HUD shows it, copied so it stays as it is (Hud.held): each weapon (w, the weapon
// itself, for the crypt's dimming; its icon, level and whether it had evolved), each relic's
// [id, rank], the gold.
export function heldBuild(g) {
  return {
    weapons: g.player.weapons.map((w) => ({ w, icon: w.def.icon, level: w.level, rankBonus: w.effectiveRank(1) - 1, evolved: w.evolved })),
    relics: [...g.player.passives.entries()],
    blessings: Object.fromEntries(blessingTypes.map(def => [def.count, g.player[def.count]])),
    gold: g.gold,
  };
}

// How long a slot a chest has just raised stays lit (ui/chest.js ChestOverlay): seconds.
export const SLOT_LIT = 0.3;

// One thing a chest gave (an item of Game.rollChest), now shown on a held build: an evolution, a
// weapon or relic a level up or new. (A filler shows in no slot: a Blessing, a heal, and a Purse
// of Gold, whose gold the chest's screen counts with its own and its coins carry to the counter.)
// Returns the slot it changed, { row: 'w' (a weapon's) or 'r' (a relic's), i }, or null: the
// chest's screen lights that cell on the loadout plates (ChestOverlay.litCell). A fusion's two
// parents' cells become one, in the first's place, and it says which cell it took away (gone, in
// the cells as they were).
export function revealOn(held, it, g) {
  if (it.type === 'evolve') {
    if (it.fusion && it.w.parts) {
      // A fusion (Game.fuse): the held build still holds its two parents.
      const [a, b] = it.w.parts, ia = held.weapons.findIndex((x) => x.w === a), ib = held.weapons.findIndex((x) => x.w === b);
      if (ia < 0 || ib < 0) return null;
      held.weapons[ia] = { w: it.w, icon: WEAPONS[it.id].icon, level: MAX_WEAPON_LEVEL, rankBonus: 0, evolved: true };
      held.weapons.splice(ib, 1);
      return { row: 'w', i: ia - (ib < ia ? 1 : 0), gone: ib };
    }
    const i = held.weapons.findIndex((x) => x.w === it.w);
    if (i >= 0) {
      Object.assign(held.weapons[i], { icon: WEAPONS[it.id].icon, level: MAX_WEAPON_LEVEL, evolved: true });
      return { row: 'w', i };
    }
  } else if (it.type === 'weapon') {
    let i = held.weapons.findIndex((x) => x.w.id === it.id);
    if (i >= 0) held.weapons[i].level = it.level;
    else {
      const w = g.player.weapons.find((x) => x.id === it.id);
      if (!w) return null;
      i = held.weapons.push({ w, icon: w.def.icon, level: it.level, rankBonus: w.effectiveRank(1) - 1, evolved: false }) - 1;
    }
    return { row: 'w', i };
  } else if (it.type === 'passive') {
    let i = held.relics.findIndex(([id]) => id === it.id);
    if (i >= 0) held.relics[i][1] = it.level;
    else i = held.relics.push([it.id, it.level]) - 1;
    return { row: 'r', i };
  } else if (FILLERS[it.type]?.count && held.blessings) {
    held.blessings[FILLERS[it.type].count]++;
  }
  return null;
}

// The chance a lord's fall drops gear (the item rows of LORD_DROPS): the deepest lord's named weapon
// drops with it (Game.lordDefeated), as the crypt door's sign tells. Read from the table each time.
export function lordItemChance() {
  let k = 0;
  for (const d of LORD_DROPS) if (d.item) k += d.odds;
  return k;
}

export class Hud {
  constructor(g) {
    this.g = g;
    this.hp = new Orb(['#5c0f1c', '#a22633', '#e43b44', '#f6757a']);
    this.fury = new Orb(['#2a1438', '#68386c', '#b55088', '#f6757a']);
    this.furyFull = new Orb(['#3b2346', '#b55088', '#f6757a', '#ffffff']);
    // The experience bar as shown (drawXp): how full, for which level (null until first drawn), and
    // its flash at a level gained.
    this.xpShown = 0;
    this.xpLevel = null;
    this.xpFlash = 0;
    // While a chest shows what it gave (ChestOverlay), the build as it was before it, which the
    // loadout plates (loadoutItems) and the gold counter show until each thing is revealed
    // (heldBuild); null: as it is.
    this.held = null;
    // The boss or lord whose bar was drawn last frame (its id, name line and drained bar then), and
    // the bar of one that fell, breaking up (barFall).
    this.barE = null;
    this.barId = 0;
    this.barLabel = '';
    this.barShown = 0;
    this.fall = null;
    // Where that bar and its name stand this frame, [x, y, w, h], which the edge markers keep off
    // (barKeep); barUp: whether one is up this frame.
    this.barBox = [0, 0, 0, 0];
    this.barUp = false;
    // A Dungeon Run floor's seal as last shown over its frozen guardian (drawSeal): its percentage,
    // what is left to do, and the line made of them, made again only when they change.
    this.sealPct = -1;
    this.sealAsk = '';
    this.sealLabel = '';
    // The banners as laid out this frame, and the block they make, which a boss's bar keeps off
    // (layoutBanners).
    this.bannerRows = [];
    this.bannerSpan = null;
    // Where the ultimate's kill count stands while it counts, which the edge markers keep off.
    this.killBox = null;
    // The gold counter as shown over a chest's screen (drawGold): it rolls up to the gold
    // (Game.gold, or a chest's held gold) over about half a second, pulsing as it gains.
    this.goldRoll = 0;
    this.goldPulse = 0;
    // The hero's health as last seen and what blows just took from it, as the bar under him shows
    // it (trackHp, HP_TRAIL), in health points so a card that raises his most shows no loss; and the
    // locked fury orb's countdown, its line made again only when its second changes (lockLabel).
    this.hpSeen = null;
    this.hpTrail = 0;
    this.hpHold = 0;
    this.lockLeft = -1;
    this.lockText = '';
  }

  // What blows took off the hero's health lies on in his bar (HP_TRAIL) for `hold` s from the last,
  // so a flurry reads as one span, then drains away; a heal or a revive takes it up at once.
  trackHp(p, dt) {
    if (this.hpSeen === null || p.dead) this.hpSeen = this.hpTrail = p.hp;
    if (p.hp < this.hpSeen - 0.01) this.hpHold = HP_TRAIL.hold;
    else if (this.hpHold > 0) this.hpHold -= dt;
    else this.hpTrail += (p.hp - this.hpTrail) * (1 - Math.pow(HP_TRAIL.ease, dt * 60));
    if (p.hp >= this.hpTrail) this.hpTrail = p.hp;
    this.hpSeen = p.hp;
  }

  // A fury orb picked up: a comet from world point (x, y) to the HUD's orb, carrying `amount` of the
  // fury (already the hero's: the orb's fill waits for it, drawOrbs).
  comet(x, y, amount) {
    if (this.g.player.ultLocked) return; // no fury to carry to a locked orb
    const cam = this.g.cam, z = cam.S / view.S;
    (this.comets ??= []).push({ x: (x - cam.x) * z, y: (y - 8 - cam.y) * z, amount, t: 0 });
  }

  // The fury the orb shows: the hero's, less what is still flying to it.
  shownFury() {
    let f = this.g.player.fury;
    for (const c of this.comets || []) f -= c.amount;
    return Math.max(0, f);
  }

  // dt: real seconds since the last frame (the falling bar runs by it).
  draw(ctx, W, H, t, dt = 1 / 60) {
    const g = this.g, p = g.player;
    const belt = this.loadout(W, H);
    this.lastDt = dt;
    this.trackHp(p, dt);
    // What belongs to the world first, under the HUD's own chrome: the rings on the ground, the
    // ultimate's dimming, the elites' names and the hero's bar (drawn later, they would print over
    // the plates and orbs), and a night boss's letterbox bars (they would cut the orbs and plates in
    // half).
    this.drawRingWarnings(ctx, W, H, t);
    this.drawUltDim(ctx, W, H);
    this.layoutBanners(W, H); // shared by the stall label, boss bar, crypt and arrival
    // A fallen hero lies across the old upright label exclusion. Leave
    // the collapse, dropped gear and rising soul clear of enemy labels.
    if (!p.dead) {
      this.drawNames(ctx, W, H);
      drawStallLabel(ctx, this, W, H);
    }
    this.drawLetterbox(ctx, W, H);
    this.drawArrivalEdge(ctx, W, H); // the edge a boss comes in by, inside the bars
    this.drawXp(ctx, W, p, dt);
    // No plates under a screen over the run (covered) less than 300 px high: its foot line and
    // buttons (the level-up's tip, BANISH and REROLL; a chest's gold and COLLECT) run across them
    // there. Nanni's stall stands clear of them (ui/loot-layout.js shopLayout), so they stay under it.
    if (!this.covered() || H >= 300 || g.loot?.visit) drawLoadout(ctx, belt, t);
    this.drawTop(ctx, W, t, dt);
    if (this.showSeals()) this.drawSeals(ctx, W);
    if (input.device === 'touch') this.drawTouchHp(ctx, W, p, t); // the orb's corner is under the steering thumb
    this.drawOrbs(ctx, W, H, p, t, belt, dt);
    drawPotions(ctx, this, W, H, t); // the potions over the health orb, once the run has had one
    this.drawBoss(ctx, W, dt, H);
    this.drawCryptStrike(ctx, W, H, belt);
    this.drawCryptDoor(ctx, W, H, belt);
    this.drawIndicators(ctx, W, H, t, belt);
    this.drawMapHint(ctx, W, H, belt);
    this.drawSpeech(ctx, W, H);
    this.drawBanners(ctx, W);
    this.drawArrival(ctx, W, H);
    this.drawSlain(ctx, W, H);
    if (g.showMap && g.world.drawMap) g.world.drawMap(ctx, W, H);
    // The ultimate's cut-in over all of it (drawn under them, the hero's bar, the markers, the
    // banners and its own name would print across its band); the touch stick stays over it, as he
    // still moves.
    this.drawUltBand(ctx, W, H);
    if (input.device === 'touch') this.drawTouch(ctx, W, H, p);
    if (g.state === 'dying') this.drawDepartingSoul(ctx);
  }

  // Open menus pin their layout so a device handoff keeps the same targets.
  loadout(W, H, touch = input.device === 'touch') {
    return loadoutLayout(W, H, touch, loadoutItems(this.g, this.held), view.safe);
  }

  // Whether a screen stands over the run: the level-up's cards ('levelup'), or a chest's, a
  // trophy's or Nanni's stall ('chest'). The level and the ultimate's name are not drawn under
  // it, as they would peek out beside its panels.
  covered() {
    const s = this.g.state;
    return s === 'levelup' || s === 'chest';
  }

  // dt: real seconds since the last frame (the wrap runs on it, under the cards too: XP_WRAP).
  drawXp(ctx, W, p, dt = 1 / 60) {
    const f = clamp(p.xp / p.xpNext, 0, 1);
    // A new run's bar, or a level taken back: as it stands.
    if (this.xpLevel === null || p.level < this.xpLevel) {
      this.xpLevel = p.level;
      this.xpShown = f;
      this.xpFlash = 0;
    }
    this.xpLevel = Math.max(this.xpLevel, p.level - XP_WRAP.most);
    if (this.xpFlash > 0) {
      this.xpFlash -= dt;
      if (this.xpFlash <= 0) {
        this.xpLevel++;
        this.xpShown = 0;
      }
    } else if (this.xpLevel < p.level) {
      this.xpShown = Math.min(1, this.xpShown + XP_WRAP.fill * dt);
      if (this.xpShown >= 1) this.xpFlash = XP_WRAP.flash;
    } else {
      this.xpShown += (f - this.xpShown) * (1 - Math.exp(-dt * XP_WRAP.ease));
      if (f < this.xpShown) this.xpShown = f;
    }
    ctx.fillStyle = '#181425';
    ctx.fillRect(0, 0, W, 7);
    ctx.fillStyle = '#262b44';
    ctx.fillRect(1, 1, W - 2, 5);
    const w = Math.round((W - 2) * this.xpShown);
    ctx.fillStyle = '#124e89';
    ctx.fillRect(1, 1, w, 5);
    ctx.fillStyle = '#0099db';
    ctx.fillRect(1, 1, w, 3);
    ctx.fillStyle = '#2ce8f5';
    ctx.fillRect(1, 1, w, 1);
    if (w > 2) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w - 1, 1, 2, 5);
    }
    if (this.xpFlash > 0) {
      // A level gained: the full bar flashes white (FLASHES: SOFT, held to FLASH_SOFT).
      ctx.globalAlpha = this.g.settings.softFlash === true ? FLASH_SOFT : 0.9;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, 1, W - 2, 5);
      ctx.globalAlpha = 1;
    } else if (this.xpShown >= 0.85) {
      // Nearly there (85%): a shine runs along the bar and it breathes brighter.
      const t = this.g.clock, at = ((t * 1.6) % 1) * w;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 9);
      ctx.fillStyle = '#c0f8ff';
      ctx.fillRect(1, 1, w, 2);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(at), 1, 6, 5);
      ctx.globalAlpha = 1;
    }
    // The level as the bar has come to it, a step at each flash; none under a screen over the run.
    if (!this.covered()) drawText(ctx, `LV ${this.xpLevel + (this.xpFlash > 0 ? 1 : 0)}`, W - 3, 9, { align: 'right', color: ['#ffffff', '#fee761', '#feae34'] });
  }

  // The clock at the top of the screen; and, once a frame, the gold counter's roll, which drawGold
  // shows over a chest's screen.
  drawTop(ctx, W, t, dt = 1 / 60) {
    const g = this.g, remain = clockTime(g);
    const base = clockCountsDown(g) && remain < 60
      ? CLOCK_GOLD
      : g.mode === 'ranked' && g.bestBeaten
        ? CLOCK_GREEN
        : CLOCK_PLAIN;
    // The last seconds of a won night (DAWN_COUNT, its last boss slain): each opens on a white clock,
    // at its own size (the clock stays small), as the tick sounds (Game.update).
    const last = g.mode === 's15' && g.finalBossDefeated && remain > 0 && remain <= DAWN_COUNT;
    const color = last && Math.ceil(remain) - remain < 0.2 ? '#ffffff' : base;
    // On the level's line (topLines): at 8 its outline would run into the experience bar's frame.
    // In overtime the clock's place says what is left to do (in full where the top line has the
    // room; a narrow phone's health number stands close beside the clock).
    const time = inOvertime(g) ? (W >= 320 ? 'DEFEAT THE BOSS' : 'BOSS') : fmtTime(clockShown(g)), mid = Math.floor(W / 2), side = Math.ceil(textWidth(time) / 2) + 6;
    ctx.globalAlpha = 0.84;
    stepBacking(ctx, mid - side, 7, side * 2, 13);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ce925d';
    ctx.fillRect(mid - side + 1, 10, 1, 5);
    ctx.fillRect(mid + side - 2, 10, 1, 5);
    drawText(ctx, time, mid, 9, { align: 'center', color });
    // Gold, rolling up to what it is (never down: a fresh run, or a shown chest's held gold, snaps).
    const want = this.held ? this.held.gold : g.gold;
    if (want < this.goldRoll) this.goldRoll = want;
    else if (want > this.goldRoll) {
      const before = Math.floor(this.goldRoll);
      this.goldRoll = Math.min(want, this.goldRoll + Math.max(dt * 8, (want - this.goldRoll) * Math.min(1, dt * 7)));
      if (Math.floor(this.goldRoll) > before) this.goldPulse = 0.18;
    }
    this.goldPulse = Math.max(0, this.goldPulse - dt);
  }

  // Touch only: a small health bar at the top left, clear of the steering thumb that grips the orb's
  // corner, its number beside it as the orb shows it, bright red and pulsing under 30% with the
  // vignette's beat (steady with FLASHES: SOFT). It ends at y 20, above the edge markers' band
  // (topLines() + 2), so no marker need keep off it.
  drawTouchHp(ctx, W, p, t) {
    const x = 5 + view.safe.left, y = 11, w = Math.min(64, Math.floor(W / 2) - 52 - view.safe.left);
    if (w < 24) return;
    const f = p.dead ? 0 : clamp(p.hp / p.maxHp, 0, 1), fw = Math.round(w * f);
    barFrame(ctx, x, y, w);
    ctx.fillStyle = '#a22633';
    ctx.fillRect(x, y, fw, 6);
    ctx.fillStyle = f < 0.3 ? '#ff0044' : '#e43b44';
    ctx.fillRect(x, y, fw, 3);
    ctx.fillStyle = '#f6757a';
    ctx.fillRect(x, y, fw, 1);
    if (f < 0.3 && !p.dead && this.g.settings.softFlash !== true) {
      ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t * 6));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 1, w + 2, 8);
      ctx.globalAlpha = 1;
    }
    drawText(ctx, `${Math.ceil(p.hp)}`, x + w + 4, y - 1, { color: '#ffffff' });
  }

  // The gold counter as it stands (drawTop rolls it up, once a frame), painted over a chest's dim
  // (ChestOverlay), where the chest's coins land on it; it changes nothing.
  drawGold(ctx, W) {
    const right = W - 4, y = 10, gd = fmtNum(Math.floor(this.goldRoll));
    drawText(ctx, gd, right, y + 21, { align: 'right', color: this.goldPulse > 0.09 ? '#ffffff' : '#fee761' });
    ctx.drawImage(SPR.h_coin.frames[0].c, right - textWidth(gd) - 10, y + 21 - (this.goldPulse > 0 ? 1 : 0));
  }

  drawOrbs(ctx, W, H, p, t, belt = this.loadout(W, H), dt = 1 / 60) {
    const g = this.g;
    const hpImg = this.hp.render(p.hp / p.maxHp, t, false, dt);
    const ox = 4 + view.safe.left, oy = H - view.safe.bottom - hpImg.height - 4;
    ctx.drawImage(hpImg, ox, oy);
    ctx.drawImage(orbMount(false), ox, oy);
    // Near death (LOW_HEALTH) its number goes light red over the emptied glass, and its rim glows
    // red, beating with his heart (FLASHES: SOFT: steady).
    const hcx = ox + hpImg.width / 2, hcy = oy + hpImg.height / 2, soft = g.settings.softFlash === true;
    const lowHp = !p.dead && p.hp / p.maxHp < LOW_HEALTH.at;
    drawText(ctx, `${Math.ceil(p.hp)}`, hcx, hcy - 4, { align: 'center', color: lowHp ? '#f6757a' : '#ffffff' });
    if (lowHp) {
      const beat = soft ? 0 : Math.max(0, 1 - (p.heartEvery - p.heartT) / LOW_HEALTH.pulse);
      ctx.globalAlpha = 0.45 + 0.45 * beat;
      orbRing(ctx, hcx, hcy, ORB_R + 3, '#ff0044');
      ctx.globalAlpha = 0.2 + 0.3 * beat;
      orbRing(ctx, hcx, hcy, ORB_R + 4, '#f6757a');
      ctx.globalAlpha = 1;
    }
    // A heavy blow: a white ring round it, as long and as strong as the blow was heavy
    // (Game.hurtFlash, WOUND); a nibble's all but unseen, so a crowd's bites don't strobe it.
    if ((g.hurtFlash || 0) > 0.3) {
      ctx.globalAlpha = Math.min(soft ? FLASH_SOFT : 1, (g.hurtFlash - 0.3) / 0.4);
      orbRing(ctx, hcx, hcy, ORB_R + 2, '#ffffff');
      ctx.globalAlpha = 1;
    }
    const shown = this.shownFury();
    const full = p.fury >= 100 && shown >= 100, almost = !full && shown >= FURY_ORB.almost;
    const fImg = (full ? this.furyFull : this.fury).render(shown / 100, t, full ? 1 : almost ? FURY_ORB.glow : 0, dt);
    const fx = W - view.safe.right - fImg.width - 4, fy = H - view.safe.bottom - fImg.height - 4;
    const ocx = fx + fImg.width / 2, ocy = fy + fImg.height / 2;
    // His ultimate not open yet (shared/progress.js ultTime; Player.ultLocked): the orb stands
    // empty and dark in slate behind a padlock, with nothing to press (lockedOrb).
    if (p.ultLocked) {
      ctx.drawImage(lockedOrb(), fx, fy);
      padlock(ctx, ocx - 9, ocy - 9, 2, '#3a4466', '#5a6988');
    } else ctx.drawImage(fImg, fx, fy);
    ctx.drawImage(orbMount(p.ultLocked), fx, fy);
    if (almost) {
      // ALMOST: the rim glows, pulsing.
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 7);
      orbRing(ctx, ocx, ocy, ORB_R + 3, '#fee761');
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 7);
      orbRing(ctx, ocx, ocy, ORB_R + 4, '#f6757a');
      ctx.globalAlpha = 1;
    }
    // FULL: a ring bursts out of it as it fills (on the clock the run's moments keep).
    const since = p.furyFullAt == null ? Infinity : g.clock - p.furyFullAt;
    if (full && since >= 0 && since < FURY_ORB.burst) {
      const k = since / FURY_ORB.burst;
      ctx.globalAlpha = 1 - k;
      orbRing(ctx, ocx, ocy, ORB_R + 3 + k * 16, '#ffffff');
      orbRing(ctx, ocx, ocy, ORB_R + 1 + k * 10, '#fee761');
      ctx.globalAlpha = 1;
    }
    // Fury comets on their way, in the orb's own magenta: a tail of pixels fading back along the
    // arc and a small star for a head, sinking into the orb under its count (drawn after them).
    for (let i = (this.comets || []).length - 1; i >= 0; i--) {
      const c = this.comets[i];
      c.t += this.lastDt || 1 / 60;
      const k = c.t / COMET;
      if (k >= 1) {
        this.comets.splice(i, 1);
        this.cometHit = 0.15;
        continue;
      }
      const e = ease.inQuad(k), at = (kk) => [c.x + (ocx - c.x) * kk, c.y + (ocy - c.y) * kk - Math.sin(kk * Math.PI) * 30];
      for (let j = 8; j >= 1; j--) {
        const [x, y] = at(Math.max(0, e - j * 0.035)), r = j > 4 ? 1 : 2;
        ctx.globalAlpha = 1 - j * 0.1;
        ctx.fillStyle = j > 6 ? '#68386c' : j > 2 ? '#b55088' : '#f6757a';
        ctx.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), r, r);
      }
      const [hx, hy] = at(e), x = Math.round(hx), y = Math.round(hy);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#b55088';
      ctx.fillRect(x - 2, y - 1, 5, 3);
      ctx.fillRect(x - 1, y - 2, 3, 1);
      ctx.fillRect(x - 1, y + 2, 3, 1);
      ctx.fillStyle = '#f6757a';
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillRect(x - 1, y, 3, 1);
    }
    if (this.cometHit > 0) {
      this.cometHit -= this.lastDt || 1 / 60;
      ctx.globalAlpha = clamp(this.cometHit / 0.15, 0, 1);
      orbRing(ctx, ocx, ocy, ORB_R + 2, '#ffffff');
      ctx.globalAlpha = 1;
    }
    // The ultimate's name above the orb, flush with its right edge (centred, a long one would run
    // off); not while its cut-in is up, which shows it big (its band's rule would run through this
    // one), nor under a screen over the run (covered).
    const cutIn = (this.ultT() ?? Infinity) < ULT_LAUNCH.dur, named = !this.covered();
    if (p.ultLocked) {
      // Over a locked orb, only where this run opens it: its name and the time to that, slate, the
      // last ten seconds blinking, then gold (lockLabel). Not while a boss's name card is up.
      const lt = g.card || !named ? '' : this.lockLabel(W);
      if (lt) {
        const left = this.lockLeft;
        const color = left > 10 ? '#8b9bb4' : left > 0 && Math.floor(t * 3) % 2 === 0 ? '#ffffff' : '#fee761';
        drawText(ctx, lt, fx + fImg.width, this.ultLabelY(W, H, belt, lt), { align: 'right', color });
      }
    } else if (p.ult) {
      if (!cutIn && named) drawText(ctx, this.ultLabel(), fx + fImg.width, this.ultLabelY(W, H, belt), { align: 'right', color: '#f6757a' });
    } else if (full && !g.levelComplete) {
      // (On a won level's loot walk the ultimate cannot fire: a full orb shows its plain figure.)
      const key = input.device === 'pad' ? padKey('X') : input.device === 'touch' ? 'TAP' : 'SPACE';
      const blink = Math.floor(t * 3) % 2 === 0;
      drawText(ctx, key, fx + fImg.width / 2, fy + fImg.height / 2 - 4, { align: 'center', color: blink ? '#ffffff' : '#fee761' });
      if (named) drawText(ctx, this.ultLabel(), fx + fImg.width, this.ultLabelY(W, H, belt), { align: 'right', color: blink ? '#fee761' : '#f6757a' });
    } else {
      drawText(ctx, `${Math.floor(shown)}%`, fx + fImg.width / 2, fy + fImg.height / 2 - 4, { align: 'center', color: '#e8b796' });
    }
    // The ultimate's own kills, counting beside the orb while it lasts; the edge markers keep off it
    // (markerBand: killBox).
    const run = g.ultRun;
    this.killBox = null;
    if (run && run.kills > 0) {
      const c = textCanvas(`×${run.kills}`, ['#ffffff', '#f6757a', '#be4a2f'], '#181425', null, 'bold');
      const x = Math.round(fx - c.width * 2 - 4);
      const y = Math.round(x < belt.x + belt.w ? Math.min(ocy - c.height, belt.y - 2 * c.height - 2) : ocy - c.height);
      ctx.drawImage(c, x, y, c.width * 2, c.height * 2);
      const kb = (this.killBoxAt ??= [0, 0, 0, 0]);
      kb[0] = x;
      kb[1] = y;
      kb[2] = c.width * 2;
      kb[3] = c.height * 2;
      this.killBox = kb;
    }
    if (g.player.revives > 0) ctx.drawImage(SPR.i_revival.frames[0].c, ox + hpImg.width - 6, oy - 8, 12, 12);
  }

  // The ultimate's name as the HUD shows it.
  ultLabel() {
    return (this.ultName ??= this.g.player.hero.ultName.toUpperCase());
  }

  // Over a locked fury orb whose ultimate this run opens (Game.ultAt): its name and the time left to
  // it, followed by NEXT RUN once reached. No countdown for a vow of silence alone. Made again
  // only when its second changes; on a narrow screen the time or NEXT RUN alone.
  lockLabel(W) {
    const g = this.g;
    if (!g.player.ultLocked || !(g.ultAt > 0)) return '';
    const left = Math.max(0, g.ultAt - Math.floor(g.time));
    if (left !== this.lockLeft || W !== this.lockW) {
      this.lockLeft = left;
      this.lockW = W;
      const short = left > 0 ? fmtTime(left) : 'NEXT RUN';
      const status = left > 0 ? `${short} TO UNLOCK` : short;
      const text = `${this.ultLabel()} · ${status}`;
      const room = W - view.safe.left - view.safe.right - 2 * ORB_S - 16;
      this.lockText = textWidth(text) <= room ? text : textWidth(status) <= room ? status : short;
    }
    return this.lockText;
  }

  ultLabelY(W, H, belt, label = this.ultLabel()) {
    const y = H - view.safe.bottom - ORB_S - 15;
    const left = W - view.safe.right - 5 - textWidth(label);
    return left < belt.x + belt.w && y + GLYPH_H + 1 >= belt.y && y <= belt.y + belt.h
      ? belt.y - GLYPH_H - 3 : y;
  }

  showSeals() {
    const g = this.g;
    return g.world?.seals?.sites && g.state === 'play' && !g.player.dead && !g.ultLaunch;
  }

  // A single line under the clock, clear of the steering thumb, reward
  // screens and warnings. Its three suns light in the order they are taken.
  drawSeals(ctx, W) {
    const g = this.g, s = g.world.seals, left = Math.ceil(s.end - g.time);
    const done = s.count === 3, urgent = !done && left <= 4;
    const label = done ? (s.healed ? `+${s.healed} HP · ` : '') + `Protection ${SUN_SEALS.protection}s`
      : W < 240 ? `Collect 3 suns · ${left}s` : `Walk over 3 suns · Heal & protect · ${left}s`;
    const w = textWidth(label) + 42, x = Math.round((W - w) / 2), y = lineBottom(9) + 3;
    stepBacking(ctx, x, y, w, 14);
    ctx.fillStyle = done ? '#fee761' : urgent ? '#feae34' : '#2ce8f5';
    ctx.fillRect(x + 1, y + 12, Math.round((w - 2) * (done ? 1 : (s.end - g.time) / SUN_SEALS.seconds)), 1);
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = i < s.count ? 1 : 0.4;
      ctx.drawImage(marks().sun, x + 3 + i * 10, y + 2);
    }
    ctx.globalAlpha = 1;
    drawText(ctx, label, x + 35, y + 2, { color: done ? '#9ee562' : urgent ? '#fee761' : '#ffffff' });
  }

  // The clock and level sit just below the experience bar; the weapon row is reserved separately.
  // A Dungeon Run floor's seal shows over its guardian (drawSeal), not on a line under the clock:
  // the top stays the clock's, and a line there would tell the seal a second time.
  topLines() {
    return lineBottom(9) + (this.showSeals() ? 17 : 0);
  }

  // The boss's (or lord's) bar. When the one it showed falls, its bar stays on, empty, then flashes
  // white and breaks apart (barFall) before another boss still fighting takes it.
  drawBoss(ctx, W, dt, H = view.H) {
    const g = this.g, b = g.boss && !g.boss.dead ? g.boss : null;
    // Fallen: dead, or back in the pool as another monster already (its id changed).
    const was = this.barE;
    if (was && (was.dead || was.id !== this.barId) && !this.fall) this.fall = { t: 0, label: this.barLabel, shown: this.barShown, point: this.barPoint, pieces: null };
    this.barE = null;
    this.barUp = false;
    if (this.fall) {
      this.barFall(ctx, W, dt, H);
      return;
    }
    // While it speaks too (else its bar would go away for every line, often just as an attack
    // winds up): its words then take its name's place over the bar (drawSpeech).
    if (!b || !seenBy(g, b)) return;
    // Over his head while that is on the screen; with his head off it but the point his edge marker
    // stands aside for on it (a tall boss coming down from the top would show neither bar nor
    // marker), held on the screen under the clock. Off the screen, his marker carries his health
    // (pointer).
    const head = this.overHead(b, W, H) && AT.x >= 0 && AT.y >= 0 && AT.x <= W && AT.y <= H;
    if (!head && !markOn(g, b.x, b.y - 10, W, H)) return;
    // It slams in at its time (Game.bossIntro: after a night boss's name card), dropping from
    // above with a white flash.
    const since = b.introT === undefined ? 9 : b.introT - (b.slamAt || 0);
    if (since < 0) return;
    const drop = Math.round((1 - ease.outBack(clamp(since / ARRIVAL.slam, 0, 1))) * 8);
    const label = b.counterReady && b.counterUntil > g.clock ? 'OPEN' : (b.lord ? b.name : b.def.name).toUpperCase();
    const w = BAR_W(W), x = Math.round(clamp(AT.x - w / 2, 3, W - w - 3));
    // The full bubble can be twice as wide as the bar. Place both as one unit.
    const hw = textWidth(label) / 2 + 2, cx = Math.round(clamp(x + w / 2, hw, W - hw));
    const sw = b.speech ? textWidth(b.speech.text) / 2 + 4 : hw;
    const sx = b.speech ? Math.round(clamp(AT.x, sw + 1, W - sw - 1)) : cx;
    const left = Math.min(x - 2, sx - sw), right = Math.max(x + w + 2, sx + sw);
    const above = b.speech ? 16 : 12;
    const y = this.barClear(left, right, above, Math.round(clamp(AT.y - 6, this.topLines() + 16, H - 12)) - drop, H);
    const f = clamp(b.hp / b.maxHp, 0, 1);
    b._shown = b._shown === undefined ? f : b._shown + (f - b._shown) * (1 - Math.pow(0.94, dt * 60)); // by time, as the orbs
    this.barPoint = { x, y, cx: x + w / 2 };
    this.barE = b;
    this.barId = b.id;
    this.barLabel = label;
    this.barShown = b._shown;
    this.barKeep(left, y - above, right, y + 8);
    barFrame(ctx, x, y, w);
    ctx.fillStyle = '#feae34';
    ctx.fillRect(x, y, Math.round(w * b._shown), 6);
    ctx.fillStyle = '#a22633';
    ctx.fillRect(x, y, Math.round(w * f), 6);
    ctx.fillStyle = '#e43b44';
    ctx.fillRect(x, y, Math.round(w * f), 3);
    ctx.fillStyle = '#f6757a';
    ctx.fillRect(x, y, Math.round(w * f), 1);
    barNotches(ctx, x, y, w);
    // A gold mark through the frame where each of his changes of phase still to come lies
    // (bosses.js PHASE_AT); gone once it comes. None for a lord.
    const marks = phaseMarks(b);
    ctx.fillStyle = '#fee761';
    for (let i = 0; i < marks.length; i++) if (b.phase <= i) ctx.fillRect(x + Math.round(w * marks[i]), y - 2, 1, 10);
    // Landed: a white flash. Nearly done (under LOW_HP): the bar pulses white with its heartbeat.
    // (FLASHES: SOFT: the landing flash held to FLASH_SOFT, no pulse.)
    this.pulseT = (this.pulseT || 0) + dt;
    const soft = this.g.settings.softFlash === true;
    const flash = since >= ARRIVAL.slam && since < ARRIVAL.slam + 0.12 ? (soft ? FLASH_SOFT : 0.8) : f < LOW_HP && !soft ? 0.15 + 0.4 * (0.5 + 0.5 * Math.cos((this.pulseT * TAU) / ARRIVAL.beat)) : 0;
    if (flash > 0) {
      ctx.globalAlpha = flash;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 1, w + 2, 8);
      ctx.globalAlpha = 1;
    }
    if (b.speech) return; // its words stand where its name does
    drawText(ctx, label, cx, y - 11, { align: 'center', color: BAR_NAME });
  }

  // The box of a boss's bar and what stands over it, from (x0, y0) to (x1, y1), which the edge
  // markers keep off this frame (markerBand), so a crypt's marker never stands in a lord's name.
  barKeep(x0, y0, x1, y1) {
    const b = this.barBox;
    b[0] = Math.floor(x0);
    b[1] = Math.floor(y0);
    b[2] = Math.ceil(x1) - b[0];
    b[3] = Math.ceil(y1) - b[1];
    this.barUp = true;
  }

  // Keep the hero, including the plume and the health bar at their feet, in
  // sight when a boss approaches from below. Prefer lifting its label over
  // the fight. Near the upper edge the only room may be below both actors.
  barClear(left, right, above, y, H) {
    const { cam, player: p } = this.g, z = cam.S / view.S;
    const hx = (p.x - cam.x) * z, hy = (p.y - cam.y) * z;
    const guard = right > hx - 24 * z && left < hx + 24 * z;
    const up = Math.floor(hy - 44 * z) - 9, down = Math.ceil(hy + 12 * z) + above + 1;
    const min = this.topLines() + 16, max = H - 12;
    if (guard && y > up && y < down) y = up >= min ? up : Math.min(max, down);
    const s = this.bannerSpan;
    if (!s || right <= s.x0 || left >= s.x1 || y + 8 <= s.top || y - above >= s.bottom) return y;
    const a = s.top - 9, b = s.bottom + above + 1;
    const fits = v => v >= min && v <= max && (!guard || v <= up || v >= down);
    if (fits(a) && (!fits(b) || y - a <= b - y)) return a;
    if (fits(b)) return b;
    // The banner and hero can be too close together for a third row.
    if (guard && up >= min && up < a) return up;
    if (guard && down <= max && down > b) return down;
    return y;
  }

  // How far the ultimate's launch has run (Game.launchUlt, ULT_LAUNCH), in seconds from its key:
  // its cut-in has gone at T.dur; null with none.
  ultT() {
    const g = this.g, L = g.ultLaunch, T = ULT_LAUNCH;
    return L ? (L.started ? T.stop + L.t : T.stop - g.ultStop) : null;
  }

  // The ultimate's launch: the screen dims round a light on the hero, under the HUD (the hero and
  // the HUD go on), and a cut-in slides across over everything (drawUltBand).
  drawUltDim(ctx, W, H) {
    const t = this.ultT(), T = ULT_LAUNCH;
    if (t == null) return;
    const g = this.g, fade = t < 0.08 ? t / 0.08 : t > T.dur - 0.15 ? clamp((T.dur - t) / 0.15, 0, 1) : 1;
    const cam = g.cam, z = cam.S / view.S, hx = (g.player.x - cam.x) * z, hy = (g.player.y - 10 - cam.y) * z;
    const grad = ctx.createRadialGradient(hx, hy, 18, hx, hy, Math.hypot(W, H) * 0.5);
    grad.addColorStop(0, 'rgba(10,6,16,0)');
    grad.addColorStop(0.25, `rgba(10,6,16,${(0.55 * fade).toFixed(3)})`);
    grad.addColorStop(1, `rgba(10,6,16,${(0.8 * fade).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // The cut-in: a band sliding in from the left, holding, then away to the right, with his menu
  // pose and the ultimate's name in the logo font.
  drawUltBand(ctx, W, H) {
    const t = this.ultT(), T = ULT_LAUNCH;
    if (t == null || t >= T.dur) return;
    const hero = this.g.player.hero, pose = heroPose(this.g.player), pf = pose.frames[0].c;
    // The pose a whole number of pixels to each of its own (at a fraction some rows and columns come
    // out a pixel wider than the rest), as near the band's own height as that allows, by the rows
    // that are really there (solidRows); the band as tall as it must be to hold him under its top,
    // at most 40% of the screen, and its foot kept above the orbs.
    const solid = solidRows(pose.frames[0]), bh0 = Math.round(H * 0.26);
    const ps = Math.max(1, Math.min(Math.round((bh0 - 6) / solid.h), Math.floor((H * 0.4 - 12) / solid.h)));
    const bh = Math.max(bh0, solid.h * ps + 12), by = Math.min(Math.round(H * 0.62 - bh / 2), H - view.safe.bottom - ORB_S - 6 - bh);
    const k = t < T.slideIn ? ease.outCubic(t / T.slideIn) : t < T.slideOut ? 1 : 1 + ease.inCubic(clamp((t - T.slideOut) / (T.dur - T.slideOut), 0, 1));
    const off = Math.round((k - 1) * W);
    ctx.save();
    ctx.translate(off, 0);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#181425';
    ctx.beginPath();
    ctx.moveTo(0, by + 10);
    ctx.lineTo(W, by);
    ctx.lineTo(W, by + bh - 10);
    ctx.lineTo(0, by + bh);
    ctx.fill();
    ctx.fillStyle = '#f6757a';
    ctx.fillRect(0, by + bh - 3, W, 2);
    ctx.fillRect(0, by + 4, W, 1);
    ctx.globalAlpha = 1;
    // He stands on the lower rule, his head under the band's top, never over the upper rule.
    const pw = pf.width * ps, ph = pf.height * ps;
    ctx.drawImage(pf, Math.round(W * 0.18 - pw / 2), by + bh - 3 - (solid.bottom + 1) * ps, pw, ph);
    const left = Math.round(W * 0.34), name = ultLogo(hero.ultName.toUpperCase(), W - left - 6, bh - 8);
    ctx.drawImage(name, left, Math.round(by + bh / 2 - name.height / 2));
    ctx.restore();
  }

  // A night boss's letterbox bars as it comes (arrival.js), drawn before the HUD's chrome: over the
  // world alone, the XP bar, clock, orbs and plates sitting whole on them (drawn last, they would
  // cut the orbs and plates in half along their edge).
  drawLetterbox(ctx, W, H) {
    const c = this.g.card;
    if (!c || !c.letterbox) return;
    const bh = this.barsH(H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, bh);
    ctx.fillRect(0, H - bh, W, bh);
  }

  // How tall the letterbox bars stand now (HUD px), 0 with no card or none of them: they slide in,
  // hold for ARRIVAL.letterbox and go, and go with a card cut short (CARD_END).
  barsH(H) {
    const c = this.g.card;
    if (!c || !c.letterbox) return 0;
    const t = c.t, gone = c.end != null ? clamp(1 - (t - c.end) / CARD_END, 0, 1) : 1;
    const L = ARRIVAL.letterbox, k = gone * (t < 0.15 ? t / 0.15 : t < L ? 1 : clamp(1 - (t - L) / 0.25, 0, 1));
    return Math.round(H * ARRIVAL.bars * ease.outCubic(k));
  }

  // A boss coming in beyond the screen's edge: while his name card is up, that edge glows in
  // his colour where he will step in, a stepped mound of whole-pixel bands just inside the letterbox
  // bars (following them as they go), fading with the card and as he reaches the edge. Under the
  // HUD's chrome (drawn after the letterbox). Nothing allocated.
  drawArrivalEdge(ctx, W, H) {
    const g = this.g, c = g.card, b = g.boss;
    if (!c || !b || b.dead || b.lord) return;
    const cam = g.cam, z = cam.S / view.S, sx = (b.x - cam.x) * z, sy = (b.y - 10 - cam.y) * z;
    const offX = Math.max(-sx, sx - W), offY = Math.max(-sy, sy - H), off = Math.max(offX, offY);
    if (off <= 0) return; // he is on the screen
    const E = ARRIVAL.edge, t = c.t, gone = c.end != null ? clamp(1 - (t - c.end) / CARD_END, 0, 1) : 1;
    const pulse = g.settings.softFlash === true ? 0.85 : 0.75 + 0.25 * Math.sin(t * 9);
    const a = gone * (t < 0.12 ? t / 0.12 : clamp((ARRIVAL.card - t) / 0.6, 0, 1)) * clamp(off / (E.fadeIn * z), 0, 1) * pulse;
    if (a <= 0) return;
    const bh = this.barsH(H);
    ctx.fillStyle = c.color;
    for (let i = 0; i < E.bands; i++) {
      const k = 1 - i / E.bands, half = Math.round(E.half * k);
      ctx.globalAlpha = a * E.alpha * k;
      if (offY >= offX) ctx.fillRect(clamp(Math.round(sx), half, W - half) - half, sy < 0 ? bh + i * E.step : H - bh - (i + 1) * E.step, half * 2, E.step);
      else ctx.fillRect(sx < 0 ? i * E.step : W - (i + 1) * E.step, clamp(Math.round(sy), bh + half, H - bh - half) - half, E.step, half * 2);
    }
    ctx.globalAlpha = 1;
  }

  stirLineY(H) {
    return stirY(Math.round(H * 0.3), GLYPH_H + 2, this.bannerSpan, this.topLines() + 2, Math.round(H * 0.42));
  }

  // A boss's arrival (arrival.js): before it, the screen's edges darken with "Something stirs in the
  // dark…" (its words by the map and by which boss: stirWords; the line kept clear of the banners,
  // stirY, on a dark backing by day as theirs); as it comes, its name card (its name big in its
  // colour, its title under it), over a night's boss's letterbox bars (drawLetterbox).
  drawArrival(ctx, W, H) {
    const g = this.g, s = g.stir, c = g.card;
    if (s) {
      const a = clamp(s.t / ARRIVAL.stir, 0, 1) * (s.done ? clamp(1 - s.after / ARRIVAL.stirOut, 0, 1) : 1);
      const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.55);
      grad.addColorStop(0, 'rgba(8,4,12,0)');
      grad.addColorStop(1, `rgba(8,4,12,${(0.9 * a).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      if (!s.done) {
        const la = clamp(s.t / 0.5, 0, 1), words = fitText(s.words || 'Something stirs in the dark…', W - 8);
        const y = this.stirLineY(H);
        ctx.globalAlpha = (g.look?.sun ? 0.86 : 0.65) * la;
        stepBacking(ctx, Math.round(W / 2 - (textWidth(words) + 8) / 2), y - 1, textWidth(words) + 8, GLYPH_H + 2);
        ctx.globalAlpha = la;
        drawText(ctx, words, W / 2, y, { align: 'center', color: '#c0cbdc' });
        ctx.globalAlpha = 1;
      }
    }
    if (!c) return;
    const t = c.t, gone = c.end != null ? clamp(1 - (t - c.end) / CARD_END, 0, 1) : 1;
    const a = gone * (t < 0.12 ? t / 0.12 : clamp((ARRIVAL.card - t) / 0.6, 0, 1));
    const name = textCanvas(c.name.toUpperCase(), ['#ffffff', c.color, c.color], '#181425', null, 'bold');
    // Its pop in whole steps, one size up then its own (a fraction draws some strokes a pixel wider
    // than others), and never wider than the screen.
    const big = c.letterbox ? 3 : 2, pop = t < 0.2 ? 1 + 0.6 * (1 - ease.outCubic(t / 0.2)) : 1;
    const s2 = Math.max(1, Math.min(big + 1, Math.round(big * pop), Math.floor((W - 20) / name.width)));
    const y = Math.round(H * 0.34);
    ctx.globalAlpha = a;
    ctx.drawImage(name, Math.round(W / 2 - (name.width * s2) / 2), Math.round(y - (name.height * s2) / 2), Math.round(name.width * s2), Math.round(name.height * s2));
    if (c.title) drawText(ctx, c.title, W / 2, Math.round(y + (name.height * s2) / 2 + 3), { align: 'center', color: c.color });
    ctx.globalAlpha = 1;
  }

  // A fallen boss's bar (drawBoss): empty for BAR_FALL.hold s while what it had shown drains away,
  // white for BAR_FALL.flash s, then in BAR_FALL.pieces pieces that tumble and fade for
  // BAR_FALL.drop s, its name fading with them. Real time, so it plays out under the cards too.
  barFall(ctx, W, dt, screenH = view.H) {
    const F = this.fall, H = BAR_FALL, w = BAR_W(W), { x, cx } = F.point;
    // Off the banners too: the slain banner comes up as it falls (barClear).
    F.t += dt;
    const t = F.t;
    if (t >= H.hold + H.flash + H.drop) {
      this.fall = null;
      return;
    }
    const hw = textWidth(F.label) / 2 + 2;
    const left = Math.min(x - 2, cx - hw), right = Math.max(x + w + 2, cx + hw);
    const y = this.barClear(left, right, 12, F.point.y, screenH);
    this.barKeep(left, y - 12, right, y + 8);
    if (t < H.hold + H.flash) {
      barFrame(ctx, x, y, w);
      if (t < H.hold) {
        F.shown *= Math.exp(-dt * 6);
        ctx.fillStyle = '#feae34';
        ctx.fillRect(x, y, Math.round(w * F.shown), 6);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, w, 6);
      }
      barNotches(ctx, x, y, w);
      drawText(ctx, F.label, cx, y - 11, { align: 'center', color: BAR_NAME });
      return;
    }
    // The pieces, set off once, each its own way (no dice: the run's random numbers stay the run's).
    const n = H.pieces, pw = w / n;
    if (!F.pieces) {
      F.pieces = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5;
        F.pieces.push({ x: x + i * pw, y, vx: u * 90 + ((i * 37) % 7) - 3, vy: -40 - ((i * 53) % 5) * 12, spin: 0 });
      }
    }
    const k = (t - H.hold - H.flash) / H.drop;
    ctx.globalAlpha = clamp(1 - k, 0, 1);
    for (let i = 0; i < n; i++) {
      const p = F.pieces[i];
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = '#181425';
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, Math.ceil(pw) + 2, 8);
      ctx.fillStyle = i % 3 ? '#e43b44' : '#ffffff';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(pw), 6);
    }
    drawText(ctx, F.label, cx, y - 11, { align: 'center', color: BAR_NAME });
    ctx.globalAlpha = 1;
  }

  // Where over a foe's head its name or its speech goes, in HUD pixels, into AT; false if that is
  // well off the screen.
  overHead(e, W, H) {
    const cam = this.g.cam;
    // World positions to HUD pixels: the world is drawn smaller than the HUD.
    const z = cam.S / view.S;
    AT.x = (e.x - cam.x) * z;
    AT.y = (e.y - e.h - 6 - (e.def?.fly ? FLY_LIFT : 0) - cam.y) * z;
    return AT.x >= -40 && AT.y >= -20 && AT.x <= W + 40 && AT.y <= H + 20;
  }

  drawNames(ctx, W, H) {
    const g = this.g, cam = g.cam, p = g.player;
    const z = cam.S / view.S;
    // Only the elites nearest the hero are named, so that a pack's names do not pile up; the rest
    // show their health alone. One that speaks shows its words instead.
    NEAR.fill(null);
    let named = 0;
    for (const e of g.enemies) {
      if (e.dead || !e.elite || e === g.boss || e.speech || !this.overHead(e, W, H) || !seenBy(g, e)) continue;
      named = nearest(NEAR, NEAR_D, named, e, (e.x - p.x) ** 2 + (e.y - p.y) ** 2);
    }
    // What their names keep off (TAKEN): every bar drawn below, and the names placed; the names go
    // after the bars. And the hero's head and body (not his legs: a champion just below him has its
    // head there).
    takenN = 0;
    const hx = (p.x - 9 - cam.x) * z, hy = (p.y - 34 - cam.y) * z, hw = 18 * z, hh = 24 * z;
    for (const e of g.enemies) {
      if (e.dead || e === g.boss || e.speech || (!e.elite && e.type !== 'thief') || !this.overHead(e, W, H) || !seenBy(g, e)) continue;
      const x = AT.x, y = AT.y;
      if (e.elite) {
        const w = 26, f = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = '#181425';
        ctx.fillRect(Math.round(x - w / 2 - 1), Math.round(y + 1), w + 2, 4);
        // A Vampiric one's bar flashes as it feeds on him (Game.feed).
        ctx.fillStyle = e.vampiric && e.life - e.tellAt < 0.2 ? (g.settings.softFlash === true ? '#f6757a' : '#ffffff') : '#e43b44';
        ctx.fillRect(Math.round(x - w / 2), Math.round(y + 2), Math.round(w * f), 2);
        take(Math.round(x - w / 2 - 1), Math.round(y + 1), w + 2, 4);
      } else if (e.type === 'thief') {
        const w = 22, f = clamp(e.hp / e.maxHp, 0, 1);
        take(Math.round(x - w / 2 - 1), Math.round(y + 1), w + 2, 6);
        ctx.fillStyle = '#181425';
        ctx.fillRect(Math.round(x - w / 2 - 1), Math.round(y + 1), w + 2, 6);
        ctx.fillStyle = '#feae34';
        ctx.fillRect(Math.round(x - w / 2), Math.round(y + 2), Math.round(w * f), 2);
        // Its escape clock (THIEF.time): a sliver under its health that runs down, red its last
        // THIEF.warn seconds (the near miss shown as it is). A steady colour, never a blink, so
        // FLASHES has nothing to hold back.
        const left = clamp(THIEF.time - e.life, 0, THIEF.time);
        ctx.fillStyle = left < THIEF.warn ? '#e43b44' : '#c0cbdc';
        ctx.fillRect(Math.round(x - w / 2), Math.round(y + 5), Math.round((w * left) / THIEF.time), 1);
        // What it carries besides its gold: a chest (Enemy.init), the edge marker's chest icon over its bar.
        if (e.chest) {
          const c = marks().chest;
          ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height));
          take(Math.round(x - c.width / 2), Math.round(y - c.height), c.width, c.height);
        }
      }
    }
    // The hero's own bar, drawn last (below): a name whose line crosses it goes up a line where one
    // is free beside him or between his body and the bar; where none is (a champion right under him
    // at the usual world scale), it stays over its own bar, and his bar, drawn after, stays whole
    // on it.
    // Keep the crypt's own strike prompt, including its manual wind-up.
    const charge = p.dead || g.caveStrike || g.state !== 'play' ? null : g.mainWeapon()?.attackCharge;
    const barHeight = charge == null ? 4 : 6;
    if (!p.dead) take(Math.round((p.x - cam.x) * z) - 10, Math.round((p.y - cam.y + 3) * z) - 1, 20, barHeight + 2);
    // A Dungeon Run floor's seal over its frozen guardian, which the names keep off too.
    this.drawSeal(ctx, W, H);
    // The names, nearest first, each kept whole on the screen, never cut at its edge: over its own
    // bar, or a line or two higher where that is taken (else a pack's names would print over one
    // another, and over the hero). Never lifted onto the hero (over him it would read as his): one
    // that can only go on him is left out, its bar still there; one with no other line free stays
    // over its bar.
    for (const e of NEAR) {
      if (!e || !this.overHead(e, W, H)) continue;
      const half = textWidth(e.name) / 2 + 2, x = Math.round(clamp(AT.x, half, W - half));
      const bx = Math.round(x - half + 1), bw = Math.round(2 * half - 2), own = Math.round(clamp(AT.y - 9, 2, H - 12));
      const onHero = (y) => !p.dead && bx < hx + hw && bx + bw > hx && y - 1 < hy + hh && y + GLYPH_H + 1 > hy;
      let at = onHero(own) ? null : own;
      for (let up = 0; up <= 2; up++) {
        const y = own - up * (GLYPH_H + 2);
        if (y < 2 || (up > 0 && onHero(y))) break;
        if (!onHero(y) && untaken(bx, y - 1, bw, GLYPH_H + 2)) {
          at = y;
          break;
        }
      }
      if (at === null) continue;
      take(bx, at - 1, bw, GLYPH_H + 2);
      drawText(ctx, e.name, x, at, { align: 'center', color: e.mod ? e.mod.color : '#feae34' });
    }
    // Gear on the ground says what it is, by the name the inventory gives it (Unidentified until it
    // is identified), in its rarity's colour on a dark plate, lined in that colour from Enchanted up.
    // These are the only names over gear on the ground, and only the GEAR_MOST pieces nearest the
    // hero get one, nearest first: once it has landed, where he sees it on the screen, never on him,
    // a bar or a name (with no room left, its icon, glow and pillar say it alone). A run with no
    // gear dropped (Game.itemsFound) skips the walk.
    if (g.itemsFound > 0) {
      let shown = 0;
      for (const pk of g.pickups) {
        if (pk.kind !== 'item' || pk.dead || !pk.landed || pk.hold > 0 || !seenBy(g, pk)) continue;
        const cx = (pk.x - cam.x) * z, cy = (pk.y - GEAR_LABEL - cam.y) * z - GLYPH_H - 2;
        if (cx < -40 || cx > W + 40 || cy < 2 || cy > H) continue;
        shown = nearest(GEAR, GEAR_D, shown, pk, (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2);
      }
      for (let i = 0; i < shown; i++) {
        const pk = GEAR[i], it = pk.opts.item, col = RARITIES[it.rarity].color;
        GEAR[i] = null; // the list keeps no piece past this frame, so none picked up is held on to
        const label = (pk.label ??= itemName(it)), half = (pk.labelW ??= textWidth(label)) / 2 + 3;
        const cx = (pk.x - cam.x) * z, cy = (pk.y - GEAR_LABEL - cam.y) * z - GLYPH_H - 2;
        const x = Math.round(clamp(cx, half, W - half)), bx = Math.round(x - half), bw = Math.round(2 * half);
        let at = -1;
        for (let up = 0; up <= 1 && at < 0; up++) {
          const y = Math.round(cy) - up * (GLYPH_H + 5);
          const onHero = !p.dead && bx < hx + hw && bx + bw > hx && y - 2 < hy + hh && y + GLYPH_H + 2 > hy;
          if (y >= 2 && !onHero && untaken(bx, y - 2, bw, GLYPH_H + 4)) at = y;
        }
        if (at < 0) continue;
        take(bx, at - 2, bw, GLYPH_H + 4);
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = '#181425';
        ctx.fillRect(bx, at - 2, bw, GLYPH_H + 4);
        ctx.globalAlpha = 1;
        if (it.rarity >= 2) {
          ctx.fillStyle = col;
          ctx.fillRect(bx, at - 2, bw, 1);
          ctx.fillRect(bx, at + GLYPH_H + 1, bw, 1);
        }
        GEAR_TEXT.color = col;
        drawText(ctx, label, x, at, GEAR_TEXT);
      }
    }
    if (g.guideChest) this.drawChestLesson(ctx, W, H);
    // Player health bar (classic survivors style).
    if (!p.dead) {
      const x = Math.round((p.x - cam.x) * z), y = Math.round((p.y - cam.y + 3) * z);
      const f = clamp(p.hp / p.maxHp, 0, 1);
      // The short line beneath health times the automatic signature attack.
      ctx.fillStyle = '#181425';
      ctx.fillRect(x - 9, y, 18, barHeight);
      if (charge != null) {
        ctx.fillStyle = '#4d4140';
        ctx.fillRect(x - 8, y + 4, 16, 1);
        ctx.fillStyle = '#ffd286';
        ctx.fillRect(x - 8, y + 4, Math.round(16 * charge), 1);
      }
      ctx.fillStyle = '#3e2731';
      ctx.fillRect(x - 8, y + 1, 16, 2);
      // What the last blows took, lying on behind his health a moment (trackHp).
      const tr = this.hpSeen === null ? f : clamp(this.hpTrail / p.maxHp, 0, 1);
      if (Math.round(16 * tr) > Math.round(16 * f)) {
        ctx.fillStyle = HP_TRAIL.color;
        ctx.fillRect(x - 8, y + 1, Math.round(16 * tr), 2);
      }
      ctx.fillStyle = f < 0.3 ? '#ff0044' : '#e43b44';
      ctx.fillRect(x - 8, y + 1, Math.round(16 * f), 2);
    }
  }

  // A Dungeon Run floor's seal (Dungeon.update: sealPct, sealAsk) over its frozen guardian, while it
  // is on the screen and seen: how far it has thawed as a bar where a champion's health shows, and
  // over it the percentage, with STRIKE IT while blows on it still help. The seal is told on the
  // guardian, as a boss's bar follows the boss: the top of the screen stays the clock's alone. Its
  // boxes go into TAKEN (drawNames), so the champions' names keep off them.
  drawSeal(ctx, W, H) {
    const g = this.g, w = g.world, e = w.sealed ? w.guardian : null;
    if (!e || e.dead || !e.sealed || !this.overHead(e, W, H) || !seenBy(g, e)) return;
    if (w.sealPct !== this.sealPct || w.sealAsk !== this.sealAsk) {
      this.sealPct = w.sealPct;
      this.sealAsk = w.sealAsk;
      this.sealLabel = `SEAL ${w.sealPct}%${w.sealAsk.includes('strike') ? ' · STRIKE IT' : ''}`;
    }
    const bw = 26, x = Math.round(AT.x), y = Math.round(clamp(AT.y, this.topLines() + GLYPH_H + 4, H - 12));
    const half = textWidth(this.sealLabel) / 2 + 2, lx = Math.round(clamp(x, half, W - half));
    ctx.fillStyle = '#181425';
    ctx.fillRect(x - bw / 2 - 1, y + 1, bw + 2, 4);
    ctx.fillStyle = '#2ce8f5';
    ctx.fillRect(x - bw / 2, y + 2, Math.round(bw * clamp(e.thaw || 0, 0, 1)), 2);
    take(x - bw / 2 - 1, y + 1, bw + 2, 4);
    take(Math.round(lx - half), y - 10, Math.round(2 * half), GLYPH_H + 2);
    drawText(ctx, this.sealLabel, lx, y - 9, SEAL_TEXT);
  }

  // The first chest is a free upgrade. Attach a short prompt to that
  // particular lid so the opening objective and movement hints keep their room.
  drawChestLesson(ctx, W, H) {
    const g = this.g, box = g.guideChest, p = g.player;
    if (!box || box.dead || g.time >= 18 || g.inCrypt || g.screenUp || g.state !== 'play' ||
        g.card || g.time < .55 || !seenBy(g, box)) return;
    const z = g.cam.S / view.S;
    const x = Math.round((box.x - g.cam.x) * z), y = Math.round((box.y - g.cam.y) * z);
    const hx = Math.round((p.x - g.cam.x) * z), hy = Math.round((p.y - g.cam.y) * z);
    // Size the lesson for the space beside a centred hero. Keep the same
    // wording as the hero moves, even while the tag is pinned to an edge.
    // The full walking silhouettes reach 35 px ahead and 49 px up.
    // Reserve a stable envelope so the tag never jitters with the gait.
    const reach = Math.ceil(36 * z);
    const room = Math.floor(W / 2) - reach - 4;
    const { text, width } = CHEST_TIP.width <= room ? CHEST_TIP : SHORT_CHEST_TIP;
    if (x < 8 || x > W - 8 || y < this.topLines() + 22 || y > H - 40 || width > W - 12) return;
    // Extend the tag away from the hero. Leave room to see the last step
    // and drop the lesson if the path leads underneath another HUD element.
    const inset = clamp(Math.round(9 * z), 5, 10);
    const left = clamp(x - (x < hx ? width - inset : inset), 4, W - width - 4);
    const top = y - Math.round(14 * z) - 19;
    const span = this.bannerSpan;
    if (top < this.topLines() + 2 || (span && top < span.bottom + 2 && top + 18 > span.top) ||
        (left < hx + reach && left + width > hx - reach && top < hy + 6 && top + 20 > hy - 50 * z) ||
        !untaken(left, top, width, 18)) return;
    ctx.fillStyle = '#181425';
    ctx.fillRect(left, top, width, 13);
    ctx.fillStyle = '#feae34';
    ctx.fillRect(left, top + 1, 1, 11);
    ctx.fillRect(left + width - 1, top + 1, 1, 11);
    const tip = top + 14 + Math.round(Math.sin(g.time * 5));
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#181425';
      ctx.fillRect(x - 4 + i, tip + i, 9 - i * 2, 2);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(x - 3 + i, tip + i, 7 - i * 2, 1);
    }
    drawText(ctx, text, left + 5, top + 3, { color: '#fff6c2' });
  }

  drawCryptStrike(ctx, W, H, belt = this.loadout(W, H)) {
    const g = this.g, p = g.player;
    this.strikeBox = 0;
    if (!g.caveStrike || p.dead) return;
    const weapon = g.mainWeapon();
    if (!weapon) return;
    const cam = g.cam, z = cam.S / view.S;
    const x = Math.round((p.x - cam.x) * z), y = Math.round((p.y - cam.y) * z);
    const copper = isCopper(weapon), ready = copper || weapon.cd <= 0;
    const key = input.device === 'touch' ? 'HOLD 2ND FINGER' : input.device === 'pad' ? padKey('RB') : 'X / SHIFT';
    // The Knight's sword swings sideways only: a foe near him that it can't land on (above, below or
    // too far) is told as STEP BESIDE IT while the hint shows (Game.strikeAim's lands).
    const aimed = copper ? null : g.strikeAim(weapon);
    const beside = ready && aimed && weapon.def.kind === 'sword' && aimed.target && !aimed.lands;
    const label = copper ? 'COPPER · AUTO' : `${key} · ${beside ? 'STEP BESIDE IT' : ready ? 'READY' : 'RECOVERING'}`;
    const color = ready ? '#fee761' : '#c0cbdc';
    const learning = g.banners.some(b => b.cryptOnly) && !g.inCrypt.strikes;
    const climbing = g.world.entrance?.on || g.world.refuge?.on;
    if ((g.inCrypt.strikes || 0) < 10 && !climbing && (!learning || beside || !ready)) {
      const width = textWidth(label) + 10, left = Math.round(clamp(x - width / 2, 2, W - width - 2));
      this.strikeBox = Math.ceil(width / 2) + 4;
      const top = Math.round(clamp(y + 12, 0, belt.y - 15));
      ctx.fillStyle = '#181425';
      ctx.fillRect(left, top, width, 13);
      drawText(ctx, label, left + width / 2, top + 2, { align: 'center', color });
      ctx.fillStyle = '#3a4466';
      ctx.fillRect(left + 3, top + 11, width - 6, 1);
      ctx.fillStyle = color;
      ctx.fillRect(left + 3, top + 11, Math.round((width - 6) * (copper ? 1 : clamp(1 - weapon.cd / weapon.s.cd, 0, 1))), 1);
    }

    if (copper || weapon.def.kind === 'summon' || weapon.def.kind === 'meteor') return;
    let { target, angle } = aimed;
    if (target && !g.inView(target)) return;
    if (weapon.def.kind === 'sword') angle = faceAttack(p.face, p.moving, Math.cos(angle), Math.sin(angle)) < 0 ? Math.PI : 0;
    ctx.save();
    ctx.translate(Math.round(x + Math.cos(angle) * 16), Math.round(y - 8 + Math.sin(angle) * 16));
    drawTurn(ctx, chevrons(), angle, color);
    ctx.restore();
  }

  mapHint() {
    const g = this.g, visit = g.inCrypt;
    if (!visit || visit.mapHintSeen || g.showMap || !Number.isFinite(visit.enteredAt) || g.clock - visit.enteredAt >= 12) return null;
    return input.device === 'touch' ? 'TAP MAP TO EXPLORE' : input.device === 'pad' ? `PRESS ${padKey('View').toUpperCase()} FOR MAP` : 'PRESS M FOR MAP';
  }

  drawMapHint(ctx, W, H, belt = this.loadout(W, H)) {
    const label = this.mapHint();
    if (!label) return;
    const width = textWidth(label) + 12, x = Math.round((W - width) / 2), y = Math.min(H - 39, belt.y - 15);
    ctx.fillStyle = '#181425';
    ctx.fillRect(x, y, width, 13);
    drawText(ctx, label, W / 2, y + 3, { align: 'center', color: '#c0cbdc' });
  }

  cryptSignY(x, y, w, h, H) {
    const top = this.topLines() + 3;
    y = Math.round(clamp(y, top, H - h - 30));
    const span = this.bannerSpan;
    if (!span || x + w < span.x0 - 4 || x > span.x1 + 4 || y + h < span.top - 3 || y > span.bottom + 3) return y;
    return span.top - h - 4 >= top ? span.top - h - 4 : Math.min(span.bottom + 4, H - h - 18);
  }

  cryptSignPosition(W, H, at, w, h, deciding) {
    const cam = this.g.cam, z = cam.S / view.S;
    const sx = (at.x - cam.x) * z, sy = (at.y - cam.y) * z;
    let left = sx - w / 2, top = sy - h - 9;
    if (deciding || this.g.inCrypt) {
      // People read this while still fighting. Keep the hero, the stair and
      // room to dodge in view, even when a pickup banner occupies the ceiling.
      const p = this.g.player, px = (p.x - cam.x) * z, py = (p.y - cam.y) * z;
      // The outside entrance stands 54 world pixels wide, from 46 above
      // its anchor to 8 below. Its silhouette scales with the world camera.
      const outside = !this.g.inCrypt;
      const side = Math.max(30, Math.ceil((outside ? 27 : 19) * z) + 4);
      // When the strike instruction is at the player's feet it can be wider than
      // the stairs. Leave space for it on either side or use the space overhead.
      const reach = outside ? 30 : Math.max(30, this.strikeBox || 0);
      const west = Math.min(sx - side, px - reach) - w, east = Math.max(sx + side, px + reach);
      if (west >= 3 && (sx <= px || east + w > W - 3)) left = west;
      else if (east + w <= W - 3) left = east;
      else {
        top = Math.max(py + (outside ? 23 : 29), sy + (outside ? Math.max(23, 8 * z + 4) : Math.max(23, 16 * z + 4)));
        if (!outside) {
          const x = Math.round(clamp(left, 3, W - w - 3));
          const above = Math.floor(Math.min(sy - 10 * z, py - Math.max(30, 32 * z))) - h - 4;
          if (this.cryptSignY(x, above, w, h, H) <= above) top = above;
        }
        if (outside && top + h > H - 30) {
          // On approaching from below, there may still be room above the arch.
          const x = Math.round(clamp(left, 3, W - w - 3));
          const above = Math.floor(Math.min(sy - 46 * z, py - 30)) - h - 4;
          if (this.cryptSignY(x, above, w, h, H) <= above) top = above;
        }
      }
    }
    const x = Math.round(clamp(left, 3, W - w - 3));
    return [x, this.cryptSignY(x, top, w, h, H)];
  }

  // Signs stay on screen as the road bends and the player turns a phone sideways.
  cryptSign(ctx, W, H, at, lines, color, progress, deciding = false, belt = null) {
    const w = Math.min(W - 6, Math.max(...lines.map(s => textWidth(s))) + 12);
    const h = lines.length * 10 + 3 + (progress != null ? 4 : 0);
    let [x, y] = this.cryptSignPosition(W, H, at, w, h, deciding);
    if (belt) {
      // The road sign can drift down into the belt as the hero moves north.
      y = Math.min(y, belt.y - h - 2);
      if (y + h > H - view.safe.bottom - ORB_S - 18) x = clamp(x, 3, Math.max(3, W - w - 90));
    }
    ctx.fillStyle = '#181425';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y, w - 2, 1);
    for (let i = 0; i < lines.length; i++) {
      drawText(ctx, fitText(lines[i], w - 6), x + w / 2, y + 3 + i * 10, { align: 'center', color: i ? '#eadcc0' : color });
    }
    if (progress != null) stairMeter(ctx, x + 4, y + h - 4, w - 8, 2, progress, color);
  }

  // The sign over the nearer way up out of a crypt: the stairs he came down (entrance) or the refuge
  // the first fallen lord uncovered (Dungeon.revealRefuge). Neither shows until he has stepped off it
  // (armed), so the middle of the entry room stays free for the first strike instruction; the
  // refuge's shows from farther off. Crossing it, its one line names it. The full sign, what leaving
  // costs and the hold's bar, shows only while he stands on it or holds up on it (Dungeon.leaveInfo),
  // so a fight that only carries him across it never flicks the whole panel up.
  drawReturnStairs(ctx, W, H) {
    const g = this.g, w = g.world, p = g.player;
    const a = w.entrance, b = w.refuge;
    const dist = s => s ? Math.hypot(s.x - p.x, s.y - p.y) : Infinity;
    const stair = dist(b) < dist(a) ? b : a, distance = dist(stair);
    if (!stair || !stair.armed || distance > (stair === b ? 110 : 40) || !w.lineOfSight(p.x, p.y, stair.x, stair.y + 6)) return;
    const leave = w.leaveInfo(stair);
    if (!leave && stair === a && g.banners.some(b => b.cryptOnly)) return;
    const lines = ['Stairs to the surface'];
    if (leave) {
      lines[0] = input.device === 'touch' ? 'Push up to leave · tomb seals' : 'Hold up to leave · tomb seals';
      const packed = g.collectedGear.length - (g.inCrypt.gearAtEntry || 0);
      const loose = g.pickups.filter(pk => pk.kind === 'item' && !pk.dead).length;
      if (packed || loose) lines.push(`Gear · ${packed} packed · ${loose} loose`);
      if (loose) lines.push('Loose gear comes with you');
      const left = leave.lords, hunt = !w.eanasir && cryptArmFor(g.map.id);
      if (left === 0) lines.push('Its lords are slain');
      else {
        lines.push(hunt && !g.inCrypt.keeperFell ? `${left} ${left === 1 ? 'lord' : 'lords'} · altar & ${hunt.name} chance` :
          `Deeper · ${left} lord${left > 1 ? 's' : ''} before the altar`);
      }
    }
    this.cryptSign(ctx, W, H, stair, lines, '#8fd3ff', leave ? leave.k : null, !!leave);
  }

  drawCryptDoor(ctx, W, H, belt = this.loadout(W, H)) {
    const g = this.g, d = g.cryptDoor || g.nearDoor;
    if (g.state !== 'play') return;
    if (g.inCrypt) return this.drawReturnStairs(ctx, W, H);
    if (!d) {
      const door = g.roadDoor;
      if (!door) return;
      const road = door.turnoff, dx = door.x - road.x, dy = door.y - road.y;
      const dist = Math.hypot(dx, dy) || 1;
      const post = { x: road.x + dx / dist * 36, y: road.y + dy / dist * 36 };
      const info = g.doorInfo(door);
      const lines = info.hunt ? [`Hunt · ${info.hunt.name}`, info.hunt.short] : [info.name, `${info.lords} lord${info.lords > 1 ? 's' : ''} · gear below`];
      this.cryptSign(ctx, W, H, post, lines, '#ecd59b', null, false, belt);
      return;
    }
    const info = g.doorInfo(d);
    const sub = `Time stands still · ${info.lords} lord${info.lords === 1 ? '' : 's'} below`;
    const odds = info.huntOdds || info.gearOdds;
    const loot = `${info.hunt ? 'Weapon' : 'Gear'} rolls · ${Math.round(odds[2] * 100)}% enchanted · ${Math.round(odds[4] * 100)}% legendary`;
    const key = !g.cryptDoor ? 'APPROACH THE STEPS' : input.device === 'touch' ? 'PUSH UP TO ENTER' : 'HOLD UP TO ENTER';
    const hunt = info.hunt && `Deepest lord · ${Math.round(lordItemChance() * 100)}% ${info.hunt.name}`;
    const w = Math.min(W - 4, Math.max(...[info.name, sub, loot, key, hunt || ''].map(s => textWidth(s))) + 12), h = hunt ? 60 : 50;
    let [x, y] = this.cryptSignPosition(W, H, d, w, h, true);
    // At embed height a few pixels of lift clear the weapon captions. On
    // shorter screens give the odds their own line of sight above the door
    // and keep the enter prompt below the hero, off the touch controls.
    const z = g.cam.S / view.S;
    const clear = Math.ceil(Math.max((g.player.y - g.cam.y) * z + 10, (d.y - g.cam.y + 8) * z + 3));
    const labelY = H - view.safe.bottom - ORB_S - 18;
    const bottom = Math.min(belt.y - 2, x + w > W - 90 ? labelY : H);
    const split = y + h > bottom && clear + h > bottom;
    const panelH = split ? 26 : h;
    if (y + h > bottom) y = Math.min(belt.y - panelH - 1, Math.max(clear, Math.min(y, bottom - panelH)));
    const detailsY = split ? this.cryptSignY(x, this.topLines() + 3, w, h - 26, H) : y + 10;
    const width = split ? Math.max(textWidth(info.name), textWidth(key)) + 10 : w;
    const left = Math.round(clamp(x + (w - width) / 2, 3, Math.max(3, W - width - (y + panelH > labelY ? 90 : 3))));
    const plate = (px, top, pw, height) => {
      ctx.globalAlpha = 0.9;
      stepBacking(ctx, px, top, pw, height);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#b55088';
      ctx.fillRect(px + 2, top, pw - 4, 1);
      ctx.fillRect(px + 2, top + height - 1, pw - 4, 1);
    };
    if (split) plate(x, detailsY, w, h - 26);
    plate(left, y, width, panelH);
    drawText(ctx, info.name, left + width / 2, y + (split ? 2 : 3), { align: 'center', color: ['#ffffff', '#f4c4e4', '#b55088'] });
    drawText(ctx, sub, x + w / 2, detailsY + 3, { align: 'center', color: '#c0cbdc' });
    drawText(ctx, fitText(loot, w - 4), x + w / 2, detailsY + 13, { align: 'center', color: '#ecd59b' });
    if (hunt) drawText(ctx, fitText(hunt, w - 4), x + w / 2, detailsY + 23, { align: 'center', color: '#fee761' });
    const bw = width - 16, bx = left + 8, by = y + panelH - (split ? 15 : 16);
    stairMeter(ctx, bx, by, bw, 3, info.k, info.k >= 1 ? '#ffffff' : '#b55088');
    drawText(ctx, key, left + width / 2, y + panelH - 11, { align: 'center', color: info.k > 0 ? '#fee761' : '#c0cbdc' });
  }

  // What a boss says: after the names and the edge markers, over them; on the screen, below the
  // clock. A boss whose bar is up keeps it: its words stand over the bar in its name's place
  // (drawBoss leaves the name out), their tail on the bar.
  drawSpeech(ctx, W, H) {
    const top = this.topLines() + 1;
    for (const e of this.g.enemies) {
      // A boss with his head off the top still speaks over his bar, held under the clock (drawBoss).
      if (e.dead || !e.speech || (!this.overHead(e, W, H) && e !== this.barE)) continue;
      if (this.g.inCrypt && e !== this.barE && !seenBy(this.g, e)) continue;
      const tw = textWidth(e.speech.text), base = e === this.barE ? this.barPoint.y - 2 : AT.y;
      const x = Math.round(clamp(AT.x, tw / 2 + 5, W - tw / 2 - 5)), y = Math.round(Math.max(base, top + 14));
      ctx.fillStyle = '#181425';
      ctx.fillRect(Math.round(x - tw / 2 - 4), y - 14, tw + 8, 13);
      ctx.fillStyle = '#ead4aa';
      ctx.fillRect(Math.round(x - tw / 2 - 3), y - 13, tw + 6, 11);
      ctx.fillRect(Math.round(clamp(AT.x, x - tw / 2, x + tw / 2) - 1), y - 2, 3, 2);
      drawText(ctx, e.speech.text, x, y - 11, { align: 'center', color: '#3e2731', outline: null });
    }
  }

  // Markers at the screen's edge toward what's worth finding off it: the boss (his health on it, as
  // his bar is not up), shrines, crypts, chests (and a boss's trophy left lying once its chest is
  // gone: nothing sweeps it up in the open), the thief and the world's own marker (the stairs, a
  // sleeping lord), in that order. Loot still held before it pops out (Pickup.hold) has none yet.
  // In a duststorm (the Sunscorch's: Hazards.hazeR) what stands on the screen but is lost in the
  // sand beyond the hero's clear sight shows its icon where it stands (hazeMark); what is off the
  // screen keeps its arrow. Without a haze (the Darkwood, every other map, a clear sky) only arrows.
  drawIndicators(ctx, W, H, t, belt = this.loadout(W, H)) {
    const g = this.g, m = marks();
    this.hazeR = g.hazards ? g.hazards.hazeR : null;
    this.markerBand(W, H, belt);
    const b = g.boss;
    if (b && !b.dead) {
      // No health on it in a frame his bar is up (drawBoss: his head on the screen, his feet off it),
      // nor before his bar has slammed in after his name card.
      const bar = this.barE === b || (b.introT !== undefined && b.introT < (b.slamAt || 0));
      this.pointer(ctx, W, H, t, b.x, b.y - 10, '#e43b44', m.boss, bar ? -1 : clamp(b.hp / b.maxHp, 0, 1));
    }
    if (this.showSeals()) {
      const s = g.world.seals.nearest(g.player);
      if (s) this.pointer(ctx, W, H, t, s.x, s.y - 10, '#2ce8f5', m.sun);
    }
    // Not on a won level's loot walk: a shrine blesses no one then and no crypt opens.
    if (!g.levelComplete) {
      for (const s of g.shrines) if (!s.used) this.pointer(ctx, W, H, t, s.x, s.y - 10, SHRINE_COLORS[s.type], m.shrine[s.type]);
      for (const d of g.crypts) if (!d.sealed) this.pointer(ctx, W, H, t, d.x, d.y - 12, '#b55088', m.crypt);
    }
    for (const pk of g.pickups) {
      if (pk.dead || pk.hold > 0) continue;
      if (pk.kind === 'chest' || pk.kind === 'stall') this.pointer(ctx, W, H, t, pk.x, pk.y, '#feae34', pk.kind === 'stall' ? m.stall : m.chest); // and the merchant's stall (game/stall.js)
      else if (pk.kind === 'trophy' && !chestBy(g, pk)) this.pointer(ctx, W, H, t, pk.x, pk.y, '#f6757a', m.trophy);
    }
    for (const e of g.enemies) if (e.type === 'thief' && !e.dead) this.pointer(ctx, W, H, t, e.x, e.y, '#fee761', m.coin);
    if (g.world.marker) {
      // [x, y, arrow colour, icon id in MARK_ART] (Dungeon.marker).
      const w = g.world.marker();
      if (w) this.pointer(ctx, W, H, t, w[0], w[1], w[2], m[w[3]]);
    }
    // An event about to come: an orange arrow from its side, a warning's own icon (events.js), not
    // the boss's red skull. Not once the run has ended (won, or the hero fallen for good): the
    // event will never fire, and its warning is only cleared when it does.
    const p = g.player;
    if (!g.levelComplete && g.state !== 'dying' && g.state !== 'over') {
      for (const w of g.warnings) if (w.from) this.pointer(ctx, W, H, t, p.x + w.from[0], p.y + w.from[1], '#f77622', m.warn);
    }
  }

  // A ring about to close, or the last stand (a ring too): for its last WARN.ring s, a faint ring
  // on the ground round the hero. None once the run has ended, as with the arrows (drawIndicators).
  drawRingWarnings(ctx, W, H, t) {
    const g = this.g, cam = g.cam, z = cam.S / view.S;
    if (g.levelComplete || g.state === 'dying' || g.state === 'over') return;
    for (const w of g.warnings) {
      if ((w.ev.type !== 'ring' && w.ev.type !== 'stand') || w.t < WARN.lead - WARN.ring) continue;
      const k = clamp((w.t - (WARN.lead - WARN.ring)) / WARN.ring, 0, 1);
      const x = Math.round((g.player.x - cam.x) * z), y = Math.round((g.player.y - 4 - cam.y) * z), r = Math.round(Math.min(W, H) * (0.46 - 0.12 * k));
      ctx.globalAlpha = (0.18 + 0.22 * k) * (0.75 + 0.25 * Math.sin(t * 12));
      ctx.fillStyle = '#e43b44';
      ringBand(ctx, x, y, r, Math.round(r * 0.8), 2); // whole pixels: a stroked ellipse comes out in half-tones
      ctx.globalAlpha = 1;
    }
  }

  // Edge markers keep clear of the weapon row, corner orbs, revival feather,
  // ultimate name, the crypt's entry map reminder, and a boss's bar with its name over it
  // (barKeep: drawn before them this frame, it can stand in their band).
  markerBand(W, H, belt = this.loadout(W, H)) {
    const g = this.g, p = g.player;
    BAND.top = this.topLines() + MARK_R + 2;
    BAND.bottom = H - view.safe.bottom - 30;
    BAND.left = view.safe.left + 14;
    BAND.right = W - view.safe.right - 14;
    keepN = 0;
    keep(belt.x, belt.y, belt.w, belt.h);
    keep(view.safe.left, H - view.safe.bottom - ORB_S - 4, ORB_S + 4, ORB_S + 4);
    keep(W - view.safe.right - ORB_S - 4, H - view.safe.bottom - ORB_S - 4, ORB_S + 4, ORB_S + 4);
    if (p.revives > 0) keep(view.safe.left + ORB_S - 2, H - view.safe.bottom - ORB_S - 12, 12, 12);
    // The potions over the health orb, once they show (game/loot/potion-hud.js).
    const pb = potionBox(g, H);
    if (pb) keep(pb[0], pb[1], pb[2], pb[3]);
    if (p.ult || p.fury >= 100) {
      const tw = textWidth(this.ultLabel());
      keep(W - view.safe.right - 5 - tw, this.ultLabelY(W, H, belt) - 1, tw + 2, GLYPH_H + 2);
    }
    // The locked orb's countdown (lockLabel) likewise.
    const lt = this.lockLabel(W);
    if (lt) {
      const tw = textWidth(lt);
      keep(W - view.safe.right - 5 - tw, this.ultLabelY(W, H, belt, lt) - 1, tw + 2, GLYPH_H + 2);
    }
    // The ultimate's kill count beside the fury orb (else a marker could sit on its ×3 for the
    // whole ult).
    const kb = this.killBox;
    if (kb && g.ultRun?.kills > 0) keep(kb[0] - 2, kb[1] - 2, kb[2] + 4, kb[3] + 4);
    const mapHint = this.mapHint();
    if (mapHint) {
      const width = textWidth(mapHint) + 12;
      keep(Math.round((W - width) / 2), Math.min(H - 39, belt.y - 15), width, 13);
    }
    if (this.barUp) {
      const b = this.barBox;
      keep(b[0], b[1], b[2], b[3]);
    }
  }

  // One of those markers, toward world point (wx, wy), unless that is on screen: an arrow in its
  // colour and the icon of what it points at; with hp from 0 to 1 (a boss off the screen), a small
  // bar of his health by the icon, which does not bob, pulsing white below LOW_HP as his big bar does.
  pointer(ctx, W, H, t, wx, wy, col, icon, hp = -1) {
    const cam = this.g.cam;
    const z = cam.S / view.S;
    const sx = (wx - cam.x) * z, sy = (wy - cam.y) * z;
    if (sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8) {
      if (this.hazeR != null && icon) this.hazeMark(ctx, t, wx, wy, sx, sy, icon);
      return;
    }
    placeMarker(sx, sy, hp >= 0);
    const x = SPOT.x, y = SPOT.y, e = SPOT.edge, a = Math.atan2(sy - y, sx - x);
    const bob = Math.sin(t * 6) * 1.5;
    ctx.save();
    ctx.translate(Math.round(x + Math.cos(a) * bob), Math.round(y + Math.sin(a) * bob));
    drawTurn(ctx, arrows(), a, col);
    ctx.restore();
    if (icon) ctx.drawImage(icon, Math.round(x + IN_X[e] * MARK_IN - icon.width / 2), Math.round(y + IN_Y[e] * MARK_IN - icon.height / 2));
    if (hp < 0) return;
    const bx = Math.round(x + IN_X[e] * MARK_IN) + BAR_DX[e], by = Math.round(y + IN_Y[e] * MARK_IN) + BAR_DY[e];
    const n = hp > 0 ? Math.max(1, Math.round(MARK_BAR_W * hp)) : 0;
    ctx.fillStyle = '#181425';
    ctx.fillRect(bx, by, MARK_BAR_W + 2, 4);
    ctx.fillStyle = '#3e2731';
    ctx.fillRect(bx + 1, by + 1, MARK_BAR_W, 2);
    ctx.fillStyle = '#a22633';
    ctx.fillRect(bx + 1, by + 1, n, 2);
    ctx.fillStyle = '#e43b44';
    ctx.fillRect(bx + 1, by + 1, n, 1);
    if (hp < LOW_HP && this.g.settings.softFlash !== true) {
      ctx.globalAlpha = 0.15 + 0.4 * (0.5 + 0.5 * Math.cos((t * TAU) / ARRIVAL.beat));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, MARK_BAR_W + 2, 4);
      ctx.globalAlpha = 1;
    }
  }

  // A marker's icon where world point (wx, wy) stands on the screen (HUD point sx, sy), when it is
  // lost in the duststorm's sand: more than hazeR + 16 world px from the hero (the haze's clear sight,
  // and a little), pulsing, without an arrow: the sand hides the boss, a shrine, a crypt, a chest,
  // the thief, never their place.
  hazeMark(ctx, t, wx, wy, sx, sy, icon) {
    const p = this.g.player;
    if (Math.hypot(wx - p.x, wy - p.y) <= this.hazeR + 16) return;
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 5);
    ctx.drawImage(icon, Math.round(sx - icon.width / 2), Math.round(sy - icon.height / 2));
    ctx.globalAlpha = 1;
  }

  // Draw over the HUD so a rising wisp can cross the top edge.
  drawDepartingSoul(ctx) {
    const g = this.g, p = g.player, c = g.cam;
    const wisp = heroSprite(p)?.fall?.wisp;
    if (!wisp) return;
    const age = g.deathT - wisp.release;
    if (age < 0 || age >= g.soulDuration(wisp)) return;

    const frame = wisp.frames[wisp.frameAt(age)];
    const flip = p._rect ? p._rect[5] : p.face < 0;
    const scale = c.S / view.S; // World pixels expressed on the HUD canvas.
    const groundY = (p.y - c.y) * scale;
    if (wisp.walkOff) {
      const { rise, speed } = wisp.walkOff;
      const steps = Math.max(0, age - rise) * speed * (flip ? -1 : 1);
      const x = (p.x - c.x + steps - frame.w / 2) * scale;
      ctx.save();
      ctx.globalAlpha *= .86 * clamp(age / .24, 0, 1);
      ctx.drawImage(frame.get(flip), Math.round(x), Math.round(groundY - wisp.anchorY * scale), frame.w * scale, frame.h * scale);
      ctx.restore();
      return;
    }
    const u = age / wisp.duration;
    const startY = groundY + (wisp.offsetY - wisp.anchorY) * scale;
    const drift = (wisp.sinks ? 1.75 : 4) * Math.sin(age * 3.5);
    const x = (p.x - c.x + (flip ? -1 : 1) * (wisp.offsetX + drift) - frame.w / 2) * scale;
    if (wisp.sinks) {
      // Mask the ribbon at the ground as its leading tip and then its tail pass through.
      const y = Math.round(startY + (groundY - startY) * u);
      const height = Math.min(frame.h * scale, Math.round(groundY) - y);
      if (height / scale > frame.box[1]) {
        ctx.drawImage(frame.get(flip), 0, 0, frame.w, height / scale,
          Math.round(x), y, frame.w * scale, height);
      }
      return;
    }
    const distance = startY + frame.h * scale + 1;
    // The initial lift has the same pace at any zoom. The wisp then accelerates to
    // cover the remaining distance, including its full tail, even on a tall display.
    const launch = Math.min(64 * scale, distance);
    const y = startY - u * (launch + (distance - launch) * u);
    ctx.drawImage(frame.get(flip), Math.round(x), Math.round(y), frame.w * scale, frame.h * scale);
  }

  // Fallen: "Slain by …" fades in over the drained world (Game DEATH.name), before the results.
  drawSlain(ctx, W, H) {
    const g = this.g;
    if (g.state !== 'dying' || !g.player.dead || g.deathT < g.deathTiming.name) return;
    const who = g.stats.killedBy;
    const c = textCanvas(who ? `SLAIN BY ${who.toUpperCase()}` : 'YOU HAVE FALLEN', ['#ffffff', '#f6757a', '#a22633'], '#181425');
    const s = c.width * 2 <= W - 16 ? 2 : 1;
    ctx.globalAlpha = clamp((g.deathT - g.deathTiming.name) / 0.5, 0, 1);
    // Leave the spirit's path above the fallen hero clear.
    const y = H * (heroSprite(g.player)?.fall?.wisp ? 0.63 : 0.3);
    ctx.drawImage(c, Math.round(W / 2 - (c.width * s) / 2), Math.round(y), c.width * s, c.height * s);
    ctx.globalAlpha = 1;
  }

  // The banners shown this frame, top to bottom (bannerRows: each its banner, title canvas, scale,
  // top, sub-line, width and height), and the block they make (bannerSpan: x0, x1, top, bottom),
  // which a boss's bar keeps off (barClear); none under a card, chest or pause screen.
  layoutBanners(W, H) {
    const g = this.g, rows = this.bannerRows, pool = (this.bannerPool ??= []);
    rows.length = 0;
    this.bannerSpan = null;
    // Under a card, chest or pause screen (Game.screenUp) they stay hidden (they still run out, but
    // for a first-run hint and a lock of the Codex reached, which wait: Game.fadeReal).
    if (g.screenUp) return rows;
    if (g.card) return rows; // a boss's name card has the screen; they wait (Game.fadeReal)
    // Laid out from nought, then set in place below (the block's top).
    const held = g.hintsHeld;
    let y = 0, x0 = W, x1 = 0;
    for (const b of g.banners) {
      if (b.hint && held) continue; // a first-run hint waits its turn (Game.hintsHeld)
      // Ordinary notices share a line when there is room. Keep their size steady through
      // the fade so even two arrivals together leave the hero and the next warning clear.
      // Reserve the big lettering for a won night (b.logo, Game.victory).
      let c;
      if (b.logo && (b.art ??= logo(b.title.toUpperCase(), DAWN_LOGO)).width <= W - 8) {
        c = b.art;
      } else {
        c = textCanvas(b.title, ['#ffffff', b.color, b.color], '#181425');
        if (c.width > W - 8) c = textCanvas(fitText(b.title, W - 10), ['#ffffff', b.color, b.color], '#181425');
      }
      const r = (pool[rows.length] ??= {});
      const words = b.shortSub && textWidth(b.sub) > W - 16 ? b.shortSub : b.sub;
      fitCaption(r, words, W - 16, b.logo || H < 300 ? 1 : H < 390 ? 2 : 3);
      const inline = r.lines.length === 1 && !b.logo && c.width + 9 + r.sw <= Math.min(W - 14, 320);
      const w = inline ? c.width + 9 + r.sw : Math.max(c.width, r.sw);
      const h = c.height + (inline ? 0 : r.lines.length * GLYPH_H);
      r.b = b;
      r.c = c;
      r.s = 1;
      r.inline = inline;
      r.y = y;
      r.w = w;
      r.h = h;
      rows.push(r);
      x0 = Math.min(x0, Math.max(0, Math.floor((W - w) / 2) - 7));
      x1 = W - x0;
      y += h + 6;
    }
    if (rows.length) {
      // The newest (the last: Game.banner pushes) holds the line at 22% of the height, and an older
      // one stands above it, never over the lines at the top (a boss's own banner would come down
      // on its name). Not laid downward from there, where a second banner's sub-line would come down
      // on the hero's head and his bar, mid-screen. Only on a screen too short for that does the
      // block run down.
      const span = (this.span ??= {}), last = rows[rows.length - 1];
      // Pin the height at the notice's arrival so killing the pack won't make it jump.
      const line = last.b.compact && !last.b.logo ? 0.14 : 0.22;
      const top = Math.max(this.topLines() + 4, Math.round(H * line) - last.y);
      for (const r of rows) r.y += top;
      span.x0 = x0;
      span.x1 = x1;
      span.top = top;
      span.bottom = last.y + last.h;
      this.bannerSpan = span;
    }
    return rows;
  }

  // The banners as layoutBanners laid them out this frame (Hud.draw), each fading in and out.
  drawBanners(ctx, W) {
    const sun = !!this.g.look?.sun;
    for (const r of this.bannerRows) {
      const b = r.b, c = r.c, u = b.t / b.dur;
      const a = clamp(u < 0.12 ? u / 0.12 : u > 0.8 ? (1 - u) / 0.2 : 1, 0, 1);
      const w = Math.min(W, r.w + 14), x = Math.round((W - w) / 2);
      ctx.globalAlpha = (sun ? 0.87 : 0.76) * a;
      stepBacking(ctx, x, r.y - 2, w, r.h + 4);
      ctx.globalAlpha = a;
      ctx.fillStyle = b.color;
      const mid = r.y + (r.h >> 1);
      ctx.fillRect(x + 1, mid - 2, 1, 5);
      ctx.fillRect(x + w - 2, mid - 2, 1, 5);
      const tx = Math.round((W - (r.inline ? r.w : c.width)) / 2);
      ctx.drawImage(c, tx, r.y);
      if (r.inline) {
        const d = tx + c.width + 4;
        ctx.fillRect(d - 1, mid, 3, 1);
        ctx.fillRect(d, mid - 1, 1, 3);
        drawText(ctx, r.sub, d + 6, r.y + 1, { color: '#e4e6ed' });
      } else {
        for (let i = 0; i < r.lines.length; i++) {
          drawText(ctx, r.lines[i], Math.round(W / 2), r.y + c.height - 1 + i * GLYPH_H, { align: 'center', color: '#e4e6ed' });
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  drawTouch(ctx, W, H, p) {
    H -= view.safe.bottom;
    const s = input.stick;
    if (s.active) {
      // Crisp pixel discs, still see-through (canvas arcs come out with soft half-tone rims): the
      // base a ring round a faint fill, the knob solid.
      const base = ringSprite(22, '#c0cbdc', 1, ['#c0cbdc', 128]), knob = ringSprite(9, '#c0cbdc', 99);
      const dx = s.x - s.ox, dy = s.y - s.oy, l = Math.hypot(dx, dy), k = Math.min(1, 22 / (l || 1));
      ctx.globalAlpha = 0.6;
      ctx.drawImage(base, Math.round(s.ox - base.width / 2), Math.round(s.oy - base.height / 2));
      ctx.globalAlpha = 0.7;
      ctx.drawImage(knob, Math.round(s.ox + dx * k - knob.width / 2), Math.round(s.oy + dy * k - knob.height / 2));
      ctx.globalAlpha = 1;
    }
    // Pause button, on whole pixels at any width (at an odd one, W / 2 puts its edges on half
    // pixels): as tall as the MAP button beside it (its touch region the bigger with it: GameScreen
    // regions).
    const cx = Math.floor(W / 2);
    ctx.fillStyle = '#181425';
    ctx.fillRect(cx - 13, H - 20, 26, 18);
    ctx.fillStyle = '#c0cbdc';
    ctx.fillRect(cx - 5, H - 16, 4, 10);
    ctx.fillRect(cx + 1, H - 16, 4, 10);
    if (this.g.inCrypt || this.g.mode === 'dungeon') {
      ctx.fillStyle = '#181425';
      ctx.fillRect(cx + 19, H - 20, 32, 18);
      drawText(ctx, 'MAP', cx + 35, H - 15, { align: 'center', color: this.g.showMap ? '#2ce8f5' : '#c0cbdc' });
    }
    drawPotionButton(ctx, this.g, W, H); // the flask, MAP's mirror left of pause, while a potion is held
  }
}

export const SHRINE_COLORS = {
  fury: '#e43b44',
  haste: '#2ce8f5',
  fortune: '#feae34',
  wisdom: '#8f5bb0',
  protection: '#63c74d',
};

export const SHRINE_INFO = {
  fury: ['Shrine of Might', 'Damage +60% for 30s'], // not "of Fury": fury is the ultimate's charge, and this gives none
  haste: ['Shrine of Haste', 'Speed and attack speed up for 30s'],
  fortune: ['Shrine of Fortune', 'Double gold for 30s'],
  wisdom: ['Shrine of Wisdom', 'Experience +50% for 30s'],
  protection: ['Shrine of Protection', 'Half damage taken, regeneration for 30s'],
};
