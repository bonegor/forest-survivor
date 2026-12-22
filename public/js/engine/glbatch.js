// The horde drawn on the GPU in a few calls. Chrome's 2D canvas pays some 7 us a
// drawImage whatever its size, and a monster takes five a frame (its shadow, its body, the weapons'
// mask, its night layer, its eyes): drawn that way, 1,300 on the screen cost about 55 ms a frame,
// 15 fps (measured with tools/perf-browser.mjs).
// GLBatch is a WebGL2 canvas that answers the few 2D calls those passes make (drawImage, fillRect,
// clearRect, globalAlpha, 'source-over' and 'destination-out', imageSmoothingEnabled), so the
// game's own draw code runs on it unchanged: each picture is copied once into an atlas page on the
// GPU, each call only appends a quad, and the quads go out in order in two instanced draws when the
// canvas is read (`canvas`). Game.draw then lays that canvas over the scene where the pass's own
// layer went. The atlas knows a picture by the object and copies it in only once, so a picture
// these passes draw is never painted again afterwards (each comes from a cache, built once): a
// canvas repainted later would go on showing its first picture here. What the passes ask of the
// batch is checked against what it answers in test/glbatch-passes.test.js. Pixels as the 2D
// canvas's: nearest texels at the quad's pixel centres, premultiplied alpha. A destination-out quad (a cut: what stands in front cutting out what is behind it) can't
// share a blend with source-over, so a run of quads goes out as its cuts first, each erasing what
// earlier runs drew and writing its place in the run to the depth buffer, then the rest in order,
// each drawn only where no later cut lies (depth GREATER). A cut that erases only in part (its
// alpha under 1, or smoothed) begins a run of its own, so it is exact too; a cut's own texels under
// half alpha neither erase nor hide (pixel art has hardly any).
// gpuBatch() is null wherever WebGL2 is missing or runs in software (SwiftShader, llvmpipe, the
// Basic Render Driver), in Node (tools/headless.mjs: npm test draws the 2D way, the same pixels),
// with ?gl=0 in the address, or while its context is lost (until the browser restores it): the
// game then draws the 2D way.
// A pass begun additive (begin(w, h, true): the particles' glow) blends every quad ONE, ONE, and
// is laid over the scene with 'lighter': a sum in any order, as each laid on the scene in turn.

const PAGE = 2048; // an atlas page's side in texels (16 MiB each)
const PAGES = 4; // pages at most, one texture unit each; full, they are all emptied and refilled
const FLOATS = 16; // per quad: dst x y w h, src x y w h (texels), colour rgba (premultiplied), page, mode, mask role, depth
const MODE_ERASE = 1, MODE_SMOOTH = 2, MODE_SOFT = 4; // soft: a cut that erases in part, first of its run
// A quad's part in the weapons' mask (replay): shown as drawn, cut out of what is under it, or left out.
export const MASK_SHOW = 0, MASK_CUT = 1, MASK_SKIP = 2;
const WHITE = 1; // the white texel's place on page 0 (fillRect, clearRect): (1, 1)

const VS = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 dst;
layout(location = 2) in vec4 src;
layout(location = 3) in vec4 col;
layout(location = 4) in vec4 meta;
uniform vec2 screen;
uniform highp int phase;
uniform highp int maskPass;
out vec2 uv;
flat out vec4 vsrc;
flat out vec4 vcol;
flat out ivec3 vmeta;
void main() {
  // All four corners belong to the same phase. Clip the entire sprite
  // before rasterization, including the shadows skipped in the mask.
  vmeta = ivec3(meta.xyz + 0.5);
  bool cut = maskPass == 1 ? vmeta.z == 1 : (vmeta.y & 1) == 1;
  if ((maskPass == 1 && vmeta.z == 2) || (phase == 1) != cut) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }
  vec2 p = dst.xy + corner * dst.zw;
  gl_Position = vec4(p.x / screen.x * 2.0 - 1.0, 1.0 - p.y / screen.y * 2.0, meta.w * 2.0 - 1.0, 1.0);
  uv = src.xy + corner * src.zw;
  vsrc = src;
  vcol = col;
}`;

const FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D p0, p1, p2, p3;
uniform int maskPass;
uniform int phase; // 1: the run's cuts, 2: the rest
in vec2 uv;
flat in vec4 vsrc;
flat in vec4 vcol;
flat in ivec3 vmeta;
out vec4 outColor;
vec4 texel(ivec2 t) {
  if (vmeta.x == 0) return texelFetch(p0, t, 0);
  if (vmeta.x == 1) return texelFetch(p1, t, 0);
  if (vmeta.x == 2) return texelFetch(p2, t, 0);
  return texelFetch(p3, t, 0);
}
void main() {
  ivec2 lo = ivec2(floor(vsrc.xy)), hi = ivec2(floor(vsrc.xy + vsrc.zw)) - 1;
  hi = max(hi, lo);
  vec4 c;
  if ((vmeta.y & 2) == 0) {
    c = texel(clamp(ivec2(floor(uv)), lo, hi));
  } else {
    vec2 q = uv - 0.5, f = fract(q);
    ivec2 b = ivec2(floor(q));
    vec4 c00 = texel(clamp(b, lo, hi)), c10 = texel(clamp(b + ivec2(1, 0), lo, hi));
    vec4 c01 = texel(clamp(b + ivec2(0, 1), lo, hi)), c11 = texel(clamp(b + ivec2(1, 1), lo, hi));
    c = mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
  }
  if (phase == 1) {
    // Blended ZERO, ONE_MINUS_SRC_ALPHA: what lies under it times (1 - a).
    if (c.a < ((vmeta.y & 4) == 4 ? 0.002 : 0.5)) discard;
    outColor = vec4(0.0, 0.0, 0.0, maskPass == 1 ? c.a : c.a * vcol.a);
  } else outColor = c * vcol;
}`;

// A CSS colour as [r, g, b, a] in 0-1, or null for what the batch can't paint (a gradient, a pattern).
const colours = new Map();
function parseColour(s) {
  if (typeof s !== 'string') return null;
  let c = colours.get(s);
  if (c !== undefined) return c;
  c = null;
  const t = s.trim().toLowerCase();
  let m;
  if ((m = /^#([0-9a-f]{3,8})$/.exec(t))) {
    const h = m[1];
    const x = (i, n) => parseInt(h.slice(i, i + n), 16) / (n === 1 ? 15 : 255);
    if (h.length === 3 || h.length === 4) c = [x(0, 1), x(1, 1), x(2, 1), h.length === 4 ? x(3, 1) : 1];
    else if (h.length === 6 || h.length === 8) c = [x(0, 2), x(2, 2), x(4, 2), h.length === 8 ? x(6, 2) : 1];
  } else if ((m = /^rgba?\(([^)]*)\)$/.exec(t))) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (v.length >= 3 && v.slice(0, 3).every(Number.isFinite)) c = [v[0] / 255, v[1] / 255, v[2] / 255, Number.isFinite(v[3]) ? v[3] : 1];
  } else if (t === 'white') c = [1, 1, 1, 1];
  else if (t === 'black') c = [0, 0, 0, 1];
  else if (t === 'transparent') c = [0, 0, 0, 0];
  colours.set(s, c);
  return c;
}

// One atlas page: a texture filled shelf by shelf, each picture with a clear texel round it.
class Page {
  constructor(gl, index) {
    this.gl = gl;
    this.index = index;
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.empty();
  }

  // Cleared to transparent (texImage2D with no data is zeros), every shelf gone.
  empty() {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + this.index);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PAGE, PAGE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.shelves = [];
    this.top = 0;
  }

  // Room for a w x h picture (its clear border included): [x, y] of its first texel, or null.
  place(w, h) {
    const W = w + 2, H = h + 2;
    let best = null;
    for (const s of this.shelves) {
      if (s.h >= H && s.h <= H * 1.5 + 4 && PAGE - s.x >= W && (!best || s.h < best.h)) best = s;
    }
    if (!best) {
      if (this.top + H > PAGE || W > PAGE) return null;
      best = { y: this.top, h: H, x: 0 };
      this.shelves.push(best);
      this.top += H;
    }
    const at = [best.x + 1, best.y + 1];
    best.x += W;
    return at;
  }
}

export class GLBatch {
  constructor(canvas, gl) {
    this.c = canvas;
    this.gl = gl;
    this.lost = false;
    // The 2D context's state, as the draw code sets it.
    this.globalAlpha = 1;
    this.globalCompositeOperation = 'source-over';
    this.imageSmoothingEnabled = false;
    this.fillStyle = '#000';
    this.mask = MASK_SHOW; // the next quads' part in the weapons' mask (Game.draw sets it per figure)
    this.add = false; // this pass additive (begin)
    this.stack = [];
    // Quads of this pass: data, how many, how many of them already sent and drawn.
    this.data = new Float32Array(16384 * FLOATS);
    this.n = 0;
    this.sent = 0;
    this.cuts = 0; // cuts and other quads queued since the last flush
    this.rest = 0;
    this.runs = 0; // runs drawn this pass (the mask replays only a pass of one)
    this.replayable = true; // false once the atlas was emptied within the pass (its first quads' texels are gone)
    this.unsupported = new Set(); // what the draw code asked that the batch can't do (tools/perf-browser.mjs prints it)
    this.w = 0;
    this.h = 0;
    this.uploads = 0;
    this.build();
    // A lost context (a GPU reset, a phone's tab put away) draws nothing, and gpuBatch hands out
    // no batch while it is; asked back (preventDefault), the browser restores it, and everything
    // the batch kept on the GPU is built anew. If that fails it stays lost: the 2D way draws.
    canvas.addEventListener?.('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener?.('webglcontextrestored', () => {
      try {
        this.build();
        this.lost = false;
      } catch {
        this.lost = true;
      }
    });
  }

  // What the batch keeps on the GPU, made on its context: the program, the quad buffers, the
  // atlas's pages (empty: each picture is copied in again the next time it is drawn) and the
  // blend. Once at first, and again on a restored context, whose old objects are gone.
  build() {
    const gl = this.gl;
    this.atlas = new WeakMap(); // picture -> [page, x, y]
    this.pages = [];

    const prog = (this.prog = program(gl, VS, FS));
    gl.useProgram(prog);
    this.uScreen = gl.getUniformLocation(prog, 'screen');
    this.uMask = gl.getUniformLocation(prog, 'maskPass');
    this.uPhase = gl.getUniformLocation(prog, 'phase');
    for (let i = 0; i < PAGES; i++) gl.uniform1i(gl.getUniformLocation(prog, 'p' + i), i);
    gl.uniform1i(this.uMask, 0);

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    this.cap = 0;
    this.grow(16384);
    for (let i = 1; i <= 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    this.point(0);

    // Units with no page yet hold a 1 x 1 clear texture, so no sampler is ever unbound.
    this.blank = gl.createTexture();
    for (let i = 0; i < PAGES; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.blank);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.newPage();

    gl.disable(gl.DEPTH_TEST);
    gl.clearDepth(0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  }

  // The GPU's quad buffer, room for n quads (what was in it is dropped: only between passes).
  grow(n) {
    const gl = this.gl;
    this.cap = n;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, n * FLOATS * 4, gl.DYNAMIC_DRAW);
  }

  // The quad attributes read from quad `first` on.
  point(first) {
    const gl = this.gl, stride = FLOATS * 4, o = first * stride;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, o);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, o + 16);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, o + 32);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, stride, o + 48);
  }

  newPage() {
    const p = new Page(this.gl, this.pages.length);
    this.pages.push(p);
    if (p.index === 0) this.white(p);
    return p;
  }

  // The white texels fillRect and clearRect paint with: a 3 x 3 block round (1, 1) of page 0.
  white(p) {
    const gl = this.gl;
    p.shelves.push({ y: 0, h: 4, x: 4 });
    p.top = 4;
    gl.activeTexture(gl.TEXTURE0 + p.index);
    gl.bindTexture(gl.TEXTURE_2D, p.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(36).fill(255));
  }

  // Where picture img lies in the atlas, [page, x, y]; copied in the first time. Null if it can't be.
  entry(img, w, h) {
    let e = this.atlas.get(img);
    if (e) return e;
    if (w + 2 > PAGE || h + 2 > PAGE) {
      this.unsupported.add(`picture ${w}x${h}`);
      return null;
    }
    let page = null, at = null;
    for (const p of this.pages) if ((at = p.place(w, h))) {
      page = p;
      break;
    }
    if (!at) {
      if (this.pages.length < PAGES) {
        page = this.newPage();
        at = page.place(w, h);
      } else {
        // Full: what is queued goes out on the old texels, then every page is emptied.
        this.flush();
        this.replayable = false;
        this.atlas = new WeakMap();
        for (const p of this.pages) p.empty();
        this.white(this.pages[0]);
        page = this.pages[0];
        at = page.place(w, h);
      }
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + page.index);
    gl.bindTexture(gl.TEXTURE_2D, page.tex);
    try {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, at[0], at[1], gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch {
      this.unsupported.add('picture upload');
      return null;
    }
    this.uploads++;
    e = [page.index, at[0], at[1]];
    this.atlas.set(img, e);
    return e;
  }

  // A pass begins: the canvas w x h and clear, the state as a fresh 2D context's. `add`: additive
  // (its 'lighter' and 'source-over' both add; Game.draw lays it over the scene with 'lighter').
  begin(w, h, add = false) {
    this.add = add;
    const gl = this.gl;
    if (this.c.width !== w || this.c.height !== h) {
      this.c.width = w;
      this.c.height = h;
    }
    this.w = w;
    this.h = h;
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.prog);
    gl.uniform2f(this.uScreen, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.n = this.sent = this.cuts = this.rest = this.runs = 0;
    this.replayable = true;
    this.globalAlpha = 1;
    this.globalCompositeOperation = 'source-over';
    this.imageSmoothingEnabled = false;
    this.fillStyle = '#000';
    this.mask = MASK_SHOW;
    this.stack.length = 0;
    return this;
  }

  // How many quads this pass has drawn (a pass with none needn't be laid over the scene).
  get count() {
    return this.n;
  }

  // The canvas, every quad queued so far drawn on it.
  get canvas() {
    this.flush();
    return this.c;
  }

  save() {
    this.stack.push([this.globalAlpha, this.globalCompositeOperation, this.imageSmoothingEnabled, this.fillStyle]);
  }

  restore() {
    const s = this.stack.pop();
    if (s) [this.globalAlpha, this.globalCompositeOperation, this.imageSmoothingEnabled, this.fillStyle] = s;
  }

  // The blend of the next quad: 0 source-over, MODE_ERASE destination-out; -1 one the batch can't do.
  op() {
    const o = this.globalCompositeOperation;
    if (o === 'source-over' || (this.add && o === 'lighter')) return 0;
    if (o === 'destination-out') return MODE_ERASE;
    this.unsupported.add('globalCompositeOperation ' + o);
    return -1;
  }

  drawImage(img, a, b, c, d, e, f, g, h) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    let sx = 0, sy = 0, sw = iw, sh = ih, dx, dy, dw, dh;
    if (e === undefined) {
      dx = a;
      dy = b;
      dw = c === undefined ? iw : c;
      dh = d === undefined ? ih : d;
    } else {
      sx = a;
      sy = b;
      sw = c;
      sh = d;
      dx = e;
      dy = f;
      dw = g;
      dh = h;
    }
    if (!dw || !dh || !sw || !sh) return;
    let al = this.globalAlpha;
    if (!(al > 0)) return;
    if (al > 1) al = 1;
    // Off the screen: nothing to draw.
    const x0 = Math.min(dx, dx + dw), y0 = Math.min(dy, dy + dh);
    if (x0 >= this.w || y0 >= this.h || x0 + Math.abs(dw) <= 0 || y0 + Math.abs(dh) <= 0) return;
    const mode = this.op();
    if (mode < 0) return;
    const at = this.entry(img, iw, ih);
    if (!at) return;
    this.quad(dx, dy, dw, dh, at[1] + sx, at[2] + sy, sw, sh, al, al, al, al, at[0], mode | (this.imageSmoothingEnabled ? MODE_SMOOTH : 0));
  }

  fillRect(x, y, w, h) {
    const c = parseColour(this.fillStyle);
    if (!c) {
      this.unsupported.add('fillStyle ' + String(this.fillStyle));
      return;
    }
    const mode = this.op();
    if (mode < 0) return;
    const a = c[3] * Math.min(1, Math.max(0, this.globalAlpha));
    if (!(a > 0) || !w || !h) return;
    this.quad(x, y, w, h, WHITE, WHITE, 1, 1, c[0] * a, c[1] * a, c[2] * a, a, 0, mode);
  }

  // The whole canvas: everything so far dropped. A part of it: cut out, whatever the alpha and blend.
  clearRect(x, y, w, h) {
    if (x <= 0 && y <= 0 && x + w >= this.w && y + h >= this.h) {
      const gl = this.gl;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.n = this.sent = this.cuts = this.rest = this.runs = 0;
      this.replayable = true;
      return;
    }
    this.quad(x, y, w, h, WHITE, WHITE, 1, 1, 1, 1, 1, 1, 0, MODE_ERASE);
  }

  quad(dx, dy, dw, dh, sx, sy, sw, sh, r, g, b, a, page, mode) {
    // A cut erasing only in part begins a run of its own: then nothing before it in its run is
    // left for its depth to hide whole.
    if (mode & MODE_ERASE && (a < 1 || mode & MODE_SMOOTH)) {
      if (this.rest) this.flush();
      mode |= MODE_SOFT;
    }
    if (this.n >= this.cap) {
      // Room for twice as many: what is queued goes out first, the buffer being remade.
      this.flush();
      this.grow(this.cap * 2);
      this.replayable = false;
      this.sent = this.n = 0;
    }
    if (mode & MODE_ERASE) this.cuts++;
    else this.rest++;
    if ((this.n + 1) * FLOATS > this.data.length) {
      const d = new Float32Array(this.data.length * 2);
      d.set(this.data);
      this.data = d;
    }
    const D = this.data, i = this.n++ * FLOATS;
    D[i] = dx;
    D[i + 1] = dy;
    D[i + 2] = dw;
    D[i + 3] = dh;
    D[i + 4] = sx;
    D[i + 5] = sy;
    D[i + 6] = sw;
    D[i + 7] = sh;
    D[i + 8] = r;
    D[i + 9] = g;
    D[i + 10] = b;
    D[i + 11] = a;
    D[i + 12] = page;
    D[i + 13] = mode;
    D[i + 14] = this.mask;
    D[i + 15] = 0; // its depth, given as its run goes out (draw)
  }

  // The quads queued since the last flush, drawn: one run.
  flush() {
    const k = this.n - this.sent;
    if (k <= 0) return;
    this.draw(this.sent, k, this.cuts > 0, this.rest > 0);
    this.sent = this.n;
    this.cuts = this.rest = 0;
    this.runs++;
  }

  // Quads first..first+k drawn as one run: each given its depth (its place in the run, later
  // nearer), sent, then its cuts (if `cuts`) and the rest (if `rest`).
  draw(first, k, cuts, rest) {
    const gl = this.gl, D = this.data;
    for (let j = 0; j < k; j++) D[(first + j) * FLOATS + 15] = (j + 1) / (k + 2);
    this.bindPages();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, first * FLOATS * 4, D, first * FLOATS, k * FLOATS);
    gl.bindVertexArray(this.vao);
    this.point(first);
    this.submit(k, cuts, rest);
  }

  submit(k, cuts, rest) {
    const gl = this.gl;
    if (cuts) {
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true); // before the clear: a masked depth buffer isn't cleared at all
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.ALWAYS);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(this.uPhase, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.depthFunc(gl.GREATER);
    }
    if (rest) {
      gl.uniform1i(this.uPhase, 2);
      if (this.add) gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k);
      if (this.add) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (cuts) gl.disable(gl.DEPTH_TEST);
  }

  bindPages() {
    const gl = this.gl;
    for (const p of this.pages) {
      gl.activeTexture(gl.TEXTURE0 + p.index);
      gl.bindTexture(gl.TEXTURE_2D, p.tex);
    }
  }

  // The pass's quads drawn again on a cleared canvas as the weapons' mask: each as its `mask` said
  // when it was queued (MASK_SHOW, MASK_CUT, MASK_SKIP). False if it can't be (the atlas or the
  // buffer was remade within the pass): the caller builds the mask the 2D way.
  replayMask() {
    this.flush();
    if (!this.replayable || this.runs > 1) return false;
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.n) {
      gl.uniform1i(this.uMask, 1);
      // Exactly one run from index zero. Its quads, depths and texture
      // bindings are still live, and drawing it again needs no CPU upload.
      this.submit(this.n, true, true);
      gl.uniform1i(this.uMask, 0);
    }
    return true;
  }
}

function program(gl, vs, fs) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('glbatch shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('glbatch link: ' + gl.getProgramInfoLog(p));
  return p;
}

// What the address asks: '0' never the GPU, '1' even a software one; null as the machine allows.
function asked() {
  try {
    return typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('gl');
  } catch {
    return null;
  }
}

// whyOn: what why says while the batch draws (make).
let batch, why = '', whyOn = '', held = false;
// The 2D way for a while (tools/gl-compare.mjs draws one frame both ways): true holds the batch back.
export function holdGpu(on) {
  held = !!on;
}
// A batch of the caller's in place of the game's own (test/glbatch-passes.test.js draws a game's
// passes on one over a stand-in context, where Node has no WebGL2); null hands the choice back to
// the machine, the batch made anew the next time it is asked for.
export function useBatch(b) {
  batch = b || undefined;
  whyOn = b ? 'on: given' : '';
}
// The game's one GLBatch, made the first time it is asked for; null where the 2D canvas draws (see
// the head of this file), and while its context is lost. why(): the reason, for the dev panel and
// tools/perf-browser.mjs.
export function gpuBatch() {
  if (held) return null;
  if (batch === undefined) batch = make();
  if (!batch) return null;
  why = batch.lost ? 'context lost' : whyOn;
  return batch.lost ? null : batch;
}
export const gpuWhy = () => (gpuBatch(), why);
// A developer who explicitly requests the GPU should always keep it.
export const canTryCanvas = () => !!gpuBatch() && asked() !== '1';

// At boot (main.js, beside engine/warm.js): the batch made, its canvas the screen's size, and one
// pass of each kind drawn and laid on a scratch canvas (a picture, a cut, a soft cut, a smoothed
// picture, a fill, the mask's replay, an additive pass), so the context, its shaders and the copy
// into a 2D canvas are built under the loading words, not in the first frame of the first run.
// Whether the batch is there.
export function warmBatch(w, h) {
  const b = gpuBatch();
  if (!b) return false;
  try {
    const pic = document.createElement('canvas');
    pic.width = pic.height = 8;
    const pg = pic.getContext('2d');
    pg.fillStyle = '#3e8948';
    pg.fillRect(1, 1, 6, 6);
    const scratch = document.createElement('canvas');
    scratch.width = scratch.height = 16;
    const sc = scratch.getContext('2d');
    b.begin(w, h);
    b.drawImage(pic, 0, 0, 16, 16);
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(pic, 4, 4, 8, 8);
    b.globalAlpha = 0.5;
    b.drawImage(pic, 2, 2, 8, 8);
    b.globalCompositeOperation = 'source-over';
    b.imageSmoothingEnabled = true;
    b.drawImage(pic, 0, 0, 24, 24);
    b.imageSmoothingEnabled = false;
    b.fillStyle = '#ffffff';
    b.fillRect(3, 3, 2, 2);
    sc.drawImage(b.canvas, 0, 0);
    b.begin(w, h);
    b.mask = MASK_SHOW;
    b.drawImage(pic, 0, 0, 16, 16);
    b.mask = MASK_CUT;
    b.drawImage(pic, 4, 4, 8, 8);
    b.replayMask();
    sc.drawImage(b.canvas, 0, 0);
    b.begin(w, h, true);
    b.fillRect(0, 0, 4, 4);
    sc.globalCompositeOperation = 'lighter';
    sc.drawImage(b.canvas, 0, 0);
    b.begin(w, h);
    return true;
  } catch {
    return false;
  }
}

// The GPU's name: RENDERER, or where the browser masks it there as 'WebKit WebGL' (Chromium,
// Safari), the debug extension's. Firefox names the GPU in RENDERER, and warns on the console when
// that extension is asked for.
export function gpuName(gl) {
  const name = String(gl.getParameter(gl.RENDERER) || '');
  if (name && !/^webkit webgl$/i.test(name)) return name;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : name;
}

function make() {
  const want = asked();
  if (want === '0') return (why = 'off (?gl=0)'), null;
  if (typeof WebGL2RenderingContext === 'undefined' || typeof document === 'undefined') return (why = 'no WebGL2'), null;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: true, stencil: false, preserveDrawingBuffer: false });
    if (!gl || !(gl instanceof WebGL2RenderingContext)) return (why = 'no WebGL2'), null;
    const name = gpuName(gl);
    if (want !== '1' && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) return (why = 'software GPU: ' + name), null;
    const b = new GLBatch(c, gl);
    whyOn = why = 'on: ' + (name || 'WebGL2');
    return b;
  } catch (e) {
    why = 'failed: ' + (e && e.message);
    return null;
  }
}
