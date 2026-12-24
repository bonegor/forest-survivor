// Immediate-mode UI on the low-res UI canvas: focusable widgets that work with
// mouse, touch, keyboard and gamepad, plus the stone-and-gold look.

import { input } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { drawText, textCanvas, textWidth, drawRich, wrapText, fitText, textMask, capHeight } from '../engine/font.js';
import { makeCanvas, clamp, hexToRgb } from '../engine/util.js';
import * as px from '../engine/pixels.js';
import { bufToCanvas } from '../engine/sprites.js';
import { panelFrame, PANEL_MIN, buttonFace, buttonShade, pointer } from './skin.js';

// A tap within TAP_SLOP art pixels of a widget smaller than TAP_SMALL on its shorter side, landing
// on none, presses it (UI.end): on a phone a 13-high row is some 17 CSS pixels, under a thumb.
export const TAP_SLOP = 5, TAP_SMALL = 24;

// One UI for each screen opened (main.js go makes a fresh one). A screen's draw takes the app's ui
// once, at its top, and keeps to it: a press that changes screens mid-frame (app.go) leaves the rest
// of the old screen's widgets and its end() on its own ui, not on the new screen's, whose focus its
// enter() has just set.
export class UI {
  constructor() {
    this.items = [];
    this.focusId = null;
    this.focusSource = 'keys';
    this.t = 0;
    this.lockT = 0;
    this.noSpace = false; // Space doesn't confirm: a choice that popped up mid-fight, where Space is the ultimate
    this.taken = new Set(); // directions a widget in focus uses itself this frame (take): they don't move the focus
    this.hot = null; // the pointer-only button under the mouse this frame (item opts.pointerOnly)
    this.tap = null; // a tap that missed every widget, given to the small one beside it, this frame (end: tap slop)
    this.tapNext = null;
  }

  begin(dt) {
    if (!this.listActive || this.lockT > 0 || input.away || input.anyKey ||
        input.mouse.moved || input.mouse.clicked || input.mouse.wheel) this.repeat = null;
    this.listActive = false;
    this.t += dt;
    this.lockT = Math.max(0, this.lockT - dt);
    this.items.length = 0;
    this.helpReady = false;
    this.taken.clear();
    this.fired = false;
    this.hot = null;
    this.tap = this.tapNext; // a one-frame one-shot
    this.tapNext = null;
    if (this.pending !== undefined) {
      this.focusId = this.pending;
      this.pending = undefined;
    }
  }

  // Move focus to a widget that will exist next frame (e.g. a dialog).
  focus(id) {
    this.pending = id;
  }

  // The focused widget uses these directions itself this frame (a stepper's left and right), so
  // they don't also move the focus away from it.
  take(...dirs) {
    for (const d of dirs) this.taken.add(d);
  }

  // Only a long list opts in. A fresh tap can leave the list at either end, but a held
  // direction stops on the last row. Walking into a menu never starts a repeat.
  listStep(at, count, horizontal = false) {
    this.listActive = true;
    const neg = horizontal ? 'left' : 'up', pos = horizontal ? 'right' : 'down';
    const dir = input.pressed(pos) - input.pressed(neg);
    if (dir) {
      this.repeat = { key: dir > 0 ? pos : neg, dir, next: this.t + 0.38 };
      return dir;
    }
    const r = this.repeat;
    if (!r) return 0;
    if (this.fired || r.key !== (r.dir > 0 ? pos : neg) ||
        (!input.down(r.key) && input.pad.navHeld !== r.key) || at + r.dir < 0 || at + r.dir >= count) {
      this.repeat = null;
      return 0;
    }
    if (this.t < r.next) return 0;
    r.next = this.t + 0.11;
    return r.dir;
  }

  // Ignore input for a moment (e.g. right after a modal opens).
  lock(t = 0.25) {
    this.lockT = t;
  }

  // Registers a focusable rect. Returns true when activated this frame. opts.held: it takes the
  // focus (hover, the keys, a click or a tap) but can't be activated yet, and a press on it is
  // dropped, never kept for later, heard as a low blip (the level-up's cards in their first moments).
  // opts.group and opts.home: a row of choices (the trials, the difficulties, the Codex's tabs). Up
  // or down into the row lands on its home, the one chosen, not on whichever is nearest; left and
  // right keep to the row while it goes on that way, before anything else is looked at (end).
  // opts.fallback: reached by the arrows only when nothing else lies that way (BACK, in its corner).
  // opts.help: optional text for a deliberate hover, hold or keyboard/pad focus.
  // opts.pointerOnly: a mouse-only button over live play: never one of the items, so the walking
  // keys can't move a focus onto it and Enter or a pad's A can't press it; lit while the mouse is
  // over it (hot), pressed by a click.
  item(id, x, y, w, h, opts = {}) {
    const m = input.mouse;
    if (opts.pointerOnly) {
      const inside = m.x >= x && m.y >= y && m.x < x + w && m.y < y + h;
      if (inside && input.device === 'mouse') this.hot = id;
      if (!inside || !m.clicked || this.lockT > 0 || this.fired) return false;
      this.fired = true;
      m.clicked = false;
      sfx('select');
      return true;
    }
    const it = { id, x, y, w, h, disabled: !!opts.disabled, group: opts.group || null, home: !!opts.home, fallback: !!opts.fallback, noMouse: !!opts.noMouse };
    if (opts.help && !opts.held) {
      it.help = opts.help;
      this.helpReady = true;
    }
    this.items.push(it);
    // opts.noMouse: the mouse leaves it be (a Codex tile scrolled under the tabs or the foot).
    const inside = !opts.noMouse && m.x >= x && m.y >= y && m.x < x + w && m.y < y + h;
    // A tap just beside it last frame, given to it (end: tap slop), if it still stands where it stood.
    const t = this.tap, tapped = t !== null && t.id === id && t.x === x && t.y === y && t.w === w && t.h === h;
    if (inside && m.moved && this.focusId !== id) {
      this.focusId = id;
      this.focusSource = 'pointer';
      if (!it.disabled) sfx('ui', { pitch: 1.2 });
    }
    if (this.focusId === null) this.focusId = id;
    // One activation per frame, so moving focus can't chain a second click.
    if (this.lockT > 0 || this.fired) return false;
    const activated = (inside && m.clicked) || tapped || (this.focusId === id && input.pressed(this.noSpace ? 'select' : 'confirm'));
    if (activated) {
      this.fired = true;
      if (opts.held) {
        // Moved onto it, the focus's blip; already on it, a low one: the press was heard, and dropped.
        sfx('ui', { pitch: this.focusId !== id ? 1.2 : 0.7 });
        this.focusId = id;
        input.mouse.clicked = false;
        return false;
      }
      this.focusId = id;
      if (it.disabled) {
        sfx('deny');
        return false;
      }
      sfx('select');
      input.mouse.clicked = false;
      return true;
    }
    return false;
  }

  focused(id) {
    return this.focusId === id;
  }

  end() {
    if (!this.items.length || this.pending !== undefined) return;
    if (!this.items.some((i) => i.id === this.focusId)) this.focusId = this.items[0].id;
    if (this.lockT > 0) return;
    // Tap slop: on a touch screen a tap that landed on no widget goes to the nearest small one within
    // TAP_SLOP, pressed on the next frame if it still stands there (item). A finger is wider than a
    // 13-high row; widgets TAP_SMALL or more across are finger-sized already and left out, so no
    // level-up card or FINISH RUN is ever pressed by a near miss.
    if (input.device === 'touch' && input.mouse.clicked && !this.fired) {
      const m = input.mouse;
      let near = null, nd = TAP_SLOP;
      for (const it of this.items) {
        if (it.disabled || it.noMouse || Math.min(it.w, it.h) >= TAP_SMALL) continue;
        const d = Math.hypot(Math.max(it.x - m.x, 0, m.x - (it.x + it.w)), Math.max(it.y - m.y, 0, m.y - (it.y + it.h)));
        if (d < nd || (d === nd && !near)) {
          nd = d;
          near = it;
        }
      }
      if (near) {
        this.tapNext = near;
        this.focusId = near.id;
        this.focusSource = 'pointer';
        m.clicked = false;
      }
    }
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const [k, [dx, dy]] of Object.entries(dirs)) {
      if (!input.pressed(k) || this.taken.has(k)) continue;
      const cur = this.items.find((i) => i.id === this.focusId);
      const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
      let best = null, bs = Infinity;
      // Three passes: left or right first along the focused one's own row of choices (Left from ELITE
      // is VETERAN, not the OATHS under it), then everything but the fallbacks, then those.
      for (const pass of [0, 1, 2]) {
        if (pass === 0 && !(dx && cur.group)) continue;
        for (const it of this.items) {
          if (it === cur || it.fallback !== (pass === 2) || (pass === 0 && it.group !== cur.group)) continue;
          const ix = it.x + it.w / 2, iy = it.y + it.h / 2;
          const vx = ix - cx, vy = iy - cy;
          const along = vx * dx + vy * dy;
          if (along <= 0.5) continue;
          const across = Math.abs(vx * dy - vy * dx);
          const score = along + across * 2.2;
          if (score < bs) {
            bs = score;
            best = it;
          }
        }
        if (best) break;
      }
      if (!best) {
        // Wrap around within the same row/column.
        const cands = this.items.filter((it) => it !== cur && (dx ? Math.abs(it.y + it.h / 2 - cy) < 4 : Math.abs(it.x + it.w / 2 - cx) < 4));
        if (cands.length) {
          cands.sort((a, b) => (dx ? (a.x - b.x) * dx : (a.y - b.y) * dy));
          best = cands[0];
        }
      }
      // Up or down into another row of choices: onto the one it has chosen.
      if (best && dy && best.group && best.group !== cur.group) best = this.items.find((i) => i.group === best.group && i.home) || best;
      if (best) {
        this.focusId = best.id;
        this.focusSource = 'keys';
        sfx('ui');
      }
      break;
    }
  }
}

// ------------------------------------------------------------------ look --

let stone = null;
function stoneTexture() {
  if (stone) return stone;
  const c = makeCanvas(32, 32);
  const g = c.getContext('2d');
  const img = g.createImageData(32, 32);
  const base = hexToRgb('#171b2e');
  for (let i = 0; i < 32 * 32; i++) {
    const x = i % 32, y = (i / 32) | 0;
    const n = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1;
    const weave = (x + y) % 16 === 0 || (x - y) % 16 === 0;
    const k = weave ? -4 : n > 0.9 ? 4 : n < 0.1 ? -3 : 0;
    img.data[i * 4] = base[0] + k;
    img.data[i * 4 + 1] = base[1] + k;
    img.data[i * 4 + 2] = base[2] + k;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  stone = c;
  return c;
}

export function fillStone(ctx, x, y, w, h) {
  const pat = ctx.createPattern(stoneTexture(), 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
}

// Framed stone panel with bronze trim and gold rivets: Lucifer's bracketed frame (skin.js), or
// a one-pixel trim on a panel too small for it.
export function panel(ctx, x, y, w, h, o = {}) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  const trim = o.trim || ['#ce925d', '#81503a'];
  if (w >= PANEL_MIN && h >= PANEL_MIN) {
    if (o.fill) {
      ctx.fillStyle = o.fill;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    } else fillStone(ctx, x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 3, y + 3, w - 6, 1);
    panelFrame(ctx, x, y, w, h, trim[0], o.rivets !== false);
    if (o.title) panelTitle(ctx, x, y, w, o.title);
    return;
  }
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = trim[1];
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = trim[0];
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  } else fillStone(ctx, x + 3, y + 3, w - 6, h - 6);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(x + 3, y + 3, w - 6, 1);
  if (o.rivets !== false) {
    for (const [rx, ry] of [[x + 1, y + 1], [x + w - 3, y + 1], [x + 1, y + h - 3], [x + w - 3, y + h - 3]]) {
      ctx.fillStyle = '#feae34';
      ctx.fillRect(rx, ry, 2, 2);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(rx, ry, 1, 1);
    }
  }
  if (o.title) panelTitle(ctx, x, y, w, o.title);
}

// A panel's name on a bronze plate across its top edge, in Jacquard 12 as the screens' titles are:
// Pixtura's small capitals misread there (U as V, N as ll, R as k, x as r). Written in capitals by
// the callers, so set in title case here ("SIR ALDRIC — KNIGHT" reads "Sir Aldric - Knight"). The
// plate stands 20 high with its foot at y + 7, so what the panel holds under it keeps its room,
// though never above the screen's top (a panel as tall as the screen lets): it comes down instead.
// A panel too narrow for it keeps the small gothic, 16 high.
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(—-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
const PLATE_INK = ['#fff6c2', '#fee761', '#feae34', '#d77643'];
function panelTitle(ctx, x, y, w, title) {
  const text = titleCase(title), big = textWidth(text, 'heading') + 26 <= w - 24;
  const font = big ? 'heading' : 'gothic', tw = textWidth(text, font) + 26;
  const py = big ? Math.max(0, y - 12) : y - 8;
  buttonFace(ctx, Math.round(x + w / 2 - tw / 2), py, tw, big ? 20 : 16, 'on');
  drawText(ctx, text, x + w / 2, py + (big ? 2 : 1), { align: 'center', color: PLATE_INK, font });
}

// The menu button (skin.js): enamel at rest, brass when it is the one chosen (o.on), rimmed
// in pulsing gold with focus, with Lucifer's gold arrow pointing at it.
// Text on a button's face goes without the dark ring: round letters a pixel apart, the ring fills
// the gaps into a slab over the face and its top rim. A shadow in the face's own shade instead.
const onFace = (state) => ({ outline: null, shadow: buttonShade(state) });
export function button(ctx, ui, id, x, y, w, h, label, o = {}) {
  const hit = ui.item(id, x, y, w, h, o);
  const f = o.pointerOnly ? ui.hot === id : ui.focused(id);
  x = Math.round(x);
  y = Math.round(y);
  const lit = f && !o.disabled;
  // A greyed button the keys or the pad stand on keeps a pale rim and a paler label: the cursor
  // never vanishes on it. No arrow, and it still refuses a press. Under a mouse or a finger it
  // stays dead, as a greyed button should.
  const dimLit = f && !!o.disabled && !o.pointerOnly && ui.focusSource !== 'pointer' && input.device !== 'touch';
  const state = o.disabled ? (dimLit ? 'offFocus' : 'off') : lit ? (Math.sin(ui.t * 6) > 0 ? 'pulse' : 'focus') : o.on ? 'on' : 'idle';
  buttonFace(ctx, x, y, w, h, state);
  const color = o.disabled ? (dimLit ? '#c0cbdc' : '#808aa0') : f ? ['#ffffff', '#fee761', '#feae34'] : o.color || '#fff0c4';
  drawText(ctx, label, x + w / 2 + (o.offset || 0), y + Math.floor((h - 8) / 2), { align: 'center', color, ...onFace(state) });
  // The arrow reaches 17 to the left. Not in a row of choices (o.group: tabs, difficulties), whose
  // pulsing rim marks the one in focus, nor where it would land on a control drawn before this one
  // (BEGIN beside the music, a pair of buttons 4 apart), nor on a pointer-only one (the mouse is on
  // it); o.pointer asks for it or not outright.
  const ay = y + Math.floor((h - 1) / 2);
  const crowded = () => ui.items.some((i) => i.id !== id && i.x < x - 1 && i.x + i.w > x - 17 && i.y < ay + 7 && i.y + i.h > ay - 6);
  if (lit && x >= 18 && input.device !== 'touch' && (o.pointer ?? !(o.group || o.pointerOnly)) && !crowded()) pointer(ctx, x - 2 + Math.round(Math.sin(ui.t * 8)), ay);
  return hit;
}

// The two arrows stand on the halves that actually answer them. A volume
// row also accepts a direct pick on its meter and returns the steps to it.
export function stepper(ctx, ui, id, x, y, w, label, value, o = {}) {
  const h = o.h ?? 13, ty = y + ((h - 8) >> 1);
  const hit = button(ctx, ui, id, x, y, w, h, '', { pointer: true });
  const f = ui.focused(id), face = onFace(f ? 'focus' : 'idle');
  const level = Number.isFinite(o.level), color = f ? '#ffffff' : '#ead4aa';
  drawText(ctx, level ? '-' : '<', x + 6, ty, { color, ...face });
  drawText(ctx, label, x + 17, ty, { color: f ? '#fee761' : '#ead4aa', ...face });
  drawText(ctx, value, x + w - 17, ty, { align: 'right', color: f ? '#ffffff' : '#e5ac7e', ...face });
  drawText(ctx, level ? '+' : '>', x + w - 6, ty, { align: 'right', color, ...face });
  const units = level ? o.level * 10 : 0;
  const pitch = level ? Math.min(10, Math.floor((w - 145) / 10)) : 0;
  const left = x + w - 49 - 10 * pitch;
  if (pitch >= 4) {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = '#4b4b64';
      ctx.fillRect(left + i * pitch, ty + 1, pitch - 1, 6);
      if (i < units) {
        ctx.fillStyle = f ? '#fee761' : '#63b8b2';
        ctx.fillRect(left + i * pitch, ty + 1, Math.round(Math.min(1, units - i) * (pitch - 1)), 6);
      }
    }
  }
  if (f) ui.take('left', 'right');
  if (!f || ui.lockT > 0) return hit ? 1 : 0;
  // A volume's row repeats while its arrow is held, as a long list does (listStep): from one end
  // to the other is ten presses otherwise. A switch between two or three values steps once a press.
  const dir = level ? ui.listStep(Math.round(units), 11, true) : input.pressed('right') - input.pressed('left');
  if (dir) return dir;
  if (hit) {
    // Enter, Space or a pad's A steps up; only a click or a tap goes by its side of the row, never
    // the mouse's last place.
    if (input.pressed('confirm') || input.pressed('select')) return 1;
    const m = input.mouse;
    if (pitch >= 4 && m.x >= left && m.x <= left + 10 * pitch) return Math.round((m.x - left) / pitch) - units;
    return m.x < x + w / 2 ? -1 : 1;
  }
  return 0;
}

// A box to tick, its label beside it, as wide as checkboxWidth makes it, or o.w (a list of them,
// all one width). Returns true when it is clicked, tapped or confirmed (Enter, Space, the pad's
// A): the caller flips what it shows. color: the tick's and the label's while ticked.
const TICK = [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]];
export const checkboxWidth = (label) => textWidth(label) + 30;
export function checkbox(ctx, ui, id, x, y, label, on, o = {}) {
  // o.h: taller than 13 (the oath list on a touch screen), the box and its label centred in it.
  const h = o.h ?? 13, off = (h - 13) >> 1;
  const hit = button(ctx, ui, id, x, y, o.w ?? checkboxWidth(label), h, '', { pointer: true, disabled: o.disabled, help: o.help });
  const f = ui.focused(id), color = o.disabled ? '#8b9bb4' : o.color || '#fee761';
  const bx = Math.round(x) + 9, by = Math.round(y) + 2 + off;
  ctx.fillStyle = on ? color : o.disabled ? '#5a6988' : '#ce925d';
  ctx.fillRect(bx, by, 9, 9);
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(bx + 1, by + 1, 7, 7);
  if (on) {
    ctx.fillStyle = color;
    for (const [tx, ty] of TICK) ctx.fillRect(bx + 1 + tx, by + 1 + ty, 1, 2);
  }
  drawText(ctx, label, bx + 13, y + 2 + off, { color: o.disabled ? color : f ? '#fee761' : on ? color : '#c28569', ...onFace(o.disabled ? 'off' : f ? 'focus' : 'idle') });
  return hit;
}

// Big gradient title text built from a bitmap font, smoothed with Scale2x: four times the 5x7
// font's capitals, or twice the gothic's (font: 'gothic'), whose gradient runs down its capitals.
// Jacquard 24 (font: 'title') is drawn big enough already and is used as it is.
const logoCache = new Map();
export function logo(text, colors = ['#fff6c2', '#fee761', '#feae34', '#f77622', '#be4a2f', '#a22633'], outline = '#181425', font = 'normal') {
  const key = font + text + colors.join();
  if (logoCache.has(key)) return logoCache.get(key);
  // Build a 1-bit mask from the glyphs: the 5x7 font's capitals only, the gothic's descenders too.
  const tm = textMask(text, font);
  const h = font === 'normal' ? 7 : tm.h, w = tm.w;
  let m = px.makeBuf(w, h);
  const ON = px.pack(255, 255, 255);
  for (let i = 0; i < w * h; i++) if (tm.mask[i]) m.d[i] = ON;
  const times = font === 'normal' ? 2 : font === 'title' ? 0 : 1;
  for (let i = 0; i < times; i++) {
    // Scale2x may fill a step but never eat a corner: every pixel of the plain 2x stays. Left to
    // cut, the buffer's clamped edge and meeting diagonals punch pinholes the outline then paints
    // dark, and D loses the square corners that tell it from O ('RUN ENOEO').
    const s = px.scale2x(m);
    for (let yy = 0; yy < s.h; yy++) for (let xx = 0; xx < s.w; xx++) if (m.d[(yy >> 1) * m.w + (xx >> 1)]) s.d[yy * s.w + xx] = ON;
    m = s;
  }
  const capH = font === 'normal' ? m.h : capHeight(font) << times;
  const out = px.makeBuf(m.w + 4, m.h + 6);
  const cols = colors.map((c) => px.hexPack(c));
  const ol = px.hexPack(outline);
  const shadow = px.pack(13, 11, 20);
  const at = (xx, yy) => xx >= 0 && yy >= 0 && xx < m.w && yy < m.h && m.d[yy * m.w + xx];
  for (let yy = 0; yy < out.h; yy++) {
    for (let xx = 0; xx < out.w; xx++) {
      const sx = xx - 2, sy = yy - 2;
      if (at(sx, sy)) {
        const t = Math.min(1, sy / capH);
        const band = clamp(Math.floor(t * cols.length + ((xx + yy) % 2) * 0.15), 0, cols.length - 1);
        // Bevel: bright rim on top edges.
        out.d[yy * out.w + xx] = !at(sx, sy - 1) ? cols[0] : cols[band];
      } else {
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (at(sx + dx, sy + dy)) { near = true; break; }
        if (near) out.d[yy * out.w + xx] = ol;
        else if (at(sx, sy - 2) || at(sx - 1, sy - 2)) out.d[yy * out.w + xx] = shadow;
      }
    }
  }
  const c = bufToCanvas(out);
  logoCache.set(key, c);
  return c;
}

export function dim(ctx, W, H, a = 0.65) {
  ctx.fillStyle = `rgba(8,6,16,${a})`;
  ctx.fillRect(0, 0, W, H);
}

// A small padlock (7 x 7, in a dark outline: 9 x 9 at (x, y), times s): what is not open yet, the
// HUD's slots and fury orb past what the run has, the Codex's locks (shared/progress.js). Quiet
// iron by default; body and shackle colours to taste.
const LOCK = ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######'];
const locks = new Map();
export function padlock(ctx, x, y, s = 1, body = '#5a6988', shackle = '#8b9bb4') {
  const key = body + shackle;
  let c = locks.get(key);
  if (!c) {
    c = makeCanvas(9, 9);
    const g = c.getContext('2d');
    const at = (cx, cy) => LOCK[cy - 1]?.[cx - 1] === '#';
    for (let cy = 0; cy < 9; cy++) {
      for (let cx = 0; cx < 9; cx++) {
        if (at(cx, cy)) {
          // The body's top row catches the light.
          g.fillStyle = cy <= 3 ? shackle : cy === 4 ? '#c0cbdc' : body;
          g.fillRect(cx, cy, 1, 1);
        } else if (cy >= 5 && cy <= 6 && cx === 4) {
          g.fillStyle = '#0d0b14'; // the keyhole
          g.fillRect(cx, cy, 1, 1);
        } else if ([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => at(cx + dx, cy + dy))) {
          g.fillStyle = '#0d0b14';
          g.fillRect(cx, cy, 1, 1);
        }
      }
    }
    locks.set(key, c);
  }
  ctx.drawImage(c, Math.round(x), Math.round(y), 9 * s, 9 * s);
}

// A NEW mark, 5 x 5 at (x, y): a dot in its colour on a dark rim, a glint in its corner (the Codex's
// new entries and their tabs, the title's CODEX).
export function newDot(ctx, x, y, color = '#9ee562') {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = '#181425';
  ctx.fillRect(x, y, 5, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, 3, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 1, y + 1, 1, 1);
}

export { drawText, textCanvas, textWidth, drawRich, wrapText, fitText };
