// Native, right-facing frames. Work in coordinates relative to the centre of
// the boots, so that the offset follows both the 48px and the 80px sheets.
import { makeBuf, hexPack, unpack } from '../../public/js/engine/pixels.js';

const ramps = {
  ink: '100f20 201a32 362941',
  string: 'a88969',
  steel: '353050 524f73 72799b a1b1cf d5e6f4 fff9e7',
  mail: '263045 424e6b 68799b 93aec0 c4dfe3 fcffe8',
  gold: '69313c a85332 dc8131 ffc34e fff09c',
  skin: '763543 b85549 e37b54 f9a46c ffd597 fff0cd',
  hide: '412336 713438 994936 c16b3a eb9c52',
  oak: '342539 573035 824537 a9683e e3a55b',
  red: '571632 8d1833 c51d32 ef3828 ff6840 ff9961',
  wine: '441934 74233c a22f45 d34449 f17654',
  moss: '232e2e 39412e 576532 809641 b0c653 e0e779',
  leaf: '112b2a 144637 13653c 329341 77c33b c1eb62',
  tide: '112238 153d50 115f6d 1e9695 40d3bc afffe2',
  plum: '271634 45224f 653265 974679 d37199 f59da5',
  ghost: '20132b 302047 492960 67388b a45cbf eca3f8',
  ice: '1a1940 27325e 305298 3c86e0 50d8ff befff9',
  blue: '191342 263287 254cc2 377bfe 62b6ff c4faff',
  linen: '503445 8a5955 c58961 e8b981 ffde96 fff4c3',
  clay: '523c36 795b4b 977660 b89574 d3b18a e8cea8 f7e2bb',
  ember: '94213c d8451c ff7316 ffaf27 ffe443 fffbc2',
};
export const P = Object.fromEntries(
  Object.entries(ramps).map(([k, colours]) => [k, colours.split(' ').map((hex) => hexPack('#' + hex))])
);
export const [ink, violet, shade] = P.ink;
export const bright = hexPack('#fffceb');
export const deep = hexPack('#0c0b19');

// Each material has a short ramp with a cooler shade and warmer glint.
// The palette choices are specific to the outfit. The common inks bind
// silhouettes together even against the steel-blue crypt floor.
const outfit = {
  knight: 'steel red gold hide',
  archer: 'skin hide wine moss oak leaf',
  mage: 'skin steel gold oak ice blue ember',
  rogue: 'steel ghost tide plum',
  necromancer: 'steel skin ghost gold plum',
  paladin: 'steel skin gold wine red linen',
  druid: 'leaf moss oak skin linen steel',
  berserker: 'skin steel gold hide tide linen',
  witchhunter: 'wine hide steel skin gold',
  footman: 'steel gold oak',
  marksman: 'steel hide skin oak wine',
  templar: 'gold steel linen ice',
  trailblazer: 'moss leaf hide skin steel',
  thornkeeper: 'leaf moss oak skin linen steel ember',
  wraith: 'steel ghost plum',
  gravebinder: 'steel ghost plum oak leaf linen',
  arcanist: 'blue steel ember gold plum skin',
  praetorian: 'steel gold red hide',
  seraph: 'steel gold skin wine linen ice',
  boltguard: 'mail steel skin oak ice',
  swordbearer: 'mail steel ice gold',
  sentinel: 'mail gold skin oak leaf',
  eanasir: 'clay oak',
};

export function colourPlan(id) {
  const tones = [deep, bright, ...P.ink, ...outfit[id].split(' ').flatMap((k) => P[k])];
  const channels = tones.map(unpack),
    cache = new Map([[0, 0]]);
  return (c) => {
    if (cache.has(c)) return cache.get(c);
    const [r, g, b, a] = unpack(c);
    // Faint fringe from the old scaling pass breaks a clean one-pixel
    // contour. Keep real narrow props, especially straps and bowstrings.
    if (a < 92) return 0;
    let best = Infinity,
      colour = 0;
    for (let i = 0; i < tones.length; i++) {
      const col = channels[i];
      const dr = r - col[0],
        dg = g - col[1],
        db = b - col[2];
      const cost = dr * dr * 2 + dg * dg * 3 + db * db * 2;
      if (cost < best) {
        best = cost;
        colour = tones[i];
      }
    }
    cache.set(c, colour);
    return colour;
  };
}

export function paint(source, anchor, plan) {
  const { w, h } = source;
  const buf = makeBuf(w, h);
  const { d } = buf;
  for (let i = 0; i < d.length; i++) if (source.d[i]) d[i] = plan(source.d[i]);
  if (source.bashLight) buf.bashLight = source.bashLight;
  const offset = w * anchor + w / 2;
  const read = (x, y) => d[offset + y * w + x];
  const put = (x, y, colour) => {
    if (!Number.isInteger(colour) || !Number.isInteger(x + y)) throw Error('Bad pixel at ' + [x, y, colour]);
    if (Math.abs(x) >= w / 2 || y < -anchor || y + anchor >= h) throw Error('Outside sheet ' + [x, y, w, h]);
    d[offset + y * w + x] = colour;
  };
  function line(x, y, endX, endY, colour) {
    const n = Math.max(Math.abs(endX - x), Math.abs(endY - y)) || 1;
    for (let i = 0; i <= n; i++)
      put(x + Math.round(((endX - x) * i) / n), y + Math.round(((endY - y) * i) / n), colour);
  }
  function block(x, y, width, height, colour) {
    for (let j = y; j < y + height; j++) for (let i = x; i < x + width; i++) put(i, j, colour);
  }
  function stamp(x, y, pattern, colours) {
    for (const [j, row] of pattern.entries())
      for (let i = 0; i < row.length; i++) {
        const k = row[i];
        if (k === '.' || k === ' ') continue;
        put(x + i, y + j, k === '_' ? 0 : k === '#' ? ink : colours[k]);
      }
  }
  return { buf, anchor, offset, put, line, read, block, stamp };
}

// Keep the outside edge at a single ink pixel. Complete gaps around lit
// equipment and capes without fattening areas already lined by the artist.
export function contours(p) {
  const {
    buf: { w, h, d },
    anchor,
  } = p;
  const original = d.slice();
  for (let y = 1; y < Math.min(h - 1, anchor + 1); y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (original[i]) continue;
      const around = [original[i - 1], original[i + 1], original[i - w], original[i + w]];
      for (const c of around) {
        if (!c || c === P.string[0] || (c & 255) + 2 * ((c >> 8) & 255) + ((c >> 16) & 255) < 269) continue;
        if (y === anchor && !original[i + w]) continue;
        d[i] = ink;
        break;
      }
    }
}

export function ramp(set, keys, colours) {
  for (let i = 0; i < keys.length; i++) set[keys[i]] = colours[i];
  return set;
}
