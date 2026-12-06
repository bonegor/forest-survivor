// Damage numbers have a hierarchy, so the late night's blows never bury the hero or a boss: at
// most MAX alive; crits and the big ones are never pushed out by plain hits; plain hits on the
// horde show only while few are alive; nothing of the horde's is shown in the clear zone round the
// hero; a boss's, a lord's or a champion's hits add up in one number held over its head; and the
// DAMAGE NUMBERS option off shows none. Each number paints its looks on canvases of its own, the
// very pixels textCanvas would give, and only when its string or colour changes; and every one
// flashes white as it pops.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Numbers, MAX, PLAIN_MAX, CRIT_MAX, CLEAR, TIER, STYLES } from '../public/js/game/numbers.js';
import { textBuf } from '../public/js/engine/font.js';

// Canvases that keep what is put on them (the headless ones keep nothing), counted as they are made
// and painted.
const made = { canvases: 0, puts: 0 };
document.createElement = () => {
  made.canvases++;
  const c = { width: 1, height: 1, px: null, stride: 0 };
  const g = new Proxy({
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(img) {
      made.puts++;
      c.px = new Uint32Array(img.data.buffer).slice();
      c.stride = img.width;
    },
  }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  c.getContext = () => g;
  return c;
};

const fresh = () => {
  const n = new Numbers();
  n.hero = { x: 0, y: 0 }; // far from where the hits land unless a test puts them there
  return n;
};
const tier = (n, t) => n.list.filter((m) => m.tier === t).length;

test('a burst of 200 plain hits and 5 crits keeps the 5 crits, the plain ones capped, at most MAX in all', () => {
  const n = fresh();
  for (let i = 0; i < 200; i++) {
    n.add(300 + (i % 20) * 9, 300 + Math.floor(i / 20) * 9, 10 + i, 'normal');
    if (i % 40 === 20) n.add(300 + i, 280, 99, 'crit');
  }
  assert.equal(tier(n, TIER.crit), 5, 'every crit kept');
  assert.ok(tier(n, TIER.plain) <= PLAIN_MAX, 'plain hits only while there is room');
  assert.equal(n.plainN, tier(n, TIER.plain));
  assert.ok(n.list.length <= MAX);
  // Full of the big ones, a plain hit or a crit finds no room and pushes none out.
  const m = fresh();
  for (let i = 0; i < CRIT_MAX; i++) m.add(400 + i * 30, 400, 50, 'crit');
  for (let i = 0; m.list.length < MAX; i++) m.add(100 + i * 5, 600, 5, 'gold');
  const before = m.list.slice();
  m.add(700, 700, 1, 'normal');
  m.add(720, 700, 1, 'crit');
  assert.deepEqual(m.list, before, 'nothing pushed out, nothing added');
  // A big one at the cap takes the place of the oldest crit (none of the plain left).
  m.add(800, 800, 7, 'gold');
  assert.equal(m.list.length, MAX);
  assert.equal(tier(m, TIER.crit), CRIT_MAX - 1);
});

test("nothing of the horde's is shown in the clear zone round the hero; his own wounds and heals are", () => {
  const n = fresh();
  n.hero = { x: 100, y: 100 }; // his middle is 10 px up: (100, 90)
  n.add(100 + CLEAR - 3, 90, 5, 'normal');
  n.add(100, 90 - CLEAR + 4, 50, 'crit');
  assert.equal(n.list.length, 0);
  n.add(100 + CLEAR + 2, 90, 5, 'normal');
  assert.equal(n.list.length, 1, 'just outside it, shown');
  n.add(100, 82, 12, 'player');
  n.add(100, 82, 30, 'heal');
  assert.equal(n.list.length, 3);
});

test("a boss's hits add up in one number over its head that follows it; none of the horde's lands on its body", () => {
  const n = fresh();
  const boss = { boss: true, id: 7, x: 500, y: 500, h: 40, dead: false, spr: { w: 30 }, scale: 1 };
  n.bodies = [boss];
  n.add(boss.x, boss.y - 30, 100, 'normal', boss);
  n.add(boss.x, boss.y - 30, 250, 'crit', boss);
  n.add(boss.x, boss.y - 30, 50, 'fire', boss);
  assert.equal(n.list.length, 1, 'one number');
  const h = n.list[0];
  assert.equal(h.value, 400);
  assert.equal(h.style, 'held');
  assert.equal(h.y, boss.y - boss.h - 3, 'over its head, not on its body');
  boss.x = 540;
  n.update(1 / 60);
  assert.equal(h.x, 540, 'it follows');
  // A foe's hit born on the boss's body isn't shown.
  n.add(boss.x + 5, boss.y - 20, 9, 'normal');
  n.add(boss.x + 5, boss.y - 20, 90, 'crit');
  assert.equal(n.list.length, 1);
  // Past the window a new number starts.
  n.update(0.6);
  n.add(boss.x, boss.y, 10, 'normal', boss);
  assert.equal(n.list.length, 2);
});

test("a hit refused a number of its own still adds to its foe's, without keeping that one up longer", () => {
  const n = fresh(), foe = { id: 5, x: 500, y: 400 };
  n.add(foe.x, foe.y, 10, 'normal', foe);
  const m = n.list[0];
  // The plain tier full: the foe's next hit adds to its number, which goes when it would have.
  for (let i = 0; n.plainN < PLAIN_MAX; i++) n.add(100 + i * 9, 600, 1, 'normal');
  m.t = 0.1;
  n.add(foe.x, foe.y, 25, 'normal', foe);
  assert.deepEqual([m.value, m.str, m.t], [35, '35', 0.1]);
  assert.equal(n.plainN, PLAIN_MAX, 'and no number more');
  // By the hero too.
  n.clear();
  n.add(foe.x, foe.y, 10, 'normal', foe);
  const k = n.list[0];
  k.t = 0.1;
  n.hero = { x: foe.x, y: foe.y + 10 };
  n.add(foe.x, foe.y, 7, 'normal', foe);
  assert.deepEqual([k.value, k.t, n.list.length], [17, 0.1, 1]);
  // With room, a hit merged into it re-pops it as ever.
  n.hero = { x: 0, y: 0 };
  n.add(foe.x, foe.y, 3, 'normal', foe);
  assert.deepEqual([k.value, k.t], [20, 0.05]);
});

test('with DAMAGE NUMBERS off there are none', () => {
  const n = fresh();
  n.enabled = false;
  n.add(300, 300, 5, 'normal');
  n.add(300, 300, 5, 'crit');
  n.add(300, 300, 5, 'player');
  assert.equal(n.list.length, 0);
});

// ------------------------------------------------------------- how they are drawn --

const cam = { S: 3.2, x: 0, y: 0, pxW: 1920, pxH: 1080 };
// A 2D context that writes down every call and every setting, in order.
function recorder() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (...a) => calls.push([k, ...a]),
    set: (t, k, v) => (calls.push(['=' + String(k), v]), true),
  });
  return { ctx, calls };
}
// What a canvas shows in the rectangle drawn from it, as packed pixels.
function shown(c, sx, sy, sw, sh) {
  const out = new Uint32Array(sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) out[y * sw + x] = c.px[(sy + y) * c.stride + sx + x];
  return out;
}
// Number m drawn at its moment: each look's drawImage (base, shine, flash) and the alpha set before
// it. On its sheet a look is told by its strip (STYLES' looks: colours, shine, flash).
function draw(n, m) {
  const { ctx, calls } = recorder(), out = {}, L = STYLES[m.style].looks.length;
  n.drawOne(ctx, cam, m);
  let alpha = 1;
  for (const c of calls) {
    if (c[0] === '=globalAlpha') alpha = c[1];
    else if (c[0] === 'drawImage' && c[1] === m.sheet.c) {
      const strip = c[3] / c[5], look = strip === L - 2 ? 'shine' : strip === L - 1 ? 'flash' : 'base';
      out[look] ??= { args: c.slice(1), strip, alpha };
    }
  }
  return out;
}

test("every look of a damage number is textCanvas's very pixels, painted on the number's own canvas", () => {
  const n = fresh();
  for (const [style, st] of Object.entries(STYLES)) {
    const m = n.spawn(400, 300, style, TIER.big), edge = st.edge || null, colors = st.cycle || [st.color];
    // Long, short (the canvas wider than it), long again: its own canvas only grows.
    for (const value of [98765, 7, 41, 1111, 120034]) {
      m.str = (st.prefix || '') + value;
      m.boost = 1;
      const want = {
        base: colors.map((c) => textBuf(m.str, c, '#181425', edge, 'bold')),
        shine: textBuf(m.str, '#ffffff', '#181425', edge, 'bold'),
        flash: textBuf(m.str, '#ffffff', '#ffffff', st.edge ? '#ffffff' : null, 'bold'),
      };
      for (const t of [0.02, 0.1, 0.2, 0.5]) {
        m.t = t;
        const ci = st.cycle ? (Math.floor(t * 16) + m.seed) % st.cycle.length : 0;
        const got = draw(n, m);
        assert.ok(got.base, `${style} ${m.str} at ${t}: drawn from its own canvas`);
        // From the left of its strip, as big as textCanvas's, at a whole size of it: where and how
        // big the whole textCanvas was drawn.
        const [, sx, sy, sw, sh, , , w, h] = got.base.args, unit = w / sw;
        assert.deepEqual([sx, sy, sw, sh], [0, ci * sh, want.shine.w, want.shine.h], `${style} ${m.str} at ${t}: its colour's strip`);
        assert.ok(Number.isInteger(unit) && unit >= 1 && h === sh * unit, `${style}: a whole size`);
        if (!st.plain && t === 0.2) assert.ok(got.shine, `${style}: the shine sweeps across it`);
        if (t === 0.02) assert.deepEqual(got.flash?.args.slice(1, 5), [0, (colors.length + 1) * sh, sw, sh], `${style}: it pops in white`);
      }
      // Every strip: each colour, the shine, the flash.
      const B = want.shine, at = (k) => shown(m.sheet.c, 0, k * B.h, B.w, B.h);
      colors.forEach((c, k) => assert.deepEqual(at(k), want.base[k].d, `${style} ${m.str}: colour ${k}'s pixels`));
      assert.deepEqual(at(colors.length), want.shine.d, `${style} ${m.str}: the shine's pixels`);
      assert.deepEqual(at(colors.length + 1), want.flash.d, `${style} ${m.str}: the flash's pixels`);
    }
  }
  // A word, and anything but digits, is textCanvas's canvas, whole.
  n.text(300, 300, 'SCALD', 'fire', true);
  const word = n.list.at(-1), { ctx, calls } = recorder(), B = textBuf('SCALD', STYLES.fire.color, '#181425', STYLES.fire.edge, 'bold');
  n.drawOne(ctx, cam, word);
  const c = calls.find((k) => k[0] === 'drawImage');
  assert.deepEqual(c.slice(2, 6), [0, 0, B.w, B.h]);
  assert.deepEqual(shown(c[1], 0, 0, B.w, B.h), B.d);
});

test('every damage number flashes white as it pops, and again as a hit merged into it re-pops it', () => {
  const n = fresh(), foe = { id: 3, x: 500, y: 400 };
  n.add(foe.x, foe.y, 5, 'normal', foe);
  const m = n.list[0];
  m.t = 0.01;
  let got = draw(n, m);
  assert.ok(got.flash && got.flash.alpha > 0.5, 'it pops in white');
  const flash = (s) => textBuf(s, '#ffffff', '#ffffff', '#ffffff', 'bold');
  assert.deepEqual(shown(m.sheet.c, 0, 2 * m.sheet.h, m.sheet.w, m.sheet.h), flash('5').d);
  m.t = 0.2;
  assert.ok(!draw(n, m).flash, 'then shows its colours');
  n.add(foe.x, foe.y, 7, 'normal', foe);
  assert.equal(m.str, '12');
  got = draw(n, m);
  assert.ok(got.flash && got.flash.alpha > 0, 'a merged hit flashes it again');
  assert.deepEqual(shown(m.sheet.c, 0, 2 * m.sheet.h, m.sheet.w, m.sheet.h), flash('12').d, 'in its new string');
  // FLASHES: SOFT keeps the plain ones steady.
  n.steady = true;
  m.t = 0.01;
  assert.ok(!draw(n, m).flash);
});

test("a number's canvas is its own, painted only when its string changes, and none is made a frame", () => {
  const n = fresh();
  const before = { ...made };
  n.add(300, 300, 42, 'normal');
  for (let f = 0; f < 60; f++) {
    n.draw(recorder().ctx, cam);
    n.update(1 / 60);
  }
  // Its colours, the shine and the flash: one canvas, painted once.
  assert.deepEqual([made.canvases - before.canvases, made.puts - before.puts], [1, 1]);
  // A crit's colours flash by as strips of it: painted once too, and again as a hit adds to it.
  const boss = { boss: true, id: 9, x: 600, y: 300, h: 40, dead: false };
  n.add(600, 300, 250, 'crit');
  n.add(boss.x, boss.y, 30, 'normal', boss);
  const puts = made.puts;
  for (let f = 0; f < 40; f++) {
    if (f === 20) n.add(boss.x, boss.y, 30, 'crit', boss);
    n.draw(recorder().ctx, cam);
    n.update(1 / 60);
  }
  assert.equal(made.puts - puts, 3, 'the crit once, the boss number once and once more as it grew');
  // A thick night: a hit every frame on foe after foe for 10 s. Once the pool is full, no number
  // makes a canvas.
  let warm = 0;
  for (let f = 0; f < 600; f++) {
    n.add(300 + (f % 40) * 20, 200 + (f % 7) * 30, 10 + f, f % 9 ? 'normal' : 'crit', { id: 1000 + f, x: 0, y: 0 });
    n.draw(recorder().ctx, cam);
    n.update(1 / 60);
    if (f === 299) warm = made.canvases;
  }
  assert.equal(made.canvases, warm, 'no canvas made in the last 5 s');
});
