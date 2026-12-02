import { hexPack } from '../../js/engine/pixels.js';

// Each pair is an existing painted swatch and its new dye. Paint these after
// the moving parts have been fitted: the artist uses the old colours to find
// sleeves, grips and knees. The rigged characters use exact swatches. The
// sheets also carry intermediate shades from the original artist's brush.
const materials = {
  mage: {
    radius: 40,
    // Lapis lining, warm ivory outside, old gold on the hems.
    dyes: `20233e:171c43 303f67:203e99 49698c:2b70c3 6d94b0:529ed3 9dbec8:a4d0d5
      747b8f:576285 aaa6a0:9691ad e4d7b8:f2ddb5 b78445:c38331 f2c87a:ffd58a`,
  },
  paladin: {
    radius: 41,
    // Carmine around the shield and hood. Amber plate retains a dark bevel.
    dyes: `5e2939:541731 793c3d:812c3d 963f49:b92f44 a3514c:c74246 bf5c51:e75a4c
      c46e58:e7765c 674c34:624033 a98657:bc8a45 d1b377:ebc06e e4ce94:f3d88c`,
    keep: 'f5bd59 fff0c1 f2b489',
  },
  witchhunter: {
    radius: 32,
    // Claret coat and felt hat, with honey brass on the crossbow stock.
    dyes: `522f3c:4b203a 543442:55253f 74414f:82324e 803e4b:9b304b aa605e:c5565b
      a46068:bd5674 c28478:d48578 845537:84502c c6935a:dd9d4f f0cf88:f8d78a`,
    keep: '332933 6c4745 af765b dfa783 f3c59a',
  },
  templar: {
    radius: 48,
    // A warm linen highlight stays legible beside the cooler steel shadows.
    dyes: `685747:604332 93856c:8e693e b7af97:caa461 d7cfb4:f0dba2 ede5ca:fbefd1
      705b4b:68492e 715b3c:77502c a48753:bf822b ccb47a:ecbb52 e7d29a:f8dc91
      6d4040:702e3a 9a5e4f:ad5148 45515f:30445d 83949d:799bb4
      575b71:454f73 8f95a8:8c9fb7`,
  },
  swordbearer: {
    radius: 35,
    // Blue shield enamel and gilt stay distinct from the steely blue-grey fluting.
    dyes: `23384c:182b48 365573:26578e 4d7490:387eb1 363749:303047 586173:4a586e
      818e9b:8196aa b4c0c4:bfced1 997648:a37435 d6b479:e8bb68`,
  },
  sentinel: {
    // Bottle green and spring green on the ash shield and skirt panels.
    dyes: `32473f:203d38 586950:37734f 739373:5ba66d b3bd8f:b3ce80 ddd7a6:ebe3a3
      404653:364251 687581:66798a 9ba8ac:a8b7b9 c4cec9:d3dbcf
      97764f:966a39 c2a16b:d6aa5d`,
  },
  seraph: {
    // Pearl wings over violet underfeathers, azurite enamel, rose sash and gilt.
    dyes: `4a414f:40354f 766279:705382 a49bad:9d8eb4 cfc4c9:d9c6d6 eae5da:f3ebdf
      344961:253e63 46718e:296f9d 7898ab:65a5bd 854658:8c3454 bd6970:d95a76
      87643f:906336 c39a59:d9a247 e9c887:f8d080 8d4e42:823f37 c58054:d47945`,
  },
};

const rgb = hex => hexPack('#' + hex) & 0xffffff;
const channels = c => [c & 255, (c >>> 8) & 255, c >>> 16];
const clampByte = n => Math.max(0, Math.min(255, Math.round(n)));

function dyeTable({ dyes, keep = '', radius = 0 }) {
  const cache = new Map(), stops = [];
  for (const pair of dyes.trim().split(/\s+/)) {
    const [source, target] = pair.split(':').map(rgb);
    cache.set(source, target);
    const [r, g, b] = channels(source), [R, G, B] = channels(target);
    stops.push({ r, g, b, dr: R-r, dg: G-g, db: B-b });
  }
  for (const h of keep.split(' ').filter(Boolean)) cache.set(rgb(h), rgb(h));
  return { cache, stops, radiusSquared: radius * radius };
}
const tables = Object.fromEntries(Object.entries(materials).map(([id, spec]) => [id, dyeTable(spec)]));

function paintColour(table, src) {
  const known = table.cache.get(src);
  if (known !== undefined) return known;
  if (!table.radiusSquared) return src;
  const [r, g, b] = channels(src);
  let weight = 0, strongest = 0, dr = 0, dg = 0, db = 0;
  for (const stop of table.stops) {
    const gap = (r-stop.r)**2 + (g-stop.g)**2 + (b-stop.b)**2;
    if (gap >= table.radiusSquared) continue;
    // Feather the displacement on the outside of each swatch neighbourhood.
    // Where two swatches overlap their in-between shades retain their order.
    const w = (1 - gap/table.radiusSquared)**2;
    weight += w;
    strongest = Math.max(strongest, w);
    dr += w*stop.dr; dg += w*stop.dg; db += w*stop.db;
  }
  let result = src;
  if (weight) {
    const amount = strongest/weight;
    result = clampByte(r+dr*amount) | clampByte(g+dg*amount)<<8 | clampByte(b+db*amount)<<16;
  }
  table.cache.set(src, result);
  return result;
}

export function refineCostumeColours(id, frame) {
  const table = tables[id];
  if (!table) return frame;
  const d = frame.d.slice();
  for (let i=0; i<d.length; i++) {
    const c = d[i];
    if (c >>> 24) d[i] = (c & 0xff000000) | paintColour(table, c & 0xffffff);
  }
  return { ...frame, d };
}
