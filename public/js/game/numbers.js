// Damage numbers, casino style: chunky digits with a dark 3D edge that pop in, arc away and
// fade, a shine sweeping across them as they land. Crits flash through jackpot colours like a
// slot machine's lights, and they and gold throw off twinkles. Rapid hits on the same target
// merge into one growing number that re-pops.
//
// Damage shows on every hit as it is dealt, not only on a kill. Every number flashes white as it
// pops (POP_FLASH; steady with FLASHES: SOFT); many hits on the horde show at once (PLAIN_MAX,
// CRIT_MAX, MAX), so a blow that doesn't kill is seen too in a thick night, and the clear zone round
// the hero is no wider than his body (CLEAR), where the blows of a melee land. The hero's own wounds
// show none (Player.hurt): the screen's red flash and his bar tell them.
//
// They have a hierarchy (TIER), so the late night's thousands of blows never bury the hero or a
// boss: at most MAX alive. The big ones (the hero's heals, gold, words, and the one number each
// boss, lord or champion holds over its head, HELD) always come. Crits on the horde come while
// fewer than CRIT_MAX are alive, plain hits on it while fewer than PLAIN_MAX are; one of a lower
// tier never pushes out one of a higher. No hit on the horde is shown within CLEAR px of the hero,
// and no number but a boss's own is born on a boss's or a lord's body.

import { textCanvas, textWidth, digitLayers, digitsWidth, paintDigits, GLYPH_H } from '../engine/font.js';
import { rand, ease, clamp, makeCanvas } from '../engine/util.js';
import { glint } from './fxsprites.js';

// color: top to bottom; edge: the 3D edge under each digit; cycle: colours flashed in turn;
// stars: twinkles around it; plain: no shine (the hero's own wounds).
export const STYLES = {
  normal: { color: ['#ffffff', '#fff3a8', '#feae34'], edge: '#be4a2f', scale: 0.6 },
  crit: {
    cycle: [
      ['#fff3a8', '#fee761', '#f77622'],
      ['#ffffff', '#f6757a', '#e43b44'],
      ['#ffffff', '#2ce8f5', '#0099db'],
      ['#ffffff', '#f6757a', '#b55088'],
      ['#ffffff', '#fee761', '#feae34'],
    ],
    edge: '#68386c', scale: 0.95, crit: true, stars: 3,
  },
  fire: { color: ['#fee761', '#f77622', '#be4a2f'], edge: '#733e39', scale: 0.62 },
  frost: { color: ['#ffffff', '#2ce8f5', '#0099db'], edge: '#124e89', scale: 0.6 },
  holy: { color: ['#ffffff', '#fee761', '#feae34'], edge: '#be4a2f', scale: 0.62 },
  shock: { color: ['#ffffff', '#c0f0ff', '#2ce8f5'], edge: '#124e89', scale: 0.62 },
  dark: { color: ['#f6757a', '#b55088', '#68386c'], edge: '#3e2731', scale: 0.6 },
  bleed: { color: ['#ffb0a8', '#e43b44', '#a22633'], edge: '#3e2731', scale: 0.55 },
  poison: { color: ['#d9ff9e', '#9ee562', '#63c74d'], edge: '#193c3e', scale: 0.58 },
  player: { color: ['#ff8a8a', '#e43b44', '#a22633'], scale: 0.8, plain: true },
  heal: { color: ['#d9ff9e', '#63c74d', '#3e8948'], edge: '#265c42', scale: 0.62, prefix: '+' },
  gold: { color: ['#fff3a8', '#fee761', '#feae34'], edge: '#be4a2f', scale: 0.66, prefix: '+', stars: 2 },
  // What a boss, a lord or a champion has taken lately, held over its head (HELD).
  held: { color: ['#ffffff', '#fee761', '#f77622'], edge: '#733e39', scale: 0.85 },
};
// Each style's looks as the bold digits' layers (engine/font.js digitLayers, for Sheet): its
// colours (each of a crit's in turn), then the shine's white, then the flash's.
for (const st of Object.values(STYLES)) {
  const edge = st.edge || null;
  st.looks = (st.cycle || [st.color]).map((c) => digitLayers(c, '#181425', edge));
  st.looks.push(digitLayers('#ffffff', '#181425', edge), digitLayers('#ffffff', '#ffffff', st.edge ? '#ffffff' : null));
}
const SHINE = -2, FLASH = -1; // their strips, from the last
// The plain hits on the horde: shown only while there is room for them (PLAIN_MAX).
const PLAIN = new Set(['normal', 'fire', 'frost', 'holy', 'shock', 'dark', 'poison', 'bleed']);
// The tiers, lowest first.
export const TIER = { plain: 0, crit: 1, big: 2 };

export const MAX = 80;
export const PLAIN_MAX = 40;
export const CRIT_MAX = 20;
// No hit on the horde is shown this near the hero's middle (world px): his body, no more, so the
// blows landing on the foes against him still show.
export const CLEAR = 10;
// Hits on a boss, a lord or a champion within this many seconds of the last add up in its one
// number over its head.
export const HELD = 0.5;
const LIFE = 0.85;
const TEXT_LIFE = 1.6; // words last longer than numbers (Numbers.text)
// A loud word (a reaction's SCALD, COMBUST or SHATTER, the one sign that teaches them) is in the
// bold digits' font about a crit's size (st.scale × this ≈ 1 font px to a world px), and never
// lands on the hero: born over him (his body, his bar, LOUD_CLEAR px to each side of the word), it
// goes up over his head (LOUD_ABOVE px over his feet) instead.
const LOUD_BOOST = 1.6, LOUD_CLEAR = 8, LOUD_ABOVE = 34;
// The shine's sweep across the digits: when, and how wide (text pixels).
const SHINE_FROM = 0.05, SHINE_FOR = 0.32, SHINE_W = 3;
// The white flash every number pops in with (seconds), and a crit's (draw).
const POP_FLASH = 0.08, CRIT_FLASH = 0.09;

// A number's looks in its style (its colours, each of a crit's, then the shine's white and the
// flash's: STYLES' looks), one strip under another on a canvas of its own, painted when its string
// or style changes and not again (a crit's colours flash by as strips). A textCanvas for each look
// would be made new nearly every frame (a crit changes colour 16 times a second, a merged hit
// changes its string): several ms a frame in a thick night, churning the cache shared with the
// HUD's text. The canvas only grows (each strip is drawn from its left, w × h of it). Anything but
// the bold digits and signs (a word) is still a textCanvas.
class Sheet {
  constructor() {
    this.c = null;
    this.g = null;
    this.img = null;
    this.d = null;
    this.str = null; // what it holds
    this.st = null;
    this.w = 0; // a strip's size
    this.h = 0;
  }

  // Holds str in style st's looks; false if str isn't all digits and signs.
  hold(str, st) {
    if (str === this.str && st === this.st) return true;
    const w = digitsWidth(str);
    if (!w) return false;
    const L = st.looks, h = L[0].h, H = h * L.length;
    if (!this.c || w > this.c.width || H > this.c.height) {
      const cw = Math.max(w, this.c ? this.c.width : 0), ch = Math.max(H, this.c ? this.c.height : 0);
      if (this.c) {
        this.c.width = cw;
        this.c.height = ch;
      } else this.c = makeCanvas(cw, ch);
      // Not willReadFrequently: kept off the GPU, it was no faster in Chrome and blended a shade
      // off textCanvas's under a fading alpha.
      this.g ??= this.c.getContext('2d');
      this.img = this.g.createImageData(cw, ch);
      this.d = new Uint32Array(this.img.data.buffer);
    } else this.d.fill(0);
    const stride = this.c.width;
    for (let i = 0; i < L.length; i++) paintDigits(str, L[i], this.d, stride, i * h * stride);
    this.g.putImageData(this.img, 0, 0);
    this.str = str;
    this.st = st;
    this.w = w;
    this.h = h;
    return true;
  }
}

export class Numbers {
  constructor() {
    this.list = [];
    this.pool = [];
    this.enabled = true;
    this.steady = false; // crits in one colour, not flashing (FLASHES: SOFT)
    this.count = [0, 0, 0]; // numbers alive in each tier
    this.hero = null; // the hero (Game): the clear zone round him
    this.bodies = null; // the bosses and lords drawn this frame (Game.topList): none is born on one
    this.places = new Float32Array((MAX + 1) * 4);
  }

  clear() {
    for (const n of this.list) {
      n.alive = false;
      this.pool.push(n);
    }
    this.list.length = 0;
    this.count.fill(0);
  }

  // Plain numbers alive (the tests, the drivers).
  get plainN() {
    return this.count[TIER.plain];
  }

  add(x, y, value, style = 'normal', target = null) {
    if (!this.enabled) return;
    value = Math.round(value);
    // A boss, a lord or a champion: one number over its head, growing while the blows keep coming.
    if (target && (target.boss || target.lord || target.elite)) {
      const n = target._num;
      if (n && n.alive && n.hold === target && n.holdId === target.id && n.t < HELD) {
        n.value += value;
        n.t = 0.12;
        n.boost = boostFor(n.value, 'crit');
        n.str = String(n.value);
        if (style === 'crit') n.critT = 0.12;
        return;
      }
      const h = this.spawn(target.x, target.y - target.h - 3, 'held', TIER.big);
      h.vx = h.vz = h.grav = 0;
      h.hold = target;
      h.holdId = target.id;
      h.value = value;
      h.str = String(value);
      h.boost = boostFor(value, 'crit');
      h.critT = style === 'crit' ? 0.12 : 0;
      target._num = h;
      return;
    }
    const plain = PLAIN.has(style), crit = style === 'crit';
    const tier = plain ? TIER.plain : crit ? TIER.crit : TIER.big;
    // No number of its own: its tier is full, or it lands by the hero or on a boss's or a lord's body.
    const refused = (tier < TIER.big && (this.count[tier] >= (plain ? PLAIN_MAX : CRIT_MAX) || this.nearHero(x, y))) ||
      (style !== 'player' && style !== 'heal' && this.onBody(x, y));
    // Its own still: numbers are pooled, and one this foe had may since be another foe's.
    const own = target?._num?.alive && target._num.owner === target && target._num.ownerId === target.id;
    if (plain && own && target._num.t < 0.32 && target._num.style === style) {
      // A plain hit adds to its foe's number and re-pops it. Refused a number of its own, it still
      // adds but leaves the number's clock alone, so the number goes when it would have and a full
      // tier frees up on time.
      const n = target._num;
      n.value += value;
      if (!refused) {
        n.t = 0.05;
        n.folded = false;
      }
      n.boost = boostFor(n.value, style);
      n.str = (STYLES[style].prefix || '') + n.value;
      return;
    }
    if (refused) return;
    const n = this.spawn(x, y, style, tier);
    if (!n) return;
    n.value = value;
    n.boost = boostFor(value, style);
    n.str = (STYLES[style].prefix || '') + value;
    n.spin = style === 'crit' ? rand(-0.25, 0.25) : 0;
    if (target) {
      target._num = n;
      n.owner = target;
      n.ownerId = target.id;
    }
  }

  // Within the clear zone round the hero's middle.
  nearHero(x, y) {
    const p = this.hero;
    return !!p && (x - p.x) ** 2 + (y - p.y + 10) ** 2 < CLEAR * CLEAR;
  }

  // On a boss's or a lord's body (its sprite's box): no number but its own is born there.
  onBody(x, y) {
    const B = this.bodies;
    if (!B) return false;
    for (let i = 0; i < B.length; i++) {
      const e = B[i], hw = (e.spr.w * e.scale) / (2 * (e.spr.hires || 1));
      if (!e.dead && x > e.x - hw && x < e.x + hw && y > e.y - e.h && y < e.y + 2) return true;
    }
    return false;
  }

  // A few words rather than a number (a level-up the run's auto-pick took: "Blessing ×17"), in
  // a style's colours, rising slowly and lasting longer. Shown even with damage numbers off:
  // it is the only word of what the level gave. Words are drawn over every number (draw). loud: a
  // reaction's word (LOUD_BOOST), off the hero.
  text(x, y, str, style = 'gold', loud = false) {
    const n = this.spawn(x, y, style, TIER.big);
    n.x = x;
    n.vx = 0;
    n.vz = 22;
    n.grav = 0;
    n.life = TEXT_LIFE;
    n.boost = loud ? LOUD_BOOST : 1.1;
    n.str = str;
    n.font = loud ? 'bold' : 'normal';
    n.word = true;
    const p = this.hero;
    if (loud && p) {
      const hw = (textWidth(str, 'bold') * STYLES[style].scale * LOUD_BOOST) / 2 + LOUD_CLEAR;
      if (Math.abs(x - p.x) < hw && y > p.y - LOUD_ABOVE && y < p.y + 12) n.y = p.y - LOUD_ABOVE;
    }
  }

  // A number from the pool, of a tier. At MAX it takes the place of the oldest of the lowest tier
  // below its own, or a big one of the oldest big one; else there is no room for it (null).
  spawn(x, y, style, tier) {
    const L = this.list;
    if (L.length >= MAX) {
      let at = -1;
      for (let t = 0; t <= Math.min(tier, TIER.big) && at < 0; t++) {
        if (t === tier && tier < TIER.big) break;
        at = L.findIndex((m) => m.tier === t);
      }
      if (at < 0) return null;
      this.drop(at);
    }
    const n = this.pool.pop() || { sheet: new Sheet() };
    n.tier = tier;
    this.count[tier]++;
    n.hold = null;
    n.holdId = 0;
    n.owner = null; // the foe whose plain hits it gathers (add), its body and its life (id)
    n.ownerId = 0;
    n.critT = 0;
    n.x = style === 'held' ? x : x + rand(-3, 3);
    n.y = y;
    n.z = 0;
    n.vx = rand(-22, 22);
    n.vz = rand(62, 86);
    n.grav = 210;
    n.t = 0;
    n.life = LIFE;
    n.value = 0;
    n.style = style;
    n.font = 'bold';
    n.word = false;
    n.alive = true;
    n.folded = false;
    n.spin = 0;
    n.seed = (Math.random() * 1000) | 0;
    this.list.push(n);
    return n;
  }

  // The i-th number back to the pool.
  drop(i) {
    const n = this.list[i];
    n.alive = false;
    this.count[n.tier]--;
    this.list.splice(i, 1);
    this.pool.push(n);
  }

  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const n = L[i];
      n.t += dt;
      if (n.critT > 0) n.critT -= dt;
      if (n.t >= n.life) {
        this.drop(i);
        continue;
      }
      // A held number stays over its foe's head while the foe stands (not pooled as another).
      if (n.hold) {
        const e = n.hold;
        if (e.id === n.holdId && !e.dead) {
          n.x = e.x;
          n.y = e.y - e.h - 3;
        } else n.hold = null;
        continue;
      }
      n.x += n.vx * dt;
      n.z += n.vz * dt;
      n.vz -= n.grav * dt;
      n.vx *= Math.exp(-2 * dt);
    }
  }

  // Packed volleys: give words, heals, gold and held totals first claim, then crits, then
  // plain hits. Reserve their settled size, independent of the pop and shake. A label that
  // would overprint another stays folded until a fresh hit, so it can't blink in and out
  // during its arc. Its value, lifetime, merging and the run's random draws are unchanged.
  separate(cam) {
    const S = cam.S, places = this.places, p = this.hero;
    let end = 0;
    if (p) {
      places[end++] = (p.x - 12) * S;
      places[end++] = (p.y - 28) * S;
      places[end++] = (p.x + 12) * S;
      places[end++] = (p.y + 7) * S;
    }
    for (let tier = TIER.big; tier >= TIER.plain; tier--) {
      nextLabel: for (const n of this.list) {
        if (n.tier !== tier || n.folded) continue;
        const unit = Math.max(1, Math.round(STYLES[n.style].scale * n.boost * S));
        const hw = (textWidth(n.str, n.font) + 2) * unit / 2, hh = (GLYPH_H + 2) * unit / 2;
        const x = n.x * S, y = (n.y - n.z) * S - (n.style === 'held' ? hh : 0);
        const l = x - hw, t = y - hh, r = x + hw, b = y + hh;
        if (tier !== TIER.big) {
          for (let j = 0; j < end; j += 4) {
            if (r <= places[j] || b <= places[j + 1] || l >= places[j + 2] || t >= places[j + 3]) continue;
            n.folded = true;
            continue nextLabel;
          }
        }
        places[end++] = l;
        places[end++] = t;
        places[end++] = r;
        places[end++] = b;
      }
    }
  }

  // The numbers, then the words over them (a reaction's word over its own splash's numbers).
  draw(ctx, cam) {
    if (this.list.length >= 12) this.separate(cam);
    for (const n of this.list) if (!n.word && !n.folded) this.drawOne(ctx, cam, n);
    for (const n of this.list) if (n.word) this.drawOne(ctx, cam, n);
    ctx.globalAlpha = 1;
  }

  // The bitmap font is crisp only at a whole number of screen px to its px (unit): its size steps
  // through whole sizes as it pops (at a world scale of 3.2, a plain hit's 1 -> 3 -> 2), at least one
  // up at the pop's height (on a 720p screen too, where a small hit is 1), and keeps its size as it
  // fades. A crit shakes a font px or two each way as it lands, never turned off the grid.
  drawOne(ctx, cam, n) {
    const S = cam.S;
    const st = STYLES[n.style];
    const t = n.t;
    let k;
    if (t < 0.06) k = 0.3 + (1.75 - 0.3) * (t / 0.06);
    else if (t < 0.2) k = 1.75 - 0.75 * ease.outCubic((t - 0.06) / 0.14);
    else k = 1;
    const size = st.scale * n.boost * S, base = Math.max(1, Math.round(size));
    let unit = k > 1.2 ? Math.max(base + 1, Math.round(size * k)) : Math.max(1, Math.round(size * k));
    if (n.word) unit = Math.min(unit, base + 1); // a word, long already, pops by one size only
    const alpha = clamp(t > n.life * 0.65 ? 1 - (t - n.life * 0.65) / (n.life * 0.35) : 1, 0, 1);
    const sx = (n.x - cam.x) * S;
    const sy = (n.y - n.z - cam.y) * S;
    if (sx < -200 || sy < -200 || sx > cam.pxW + 200 || sy > cam.pxH + 200) return;
    const edge = st.edge || null, ci = st.cycle ? (this.steady ? 0 : (Math.floor(t * 16) + n.seed) % st.cycle.length) : 0;
    // Its looks: strips of its own sheet, or (a word, anything but digits) textCanvases.
    const own = n.font === 'bold' && n.sheet.hold(n.str, st), sh = n.sheet, L = st.looks.length;
    const c = own ? sh.c : textCanvas(n.str, st.cycle ? st.cycle[ci] : st.color, '#181425', edge, n.font);
    const cw = own ? sh.w : c.width, ch = own ? sh.h : c.height;
    const w = cw * unit, h = ch * unit;
    const shake = n.spin && t < 0.3 ? Math.round(n.spin * 8 * (1 - t / 0.3) * Math.sin(t * 45)) * unit : 0;
    ctx.globalAlpha = alpha;
    // Top-left of the number; a held one stands on its foe's head.
    const X = Math.round(sx - w / 2) + shake, Y = n.style === 'held' ? Math.round(sy - h) : Math.round(sy - h / 2);
    ctx.drawImage(c, 0, own ? ci * ch : 0, cw, ch, X, Y, w, h);
    // The shine: a band of the digits drawn white, sweeping left to right as it lands.
    if (!st.plain && t > SHINE_FROM && t < SHINE_FROM + SHINE_FOR) {
      const at = Math.round(-SHINE_W + ((t - SHINE_FROM) / SHINE_FOR) * (cw + SHINE_W));
      const x0 = Math.max(0, at), x1 = Math.min(cw, at + SHINE_W);
      if (x1 > x0) {
        const wc = own ? c : textCanvas(n.str, '#ffffff', '#181425', edge, n.font);
        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(wc, x0, own ? (L + SHINE) * ch : 0, x1 - x0, ch, X + x0 * unit, Y, (x1 - x0) * unit, h);
      }
    }
    // White-hot flash on the first frames of a crit, and on a held number a crit was just added to.
    // Every other number flashes white as it pops, and again as a hit merged into it re-pops it
    // (add: its clock set back to 0.05); never with FLASHES: SOFT.
    const crit = (st.crit && t < CRIT_FLASH) || n.critT > 0;
    if (crit || (t < POP_FLASH && !this.steady)) {
      const f = own ? c : textCanvas(n.str, '#ffffff', '#ffffff', st.edge ? '#ffffff' : null, crit ? 'bold' : n.font);
      ctx.globalAlpha = crit ? 0.85 * (1 - t / CRIT_FLASH) : alpha * 0.8 * (1 - t / POP_FLASH);
      if (own) ctx.drawImage(f, 0, (L + FLASH) * ch, cw, ch, X, Y, w, h);
      else ctx.drawImage(f, 0, 0, f.width, f.height, X, Y, w, h);
    }
    // Twinkles circling a crit or gold, each breathing in turn.
    if (st.stars && t > 0.04) {
      const kk = Math.max(1, Math.round(S * 0.75));
      for (let i = 0; i < st.stars; i++) {
        const a = n.seed + (i / st.stars) * Math.PI * 2 + t * 2.2;
        const tw = Math.abs(Math.sin(t * 13 + i * 2.1));
        ctx.globalAlpha = alpha * (0.35 + 0.65 * tw);
        glint(ctx, sx + Math.cos(a) * (w / 2 + 2 * S), sy + Math.sin(a) * (h / 2 + 2 * S), S * (0.6 + 1.6 * tw), kk, i % 2 ? '#ffffff' : '#fee761');
      }
    }
  }
}

function boostFor(v, style) {
  const b = 0.85 + Math.log10(Math.max(1, v)) * 0.22;
  return clamp(style === 'crit' ? b * 1.1 : b, 0.85, style === 'crit' ? 2.1 : 1.7);
}
