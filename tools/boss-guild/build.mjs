// Bake original, native-pixel costumes over the game's existing rigs.
// Review candidates with review.mjs --candidates before the --apply build.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deepStrictEqual } from 'node:assert';
import { sources } from '../boss-art/extract.mjs';
import { costumes } from './costumes.mjs';
import { buildRig } from './paint.mjs';
import { painted, paintLegacy } from './legacy.mjs';
import { bakedDef } from '../../public/js/art/baked.js';
import { hexPack } from '../../public/js/engine/pixels.js';
import { contract } from '../boss-polish/contracts.mjs';
import { buildSprite } from '../../public/js/engine/sprites.js';
import { ART } from '../../public/js/art/defs.js';
import { reforgedBossDef } from '../../public/js/art/bosses-reforged.js';

const apply = process.argv.includes('--apply');
const selected = process.argv.slice(2).filter(s => !s.startsWith('--'));
const bosses = [...Object.keys(costumes), ...painted];
const ids = selected.length ? selected : bosses;
if (ids.some(id => !bosses.includes(id))) throw Error('Choose from ' + bosses.join(', '));
const base = ids.some(id => costumes[id]) && sources({ original: true });
for (const id of ids) {
  const legacy = painted.includes(id);
  const data = legacy ? paintLegacy(id) : await buildRig(id, base[id], costumes[id]);
  const next = legacy ? bakedDef(data, {
    outline: true, glow: data.glow.map(c => hexPack(c)), palette: ART[id].palette,
  }) : reforgedBossDef(data);
  deepStrictEqual(contract(buildSprite(id, next)), contract(buildSprite(id, ART[id])), id + ' geometry changed');
  const dir = apply ? 'public/assets/art/' + (legacy ? 'bosses-polished' : 'bosses-reforged') : 'output/boss-guild/candidates';
  mkdirSync(dir, { recursive: true });
  const file = join(dir, id + '.js');
  writeFileSync(file, '// Native boss art. Rebuild with node tools/boss-guild/build.mjs --apply ' + id + '\nexport default ' + JSON.stringify(data) + ';\n');
  console.log(file, data.frames.length + ' poses', data.palette.length - 1 + ' colours');
}
