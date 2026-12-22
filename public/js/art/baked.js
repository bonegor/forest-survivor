// Sprites baked by tools/bake-art.mjs from the Creative Commons library (public/assets/art):
// their frames packed as palette indices, read back here as pixel buffers.

// The renderer asks for single cells. Art tools can still call gen() for the
// complete sheet. Keep this on gen itself so that a replacement generator
// cannot inherit the original's single-frame decoder through a spread.
export function frameSource(count, decode) {
  const cells = new Array(count);
  let all;
  const gen = () => (all ??= Array.from({ length: count }, (_, i) => gen.frame(i)));
  gen.frame = i => (cells[i] ??= decode(i));
  gen.frameCount = count;
  return gen;
}

export function readFrame(sprite, i) {
  return sprite.gen.frame ? sprite.gen.frame(i) : sprite.gen()[i];
}

// Each 16-bit span stores its distance from the last span, length and palette indices.
function applyDelta(pixels, encoded, palette) {
  const bytes = atob(encoded);
  const word = i => bytes.charCodeAt(i) | bytes.charCodeAt(i + 1) << 8;
  let pos = 0;
  for (let i = 0; i < bytes.length;) {
    pos += word(i);
    const end = pos + word(i + 2);
    i += 4;
    while (pos < end) {
      pixels[pos++] = palette[word(i)];
      i += 2;
    }
  }
}

// A camp only needs the breathing loop. Decode forwards as needed, retaining
// a checkpoint every 16 frames for out-of-order strikes. The renderer can
// snap export alpha on its copy without changing any future deltas.
export function deltaSource({ w, h, palette, frames }) {
  const checkpoints = [];
  let pixels, next = 0;
  return frameSource(frames.length, index => {
    if (!pixels) pixels = new Uint32Array(w * h).fill(palette[0]);
    if (index < next) {
      next = index - index % 16;
      if (next) pixels.set(checkpoints[next / 16]);
      else pixels.fill(palette[0]);
    }
    while (next <= index) {
      applyDelta(pixels, frames[next++], palette);
      if (next % 16 === 0) checkpoints[next / 16] ??= pixels.slice();
    }
    return { w, h, d: pixels.slice() };
  });
}

export function deltaBuffers(sheet) {
  return deltaSource(sheet)();
}

// One frame packed as palette indices, [x, y, w, h, encoded] (w x h pixels whose top left is (x, y)),
// as a { w, h, d } buffer the size of `box` ({ x, y, w, h }, the frame's own if not given) with the
// frame put back at its place in it: packing may trim a frame's clear margins, and a larger box
// restores them. The indices are one byte per pixel, or two (little-endian) past 256 colours
// (data.indexBytes 2).
export function indexedBuffer(data, [x, y, w, h, encoded], box = { x, y, w, h }) {
  const bytes = atob(encoded), n = data.indexBytes || 1, d = new Uint32Array(box.w * box.h);
  for (let iy = 0; iy < h; iy++) {
    for (let ix = 0; ix < w; ix++) {
      const i = (iy * w + ix) * n;
      d[(iy + y - box.y) * box.w + ix + x - box.x] = data.palette[n === 2 ? bytes.charCodeAt(i) | (bytes.charCodeAt(i + 1) << 8) : bytes.charCodeAt(i)];
    }
  }
  return { w: box.w, h: box.h, d };
}

// One baked sprite's frames as { w, h, d } buffers (packed RGBA, as the engine's).
export function bakedBuffers(data) {
  // Run-length coded (rle: 1, tools/vfx/bake.mjs, for art that is mostly clear such as the weapons'
  // effects): a byte under 128 is one pixel of that colour; one of 128 or more, a run of (byte - 126)
  // pixels of the colour in the next byte.
  if (data.rle) {
    return data.frames.map((encoded) => {
      const bytes = atob(encoded), d = new Uint32Array(data.w * data.h);
      for (let k = 0, i = 0; k < bytes.length; k++) {
        const b = bytes.charCodeAt(k);
        if (b < 128) d[i++] = data.palette[b];
        else {
          d.fill(data.palette[bytes.charCodeAt(++k)], i, i + b - 126);
          i += b - 126;
        }
      }
      return { w: data.w, h: data.h, d };
    });
  }
  return data.frames.map((encoded) => indexedBuffer(data, [0, 0, data.w, data.h, encoded]));
}

// A sprite definition (art/defs.js) for one: its frames made when SPR is built, with no outline
// of the engine's (the packs draw their own) unless more says so. The baked meta (anchorY, idle,
// fps ...) and then more are laid over it.
export function bakedDef(data, more = {}) {
  let frames;
  const { w, h, palette, frames: _f, indexBytes, ...meta } = data;
  return { gen: () => (frames ??= bakedBuffers(data)), outline: false, ...meta, ...more };
}
