import { hexPack } from '../../js/engine/pixels.js';

// All coordinates are on the living source drawings. Paint the brow, eye and
// jaw as one cluster before the head bobs or turns with the body.
const colour = swatches => Object.fromEntries(Object.entries(swatches)
  .map(([key, value]) => [key, hexPack('#' + value)]));

const shade = {
  x: 41, y: 25, crownX: 48, crownY: 25, search: [43, 61],
  colours: colour({ k:'1e2133', n:'283547', d:'334654', m:'486473', l:'7392a0',
    h:'a1b4b6', u:'1b2b37', s:'34555a', t:'58998d', E:'a9e3ce', v:'343347' }),
  rows: [
    '.......kddk',
    '......kdmllnk',
    '....kndmllhmd',
    '..kndmlhhllmdk',
    'kndmlllmmdnnnnk',
    'nmdllmdnnnuuuuk',
    '..dnmndksuunsnk',
    '...ndnkuuEtusuk',
    '....dnkuususkuk',
    '.....dnkuussnk',
    '.....mdkuusunk',
    '......mddnunk',
    '.......mmdnk',
  ],
};
const sylva = {
  x: 29, y: 26, crownX: 35, crownY: 26, search: [33, 40],
  colours: colour({ k:'233b39', d:'2e594c', m:'487c5c', l:'7ca574', h:'bac592',
    a:'633a36', b:'a9533c', r:'e6945b', s:'b87a5d', f:'e9ae83', F:'f7cc9d',
    e:'38363b', E:'5c827c', g:'bdab70' }),
  rows: [
    '......kk',
    '......kmmddk',
    '......dmlllmdk',
    '.....dmllhllmmk',
    '....kdmmlllmgdk',
    '....kdmlmdkaaak',
    '....kdmlraasffk',
    '....kdmdbsfeEfk',
    '....kdmbrrffFFk',
    '.....dmbrsffFk',
    '......abrbsfk',
    '.......arbbk',
    '.......bra',
    '.......ab',
  ],
};
// Left edges are given for individual rows so the brim, brow and cheek can
// follow the actual cut of each hat. The brim casts one continuous shadow.
function portrait(crownX, crownY, search, swatches, strokes) {
  const x = Math.min(...strokes.map(([left]) => left));
  return {x, y:crownY, crownX, crownY, search, colours:colour(swatches),
    rows:strokes.map(([left, marks]) => '.'.repeat(left - x) + marks)};
}

const lyra = portrait(38,27,[35,43], {
  k:'342c33',d:'713737',r:'a84a34',b:'c9673c',g:'ec9e5d',h:'f3be7f',
  s:'b57357',t:'e6a87c',f:'f7cba0',e:'37313a',l:'63724a',a:'434c39',
}, [
  [38,'kddk'],[36,'kdrbbbdk'],[35,'krrbggbrk'],[34,'krrbgggbrrk'],
  [33,'krrbgggblldk'],[32,'krrbggblalssk'],[32,'krbbrllasttf'],
  [32,'kbgbllateftk'],[33,'rggblattfff'],[33,'rgbbltsftf'],
  [34,'bgbladsffs'],[34,'rbbrd..ss'],
]);

const mercy = portrait(35,26,[33,43], {
  k:'302630',d:'543442',m:'74414f',l:'a46068',h:'c28478',b:'764738',g:'cb9b62',n:'f0cf88',
  e:'332933',w:'6c4745',s:'af765b',t:'dfa783',f:'f3c59a',a:'4b3b40',
}, [
  [35,'kddmdk'],[34,'kdmllmdk'],[34,'kdmlmlmd'],[31,'...kbbgngbbbkk'],
  [29,'kdmlllmmmmmmddmdkk'],[29,'..kdddkkkddddkkkk'],
  [33,'kaawweests'],[33,'kawswsteft'],[33,'kawwsstff'],[33,'kawssttfs'],
  [34,'awwaasts'],
]);

const isolde = portrait(39,27,[38,47], {
  k:'27303b',d:'234750',m:'336c72',l:'659999',h:'9bbeb1',r:'86452e',b:'b76039',
  g:'edac68',w:'663e37',s:'ab6e55',t:'e7a47c',f:'f8c79c',e:'39303b',n:'d4bd78',
}, [
  [39,'kdmmdkk'],[39,'kdmllmk'],[37,'krrdmhllmk'],[37,'krbgdmlmdk'],
  [35,'...rbgwwngwwdk'],[33,'kdmmlllhlllmmmddkk'],[33,'..kdddmmmddddddkk'],
  [36,'krrwssssttk'],[36,'krbbwsteftk'],[36,'krgbkwstfff'],
  [35,'krgbbkwstfs'],[35,'rgbbbwksts'],
]);

const bran = portrait(38,27,[37,45], {
  k:'29313f',d:'35435a',m:'536880',l:'7c92a0',h:'b8c5c1',b:'82593f',g:'cea168',n:'e8c98a',
  v:'444652',w:'626777',a:'969b9e',A:'c0c1b6',e:'37353b',s:'af7d66',t:'d9aa87',f:'edd0a9',
}, [
  [38,'kdddkk'],[37,'kdmlhmmdk'],[37,'kdmllmlmk'],[36,'kdbbggngbk'],
  [34,'..dmmmmmlmmmdkk'],[32,'kdmmlllhlmmllmmddkk'],[31,'..kddmmmdddddmmdddkk'],
  [34,'kvaaawwwsesfk'],[34,'kvAaawssetsfe'],[34,'vaAawwsstfff'],
  [34,'vaawvvwstfs'],[33,'vaawv.waas'],[33,'vawvv..wwa'],
]);
const heads = {rogue:shade, trailblazer:sylva, archer:lyra,
  witchhunter:mercy, marksman:isolde, boltguard:bran};

// A broad blade or a fletch can rise beside the head. Search only the small
// window containing the crown. Sylva's pointed hood keeps its rear tip in
// place even when the far temple turns into the light.
export function refineHead(id, painted, raw) {
  const part = heads[id];
  if (!part) return painted;
  const [left, right] = part.search;
  let x = part.crownX, y = part.crownY;
  find: for (let py = part.crownY - 5; py <= part.crownY + 4; py++) {
    for (let px = left; px <= right; px++) {
      if (raw.d[py*raw.w+px] >>> 24 > 96) { x = px; y = py; break find; }
    }
  }
  const ox = x + part.x - part.crownX, oy = y + part.y - part.crownY;
  const out = { ...painted, d: painted.d.slice() };
  for (const [dy, row] of part.rows.entries()) {
    for (let dx = 0; dx < row.length; dx++) {
      const ink = part.colours[row[dx]], index = (oy+dy)*out.w + ox+dx;
      const alpha = painted.d[index] >>> 24;
      if (ink !== undefined && alpha > 80) out.d[index] = (alpha<<24) | (ink&0xffffff);
    }
  }
  return out;
}
