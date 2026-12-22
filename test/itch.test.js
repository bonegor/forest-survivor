// The itch.io release (tools/build-itch.mjs) and the save it needs. On itch.io the game plays in a
// frame of another site's, where browsers block or partition cookies, so without the server the
// save and the settings are kept in localStorage (engine/storage.js saveBox), moving across from a
// cookie of before; the release is the game without the developer panel, the bots, the unlisted
// pages, the modules only the tool pages import or the music candidates, and with its RELEASE
// switch on (engine/build.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { buildItch, checkWebFiles, releaseFiles, zipFiles, crc32, checkBuildDestination } from '../tools/build-itch.mjs';
import { MUSIC_TRACKS } from '../public/js/engine/combat-music.js';
import approved from '../public/assets/heroes-approved/index.js';
import decoded from '../public/assets/heroes-approved/game.js';

const jar = new Map();
globalThis.document = {
  get cookie() {
    return [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  },
  set cookie(s) {
    const pair = s.split(';')[0], i = pair.indexOf('=');
    if (/Max-Age=0\b/.test(s)) jar.delete(pair.slice(0, i));
    else jar.set(pair.slice(0, i), pair.slice(i + 1));
  },
};
globalThis.location = { search: '', hostname: 'html-classic.itch.zone', protocol: 'https:' };
const { saveBox, loadSettings, saveSettings } = await import('../public/js/engine/storage.js');

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

test('without the server the save is kept in localStorage, a cookie of before moving across once', () => {
  jar.clear();
  const ls = (globalThis.localStorage = fakeStorage());
  try {
    jar.set('fs_lprofile', 'OLD');
    assert.equal(saveBox.read('fs_lprofile'), 'OLD', 'the cookie save is read');
    assert.equal(ls.m.get('fs_lprofile'), 'OLD', 'and moved across');
    assert.equal(jar.has('fs_lprofile'), false, 'its cookie gone');
    saveBox.write('fs_lprofile', 'NEW');
    assert.equal(saveBox.read('fs_lprofile'), 'NEW');
    assert.equal(jar.size, 0, 'no cookie written');
    saveBox.write('fs_lprofile', null);
    assert.equal(saveBox.read('fs_lprofile'), null, 'a reset clears it');
    // The settings alike.
    saveSettings({ ...loadSettings(), diff: 'hard' });
    assert.equal(loadSettings().diff, 'hard');
    assert.ok(ls.m.has('fs_settings') && !jar.has('fs_settings'));
  } finally {
    delete globalThis.localStorage;
  }
});

test('where localStorage can\'t be used the save stays in a cookie', () => {
  jar.clear();
  saveBox.write('fs_lprofile', 'A');
  assert.equal(jar.get('fs_lprofile'), 'A', 'no localStorage at all');
  globalThis.localStorage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  try {
    saveBox.write('fs_lprofile', 'B');
    assert.equal(jar.get('fs_lprofile'), 'B', 'storage refused');
    assert.equal(saveBox.read('fs_lprofile'), 'B');
  } finally {
    delete globalThis.localStorage;
  }
});

test('the release holds the game and its music, not the developer\'s tools, the unlisted pages or the candidates', () => {
  const files = releaseFiles();
  for (const f of ['sound-lab/index.html', 'sound-lab/audition.js', 'js/engine/weapon-sounds.js']) assert.ok(files.includes(f), `weapon auditions ship: ${f}`);
  const tracks = JSON.parse(readFileSync(new URL('../public/audio/music/tracks.json', import.meta.url), 'utf8'));
  for (const e of Object.values(tracks)) assert.ok(files.includes('audio/music/' + (typeof e === 'string' ? e : e.file)), JSON.stringify(e));
  for (const track of MUSIC_TRACKS) {
    assert.ok(files.includes('audio/music/' + track.preview), track.name + ' preview ships with the release');
    for (const path of [track.file, track.preview]) if (path.endsWith('.ogg')) {
      assert.ok(files.includes('audio/music/portable/' + path.slice(0, -4) + '.mp3'), path + ' MP3 alternative');
    }
  }
  for (const path of ['portable/manifest.json', 'watchfire/manifest.json', 'watchfire/CREDITS.md', 'fang-and-feather/manifest.json', 'fang-and-feather/CREDITS.md']) {
    assert.ok(files.includes('audio/music/' + path), path);
  }
  for (const f of ['index.html', 'favicon.svg', 'js/main.js', 'js/engine/build.js', 'audio/music/CREDITS.md', 'audio/music/combat/README.md', 'audio/music/combat/manifest.json', 'audio/sfx/CREDITS.md', 'audio/sfx/rain.ogg', 'assets/ui/CREDITS.md', 'assets/art/vfx.js', 'assets/art/VFX-CREDITS.md']) assert.ok(files.includes(f), f);
  for (const f of files) {
    assert.ok(/^(index\.html|favicon\.svg|js\/|assets\/|sound-lab\/|audio\/(music|sfx)\/)/.test(f), `${f}: only the game's own folders`);
    assert.ok(!/^js\/(dev|bots)\//.test(f) && !/^audio\/music\/menu\//.test(f), `${f}: left out`);
  }
  assert.ok(files.length <= 1000, 'within itch.io\'s 1,000 files');
});

test('itch.io embeds have an unambiguous entry and fit the uncompressed upload limits', () => {
  const file = (name, length = 1) => ({ name, data: { length } });
  const index = file('index.html');
  assert.equal(checkWebFiles([index, file('js/game.js', 9)]), 10);
  assert.throws(() => checkWebFiles([file('game/index.html')]), /root index/);
  assert.throws(() => checkWebFiles([index, file('Index.html')]), /Duplicate/);
  for (const bad of ['../sprite', './test', 'foo//x', 'C:\\foo.js', '/index.html', 'é'.repeat(121)]) {
    assert.throws(() => checkWebFiles([index, file(bad)]), /Invalid itch/);
  }
  assert.throws(() => checkWebFiles([index, file('album', 200_000_001)]), /200 MB/);
  assert.throws(() => checkWebFiles([index, ...['a', 'b', 'c'].map(n => file(n, 166_666_667))]), /500 MB/);
  assert.throws(() => checkWebFiles([index, ...Array.from({ length: 1000 }, (_, i) => file(String(i)))]), /1000/);
});

test('the release leaves out the hero table and sheets only the tool pages import', () => {
  const files = releaseFiles();
  assert.ok(!files.some(f => f.startsWith('guide/') || f === 'camp.png'), 'website guide and preview are separate from the offline release');
  for (const f of ['js/art/heroes.js', 'assets/heroes-approved/index.js']) assert.ok(!files.includes(f), `${f}: left out`);
  assert.ok(files.includes('assets/heroes-approved/game.js'));
  assert.ok(!files.some(f => /^js\/art\/heroes-v[12]\//.test(f)), 'archived variants stay in the studio');
  for (const id of Object.keys(approved)) {
    assert.equal(files.includes(`assets/heroes-approved/${id}.js`), id in decoded, `${id}: shipped only if the game decodes it`);
  }
});

test('a page of the release importing a module the release leaves out fails the build', () => {
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-unused-'));
  const pub = join(outputRoot, 'public'), out = join(outputRoot, 'release');
  const put = (f, text) => {
    mkdirSync(dirname(join(pub, f)), { recursive: true });
    writeFileSync(join(pub, f), text);
  };
  try {
    put('index.html', '<script type="module" src="js/main.js"></script>');
    put('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
    put('js/engine/build.js', "export const RELEASE = false;\nexport const DEMO = false;\nexport const PRODUCT_URL = '';\n");
    put('js/main.js', "import './engine/build.js';\n");
    put('js/art/heroes.js', 'export const HERO_ART = {};\n');
    put('assets/heroes-approved/index.js', 'export default {};\n');
    put('assets/heroes-approved/game.js', 'export default {};\n');
    put('audio/music/tracks.json', '{}');
    put('audio/music/CREDITS.md', '');
    put('audio/sfx/CREDITS.md', '');
    put('sound-lab/audition.js', "import '../js/art/heroes.js';\n");
    assert.throws(() => buildItch({ pub, out, zip: null, outputRoot }), /leaves out js\/art\/heroes\.js/, 'the auditions are followed too');
    put('sound-lab/audition.js', "import '../js/engine/build.js';\n");
    assert.throws(() => buildItch({ pub, out, zip: join(out, 'bundle.zip'), outputRoot }), /outside the extracted/);
    const zip = join(outputRoot, 'bundle.zip');
    writeFileSync(zip + '.sha256', 'old build');
    const r = buildItch({ pub, out, zip, outputRoot });
    const sha = createHash('sha256').update(readFileSync(zip)).digest('hex');
    assert.equal(readFileSync(zip + '.sha256', 'utf8'), sha + '  bundle.zip\n');
    assert.equal(r.modules, 3, 'js/main.js, js/engine/build.js and sound-lab/audition.js');
    assert.ok(!existsSync(join(out, 'js/art/heroes.js')) && !existsSync(join(out, 'assets/heroes-approved/index.js')));
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('the build switches the copy to RELEASE: no debug address there, every import in it', async () => {
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-'));
  const out = join(outputRoot, 'full');
  const fetch0 = globalThis.fetch;
  try {
    const r = buildItch({ out, zip: null, noindex: true, outputRoot });
    assert.ok(r.modules > 50, 'the imports were followed');
    assert.match(readFileSync(join(out, 'js/engine/build.js'), 'utf8'), /^export const RELEASE = true;$/m);
    assert.match(readFileSync(join(out, 'js/engine/build.js'), 'utf8'), /^export const DEMO = false;$/m);
    assert.equal((await import(pathToFileURL(join(out, 'js/engine/build.js')).href)).PRODUCT_URL, '');
    assert.equal(JSON.parse(readFileSync(join(out, 'release-manifest.json'), 'utf8')).edition, 'full');
    assert.match(readFileSync(join(out, 'index.html'), 'utf8'), /<meta name="robots" content="noindex">/);
    assert.match(readFileSync(new URL('../public/js/engine/build.js', import.meta.url), 'utf8'), /^export const RELEASE = false;$/m, 'the repository\'s own untouched');
    assert.ok(!existsSync(join(out, 'js/dev')));
    assert.equal(r.musicFrom, null);
    assert.ok(existsSync(join(out, 'audio/music/tracks.json')), 'the release holds its own music');
    assert.match(readFileSync(join(out, 'js/engine/audio.js'), 'utf8'), /^const MUSIC_DIR = 'audio\/music\/';$/m, 'and plays it from beside its page');
    // The debug address does nothing in the release.
    const { DEBUG_FLAG } = await import('../public/js/engine/debugflag.js');
    globalThis.location = { search: '?' + DEBUG_FLAG, hostname: 'html-classic.itch.zone', protocol: 'https:' };
    const rel = await import(pathToFileURL(join(out, 'js/engine/storage.js')).href);
    assert.equal(rel.DEBUG, false);
    assert.equal((await rel.store.devStatus()).enabled, false);
    globalThis.fetch = () => assert.fail('a release never asks for the server');
    jar.clear();
    await rel.store.init();
    assert.equal(rel.store.mode, 'local');
  } finally {
    globalThis.location = { search: '', hostname: 'html-classic.itch.zone', protocol: 'https:' };
    globalThis.fetch = fetch0;
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('the demo build has its own identity and declared playable scope without changing the source edition', async (t) => {
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-demo-'));
  const out = join(outputRoot, 'demo');
  try {
    const r = buildItch({ demo: true, out, zip: null, outputRoot });
    const flags = await import(pathToFileURL(join(out, 'js/engine/build.js')).href);
    assert.equal(flags.RELEASE, true);
    assert.equal(flags.DEMO, true);
    assert.equal(flags.PRODUCT_URL, '');
    const policy = await import(pathToFileURL(join(out, 'js/shared/demo.js')).href);
    const manifest = JSON.parse(readFileSync(join(out, 'release-manifest.json'), 'utf8'));
    assert.equal(manifest.edition, 'demo');
    assert.deepEqual(manifest.content.heroes, [...policy.DEMO_HEROES]);
    assert.deepEqual(manifest.content.survivalMaps, [...policy.DEMO_MAPS]);
    assert.deepEqual(manifest.content.modes, [...policy.DEMO_MODES]);
    // The demo plays no Daily Night, so one left in the choice goes (test/demo-daily.test.js).
    assert.ok(!('daily' in policy.demoChoice({ hero: 'knight', daily: { key: '2026-12-02', map: 'frozen' } })));
    assert.equal(manifest.content.crypts, true);
    assert.equal(manifest.content.persistentEquipment, true);
    assert.equal(manifest.saves.activeRunResume, false);
    assert.deepEqual(r.manifest, manifest);
    assert.match(readFileSync(join(out, 'index.html'), 'utf8'), /<title>Forest Survivor Demo<\/title>/);
    assert.doesNotMatch(readFileSync(join(out, 'index.html'), 'utf8'), /gamevibe\.si|property="og:|twitter:card/);
    assert.match(readFileSync(new URL('../public/js/engine/build.js', import.meta.url), 'utf8'), /^export const DEMO = false;$/m);
    assert.ok(!existsSync(join(out, 'js/dev')));
    assert.ok(!existsSync(join(out, 'js/bots')));

    await t.test('demo music has the entire new score and no dangling previews, legacy choices or fallbacks', async () => {
      const songs = await import(pathToFileURL(join(out, 'js/engine/combat-music.js')).href);
      const folder = join(out, 'audio/music');
      const tracks = JSON.parse(readFileSync(join(folder, 'tracks.json')));
      const portable = JSON.parse(readFileSync(join(folder, 'portable/manifest.json')));
      assert.equal(songs.MUSIC_TRACKS.length, 15);
      assert.deepEqual(songs.MUSIC_TRACKS, songs.FANG_AND_FEATHER);
      for (const album of ['combat', 'watchfire', 'curated']) {
        assert.ok(!existsSync(join(folder, album)));
        assert.ok(!existsSync(join(folder, 'portable', album)));
      }
      for (const [id, entry] of Object.entries(tracks)) {
        const file = entry.file || entry;
        assert.ok(file.startsWith('fang-and-feather/') && existsSync(join(folder, file)), id);
      }
      for (const path of Object.keys(portable)) {
        assert.ok(existsSync(join(folder, path)), path);
        assert.ok(existsSync(join(folder, 'portable', path.slice(0, -4) + '.mp3')), path);
      }
      for (const song of songs.MUSIC_TRACKS) {
        const entry = tracks[song.piece];
        assert.equal(entry?.file || entry, song.file, song.name);
        assert.ok(existsSync(join(folder, song.preview)), song.preview);
        for (const path of [song.file, song.preview]) assert.ok(portable[path], path);
      }
      for (const { id } of songs.MUSIC_ROLES) {
        for (const option of songs.musicTracksForRole(id)) {
          assert.ok(songs.MUSIC_TRACKS.includes(songs.recordingFor(option.id, 'desert')), option.id);
        }
      }
      for (const older of [songs.CLASSIC_MUSIC, songs.WATCHFIRE_MUSIC]) {
        assert.deepEqual(songs.normalizeMusicTracks(older), songs.DEFAULT_MUSIC);
      }
    });

    await t.test('only the demo hero who survives the required time earns an ultimate', async () => {
      const profile = await import(pathToFileURL(join(out, 'js/shared/profile.js')).href);
      const reload = p => profile.sanitizeProfile(profile.packProfile(p));
      const openUltimates = p => p.heroes.filter(hero => profile.openFor(p, hero).ult);
      const fresh = reload(profile.defaultProfile());
      assert.deepEqual(openUltimates(fresh), []);
      const run = { hero: 'knight', mode: 's15', map: 'desert', diff: 'easy' };
      const short = profile.applyRun(fresh, { ...run, time: profile.PROGRESS.ultTime - 1 });
      assert.ok(short.ok);
      assert.deepEqual(openUltimates(reload(short.profile)), []);
      const earned = profile.applyRun(short.profile, { ...run, time: profile.PROGRESS.ultTime });
      assert.ok(earned.ok);
      assert.deepEqual(openUltimates(reload(earned.profile)), ['knight']);
    });

    await t.test('a demo file carries progress to the full edition without changing either automatic save', async () => {
      const { store: trial } = await import(pathToFileURL(join(out, 'js/engine/storage.js')).href);
      const { store: full } = await import('../public/js/engine/storage.js');
      const P = await import('../public/js/shared/profile.js');
      trial.kept = false;
      trial.profile.gold = 123;
      trial.profile.runs = 4;
      trial.profile.up.might = 2;
      const before = P.packProfile(full.profile);
      const file = trial.exportSave();
      assert.equal(full.saveFileEdition(file), 'demo');
      const moved = full.readSaveFile(file);
      assert.equal(moved.gold, 123);
      assert.equal(moved.runs, 4);
      assert.equal(moved.up.might, 2);
      assert.deepEqual(moved.heroes, policy.DEMO_HEROES);
      assert.equal(trial.saveFileEdition(P.encodeState(before)), null, 'legacy exports');
      for (const source of [null, 'full']) {
        assert.match(policy.saveTransferNote(source, trial.profile.heroes, moved.heroes), /three demo heroes.*Keep the original file/);
      }
      assert.equal(policy.saveTransferNote('demo', trial.profile.heroes, moved.heroes), '');
      assert.deepEqual(P.packProfile(full.profile), before);
      assert.equal(trial.profile.gold, 123);
    });

    await t.test('any starter can carry a demo victory into the full game and open both new destinations', async () => {
      const D = await import(pathToFileURL(join(out, 'js/shared/profile.js')).href);
      const { store: trial } = await import(pathToFileURL(join(out, 'js/engine/storage.js')).href);
      const { store: full } = await import('../public/js/engine/storage.js');
      const P = await import('../public/js/shared/profile.js');
      const first = trial.profile, kept = trial.kept;
      trial.kept = false;
      try {
        for (const hero of policy.DEMO_HEROES) {
          const win = D.applyRun(D.defaultProfile(), { mode: 's15', hero, map: 'desert', diff: 'easy',
            time: 900, bosses: 3, gold: 1337, kills: 10000, level: 95, victory: true });
          assert.ok(win.ok, win.error);
          assert.equal(D.modeUnlocked(win.profile, 'dungeon'), false);
          assert.equal(D.mapOpen(win.profile, 'frozen'), false);
          trial.profile = win.profile;
          const p = full.readSaveFile(trial.exportSave());
          assert.equal(p.gold, win.profile.gold);
          assert.ok(P.openFor(p, hero).ult);
          assert.ok(P.mapWon(p, 'desert'));
          assert.ok(P.mapOpen(p, 'frozen'));
          assert.ok(P.modeUnlocked(p, 'dungeon'));
        }
      } finally { trial.profile = first; trial.kept = kept; }
    });

    await t.test('demo runs keep their own history on the same origin', async () => {
      const full = await import('../public/js/shared/history.js');
      const demo = await import(pathToFileURL(join(out, 'js/shared/history.js')).href);
      globalThis.localStorage = fakeStorage();
      try {
        const previous = full.recordRun([], { hero: 'druid', mode: 'dungeon' });
        full.saveHistory(previous);
        assert.deepEqual(demo.loadHistory(), []);
        const played = demo.recordRun(demo.loadHistory(), { hero: 'knight', mode: 's15', map: 'desert' });
        demo.saveHistory(played);
        assert.deepEqual(demo.loadHistory(), played);
        assert.deepEqual(full.loadHistory(), previous);
      } finally {
        delete globalThis.localStorage;
      }
    });

    await t.test('weapon sounds use a separate preference on the same origin', async () => {
      const ls = (globalThis.localStorage = fakeStorage());
      const fullKey = 'fs_weapon_sound_style_v1_weapons';
      try {
        ls.setItem(fullKey, JSON.stringify({ axe: 'heavy' }));
        const demo = await import(pathToFileURL(join(out, 'js/engine/weapon-sounds.js')).href);
        assert.notEqual(demo.WEAPON_CHOICES_KEY, fullKey);
        assert.equal(demo.weaponSoundChoice('axe'), 'current');
        assert.equal(demo.applyWeaponSoundChoice('axe', 'arcade'), true);
        assert.deepEqual(JSON.parse(ls.getItem(demo.WEAPON_CHOICES_KEY)), { axe: 'arcade' });
        assert.deepEqual(JSON.parse(ls.getItem(fullKey)), { axe: 'heavy' });
      } finally {
        delete globalThis.localStorage;
      }
    });
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('a copy built --music-from plays its music from that folder and carries none; a zip always holds its own', () => {
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-music-'));
  const out = join(outputRoot, 'shared');
  try {
    for (const bad of ['', '../audio/music', '../audio/music\'; alert(1); \'/', 'a folder/']) {
      assert.throws(() => buildItch({ out, zip: null, musicFrom: bad, outputRoot }), /folder address ending in \//, JSON.stringify(bad));
    }
    assert.throws(() => buildItch({ out, zip: join(outputRoot, 'game.zip'), musicFrom: '../audio/music/', outputRoot }), /--no-zip/);
    assert.throws(() => buildItch({ out, musicFrom: '../audio/music/', outputRoot }), /--no-zip/, 'not the default zip either');
    assert.equal(existsSync(out), false, 'nothing built');
    const r = buildItch({ out, zip: null, noindex: true, musicFrom: '../audio/music/', outputRoot });
    assert.equal(r.musicFrom, '../audio/music/');
    assert.ok(r.modules > 50, 'the imports were followed');
    assert.equal(existsSync(join(out, 'audio/music')), false, 'no music in the copy');
    assert.match(readFileSync(join(out, 'js/engine/audio.js'), 'utf8'), /^const MUSIC_DIR = '\.\.\/audio\/music\/';$/m);
    assert.match(readFileSync(new URL('../public/js/engine/audio.js', import.meta.url), 'utf8'), /^const MUSIC_DIR = 'audio\/music\/';$/m, 'the repository\'s own untouched');
    assert.match(readFileSync(join(out, 'js/engine/build.js'), 'utf8'), /^export const RELEASE = true;$/m);
    for (const f of ['index.html', 'audio/sfx/rain.ogg', 'sound-lab/index.html']) assert.ok(existsSync(join(out, f)), `${f} still ships`);
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('the site\'s unlisted copy of the release plays the music the site serves beside it', () => {
  const workflow = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  assert.match(workflow, /^\s*- run: mkdir _site && cp -R public\/\. _site\/$/m, 'the site is public/, its music included');
  const step = workflow.match(/^\s*- run: node tools\/build-itch\.mjs (.+)$/m);
  assert.ok(step, 'the workflow builds the copy');
  const args = step[1].trim().split(/\s+/);
  const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  assert.ok(args.includes('--no-zip') && args.includes('--noindex'), args.join(' '));
  assert.match(flag('out'), /^_site\/[\w-]+$/);
  // The copy's page is <out>/index.html; the music folder it plays from, resolved there, is the site's.
  const page = new URL(`${flag('out').slice('_site/'.length)}/index.html`, 'https://site.invalid/');
  assert.equal(new URL(flag('music-from'), page).pathname, '/audio/music/');
});

test('build destinations cannot erase source, arbitrary directories, or a release root', () => {
  const root = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  for (const path of [root, join(root, 'public'), join(root, 'dist'), join(root, '_site'), join(root, 'tools'), tmpdir()]) {
    assert.throws(() => checkBuildDestination(path), /Unsafe build destination/, path);
  }
  assert.equal(checkBuildDestination(join(root, 'dist', 'itch-demo')), join(root, 'dist', 'itch-demo'));
  assert.equal(checkBuildDestination(join(root, '_site', 'release-preview')), join(root, '_site', 'release-preview'));
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-safety-'));
  const sentinel = join(outputRoot, 'keep.txt');
  writeFileSync(sentinel, 'keep');
  try {
    assert.throws(() => buildItch({ out: outputRoot, zip: null, outputRoot }), /Unsafe build destination/);
    assert.throws(() => checkBuildDestination(join(outputRoot, 'release'), { outputRoot: tmpdir() }), /dedicated directory/);
    assert.throws(() => checkBuildDestination(join(outputRoot, 'source'), { outputRoot, pub: join(outputRoot, 'source') }), /source/);
    assert.throws(() => checkBuildDestination(join(outputRoot, 'source', 'nested'), { outputRoot, pub: join(outputRoot, 'source') }), /source/);
    assert.equal(readFileSync(sentinel, 'utf8'), 'keep');
    assert.equal(checkBuildDestination(join(outputRoot, 'release'), { outputRoot }), join(outputRoot, 'release'));
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('only an explicitly configured demo embeds the HTTPS product page, preserving its query and fragment', async () => {
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-product-'));
  const out = join(outputRoot, 'configured');
  const productUrl = 'https://store.example.invalid/game?channel=$&edition=demo#details';
  try {
    for (const invalid of ['', 'http://example.invalid/', 'javascript:void(0)', '//example.invalid/', 'https://user:pass@example.invalid/', 'https://example.invalid/\nlink']) {
      assert.throws(() => buildItch({ demo: true, productUrl: invalid, out, zip: null, outputRoot }), /absolute HTTPS/);
    }
    assert.throws(() => buildItch({ productUrl, out, zip: null, outputRoot }), /demo builds only/);
    assert.equal(existsSync(out), false);
    buildItch({ demo: true, productUrl, out, zip: null, outputRoot });
    const flags = await import(pathToFileURL(join(out, 'js/engine/build.js')).href);
    assert.equal(flags.PRODUCT_URL, productUrl);
    assert.equal(flags.DEMO, true);
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('build destinations reject a junction that escapes the allowed output directory', () => {
  const outputRoot = mkdtempSync(join(tmpdir(), 'fs-itch-junction-'));
  const target = join(outputRoot, 'target');
  const link = join(outputRoot, 'redirect');
  mkdirSync(target);
  try {
    symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
    assert.throws(() => checkBuildDestination(join(link, 'release'), { outputRoot }), /symbolic link or junction/);
    assert.ok(existsSync(target));
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('the zip holds each file whole: deflated or stored, with its CRC', () => {
  const text = Buffer.from('forest '.repeat(200)), noise = Buffer.from(Array.from({ length: 64 }, (_, i) => (i * 97 + 13) & 255));
  const z = zipFiles([{ name: 'a/text.txt', data: text }, { name: 'noise.bin', data: noise }]);
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926, 'the standard check value');
  const end = z.length - 22;
  assert.equal(z.readUInt32LE(end), 0x06054b50);
  assert.equal(z.readUInt16LE(end + 10), 2);
  let at = z.readUInt32LE(end + 16);
  const got = {};
  for (let i = 0; i < 2; i++) {
    assert.equal(z.readUInt32LE(at), 0x02014b50);
    const method = z.readUInt16LE(at + 10), crc = z.readUInt32LE(at + 16), size = z.readUInt32LE(at + 20), nameLen = z.readUInt16LE(at + 28), off = z.readUInt32LE(at + 42);
    const name = z.toString('utf8', at + 46, at + 46 + nameLen);
    const local = off + 30 + z.readUInt16LE(off + 26);
    const body = z.subarray(local, local + size);
    const data = method === 8 ? zlib.inflateRawSync(body) : body;
    assert.equal(crc32(data), crc, name);
    got[name] = { method, data };
    at += 46 + nameLen;
  }
  assert.equal(got['a/text.txt'].method, 8, 'text deflated');
  assert.deepEqual(got['a/text.txt'].data, text);
  assert.equal(got['noise.bin'].method, 0, 'what doesn\'t shrink stored');
  assert.deepEqual(Buffer.from(got['noise.bin'].data), noise);
});

test('two tabs share one save: each change starts from what the other left; no answer is no purchase', async () => {
  jar.clear();
  globalThis.localStorage = fakeStorage();
  const { store } = await import('../public/js/engine/storage.js');
  const P = await import('../public/js/shared/profile.js');
  const fetch0 = globalThis.fetch;
  try {
    store.mode = 'local';
    store.profile = P.sanitizeProfile({ ...P.defaultProfile(), gold: 1000 });
    store.saveLocal();
    saveBox.write('fs_lprofile', P.encodeState(P.packProfile({ ...P.defaultProfile(), gold: 5000 }))); // the other tab
    assert.ok(await store.buy('might'));
    assert.equal(store.profile.gold, 5000 - P.upgradeCost('might', 0));
    store.mode = 'server';
    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    assert.equal(await store.buy('might'), false);
    assert.equal(await store.setHome('bow', true), false);
    // Nor in the village: a purchase or a gamble the server never answered buys nothing and
    // spends nothing (engine/storage.js villageTrade).
    const before = JSON.stringify(store.profile);
    for (const decision of [{ action: 'gamble', kind: 0, expectedCost: 400, expectedGx: 0 }, { action: 'buy', hero: 'knight', cell: 0, to: 'stash' }]) {
      assert.deepEqual(await store.villageTrade(decision), { ok: false, error: 'Could not save. Try again.' });
      assert.equal(JSON.stringify(store.profile), before, `${decision.action}: the save in hand unchanged`);
    }
  } finally {
    store.mode = 'local';
    globalThis.fetch = fetch0;
    delete globalThis.localStorage;
  }
});

// L7-01 of the 29 November 2026 review: a save that lives in the browser alone goes to a file and
// back (Options, SAVE FILE), read as the browser's own is; an import clears the run waiting to be
// saved and the NEW marks, as an erase does. Never where the server keeps the save.
test('a local save goes to a file and back; loading one clears the waiting run and the NEW marks', async () => {
  jar.clear();
  const ls = (globalThis.localStorage = fakeStorage());
  const { store, seenBox } = await import('../public/js/engine/storage.js');
  const P = await import('../public/js/shared/profile.js');
  try {
    store.mode = 'local';
    store.kept = true;
    store.profile = P.sanitizeProfile({ ...P.defaultProfile(), gold: 4321, runs: 7 });
    store.saveLocal();
    const text = store.exportSave();
    assert.equal(store.saveFileEdition(text), 'full');
    const read = store.readSaveFile(`${text}\n`);
    assert.equal(read.gold, 4321);
    assert.equal(read.runs, 7);
    for (const bad of ['', 'not a save!', P.encodeState({ gold: 'lots', heroes: 1 }), P.encodeState([1, 2]), P.encodeState({ runId: 'x' })]) {
      assert.equal(store.readSaveFile(bad), null, `not a save: ${bad}`);
    }
    store.profile = P.defaultProfile();
    store.saveLocal();
    ls.m.set('fs_spoils', 'waiting');
    store.runOutbox = { runId: 'waiting' };
    seenBox.write({ codex: new Set(['w:axe']), offered: new Set() });
    assert.equal(await store.importSave(read), true, 'kept');
    assert.equal(store.profile.gold, 4321);
    assert.equal(P.sanitizeProfile(P.decodeState(ls.m.get('fs_lprofile'))).gold, 4321, 'the browser holds it');
    assert.equal(ls.m.has('fs_spoils'), false, 'the run outbox cleared');
    assert.equal(store.runOutbox, null);
    assert.equal(seenBox.read(), null, 'the seen list cleared');
    store.mode = 'server';
    assert.equal(store.exportSave(), null, 'no file where the server keeps the save');
    assert.equal(await store.importSave(read), false);
  } finally {
    store.mode = 'local';
    delete globalThis.localStorage;
  }
});
