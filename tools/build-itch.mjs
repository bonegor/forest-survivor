#!/usr/bin/env node
// Builds the release of the game for itch.io: a copy of public/ with only what a player needs, its
// engine/build.js switched to RELEASE (no debug address, no developer panel, never asks for the
// game's server; the save in the browser's storage), zipped to upload as an HTML game.
//   npm run itch -- [--demo [--product-url=URL]] [--out=dist/itch] [--zip=dist/forest-survivor-itch.zip] [--no-zip] [--noindex] [--music-from=DIR]
// --bundle (npm run itch) combines the browser modules into a few requests.
// The offline shell and the Pages preview use the dependency-free source layout.
// --noindex marks the page for search engines to leave out: the unlisted copy on gamevibe.si
// that the Pages workflow builds, to play what ships before it is uploaded.
// --music-from=DIR (with --no-zip only) leaves audio/music/ out of the copy and points its
// js/engine/audio.js at DIR, a folder address ending in / (relative to the page, or absolute),
// to play the music from there: the Pages workflow's copy plays the site's own music beside it
// (../audio/music/), so the site doesn't carry every piece twice. The zip for itch.io always
// holds its own music.
//
// What goes in (releaseFiles): the page and its icon, the game's code without the developer panel
// (js/dev), the bots (js/bots) and the modules only the tool pages import (UNUSED), the art
// (assets/) with only the approved hero sheets the game decodes, the weapon sound auditions
// (sound-lab/), and of the music only the pieces audio/music/tracks.json plays and the combat
// selector's short previews, with their credits and licences, and the recorded sound effects
// (audio/sfx/). Not the menu-music candidates, the unlisted pages, nor anything else in public/.
// Every module the game or the auditions import must be in the copy, or the build fails
// (checkImports).
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, lstatSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join, basename, dirname, relative, isAbsolute, parse, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import zlib from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
// The alternate outfits are retained for the local art comparison tool only.
const LEAVE_OUT = ['js/dev/', 'js/bots/', 'js/art/heroes-v1/', 'js/art/heroes-v2/'];
// Modules no page of the release imports: the hero table with every approved sheet, which the
// Field Studio and the tools pose from (the game's own is art/field-heroes.js GAME_HERO_ART).
const UNUSED = ['js/art/heroes.js'];
// The approved hero sheets: the game decodes those game.js imports; index.js lists them all.
const SHEETS = 'assets/heroes-approved/';
// The release's pages: the game, and the weapon sound auditions (sound-lab/index.html).
const ENTRIES = ['js/main.js', 'sound-lab/audition.js'];
const MUSIC = 'audio/music/';
// itch.io's limits for a game played in the browser.
// Check decimal MB as well as binary limits, including music, credits and release metadata.
const ITCH_FILES = 1000, ITCH_BYTES = 500_000_000, ITCH_FILE_BYTES = 200_000_000;

const below = (root, path) => {
  const rel = relative(root, path);
  return !!rel && rel !== '..' && !rel.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')) && !isAbsolute(rel);
};

// A build replaces its output directory. Only dedicated generated directories may be replaced;
// an explicit temporary parent lets tests build in isolation without widening the CLI's scope.
// Reject junctions/symlinks too: a lexical child of dist must not resolve into source or elsewhere.
export function checkBuildDestination(path, { pub = PUBLIC, outputRoot } = {}) {
  const target = resolve(path), source = resolve(pub);
  const roots = [join(ROOT, 'dist'), join(ROOT, '_site')];
  if (outputRoot !== undefined) {
    const temporary = resolve(outputRoot);
    if (!below(resolve(tmpdir()), temporary)) throw new Error('outputRoot must be a dedicated directory below the system temporary directory');
    roots.push(temporary);
  }
  if (!roots.some(root => below(root, target))) throw new Error(`Unsafe build destination: ${target}; choose a child of dist/ or _site/`);
  if (target === source || below(target, source) || below(source, target)) throw new Error('A build destination cannot contain or overwrite its source');
  let current = parse(target).root;
  for (const part of relative(current, target).split(/[\\/]/)) {
    current = join(current, part);
    if (existsSync(current) && lstatSync(current).isSymbolicLink()) throw new Error(`Build destination traverses a symbolic link or junction: ${current}`);
  }
  return target;
}

export function releaseManifest({ demo = false } = {}) {
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  return {
    schema: 1,
    name: demo ? 'Forest Survivor Demo' : 'Forest Survivor',
    version,
    edition: demo ? 'demo' : 'full',
    entry: 'index.html',
    content: demo
      ? { heroes: ['knight', 'archer', 'mage'], survivalMaps: ['desert'], modes: ['s15'], crypts: true, persistentEquipment: true, weaponEvolutions: true }
      : { heroes: 'complete roster', survivalMaps: 'all', modes: ['s15', 'dungeon', 'ranked'], crypts: true, persistentEquipment: true, weaponEvolutions: true },
    saves: { namespace: demo ? 'demo' : 'full', activeRunResume: false },
  };
}

// The approved hero sheets the game decodes: game.js and the sheets it imports.
function gameSheets(pub) {
  const index = readFileSync(join(pub, SHEETS, 'game.js'), 'utf8');
  return new Set([SHEETS + 'game.js', ...[...index.matchAll(/^import \w+ from '\.\/([\w-]+\.js)';$/gm)].map((m) => SHEETS + m[1])]);
}

// Every file under dir (relative to pub), as posix paths.
function walk(pub, dir) {
  const out = [];
  for (const name of readdirSync(join(pub, dir))) {
    const rel = posix.join(dir, name);
    if (statSync(join(pub, rel)).isDirectory()) out.push(...walk(pub, rel));
    else out.push(rel);
  }
  return out;
}

export function releaseFiles(pub = PUBLIC) {
  const tracks = JSON.parse(readFileSync(join(pub, MUSIC, 'tracks.json'), 'utf8'));
  const previewManifest = MUSIC + 'combat/previews/manifest.json';
  const previewFiles = existsSync(join(pub, previewManifest))
    ? [previewManifest, ...JSON.parse(readFileSync(join(pub, previewManifest), 'utf8')).tracks.map((e) => MUSIC + 'combat/previews/' + e.file)]
    : [];
  // The short collections each ship their own previews, credits and provenance.
  const collections = ['curated', 'watchfire', 'fang-and-feather', 'portable'].flatMap(dir =>
    existsSync(join(pub, MUSIC, dir)) ? walk(pub, MUSIC + dir) : []);
  const music = [...Object.values(tracks).map((e) => MUSIC + (typeof e === 'string' ? e : e.file)), ...previewFiles, ...collections];
  for (const f of music) if (!existsSync(join(pub, f))) throw new Error(`Music manifest lists ${f}, which isn't there`);
  const sheets = gameSheets(pub);
  const files = [
    'index.html',
    'favicon.svg',
    ...walk(pub, 'js').filter((f) => !LEAVE_OUT.some((d) => f.startsWith(d)) && !UNUSED.includes(f)),
    ...walk(pub, 'assets').filter((f) => !f.startsWith(SHEETS) || sheets.has(f)),
    ...walk(pub, 'sound-lab'),
    MUSIC + 'tracks.json',
    MUSIC + 'CREDITS.md',
    ...['combat/README.md', 'combat/manifest.json'].map(f => MUSIC + f).filter(f => existsSync(join(pub, f))),
    ...(existsSync(join(pub, MUSIC, 'licences')) ? walk(pub, MUSIC + 'licences') : []),
    ...music,
    ...walk(pub, 'audio/sfx'),
  ];
  return [...new Set(files)].sort();
}

// The modules the release's pages import (ENTRIES), and theirs, all the way down (static imports
// only: the developer panel and the bots come by import(), only where a release never goes).
function checkImports(entries) {
  const source = new Map(entries.map(({ name, data }) => [name, data]));
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    if (!source.has(file)) throw new Error(`the release leaves out ${file}, which the game imports`);
    const src = source.get(file).toString('utf8');
    for (const m of src.matchAll(/^\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s*)?['"](\.{1,2}\/[^'"]+)['"]/gm)) {
      visit(posix.normalize(posix.join(posix.dirname(file), m[1])));
    }
  };
  for (const entry of ENTRIES) visit(entry);
  return seen.size;
}

function demoProductUrl(value, demo) {
  if (value === undefined) return '';
  if (!demo) throw new Error('--product-url applies to --demo builds only');
  const url = typeof value === 'string' && URL.canParse(value) ? new URL(value) : null;
  if (!url || !/^https:\/\//i.test(value) || /[\s\\]/u.test(value) || !url.hostname || url.username || url.password) {
    throw new Error('--product-url requires an absolute HTTPS product-page URL without credentials');
  }
  return url.href;
}

// The folder a copy without its own music plays from (--music-from), or '' for a copy that holds it.
function sharedMusicDir(value, zip) {
  if (value === undefined) return '';
  if (zip !== null) throw new Error('--music-from builds a copy without its own music: use it with --no-zip');
  if (typeof value !== 'string' || !/^[\w.:/-]+\/$/.test(value)) throw new Error('--music-from requires a folder address ending in /');
  return value;
}

// The demo keeps the whole 15-song score, including previews, fight layers
// and MP3 fallbacks. Older optional albums account for most of a full ZIP.
function demoMusicFile(path) {
  return ['tracks.json', 'CREDITS.md', 'portable/manifest.json'].includes(path) ||
    /^(?:(?:portable\/)?fang-and-feather|licences)\//.test(path);
}

function demoMusicData(path, data) {
  if (path === 'tracks.json' || path === 'portable/manifest.json') {
    const tracks = Object.entries(JSON.parse(data)).filter(([key, track]) => {
      const file = path === 'tracks.json' ? track.file || track : key;
      return file.startsWith('fang-and-feather/');
    });
    return Buffer.from(JSON.stringify(Object.fromEntries(tracks), null, 2) + '\n');
  }
  if (path === 'CREDITS.md') {
    const [current] = data.toString('utf8').split(/^## Watchfire\r?$/m);
    return Buffer.from(current.trimEnd() + '\n');
  }
  return data;
}

function prepare({ demo = false, productUrl, out, zip, noindex = false, musicFrom, pub = PUBLIC, outputRoot } = {}) {
  const destination = demoProductUrl(productUrl, demo);
  const musicDir = sharedMusicDir(musicFrom, zip);
  out = checkBuildDestination(out ?? join(ROOT, demo ? 'dist/itch-demo' : 'dist/itch'), { pub, outputRoot });
  zip = zip === null ? null : checkBuildDestination(zip ?? join(ROOT, demo ? 'dist/forest-survivor-demo-itch.zip' : 'dist/forest-survivor-itch.zip'), { pub, outputRoot });
  if (zip) {
    const checksum = checkBuildDestination(zip + '.sha256', { pub, outputRoot });
    for (const file of [zip, checksum]) {
      if (!relative(out, file) || below(out, file) || below(file, out) || (existsSync(file) && !statSync(file).isFile())) {
        throw new Error('Choose an archive and checksum outside the extracted game directory');
      }
    }
  }
  // releaseFiles checks every listed piece of music is there even when the copy leaves them out.
  const files = releaseFiles(pub).filter(f => !f.startsWith(MUSIC) ||
    (!musicDir && (!demo || demoMusicFile(f.slice(MUSIC.length)))));
  const entries = [];
  for (const f of files) {
    let data = readFileSync(join(pub, f));
    if (demo && f.startsWith(MUSIC)) data = demoMusicData(f.slice(MUSIC.length), data);
    if (f === 'js/engine/build.js') {
      const src = data.toString('utf8');
      if (!/^export const RELEASE = false;$/m.test(src)) throw new Error('js/engine/build.js has no "export const RELEASE = false;" to switch');
      if (!/^export const DEMO = false;$/m.test(src)) throw new Error('js/engine/build.js has no "export const DEMO = false;" to switch');
      if (destination && !/^export const PRODUCT_URL = '';$/m.test(src)) throw new Error('js/engine/build.js has no PRODUCT_URL to configure');
      data = Buffer.from(src.replace(/^export const RELEASE = false;$/m, 'export const RELEASE = true;')
        .replace(/^export const DEMO = false;$/m, `export const DEMO = ${!!demo};`)
        .replace(/^export const PRODUCT_URL = '';$/m, () => `export const PRODUCT_URL = ${JSON.stringify(destination)};`));
    }
    if (f === 'js/engine/audio.js' && musicDir) {
      const src = data.toString('utf8'), line = /^const MUSIC_DIR = 'audio\/music\/';$/m;
      if (!line.test(src)) throw new Error(`js/engine/audio.js has no "const MUSIC_DIR = '${MUSIC}';" to point at ${musicDir}`);
      data = Buffer.from(src.replace(line, () => `const MUSIC_DIR = '${musicDir}';`));
    }
    // The social preview belongs to the public site. A demo, offline copy
    // or store embed should never advertise a link back to the full game.
    if (f === 'index.html') {
      data = Buffer.from(data.toString('utf8').replace(/^ +<meta (?:property="og:|name="twitter:)[^>]+>\r?\n/gm, ''));
    }
    if (f === 'index.html' && noindex) {
      data = Buffer.from(data.toString('utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="robots" content="noindex">'));
    }
    if (f === 'index.html' && demo) data = Buffer.from(data.toString('utf8').replace('<title>Forest Survivor</title>', '<title>Forest Survivor Demo</title>'));
    entries.push({ name: f, data });
  }
  const manifest = releaseManifest({ demo });
  const manifestData = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
  entries.push({ name: 'release-manifest.json', data: manifestData });
  return { entries, out, zip, musicDir, manifest, modules: checkImports(entries) };
}

// itch hosts each project in its own directory. Every path must work
// relative to index.html, on case-sensitive hosts and after ZIP extraction.
export function checkWebFiles(entries) {
  const names = new Set();
  let bytes = 0;
  for (const { name, data } of entries) {
    if (!name || Buffer.byteLength(name) > 240 || name.includes('\\') || name.includes(':') ||
        name.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid itch.io path: ' + name);
    if (names.has(name.toLowerCase())) throw new Error('Duplicate itch.io path: ' + name);
    names.add(name.toLowerCase());
    if (data.length > ITCH_FILE_BYTES) throw new Error(`${name} is over itch.io's 200 MB a file`);
    bytes += data.length;
  }
  if (!entries.some(e => e.name === 'index.html')) throw new Error('Missing root index.html');
  if (entries.length > ITCH_FILES) throw new Error(`${entries.length} files: itch.io takes at most ${ITCH_FILES}`);
  if (bytes > ITCH_BYTES) throw new Error(`${(bytes / 1e6).toFixed(1)} MB: itch.io takes at most 500 MB`);
  return bytes;
}

function writeBuild({ entries, out, zip, musicDir, manifest, modules }) {
  const bytes = checkWebFiles(entries);
  // All source reads/transformations and size checks succeed before replacing the previous build.
  rmSync(out, { recursive: true, force: true });
  for (const { name, data } of entries) {
    mkdirSync(dirname(join(out, name)), { recursive: true });
    writeFileSync(join(out, name), data);
  }
  let zipBytes = 0;
  if (zip) {
    const z = zipFiles(entries);
    mkdirSync(dirname(zip), { recursive: true });
    writeFileSync(zip, z);
    const digest = createHash('sha256').update(z).digest('hex');
    writeFileSync(zip + '.sha256', digest + '  ' + basename(zip) + '\n');
    zipBytes = z.length;
  }
  return { files: entries.length, bytes, modules, zipBytes, out, zip, musicFrom: musicDir || null, manifest };
}

export function buildItch(options) {
  return writeBuild(prepare(options));
}

// Build from the transformed release inputs in memory. esbuild never
// resolves an import by reaching back into a developer's public/ folder.
export async function buildWeb(options) {
  const { build } = await import('esbuild');
  const prepared = prepare(options);
  const modules = new Map(), files = [];
  for (const entry of prepared.entries) {
    if (entry.name.endsWith('.js') && entry.name !== 'js/boot-guard.js') modules.set(entry.name, entry.data);
    else files.push(entry);
  }
  const outdir = prepared.out;
  // Keep the module paths used by local release checks. These entries
  // share code and state with the game, including its save and audio buses.
  const entryPoints = [...ENTRIES, 'js/engine/build.js', 'js/engine/util.js', 'js/engine/audio.js',
    'js/engine/storage.js', 'js/shared/profile.js', 'js/shared/items.js', 'js/shared/spoils.js',
    'js/engine/foley.js', 'js/engine/foley-map.js', 'js/engine/sprites.js', 'sound-lab/preview.js'];
  const result = await build({
    entryPoints: Object.fromEntries(entryPoints.map(name => [name.slice(0, -3), name])),
    platform: 'browser', format: 'esm', target: 'es2022', charset: 'utf8', bundle: true, splitting: true,
    minify: true, keepNames: true, dropLabels: ['DEV_ONLY'], metafile: true, write: false, outdir, chunkNames: 'js/engine/part-[hash]',
    plugins: [{ name: 'release-files', setup(api) {
      api.onResolve({ filter: /.*/ }, ({ path, importer }) => {
        const key = posix.join(posix.dirname(importer), path);
        if (!modules.has(key)) throw new Error('Missing release input ' + key);
        return { path: key, namespace: 'release' };
      });
      api.onLoad({ filter: /.*/, namespace: 'release' }, ({ path }) => ({ contents: modules.get(path), loader: 'js' }));
    } }],
  });
  for (const [file, info] of Object.entries(result.metafile.outputs)) {
    for (const imp of info.imports) if (imp.external) throw new Error(file + ' needs external code ' + imp.path);
  }
  for (const { path, contents } of result.outputFiles) {
    const name = relative(outdir, path).replaceAll('\\', '/');
    const data = Buffer.from(contents);
    // Audio recordings are resolved from ../../audio relative to their JS module.
    if (data.includes('import.meta.url') && !name.startsWith('js/engine/')) throw new Error('Invalid audio base: ' + name);
    files.push({ name, data });
  }
  return writeBuild({ ...prepared, entries: files });
}

// ---------------------------------------------------------------- zip --
// A plain zip, no dependencies: each file deflated (or stored, where deflating saves nothing, as
// for the music), every date the same, so the same game always makes the same zip.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_DATE = (1 << 5) | 1; // 1 January 1980, midnight
export function zipFiles(entries) {
  const parts = [], central = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const stored = deflated.length >= data.length;
    const body = stored ? data : deflated;
    const crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4); // version needed
    head.writeUInt16LE(0x0800, 6); // names in UTF-8
    head.writeUInt16LE(stored ? 0 : 8, 8);
    head.writeUInt16LE(0, 10);
    head.writeUInt16LE(DOS_DATE, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(nameBuf.length, 26);
    head.writeUInt16LE(0, 28);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4); // made by
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(stored ? 0 : 8, 10);
    dir.writeUInt16LE(0, 12);
    dir.writeUInt16LE(DOS_DATE, 14);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(body.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(nameBuf.length, 28);
    dir.writeUInt32LE(offset, 42);
    parts.push(head, nameBuf, body);
    central.push(dir, nameBuf);
    offset += head.length + nameBuf.length + body.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cd, end]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k, d) => {
    const a = args.find((x) => x.startsWith(`--${k}=`));
    return a ? a.slice(k.length + 3) : d;
  };
  const make = args.includes('--bundle') ? buildWeb : buildItch;
  const r = await make({
    demo: args.includes('--demo'),
    productUrl: opt('product-url', args.includes('--product-url') ? '' : undefined),
    out: opt('out') === undefined ? undefined : resolve(opt('out')),
    zip: args.includes('--no-zip') ? null : opt('zip') === undefined ? undefined : resolve(opt('zip')),
    noindex: args.includes('--noindex'),
    musicFrom: opt('music-from', args.includes('--music-from') ? '' : undefined),
  });
  const mb = (n) => (n / 1e6).toFixed(1) + ' MB';
  console.log(`${r.manifest.name}: ${r.files} files, ${mb(r.bytes)}, ${r.modules} modules checked → ${relative(process.cwd(), r.out) || '.'}${r.musicFrom ? `, music from ${r.musicFrom}` : ''}`);
  if (r.zip) console.log(`Zip: ${relative(process.cwd(), r.zip)} (${mb(r.zipBytes)}), to upload to itch.io as an HTML game`);
}
