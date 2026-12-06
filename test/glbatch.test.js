// The horde's GPU batch (engine/glbatch.js): in Node there is no WebGL2, so the game draws the 2D
// way and every pinned picture stays as it was; and, on a recording stand-in for a WebGL2 context,
// the batch turns the 2D calls the horde's passes make into quads as the 2D canvas would draw
// them: where, from which texels, at what alpha; cuts as cuts, a cut that erases only in part
// beginning a run of its own, runs drawn cuts first (erasing, writing depth) and the rest after
// (depth GREATER), an additive pass added, the weapons' mask replayed only from a pass of one run,
// pictures copied into the atlas once and never over one another. A lost context stands the batch
// down until the browser restores it, when it is built anew; the GPU's name is read without the
// debug extension wherever RENDERER gives it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const G = await import(pathToFileURL(root + 'public/js/engine/glbatch.js').href);
const { GLBatch, gpuBatch, gpuWhy, MASK_SHOW, MASK_CUT, MASK_SKIP } = G;

// A WebGL2 context that records what it is asked: constants are their own names, every call is
// logged with the blend, depth and uniforms in force. proto: what it is an instance of; params:
// what getParameter answers, by the constant's name.
function fakeGL(proto = Object.prototype, params = {}) {
  const log = [], state = { blend: null, depthFunc: null, depthMask: null, depthTest: false, uniforms: {} };
  const uploads = [];
  let id = 0;
  const fns = {
    getParameter: (p) => params[p],
    createTexture: () => ({ tex: ++id }),
    createShader: () => ({}),
    createProgram: () => ({}),
    createBuffer: () => ({}),
    createVertexArray: () => ({}),
    getShaderParameter: () => true,
    getProgramParameter: () => true,
    getUniformLocation: (p, name) => name,
    getExtension: () => null,
    uniform1i: (loc, v) => (state.uniforms[loc] = v),
    blendFunc: (a, b) => (state.blend = `${a},${b}`),
    depthFunc: (f) => (state.depthFunc = f),
    depthMask: (m) => (state.depthMask = m),
    enable: (x) => x === 'DEPTH_TEST' && (state.depthTest = true),
    disable: (x) => x === 'DEPTH_TEST' && (state.depthTest = false),
    texSubImage2D: (...a) => uploads.push(a),
    clear: (bits) => log.push({ call: 'clear', bits, depthMask: state.depthMask }),
    drawArraysInstanced: (mode, first, count, n) => log.push({ call: 'draw', n, blend: state.blend, phase: state.uniforms.phase, mask: state.uniforms.maskPass, depth: state.depthTest ? state.depthFunc : null }),
  };
  const gl = new Proxy(Object.create(proto), { get: (t, k) => (typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? k : fns[k] || (() => {})) });
  return { gl, log, uploads, fns };
}

function batch(w = 800, h = 600) {
  const f = fakeGL();
  const canvas = { width: 1, height: 1, addEventListener() {} };
  const b = new GLBatch(canvas, f.gl);
  b.begin(w, h);
  f.log.length = 0;
  return { b, ...f };
}

// The quads queued, as objects.
function quads(b, from = 0) {
  const out = [];
  for (let i = from; i < b.n; i++) {
    const D = b.data.subarray(i * 16, i * 16 + 16);
    out.push({ dst: [...D.subarray(0, 4)], src: [...D.subarray(4, 8)], col: [...D.subarray(8, 12)].map((v) => +v.toFixed(3)), page: D[12], mode: D[13], mask: D[14] });
  }
  return out;
}

const pic = (w, h) => ({ width: w, height: h });

test('in Node there is no WebGL2: no batch, the game draws the 2D way', () => {
  assert.equal(gpuBatch(), null);
  assert.match(gpuWhy(), /no WebGL2/);
  G.holdGpu(true);
  assert.equal(gpuBatch(), null);
  G.holdGpu(false);
});

test('drawImage queues one quad where the 2D canvas would draw it, from the picture\'s texels in the atlas', () => {
  const { b, uploads } = batch();
  const img = pic(16, 24);
  b.globalAlpha = 0.5;
  b.drawImage(img, 10, 20, 48, 72);
  b.globalAlpha = 2; // clamped to 1, as the 2D canvas does
  b.drawImage(img, 0, 0, 4, 6, 100, 100, 12, 18); // a part of it
  b.drawImage(img, 30, 40); // its own size
  const q = quads(b);
  assert.equal(q.length, 3);
  assert.equal(uploads.length - 1, 1, 'copied into the atlas once (the other upload is the white texels)');
  const [x, y] = [q[0].src[0], q[0].src[1]];
  assert.deepEqual(q[0].dst, [10, 20, 48, 72]);
  assert.deepEqual(q[0].src, [x, y, 16, 24]);
  assert.deepEqual(q[0].col, [0.5, 0.5, 0.5, 0.5], 'premultiplied by the alpha');
  assert.deepEqual(q[1].src, [x, y, 4, 6]);
  assert.deepEqual(q[1].col, [1, 1, 1, 1]);
  assert.deepEqual(q[2].dst, [30, 40, 16, 24]);
  assert.equal(q[0].mode, 0);
});

test('nothing is queued for what the 2D canvas would not show: off the screen, no alpha, no size', () => {
  const { b } = batch(800, 600);
  const img = pic(8, 8);
  b.drawImage(img, -40, 10, 32, 32); // wholly left of the screen
  b.drawImage(img, 800, 10, 32, 32); // wholly right
  b.drawImage(img, 10, 600, 32, 32); // below
  b.globalAlpha = 0;
  b.drawImage(img, 10, 10, 32, 32);
  b.globalAlpha = 1;
  b.drawImage(img, 10, 10, 0, 32);
  b.drawImage(pic(0, 0), 10, 10, 32, 32);
  assert.equal(b.n, 0);
  b.drawImage(img, -31, 10, 32, 32); // one column shows
  assert.equal(b.n, 1);
});

test('fillRect paints the white texels in its colour at its alpha; clearRect of the whole canvas drops what was queued', () => {
  const { b, log } = batch();
  b.fillStyle = '#ff8000';
  b.globalAlpha = 0.5;
  b.fillRect(1, 2, 3, 4);
  b.fillStyle = 'rgba(0, 0, 255, 0.5)';
  b.globalAlpha = 1;
  b.fillRect(5, 6, 7, 8);
  const q = quads(b);
  assert.deepEqual(q[0].col, [0.5, 0.251, 0, 0.5]);
  assert.deepEqual(q[1].col, [0, 0, 0.5, 0.5]);
  assert.deepEqual(q[0].src, [1, 1, 1, 1]);
  b.fillStyle = { gradient: true }; // a gradient: not the batch's to paint
  b.fillRect(0, 0, 9, 9);
  assert.equal(b.n, 2);
  assert.ok(b.unsupported.size > 0);
  b.clearRect(0, 0, 800, 600);
  assert.equal(b.n, 0);
  assert.ok(log.some((e) => e.call === 'clear'));
  b.clearRect(5, 5, 10, 10); // a part: cut out
  assert.equal(quads(b)[0].mode & 1, 1);
});

test('a cut is a cut; one erasing in part begins a run of its own; a run draws its cuts first and the rest after', () => {
  const { b, log } = batch();
  const img = pic(8, 8);
  b.drawImage(img, 0, 0, 16, 16);
  b.globalCompositeOperation = 'destination-out';
  b.drawImage(img, 4, 4, 16, 16); // whole: hides what is behind it by depth
  b.globalCompositeOperation = 'source-over';
  b.drawImage(img, 8, 8, 16, 16);
  assert.equal(log.filter((e) => e.call === 'draw').length, 0, 'nothing drawn until the canvas is read');
  b.globalCompositeOperation = 'destination-out';
  b.globalAlpha = 0.5;
  b.drawImage(img, 2, 2, 16, 16); // in part: the run before it goes out first
  const draws = log.filter((e) => e.call === 'draw');
  assert.equal(draws.length, 2);
  assert.deepEqual(draws.map((d) => [d.phase, d.blend, d.depth]), [[1, 'ZERO,ONE_MINUS_SRC_ALPHA', 'ALWAYS'], [2, 'ONE,ONE_MINUS_SRC_ALPHA', 'GREATER']]);
  const clear = log.find((e) => e.call === 'clear');
  assert.equal(clear.bits, 'DEPTH_BUFFER_BIT');
  assert.equal(clear.depthMask, true, 'the depth buffer is written to as it is cleared, or it is not cleared');
  const soft = quads(b).at(-1);
  assert.equal(soft.mode & 5, 5, 'erasing, soft');
  b.globalAlpha = 1;
  b.globalCompositeOperation = 'source-over';
  void b.canvas;
  const after = log.filter((e) => e.call === 'draw').slice(2);
  assert.deepEqual(after.map((d) => d.phase), [1], 'the soft cut\'s run: only cuts');
  assert.equal(b.runs, 2);
});

test('a smoothed picture is sampled smooth; a blend the batch has not is left out and named', () => {
  const { b } = batch();
  b.imageSmoothingEnabled = true;
  b.drawImage(pic(8, 8), 0, 0, 64, 64);
  assert.equal(quads(b)[0].mode & 2, 2);
  b.globalCompositeOperation = 'multiply';
  b.drawImage(pic(8, 8), 0, 0, 64, 64);
  assert.equal(b.n, 1);
  assert.ok(b.unsupported.has('globalCompositeOperation multiply'));
});

test('the weapons\' mask: each quad keeps its part; the pass replays as cuts and the shown, only from a pass of one run', () => {
  const { b, log } = batch();
  const img = pic(8, 8);
  b.mask = MASK_SHOW;
  b.drawImage(img, 0, 0, 16, 16);
  b.mask = MASK_CUT;
  b.drawImage(img, 4, 4, 16, 16);
  b.mask = MASK_SKIP;
  b.drawImage(img, 8, 8, 16, 16);
  assert.deepEqual(quads(b).map((q) => q.mask), [MASK_SHOW, MASK_CUT, MASK_SKIP]);
  assert.deepEqual(quads(b).map((q) => q.mode), [0, 0, 0], 'drawn as drawn in the picture itself');
  void b.canvas;
  log.length = 0;
  assert.equal(b.replayMask(), true);
  const draws = log.filter((e) => e.call === 'draw');
  assert.deepEqual(draws.map((d) => [d.mask, d.phase, d.n]), [[1, 1, 3], [1, 2, 3]]);
  // A pass of two runs can't be replayed: its first run's depths are gone.
  b.begin(800, 600);
  b.drawImage(img, 0, 0, 16, 16);
  b.globalCompositeOperation = 'destination-out';
  b.globalAlpha = 0.5;
  b.drawImage(img, 0, 0, 16, 16);
  assert.equal(b.replayMask(), false);
});

test('an additive pass adds every quad, its own \'lighter\' included', () => {
  const { b, log } = batch();
  b.begin(800, 600, true);
  b.globalCompositeOperation = 'lighter';
  b.fillStyle = '#ffffff';
  b.fillRect(0, 0, 4, 4);
  b.drawImage(pic(8, 8), 10, 10, 8, 8);
  void b.canvas;
  const d = log.filter((e) => e.call === 'draw');
  assert.equal(d.length, 1);
  assert.equal(d[0].blend, 'ONE,ONE');
  assert.equal(b.unsupported.size, 0);
  b.begin(800, 600);
  b.globalCompositeOperation = 'lighter';
  b.fillRect(0, 0, 4, 4);
  assert.equal(b.n, 0, 'not in a pass begun plain');
});

test('the atlas: each picture once, a clear texel round each, none over another, and none on the white texels', () => {
  const { b } = batch();
  const pics = [];
  for (let i = 0; i < 400; i++) pics.push(pic(4 + ((i * 7) % 60), 4 + ((i * 13) % 50)));
  for (const p of pics) b.drawImage(p, 0, 0, 8, 8);
  for (const p of pics) b.drawImage(p, 0, 0, 8, 8); // again: no new copy
  assert.equal(b.uploads, 400);
  const rects = pics.map((p) => {
    const [page, x, y] = b.atlas.get(p);
    return { page, x0: x - 1, y0: y - 1, x1: x + p.width + 1, y1: y + p.height + 1 };
  });
  for (const r of rects) {
    assert.ok(r.x0 >= 0 && r.y0 >= 0 && r.x1 <= 2048 && r.y1 <= 2048);
    assert.ok(!(r.page === 0 && r.x0 < 3 && r.y0 < 3), 'clear of the white texels');
  }
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], c = rects[j];
      if (a.page !== c.page) continue;
      // Borders may touch (each is its own clear texel); pictures may not overlap.
      const overlap = a.x0 + 1 < c.x1 - 1 && c.x0 + 1 < a.x1 - 1 && a.y0 + 1 < c.y1 - 1 && c.y0 + 1 < a.y1 - 1;
      assert.ok(!overlap, `pictures ${i} and ${j} overlap`);
    }
  }
});

// A canvas whose event listeners can be fired by hand.
function eventCanvas(gl = null) {
  const on = {};
  return { on, width: 1, height: 1, addEventListener: (k, fn) => (on[k] = fn), getContext: () => gl };
}

test('a lost context restored: the batch builds its GPU side anew and copies each picture in again', () => {
  const f = fakeGL(), canvas = eventCanvas();
  const b = new GLBatch(canvas, f.gl);
  const p = pic(10, 10);
  b.begin(800, 600);
  b.drawImage(p, 0, 0);
  const page = b.pages[0].tex, vao = b.vao, uploads = b.uploads;
  let asked = false;
  canvas.on.webglcontextlost({ preventDefault: () => (asked = true) });
  assert.ok(b.lost && asked, 'lost, and the browser asked to give it back');
  canvas.on.webglcontextrestored({});
  assert.equal(b.lost, false);
  assert.notEqual(b.pages[0].tex, page, 'a page of its own on the new context');
  assert.notEqual(b.vao, vao);
  b.begin(800, 600);
  b.drawImage(p, 0, 0);
  assert.equal(b.uploads, uploads + 1, 'the picture copied in again');
  assert.equal(quads(b).length, 1);
  // Built in vain (a shader refused), it stays lost.
  canvas.on.webglcontextlost({ preventDefault() {} });
  f.fns.getShaderParameter = () => false;
  canvas.on.webglcontextrestored({});
  assert.equal(b.lost, true);
});

test('gpuBatch hands out none while the context is lost, and the same batch once it is restored', async () => {
  class FakeGL2 {}
  const f = fakeGL(FakeGL2.prototype, { RENDERER: 'Test GPU' }), canvas = eventCanvas(f.gl);
  const had = { W: globalThis.WebGL2RenderingContext, document: globalThis.document };
  globalThis.WebGL2RenderingContext = FakeGL2;
  globalThis.document = { createElement: () => canvas };
  try {
    // A module of its own: the batch is made once a module.
    const M = await import(pathToFileURL(root + 'public/js/engine/glbatch.js').href + '?restore');
    const b = M.gpuBatch();
    assert.ok(b instanceof M.GLBatch);
    assert.equal(M.gpuWhy(), 'on: Test GPU');
    canvas.on.webglcontextlost({ preventDefault() {} });
    assert.equal(M.gpuBatch(), null);
    assert.equal(M.gpuWhy(), 'context lost');
    canvas.on.webglcontextrestored({});
    assert.equal(M.gpuBatch(), b);
    assert.equal(M.gpuWhy(), 'on: Test GPU');
  } finally {
    globalThis.WebGL2RenderingContext = had.W;
    globalThis.document = had.document;
  }
});

test("the GPU's name is RENDERER's; the debug extension is asked only where RENDERER is masked", () => {
  const gl = (renderer, unmasked) => {
    const asked = [];
    return {
      asked,
      RENDERER: 0x1f01,
      getParameter: (p) => (p === 0x1f01 ? renderer : p === 0x9246 ? unmasked : null),
      getExtension: (name) => (asked.push(name), unmasked ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : null),
    };
  };
  const firefox = gl('NVIDIA GeForce GTX 980, or similar');
  assert.equal(G.gpuName(firefox), 'NVIDIA GeForce GTX 980, or similar');
  assert.deepEqual(firefox.asked, [], 'never asked: Firefox warns when it is');
  const chrome = gl('WebKit WebGL', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))');
  assert.equal(G.gpuName(chrome), 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))');
  assert.deepEqual(chrome.asked, ['WEBGL_debug_renderer_info']);
  assert.equal(G.gpuName(gl('WebKit WebGL')), 'WebKit WebGL', 'masked, with no extension: the masked name');
});
