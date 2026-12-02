// Lossless 16-bit palette indices. Each span replaces pixels of the previous drawing.
export function packDeltaFrames(frames, meta = {}) {
  const { w, h } = frames[0];
  if (w * h > 65535) throw Error('Frame exceeds the 16-bit span format');
  const palette = [0], indices = new Map([[0, 0]]);
  const previous = new Uint16Array(w * h);
  const encoded = frames.map(frame => {
    if (frame.w !== w || frame.h !== h) throw Error('Inconsistent frame dimensions');
    const next = new Uint16Array(w * h);
    for (let i = 0; i < next.length; i++) {
      const color = frame.d[i];
      let index = indices.get(color);
      if (index === undefined) {
        index = palette.length;
        if (index > 65535) throw Error('Palette exceeds the 16-bit index format');
        indices.set(color, index);
        palette.push(color);
      }
      next[i] = index;
    }
    const bytes = [];
    const word = value => bytes.push(value & 255, value >>> 8);
    let end = 0;
    for (let i = 0; i < next.length;) {
      if (next[i] === previous[i]) { i++; continue; }
      const start = i;
      while (i < next.length && next[i] !== previous[i]) i++;
      word(start - end);
      word(i - start);
      for (let j = start; j < i; j++) word(next[j]);
      end = i;
    }
    previous.set(next);
    return Buffer.from(bytes).toString('base64');
  });
  return { w, h, palette, frames: encoded, ...meta };
}
