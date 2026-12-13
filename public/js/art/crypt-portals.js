// Full-size roadside mausoleums. Coordinates run from -26 to 25 across the
// centre seam, and 0 to 43 down to the sill. The stairs below it are ground,
// so walking across them never hides an actor's feet. No new solid scenery.
import { makeBuf, hexPack, outline } from '../engine/pixels.js';
import { Frame, bufToCanvas } from '../engine/sprites.js';
import { hash2 } from '../engine/util.js';

const schemes = {
  // Ink, deep joints, side, stone, lit face, sun edge, trim, bright trim, rune, heart, spill.
  forest: ['171329','271f39','3e3654','5d5872','898799','c3bcc3','9d6448','efb563','c789fc','ffedff','7340a0'],
  desert: ['27182a','4c2b39','804238','b4653e','e6a25f','ffda88','13717c','67d5bd','ffe166','fffbca','d87632'],
  frozen: ['151a38','223052','324c70','51769a','85b4cf','e1faff','658cb6','b4f7ff','59e8fc','ffffff','1688be'],
  meadow: ['201831','302039','443554','725368','b68b8a','f3cfb0','41795b','a5d474','ff8dd3','fff5cc','ad4590'],
  hell: ['150e20','280e24','442437','684054','9b5961','db8a6a','af462c','f79946','ff732e','fff09d','c62931'],
};
const cache = new Map();

function build(id) {
  const palette = schemes[id].map(c => hexPack('#' + c));
  const [ink, deep, side, stone, lit, sun, trim, gold, rune, core, fire] = palette;
  const light = new Set([rune, core, fire]);
  const buf = makeBuf(52, 44);
  function bar(x, y, w, h, color) {
    for (let j = y; j < y + h; j++) buf.d.fill(color, 26 + x + j * 52, 26 + x + w + j * 52);
  }
  const dot = (x, y, color) => bar(x, y, 1, 1, color);
  const mid = (w, y, h, color) => bar(-w, y, 2 * w, h, color);
  const tile = (x, y, w, h) => {
    bar(x, y, w, h, ink);
    bar(x, y, w - 1, h - 1, side);
    bar(x, y, w - 2, h - 2, stone);
    bar(x, y, w - 2, 1, lit);
    bar(x, y, 1, h - 2, lit);
    if (hash2(x, y) > 0.6) dot(x + 1, y, sun);
    if (w >= 6) dot(x + w - 3, y + 1, side);
  };
  const relief = (x, y, rows, colors) => {
    for (let j = 0; j < rows.length; j++) {
      for (let i = 0; i < rows[j].length; i++) {
        const c = rows[j][i];
        if (c !== '.') dot(x + i, y + j, colors[c]);
      }
    }
  };
  const snow = id === 'frozen', grove = id === 'meadow', gate = id === 'hell', tomb = id === 'desert';
  function facade() {
    // Foundation, sunken recess and keystones. Deeper layers enter from
    // above so that the walk reads down into the dark, even in sunlight.
    mid(19, 16, 25, deep);
    mid(21, 39, 3, side);
    for (let y = 12; y <= 39; y++) {
      const pointed = gate || id === 'forest';
      const inset = pointed ? Math.max(0, 23 - y) : [10, 7, 5, 4, 3, 2, 1, 1][y - 12] || 0;
      const r = 13 - inset;
      mid(r, y, 1, y % 4 === 3 ? deep : lit);
      mid(r - 1, y, 1, y % 4 === 3 ? deep : stone);
      mid(Math.max(0, r - 3), y, 1, deep);
      mid(Math.max(0, r - 4), y, 1, ink);
      if (r >= 7) {
        bar(5 - r, y, 1, 1, side);
        bar(r - 6, y, 1, 1, deep);
      }
    }
    for (const sign of [-1, 1]) {
      const x = sign < 0 ? -19 : 12;
      for (let i = 0; i < 4; i++) tile(x, 17 + 5 * i, 8, 6);
      tile(x - 1, 36, 10, 4);
      tile(x - 2, 39, 12, 4);
      tile(x - 1, 14, 10, 5);
      bar(x, 17, 7, 1, trim);
      bar(x + 1, 17, 4, 1, gold);
      bar(x + 2, 19, 3, 14, side);
      bar(x + 2, 19, 1, 14, deep);
      bar(x + 1, 19, 1, 15, lit);
    }
    if (tomb) {
      // Paired tapering pylons, striped turquoise cavetto and a winged sun.
      for (const x of [-21, 12]) {
        tile(x, 9, 10, 7);
        tile(x - 1, 6, 12, 5);
        bar(x, 9, 9, 1, trim);
        bar(x + 1, 8, 6, 1, gold);
        for (let i = 0; i < 3; i++) bar(x + 2 + i * 2, 12, 1, 2, deep);
      }
      mid(12, 9, 8, deep);
      mid(14, 10, 1, sun);
      mid(13, 11, 1, stone);
      mid(11, 12, 3, trim);
      for (let x = -10; x < 11; x += 2) bar(x, 12, 1, 2, gold);
      mid(4, 7, 9, side);
      mid(3, 6, 9, lit);
      mid(2, 7, 6, sun);
    } else if (snow || grove) {
      // A low corbelled dome, built in courses. The arch remains open.
      for (let i = 0; i < 5; i++) {
        const r = [8, 13, 16, 19, 20][i], y = 6 + 2 * i;
        mid(r, y, 2, i % 2 ? stone : lit);
        for (let x = -r + (i % 2 ? 3 : 6); x < r; x += 7) bar(x, y, 1, 2, side);
      }
      if (snow) {
        for (let x = -20; x < 20; x++) {
          const y = 4 + Math.floor(x * x / 43), h = Math.floor(hash2(x, 1) * 3);
          bar(x, y, 1, 4 + h, lit);
          bar(x, y, 1, 2 + h, sun);
          if (Math.abs(x) > 9 && h === 2) bar(x, y + 3, 1, 4 + (x & 1), gold);
        }
      }
    } else {
      // Stepped pediment. The infernal arch carries two jagged horns.
      for (let y = 4; y <= 16; y++) {
        const r = 1 + Math.floor((y - 4) * 1.65);
        mid(r, y, 1, lit);
        mid(Math.max(r - 2, 0), y, 1, stone);
        mid(Math.max(r - 5, 0), y, 1, deep);
      }
      for (const sign of [-1, 1]) {
        const x = sign < 0 ? -19 : 14;
        if (gate) {
          for (let j = 0; j < 15; j++) {
            const w = 1 + Math.floor(j * 0.51);
            const left = sign < 0 ? -23 + Math.floor(j / 5) : 23 - Math.floor(j / 5) - w;
            bar(left, 2 + j, w, 1, side);
            bar(left, 2 + j, 1, 1, lit);
            if (j % 4 === 3) bar(left, 2 + j, w, 1, deep);
            if (w > 4) dot(left + w - 1, 2 + j, trim);
          }
        } else {
          tile(x, 10, 6, 6);
          tile(x - 1, 9, 8, 3);
          bar(x + 1, 6, 3, 3, stone);
          bar(x + 2, 4, 1, 4, lit);
        }
      }
    }
  }
  function overgrowth() {
    const green = hexPack('#37614c'), leaf = hexPack('#85b85e'), moss = hexPack('#233947');
    for (let i = 0; i < (grove ? 35 : 12); i++) {
      const x = Math.floor(hash2(i, 4) * 36) - 18;
      const y = grove ? 4 + Math.floor(x * x / 40) : 7 + Math.floor(Math.abs(x) * 0.44);
      const h = Math.floor(hash2(i, 7) * (Math.abs(x) > 12 ? 12 : 5));
      bar(x, y, 1, 4 + h, moss);
      bar(x + 1, y + 1, 1, 2 + h, green);
      bar(x - 1, y, 3, 2, green);
      bar(x, y, 2, 1, leaf);
      if (grove && i % 3 === 0)
        relief(x - 1, y, ['.p.', 'pyp', '.b.'], { p: hexPack('#fa96bb'), y: sun, b: hexPack('#b3487b') });
    }
  }
  // Extend the silhouettes all the way down to the plinth. Each large
  // material cluster is still visible at one game pixel per screen pixel.
  function buttress(sign, sealed) {
    const x = sign < 0 ? -25 : 18;
    if (tomb) {
      // Sandstone pylons and a line of turquoise inlay.
      for (let y = 13; y < 38; y++) {
        const w = 3 + Math.floor((y - 12) / 8), left = sign < 0 ? -18 - w : 18;
        bar(left, y, w, 1, y % 6 === 1 ? side : stone);
        bar(left, y, 1, 1, lit);
        if (y % 6 === 0) dot(left, y, sun);
      }
      bar(x + 2, 20, 2, 13, trim);
      bar(x + 2, 20, 1, 10, gold);
      for (const y of [15, 33, 35]) bar(x + 1, y, 5, 1, y === 33 ? gold : trim);
      return;
    }
    if (snow) {
      relief(x, 25, [
        '..w....', '.wXs...', '.wXs.w.', '.wXs.Xs', '.Xcs.Xs', '.Xcswcs',
        'wcXsXcs', 'wXcXXcs', 'wccXcsb', 'Xscscsb', 'sscssbs', 'Xsscbsb', '.bbbbb.',
      ], { w: sun, X: gold, c: lit, s: stone, b: side });
      bar(x, 37, 6, 2, sun);
      bar(x + 2, 39, 3, 1, lit);
      return;
    }
    if (gate) {
      for (let i = 0; i < 17; i++) {
        const left = sign < 0 ? -23 + Math.floor(i / 5) : 22 - Math.floor(i / 5);
        const w = 1 + Math.floor(i / 4);
        bar(sign < 0 ? left : left - w + 1, 21 + i, w, 1, side);
        dot(left, 21 + i, lit);
        if (i > 3) dot(left - sign, 21 + i, sealed ? deep : fire);
      }
      for (let i = 0; i < 3; i++)
        bar(x + 2 - i * sign, 35 + i, 2, 3, sealed ? deep : i === 1 ? rune : fire);
      return;
    }
    if (grove) {
      // Rose sprays climbing around the lantern niches.
      const leaf = hexPack('#51975f'), shade = hexPack('#284743');
      for (let i = 0; i < 6; i++) {
        const u = x + (i & 1 ? 1 : 3), y = 34 - i * 4;
        bar(u, y, 2, 5, shade);
        bar(u - 1, y, 3, 1, leaf);
        relief(u - 1, y - 2, ['.pp.', 'pYpb', '.bb.'], { p: hexPack('#fb9fca'), Y: sun, b: hexPack('#a5427f') });
      }
      return;
    }
    // Chipped angel wings in the Darkwood.
    relief(x, 25, [
      '.l.....', '.ll....', '.ssl..l', '..sslsl', 'l..ssls', '.ssbssb',
      '..ssbss', '.l.bssb', '..ssbsb', '...sbbs', '...lbss', '...bsss',
    ], { l: lit, s: stone, b: side });
  }
  function buildFrame(sealed, beat) {
    buf.d.fill(0);
    facade();
    if (grove || id === 'forest') overgrowth();
    // Hooded skull, lotus, ice diamond, or the watching eye.
    const mark = sealed ? side : rune;
    const crest = tomb ? ['...yy...', '.yYYYYy.', 'YYYYYYYY', '.bY**Yb.', '...bb...'] :
      snow ? ['...**...', '..*YY*..', '.*YbbY*.', '..*YY*..', '...**...'] :
      grove ? ['...YY...', '.Y.**.Y.', '.YY**YY.', '..YYYY..', '...bb...'] :
        ['..yyyy..', '.yYYYYy.', '.YYYYYY.', '.**YY**.', '.yYbbYy.', '..yYYy..', '..ybyb..'];
    mid(5, 11, 5, deep);
    mid(4, 10, 8, ink);
    relief(-4, 11, crest, { Y: sun, y: lit, b: side, '*': mark });
    for (const sign of [-1, 1]) {
      // Recessed lanterns flanking the stair.
      const x = sign < 0 ? -18 : 13;
      bar(x, 23, 5, 9, ink);
      bar(x + 1, 22, 3, 1, gold);
      bar(x + 1, 24, 3, 5, sealed ? deep : fire);
      if (!sealed) {
        bar(x + 1, 26, 3, 3, rune);
        bar(x + 2, 25 + (beat & 1), 1, 3, core);
      }
      bar(x - 1, 29, 7, 1, trim);
      bar(x, 29, 4, 1, gold);
      tile(x - 1, 30, 8, 3);
      // Broken stones nestled against the plinth.
      const a = sign < 0 ? -24 : 19;
      tile(a, 37, 5, 5);
      tile(a + sign * 2, 40, 5, 3);
      buttress(sign, sealed);
    }
    if (sealed) {
      for (let y = 0; y < 5; y++) {
        const r = y ? 7 : 5;
        mid(r, 23 + y * 3, 3, side);
        mid(r, 25 + y * 3, 1, deep);
        bar(y % 2 ? 2 : -3, 23 + y * 3, 1, 2, deep);
      }
      for (let x = -7; x <= 6; x++) for (const dir of [-1, 1]) {
        const y = 30 + Math.round(dir * x * 0.66);
        bar(x, y, 1, 2, ink);
        dot(x, y, x & 1 ? stone : lit);
      }
      relief(-3, 26, ['..YY..', '.YbbY.', '.YbbY.', 'YYYYYY', 'yYbbYy', 'yYbbYy', '.yyyy.'], { Y: gold, y: trim, b: ink });
    } else {
      for (let i = 0; i < 4; i++) {
        const y = 30 + i * 2;
        mid(4 + i, y, 1, i > 1 ? fire : side);
        mid(1 + i, y, 1, i === 3 - beat ? core : rune);
      }
      for (let i = 0; i < 3; i++) {
        const offset = (beat + i * 3) % 8;
        dot([-4, 3, 0][i], 29 - offset, offset > 4 ? fire : rune);
      }
    }
    // A projecting sill with a contrasting band in the centre.
    for (let i = 0; i < 3; i++) {
      const y = 38 + i * 2;
      mid(9 + i, y, 1, lit);
      mid(9 + i, y + 1, 1, side);
      if (!sealed) {
        mid(6 + i, y, 1, i === 0 ? core : rune);
        mid(5 + i, y + 1, 1, i === 2 ? deep : fire);
      }
    }
    return new Frame(outline(buf, ink), sealed ? null : light);
  }

  const apron = makeBuf(56, 16);
  for (let y = -7; y <= 8; y++) for (let x = -28; x < 28; x++) {
    const i = x + 28 + (y + 7) * 56;
    if (x * x + 17 * y * y < 760) apron.d[i] = hexPack('#100923', 90);
    if (y < 0 || y === 8) continue;
    const r = 9 + Math.floor(y / 3);
    if (Math.abs(x) < r) apron.d[i] = y % 3 === 0 ? lit : y % 3 === 1 ? stone : deep;
    if (Math.abs(x) === r) apron.d[i] = y % 3 === 0 ? gold : trim;
  }
  const frames = [buildFrame(false, 0), buildFrame(true, 0), buildFrame(false, 1), buildFrame(false, 2), buildFrame(false, 3)];
  return { frames, w: frames[0].w, h: frames[0].h, apron, get step() { return this._step ??= bufToCanvas(apron); } };
}

export function cryptPortal(id) {
  if (!schemes[id]) return null;
  if (!cache.has(id)) cache.set(id, build(id));
  return cache.get(id);
}
