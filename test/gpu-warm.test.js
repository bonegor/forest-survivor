// The GPU warmed at boot (engine/warm.js, 23 November 2026): one of each kind of drawing the game
// does, on scratch canvases, so the browser builds its shaders under the loading words and not at
// the first level-up. Pinned here on a recording canvas: it does nothing at all without a real
// canvas (the headless dummies), never stops boot, draws nothing on the screen, never touches
// Math.random, hands every scratch canvas to the GPU after its last stroke (a canvas nobody takes
// a picture of is never drawn) and lets it go after, draws with every blend the game draws with,
// and lays the gradients, pictures and patterns the traced run asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const { warmGpu } = await import(pathToFileURL(root + 'public/js/engine/warm.js').href);

// A canvas whose 2D context records every call, with the state it was made in.
let seq = 0;
const canvases = [];
const gradients = [];
const DRAWS = new Set(['fillRect', 'fill', 'stroke', 'drawImage', 'putImageData', 'clearRect', 'strokeRect']);
class RecCanvas {
  constructor() {
    this.width = 300;
    this.height = 150;
    this.ctx = null;
    this.lastDraw = 0;
    canvases.push(this);
  }
  getContext() {
    return (this.ctx ??= recContext(this));
  }
}
function recContext(canvas) {
  const calls = [];
  const state = { globalCompositeOperation: 'source-over', globalAlpha: 1, fillStyle: '#000000', strokeStyle: '#000000', imageSmoothingEnabled: true, lineWidth: 1 };
  const gradient = (kind, args) => {
    const gr = { kind, args, stops: 0, addColorStop() { this.stops++; } };
    gradients.push(gr);
    return gr;
  };
  const own = {
    canvas,
    calls,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: (...a) => gradient('linear', a),
    createRadialGradient: (...a) => gradient(a[2] > 0 ? 'ring' : 'radial', a),
    createPattern: (img, repeat) => ({ pattern: img, repeat }),
  };
  return new Proxy(own, {
    get(t, k) {
      if (k in t) return t[k];
      if (k in state) return state[k];
      return (...args) => {
        calls.push({ k, args, op: state.globalCompositeOperation, alpha: state.globalAlpha, fill: state.fillStyle, seq: ++seq });
        if (DRAWS.has(k)) canvas.lastDraw = seq;
      };
    },
    set(t, k, v) {
      state[k] = v;
      return true;
    },
  });
}
const realDoc = globalThis.document;
const useRecording = () => {
  globalThis.HTMLCanvasElement = RecCanvas;
  globalThis.document = { createElement: () => new RecCanvas() };
};
const restore = () => {
  delete globalThis.HTMLCanvasElement;
  globalThis.document = realDoc;
};

test('without a real canvas (Node, the headless dummies) it does nothing at all', () => {
  const touched = [];
  const dummy = { getContext: () => touched.push('getContext') };
  globalThis.document = { createElement: () => (touched.push('createElement'), dummy) };
  try {
    assert.equal(warmGpu({ canvas: dummy, ctx: null, uctx: null }), false);
    assert.equal(warmGpu(undefined), false);
    assert.deepEqual(touched, []);
  } finally {
    restore();
  }
});

test('a browser that will not make a scratch canvas goes without the warm-up, and boot goes on', () => {
  useRecording();
  const getContext = RecCanvas.prototype.getContext;
  RecCanvas.prototype.getContext = () => null; // the canvas memory spent (Safari) or the GPU gone
  try {
    const screen = new RecCanvas(), before = canvases.length;
    assert.equal(warmGpu({ canvas: {} }), false, 'a view without a canvas element');
    assert.equal(canvases.length, before);
    assert.equal(warmGpu({ canvas: screen }), false);
  } finally {
    RecCanvas.prototype.getContext = getContext;
    restore();
  }
});

test('on a real canvas: nothing on the screen, no Math.random, every scratch canvas handed to the GPU and let go', () => {
  useRecording();
  const random = Math.random;
  Math.random = () => assert.fail('the warm-up rolled Math.random');
  try {
    const screen = new RecCanvas(), ui = new RecCanvas();
    const view = { canvas: screen, ctx: screen.getContext(), ui, uctx: ui.getContext() };
    const before = canvases.length;
    assert.equal(warmGpu(view), true);
    assert.equal(screen.ctx.calls.length, 0, 'drew on the screen');
    assert.equal(ui.ctx.calls.length, 0, 'drew on the HUD canvas');
    const made = canvases.slice(before);
    // The sink: the one canvas the others are drawn into, each after its last stroke.
    const sinks = made.filter((c) => c.ctx?.calls.some((x) => x.k === 'drawImage' && made.includes(x.args[0]) && x.args[3] === 1));
    assert.equal(sinks.length, 1);
    const sink = sinks[0], drawn = made.filter((c) => c !== sink && c.lastDraw > 0);
    // The pictures the batches draw from are taken with each batch; every other canvas drawn on is
    // taken after its last stroke.
    const picture = (c) => made.some((o) => o !== sink && o.ctx?.calls.some((x) => x.k === 'drawImage' && x.args[0] === c));
    const batches = drawn.filter((c) => !picture(c));
    assert.ok(batches.length >= 8, `${batches.length} batches`);
    for (const c of batches) {
      const taken = sink.ctx.calls.filter((x) => x.k === 'drawImage' && x.args[0] === c).map((x) => x.seq);
      assert.ok(taken.some((s) => s > c.lastDraw), 'a canvas drawn on and never handed to the GPU after');
    }
    for (const c of made) if (c !== sink) assert.deepEqual([c.width, c.height], [1, 1], 'a scratch canvas kept');
  } finally {
    Math.random = random;
    restore();
  }
});

test('it draws with every blend the game draws with, and the gradients, pictures and patterns the traced run asked for', () => {
  useRecording();
  try {
    const before = canvases.length, g0 = gradients.length;
    const screen = new RecCanvas();
    warmGpu({ canvas: screen });
    const calls = canvases.slice(before).flatMap((c) => c.ctx?.calls || []).filter((x) => DRAWS.has(x.k));
    // Every blend set in the game's code (a new one needs its shader warmed too: add it to warm.js).
    const ops = new Set();
    const walk = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== 'dev') walk(p);
        } else if (e.name.endsWith('.js') && !p.endsWith(join('engine', 'warm.js'))) {
          for (const m of readFileSync(p, 'utf8').matchAll(/globalCompositeOperation\s*=\s*'([a-z-]+)'/g)) ops.add(m[1]);
        }
      }
    };
    walk(join(root, 'public', 'js'));
    assert.ok(ops.size >= 8, [...ops].join(' '));
    const used = new Set(calls.map((x) => x.op));
    for (const op of ops) assert.ok(used.has(op), `the game draws in '${op}' and the warm-up never does`);
    // Gradients: linear and radial from a point in both of the GPU's sizes (up to 4 stops, 5 to 8),
    // from a ring in the small one; each laid on, the ring one at half alpha too (the Ward's fade).
    const made = gradients.slice(g0);
    const laid = (kind, lo, hi, alpha = 1) => calls.some((x) => x.fill?.kind === kind && x.fill.stops >= lo && x.fill.stops <= hi && x.alpha === alpha);
    for (const [kind, lo, hi] of [['linear', 2, 4], ['linear', 5, 8], ['radial', 2, 4], ['radial', 5, 8], ['ring', 2, 4]]) assert.ok(laid(kind, lo, hi), `${kind} ${lo}-${hi}`);
    assert.ok(laid('ring', 2, 4, 0.5), 'the ring gradient at half alpha');
    assert.ok(made.length > 0 && made.every((gr) => gr.stops >= 2), 'a gradient without stops');
    // Pictures crisp and smoothed, at full and half alpha; the stone pattern before and after a
    // gradient on the same canvas (Chrome dithers it after one: another shader).
    const images = calls.filter((x) => x.k === 'drawImage' && x.args.length > 3);
    assert.ok(images.some((x) => x.alpha === 0.5));
    const both = canvases.slice(before).filter((c) => {
      const own = (c.ctx?.calls || []).filter((x) => DRAWS.has(x.k) && x.k !== 'drawImage');
      const first = own.findIndex((x) => x.fill?.kind);
      return first > 0 && own.slice(0, first).some((x) => x.fill?.pattern) && own.slice(first).some((x) => x.fill?.pattern);
    });
    assert.ok(both.length >= 2, `${both.length} canvases with the pattern before and after a gradient`);
    // The colour blends on flat colour, as the held cards' grey and a boss's tinted blast.
    for (const op of ['saturation', 'color', 'multiply']) assert.ok(calls.some((x) => x.op === op && x.k === 'fillRect' && typeof x.fill === 'string'), op);
  } finally {
    restore();
  }
});
