// Exercise the music player through its public API. Media time is controlled independently
// from the scheduler, as it is when an HTMLAudioElement reaches an exact Ogg loop seam.
import test from 'node:test';
import assert from 'node:assert/strict';
import { elementMixer, SCORE_VERSION } from '../public/js/engine/music-output.js';
import { DEBUG_FLAG } from '../public/js/engine/debugflag.js';
import { MUSIC_TRACKS, DEFAULT_MUSIC, normalizeMusicTrack, normalizeMusicTracks, musicTracksForRole } from '../public/js/engine/combat-music.js';

const BATTLE = musicTracksForRole('battle');

let instance = 0;

async function player(t, options = {}) {
  const originals = new Map();
  const replace = (name, value) => {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  };
  t.after(() => {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });

  let ms = 0, nextTimer = 0;
  const timers = new Map();
  const schedule = (fn, delay, repeat = 0) => {
    const id = ++nextTimer;
    timers.set(id, { fn, due: ms + delay, repeat });
    return id;
  };
  replace('setTimeout', (fn, delay = 0) => schedule(fn, delay));
  replace('clearTimeout', (id) => timers.delete(id));
  replace('setInterval', (fn, delay) => schedule(fn, delay, delay));
  replace('clearInterval', (id) => timers.delete(id));
  const tick = (elapsed) => {
    const end = ms + elapsed;
    for (;;) {
      const pending = [...timers].filter(([, timer]) => timer.due <= end).sort((a, b) => a[1].due - b[1].due)[0];
      if (!pending) break;
      const [id, timer] = pending;
      ms = timer.due;
      if (timer.repeat) timer.due += timer.repeat;
      else timers.delete(id);
      timer.fn();
    }
    ms = end;
  };

  class Param {
    constructor() { this.value = 1; this.events = []; }
    cancelScheduledValues(time) { this.events.push(['cancel', time]); }
    setValueAtTime(value, time) { this.value = value; this.events.push(['set', value, time]); }
    linearRampToValueAtTime(value, time) { this.events.push(['ramp', value, time]); }
    setTargetAtTime(value, time, constant) { this.value = value; this.events.push(['target', value, time, constant]); }
  }
  const node = () => ({ connections: [], connect(target) { this.connections.push(target); }, disconnect() {} });
  let context;
  class Context {
    constructor() { context = this; this.sampleRate = 10; this.state = options.autoplayBlocked ? 'suspended' : 'running'; this.destination = node(); this.resumes = 0; this.suspends = 0; this.gains = []; this.mediaSources = []; }
    get currentTime() { return ms / 1000; }
    createGain() { const gain = { ...node(), gain: new Param() }; this.gains.push(gain); return gain; }
    createDynamicsCompressor() {
      return { ...node(), ...Object.fromEntries(['threshold', 'knee', 'ratio', 'attack', 'release'].map((name) => [name, { value: 0 }])) };
    }
    createBuffer(channels, frames) { return { getChannelData: () => new Float32Array(frames) }; }
    createMediaElementSource(el) { const source = node(); this.mediaSources.push({ el, source }); return source; }
    resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); }
    suspend() { this.suspends++; this.state = 'suspended'; return Promise.resolve(); }
  }
  const media = [];
  class Media {
    constructor(src) {
      this.src = src; this.loop = false; this.paused = true; this.ended = false;
      this.duration = 132.631587; this.time = 0; this.seeks = []; this.plays = 0; this.pauses = 0; this.loads = 0;
      this.listeners = new Map();
      media.push(this);
    }
    get currentTime() { return this.time; }
    set currentTime(value) { this.time = value; this.seeks.push(value); if (value < this.duration) this.ended = false; }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    emit(name) { this.listeners.get(name)?.(); }
    play() {
      this.plays++; this.paused = false;
      // A browser's autoplay rule: before a key, click or tap the sound stays suspended and a
      // player may not start.
      if (options.autoplayBlocked && context.state !== 'running') {
        this.paused = true;
        return Promise.reject(new DOMException('play() needs a user gesture', 'NotAllowedError'));
      }
      if (options.deferTrack && this.src.includes(options.deferTrack)) return new Promise((resolve, reject) => {
        this.begin = () => { this.paused = false; this.emit('playing'); resolve(); };
        this.fail = reject;
      });
      if (this.src.includes('/previews/')) {
        if (options.previewPlay === 'reject') return Promise.reject(new Error('Blocked or missing preview'));
        if (options.previewPlay === 'deferred') return new Promise((resolve, reject) => {
          this.begin = () => { this.paused = false; resolve(); };
          this.fail = reject;
        });
      }
      this.emit('playing');
      return Promise.resolve();
    }
    pause() { this.pauses++; this.paused = true; }
    load() { this.loads++; this.time = 0; this.emit('loadedmetadata'); }
  }
  const listeners = new Map();
  const doc = { hidden: false, addEventListener: (name, fn) => listeners.set(name, fn) };
  const manifest = {
    title: { file: 'sunroom-circuit.ogg', gapless: true },
    results: { file: 'stillwater-echo-guitar.ogg', gapless: true },
    forest: { file: 'wildfire-run.ogg', gapless: true },
    plain: 'plain-dungeon.mp3',
    ...options.manifest,
  };
  if (options.mp3) doc.createElement = () => ({
    volume: 1, canPlayType: type => type === 'audio/mpeg' ? 'probably' : '',
  });
  if (options.direct) {
    replace('requestAnimationFrame', fn => schedule(() => fn(ms), 16));
    replace('cancelAnimationFrame', id => timers.delete(id));
    replace('performance', { now: () => ms });
  }
  replace('window', options.direct ? {} : { AudioContext: Context });
  replace('document', doc);
  replace('Audio', Media);
  replace('location', { search: options.search || '' });
  if (options.menuOverride) replace('localStorage', { getItem: () => JSON.stringify(options.menuOverride) });
  const response = { ok: true, json: async () => manifest };
  let releaseManifest;
  const pending = options.deferManifest ? new Promise((resolve) => { releaseManifest = () => resolve(response); }) : Promise.resolve(response);
  replace('fetch', (url) => url.endsWith('tracks.json') ? pending : Promise.resolve({ ok: false }));
  const api = await import(`../public/js/engine/audio.js?music-playback-test=${++instance}`);
  await new Promise(setImmediate); // settle manifest fetch before any playback request
  if (options.init !== false) api.initAudio();
  // The playback and recovery scenarios use one long recording in every combat role; the
  // role-routing tests opt into the defaults.
  if (!options.roleDefaults) api.setMusicTracks({ battle: 'clockwork-charge', boss: 'clockwork-charge', crypt: 'clockwork-charge' });
  return { api, tick, get context() { return context; }, doc, media, wake: () => listeners.get('visibilitychange')?.(),
    repeating: () => [...timers.values()].filter((timer) => timer.repeat).length,
    finishManifest: async () => { releaseManifest?.(); await new Promise(setImmediate); } };
}

const combatManifest = Object.fromEntries(BATTLE.filter(track => track.file).map((track) => [track.piece, { file: track.file, gapless: true }]));
const fullManifest = Object.fromEntries(MUSIC_TRACKS.map(track => [track.piece, { file: track.file, gapless: true }]));

test('the debug menu audition still overrides the selected menu recording', async (t) => {
  const { api } = await player(t, { manifest: fullManifest, roleDefaults: true,
    search: '?' + DEBUG_FLAG, menuOverride: { file: 'found/arpegio.ogg', gain: .8 } });
  api.playMusic('title');
  assert.equal(api.musicState().piece, 'title');
  assert.equal(api.musicState().tracks.get('title').el.src, 'audio/music/menu/found/arpegio.ogg');
  api.setMusicTrack('menu', 'menu-guitar');
  assert.equal(api.musicState().piece, 'title');
});

test('a saved menu audition cannot override normal player music', async (t) => {
  const { api } = await player(t, { manifest: fullManifest, roleDefaults: true,
    menuOverride: { file: 'found/arpegio.ogg', gain: .8 } });
  api.playMusic('title');
  assert.equal(api.musicState().piece, 'music-through-the-gate');
});

test('four soundtrack roles have distinct defaults, and a role keeps only a track it offers', () => {
  assert.equal(new Set(Object.values(DEFAULT_MUSIC)).size, 4);
  assert.deepEqual(normalizeMusicTracks(), DEFAULT_MUSIC);
  assert.deepEqual(normalizeMusicTracks({ battle: 'steel-tread' }), { ...DEFAULT_MUSIC, battle: 'steel-tread' });
  assert.deepEqual(normalizeMusicTracks({ menu: 'steel-tread', boss: 'fairy-battles', crypt: '__proto__' }),
    { ...DEFAULT_MUSIC, boss: 'fairy-battles' });
});

test('the original score follows the map, boss and dungeon tier without restarting a repeated cue', async (t) => {
  const { api, tick } = await player(t, { manifest: fullManifest, roleDefaults: true });
  const expected = { title: 'music-through-the-gate', village: 'music-fox-and-firkin', desert: 'combat-saltwind', frozen: 'combat-diamond-dust',
    meadow: 'combat-bramble-jam', hell: 'combat-all-teeth', forest: 'combat-outfox',
    boss: 'combat-bull-rush', crypt: 'combat-bellwether' };
  let previous;
  for (const [cue, piece] of Object.entries(expected)) {
    if (cue === 'boss') { api.cutToMusic(cue, .4); tick(400); }
    else api.playMusic(cue);
    tick(1000);
    assert.equal(api.musicState().piece, piece);
    const current = api.musicState().tracks.get(piece).el;
    assert.equal(current.paused, false);
    if (previous) assert.equal(previous.paused, true);
    previous = current;
  }
  previous.currentTime = 42;
  const plays = previous.plays;
  api.playMusic('dungeon-crypt');
  assert.equal(previous.plays, plays);
  assert.equal(previous.currentTime, 42);
  api.playMusic('dungeon-catacombs'); tick(1000);
  assert.equal(api.musicState().piece, 'combat-underfoot');
  api.playMusic('dungeon-inferno'); tick(1000);
  assert.equal(api.musicState().piece, 'combat-sulphur-road');
  api.playMusic('forest'); tick(1000);
  assert.equal(api.musicState().piece, expected.forest);
  assert.equal(previous.paused, true);
});

test('each boss loads only its recording and retains the stage through previews and song changes', async t => {
  const { api, tick, media } = await player(t, { manifest: fullManifest, roleDefaults: true });
  for (const [stage, id] of [[3, 'sky-hunt'], [1, 'bull-rush'], [2, 'wingclap']]) {
    api.playMusic('forest'); tick(1000);
    api.primeMusic('boss', stage);
    const player = api.musicState().tracks.get('combat-' + id);
    assert.ok(player && player.el.paused);
    assert.equal(api.currentMusicTrack().id, 'outfox');
    api.cutToMusic('boss', .4, stage); tick(399);
    assert.ok(player.el.paused);
    tick(1);
    assert.equal(api.currentMusicTrack().id, id);
    assert.equal(player.el.currentTime, 0);
    player.el.currentTime = 18;
    api.previewMusicTrack(DEFAULT_MUSIC.boss);
    assert.equal(media.at(-1).src, 'audio/music/fang-and-feather/previews/' + id + '-10s.ogg?mix=' + SCORE_VERSION);
    api.stopMusicPreview(); tick(1000);
    assert.equal(player.el.currentTime, 18);
    api.setMusicTrack('boss', 'steel-tread'); tick(1000);
    api.setMusicTrack('boss', DEFAULT_MUSIC.boss); tick(1000);
    assert.equal(api.currentMusicTrack().id, id);
  }
});

test('repeat runs enter later on a downbeat while returns, bosses and pinned songs retain their timings', async t => {
  const { api, tick } = await player(t, { manifest: fullManifest, roleDefaults: true });
  for (const bar of [0, 24, 80, 0]) {
    api.playMusic('forest', { fresh: true });
    tick(1000);
    const song = api.musicState().tracks.get('combat-outfox');
    assert.equal(song.el.currentTime, bar * 240 / 164);
    song.el.currentTime = 87;
    api.playMusic('boss');
    tick(1000);
    assert.equal(api.musicState().tracks.get('combat-bull-rush').el.currentTime, 0);
    api.playMusic('forest', { resume: true });
    tick(1000);
    assert.equal(song.el.currentTime, 87);
    api.playMusic('results');
    tick(1000);
  }
  api.setMusicTrack('battle', 'outfox');
  api.playMusic('forest', { fresh: true });
  tick(1000);
  assert.equal(api.musicState().tracks.get('combat-outfox').el.currentTime, 0);
});

test('each Watchfire boss has its own downbeat, even when only the last one spawns', async t => {
  const { api, tick } = await player(t, { manifest: fullManifest, roleDefaults: true });
  api.setMusicTrack('boss', 'crown-of-cinders');
  const piece = 'combat-crown-of-cinders';
  for (const [stage, bars] of [[3, 64], [1, 0], [2, 40]]) {
    api.playMusic('forest');
    tick(1500);
    api.primeMusic('boss');
    api.cutToMusic('boss', .4, stage);
    tick(399);
    const boss = api.musicState().tracks.get(piece);
    assert.equal(boss.el.paused, true);
    tick(1);
    assert.equal(boss.el.currentTime, bars * 240 / 180);
    assert.equal(boss.playing, true);
    if (bars) {
      // A seek into a ringing chord needs a tiny attack to avoid a click.
      const [start, last] = boss.gain.gain.events.slice(-2);
      assert.equal(last[0], 'ramp');
      assert.ok(Math.abs(last[2] - start[2] - .008) < 1e-6);
    }
    boss.el.currentTime += 2;
    api.cutToMusic('boss', .4, 3); // overlapping fights keep one advancing performance
    tick(600);
    assert.equal(boss.el.currentTime, bars * 240 / 180 + 2);
  }
  api.playMusic('forest');
  tick(1500);
  api.setMusicTrack('boss', 'boss-battle-2');
  api.cutToMusic('boss', .4, 3);
  tick(400);
  const other = api.musicState().tracks.get('combat-boss-battle-2');
  assert.equal(other.el.currentTime, 0, 'short custom songs never receive offsets written for the score');
});

test('editing a different role does not interrupt playback; a confirmed menu preview applies its own choice', async (t) => {
  const { api, tick, media } = await player(t, { manifest: fullManifest, roleDefaults: true });
  api.playMusic('title'); const harp = media[0]; harp.currentTime = 24;
  api.setMusicTrack('boss', 'boss-battle-6');
  assert.equal(media.length, 1);
  assert.equal(harp.currentTime, 24);
  api.previewMusicTrack('menu-guitar');
  api.setMusicTrack('menu', 'menu-guitar');
  await Promise.resolve();
  assert.equal(api.musicState().piece, 'music-through-the-gate');
  assert.equal(media[2].paused, true);
  api.stopMusicPreview(); tick(1000);
  assert.equal(api.musicState().piece, 'music-menu-guitar');
  assert.equal(harp.paused, true);
  assert.equal(media[2].paused, false);
  api.playMusic('boss'); tick(1000);
  assert.equal(api.musicState().piece, 'combat-boss-battle-6');
  assert.equal(api.musicState().musicTracks.battle, DEFAULT_MUSIC.battle);
});

test('combat music settings accept the expanded published choices and default to map themes', () => {
  assert.equal(BATTLE.length, 35);
  assert.equal(DEFAULT_MUSIC.battle, 'by-map');
  for (const track of BATTLE) assert.equal(normalizeMusicTrack(track.id, 'battle'), track.id);
  for (const stale of [undefined, null, '', 'old-song', '__proto__', { id: 'spark-rush' }, 'menu-harp']) {
    assert.equal(normalizeMusicTrack(stale, 'battle'), DEFAULT_MUSIC.battle);
  }
});

test('a selected long recording streams alone and continues through bosses and dungeon floors', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  assert.equal(media.length, 0, 'the catalog does not preload the long recordings');
  api.playMusic('forest');
  const state = api.musicState(), track = state.tracks.get('combat-clockwork-charge');
  assert.equal(state.musicTracks.battle, 'clockwork-charge');
  assert.equal(state.piece, 'combat-clockwork-charge');
  assert.equal(media.length, 1, 'one player for the piece');
  const el = track.el;
  el.duration = 900;
  el.currentTime = 147;
  assert.equal(el.src, 'audio/music/combat/clockwork-charge-15m.mp3');
  assert.equal(el.preload, 'metadata');
  assert.equal(el.loop, true);
  const seeks = el.seeks.length;
  api.playMusic('boss');
  api.cutToMusic('boss', .4);
  api.playMusic('dungeon-crypt');
  api.playMusic('dungeon-catacombs');
  api.playMusic('dungeon-inferno');
  api.playMusic('crypt');
  api.playMusic('forest');
  tick(2000);
  assert.equal(media.length, 1);
  assert.equal(el.currentTime, 147);
  assert.equal(el.seeks.length, seeks);
  assert.equal(el.plays, 1, 'a combat cue transition must not restart the 15-minute performance');
  assert.equal(track.playing, true);
});

test('choosing music in a menu leaves the menu playing, and changing an active choice crossfades', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.playMusic('title');
  const title = api.musicState().tracks.get('title');
  title.el.currentTime = 30;
  assert.equal(api.setMusicTrack('battle', 'lantern-guard'), 'lantern-guard');
  assert.equal(api.musicState().piece, 'title');
  assert.equal(title.el.currentTime, 30);
  assert.equal(media.length, 1);
  api.playMusic('forest');
  const lantern = api.musicState().tracks.get('combat-lantern-guard');
  assert.equal(lantern.el.src, 'audio/music/combat/lantern-guard-v2-15m.mp3');
  api.setMusicTrack('battle', 'spark-rush');
  const spark = api.musicState().tracks.get('combat-spark-rush');
  assert.equal(api.musicState().piece, 'combat-spark-rush');
  assert.equal(spark.el.src, 'audio/music/combat/spark-rush-15m.mp3');
  tick(950);
  assert.equal(lantern.el.paused, true);
  assert.equal(spark.el.paused, false);
  assert.equal(api.setMusicTrack('battle', 'stale-choice'), DEFAULT_MUSIC.battle);
  assert.equal(api.musicState().piece, 'combat-outfox');
  api.playMusic('results');
  assert.equal(api.musicState().piece, 'results');
});

test('a victory falls back to the original results cue with a cached pre-Watchfire manifest', async t => {
  const { api, tick } = await player(t);
  api.playMusic('victory');
  tick(1000);
  assert.equal(api.musicState().piece, 'results');
  assert.equal(api.musicState().tracks.get('results').el.paused, false);
});

test('the boss can arrive on a slow link without silencing the map or rewinding it on return', async t => {
  const { api, tick, context } = await player(t, { manifest: fullManifest, roleDefaults: true, deferTrack: 'bull-rush' });
  api.playMusic('forest');
  tick(1000);
  const tracks = api.musicState().tracks;
  const map = tracks.get('combat-outfox');
  map.el.currentTime = 41;
  const seeks = map.el.seeks.length, start = context.currentTime;
  api.cutToMusic('boss', .4);
  tick(4500);
  const boss = tracks.get('combat-bull-rush');
  assert.equal(map.el.paused, false);
  assert.deepEqual(map.gain.gain.events.at(-1), ['ramp', map.level, start + .4 + .35]);
  boss.el.begin();
  await Promise.resolve();
  tick(200);
  assert.equal(map.el.paused, true);
  assert.equal(boss.el.paused, false);
  api.playMusic('forest', { resume: true, fade: 2 });
  tick(2100);
  assert.equal(map.el.currentTime, 41);
  assert.equal(map.el.seeks.length, seeks);
  assert.equal(map.el.paused, false);
  assert.equal(boss.el.paused, true);

  api.playMusic('crypt');
  tick(1200);
  api.playMusic('forest', { resume: true });
  assert.equal(map.el.currentTime, 41);
  api.playMusic('title');
  tick(1200);
  api.playMusic('forest');
  assert.equal(map.el.currentTime, 0, 'a new run starts at the beginning');
});

test('the country selection streams its own file and survives combat cue changes', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.setMusicTrack('battle', 'dusty-trail-stampede');
  api.setMusicTrack('boss', 'dusty-trail-stampede');
  api.setMusicTrack('crypt', 'dusty-trail-stampede');
  api.playMusic('forest');
  const state = api.musicState(), track = state.tracks.get('combat-dusty-trail-stampede');
  assert.equal(state.musicTracks.battle, 'dusty-trail-stampede');
  assert.equal(media.length, 1, 'one player for the piece');
  const el = track.el;
  el.duration = 900;
  el.currentTime = 287;
  assert.equal(el.src, 'audio/music/combat/dusty-trail-stampede-steel-15m.mp3');
  assert.equal(el.loop, true);
  api.cutToMusic('boss', .4);
  api.playMusic('dungeon-crypt');
  tick(2000);
  assert.equal(media.length, 1);
  assert.equal(el.currentTime, 287);
  assert.equal(el.plays, 1);
  assert.equal(track.playing, true);
});

test('changing songs keeps the current recording audible until the replacement actually plays', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest, deferTrack: 'steel-tread-v2' });
  api.playMusic('forest');
  const old = api.musicState().tracks.get('combat-clockwork-charge');
  api.setMusicTrack('battle', 'steel-tread');
  const replacement = api.musicState().tracks.get('combat-steel-tread');
  tick(4000);
  assert.equal(old.playing, true, 'a slow download must not fade away the old recording');
  assert.equal(media[0].paused, false);
  assert.equal(replacement.gain.gain.value, 0);
  media[1].begin(); await Promise.resolve();
  assert.equal(old.playing, false, 'the crossfade starts only once the new file plays');
  assert.equal(replacement.playing, true);
  tick(950);
  assert.equal(media[0].paused, true);
  assert.equal(media[1].paused, false);
});

test('late readiness from a superseded or stopped song cannot interrupt the current choice', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest, deferTrack: 'steel-tread-v2' });
  api.playMusic('forest');
  api.setMusicTrack('battle', 'steel-tread');
  const abandoned = media[1];
  api.setMusicTrack('battle', 'neon-motor');
  tick(1000);
  abandoned.begin(); await Promise.resolve();
  assert.equal(api.musicState().piece, 'combat-neon-motor');
  assert.equal(abandoned.paused, true);
  assert.equal(media[2].paused, false);
  api.setMusicTrack('battle', 'steel-tread');
  api.stopMusic();
  abandoned.begin(); await Promise.resolve();
  tick(1000);
  assert.ok(media.every((el) => el.paused));
});

test('returning to the audible song while its replacement loads preserves its position and volume', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest, deferTrack: 'steel-tread-v2' });
  api.playMusic('forest');
  const original = media[0], track = api.musicState().tracks.get('combat-clockwork-charge');
  original.currentTime = 143;
  const gainEvents = track.gain.gain.events.length;
  api.setMusicTrack('battle', 'steel-tread'); tick(500);
  api.setMusicTrack('battle', 'clockwork-charge');
  assert.equal(original.currentTime, 143);
  assert.equal(original.plays, 1);
  assert.equal(track.gain.gain.events.length, gainEvents, 'returning must not mute the song');
  media[1].begin(); await Promise.resolve(); tick(1000);
  assert.equal(media[1].paused, true);
  assert.equal(original.paused, false);
  assert.equal(api.musicState().piece, 'combat-clockwork-charge');
});

test('a failed replacement leaves the previous song playing and can be requested again', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest, deferTrack: 'steel-tread-v2' });
  api.playMusic('forest');
  api.setMusicTrack('battle', 'steel-tread');
  media[1].fail(new Error('Playback blocked')); await Promise.resolve();
  tick(2000);
  assert.equal(media[0].paused, false);
  api.playMusic('forest');
  assert.equal(media[1].plays, 2);
  media[1].begin(); await Promise.resolve();
  tick(950);
  assert.equal(media[0].paused, true);
});

test('network error recovery resumes the current phrase instead of replaying the opening', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.setMusicTrack('battle', 'steel-tread'); api.playMusic('forest');
  const el = media[0]; el.currentTime = 127.5;
  el.emit('error');
  tick(999);
  assert.equal(el.loads, 0);
  tick(1);
  assert.equal(el.loads, 1);
  assert.equal(el.currentTime, 127.5, 'reload must restore position after metadata');
  assert.equal(el.plays, 2);
  el.emit('error'); tick(2000);
  el.emit('error'); tick(3000);
  el.emit('error'); tick(4000);
  assert.equal(el.loads, 3, 'a broken recording has bounded retries');
});

test('changing or stopping a song cancels its pending network retry and ignores late errors', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.playMusic('forest'); const old = media[0];
  old.currentTime = 60; old.emit('error');
  api.setMusicTrack('battle', 'steel-tread');
  tick(1500); old.emit('error'); tick(5000);
  assert.equal(old.loads, 0);
  assert.equal(old.paused, true);
  const current = media[1]; current.emit('error');
  api.stopMusic(); tick(5000);
  assert.equal(current.loads, 0);
  assert.equal(current.paused, true);
});

test('exhausted loading retries leave the old song audible and permit a later combat cue to retry', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest, deferTrack: 'steel-tread-v2' });
  api.playMusic('forest'); api.setMusicTrack('battle', 'steel-tread');
  const failed = media[1], track = api.musicState().tracks.get('combat-steel-tread');
  for (let attempt = 1; attempt <= 4; attempt++) { failed.emit('error'); tick(attempt * 1000); }
  assert.equal(failed.loads, 3);
  assert.equal(track.playing, false);
  assert.equal(track.pendingStart, null);
  assert.equal(media[0].paused, false);
  api.playMusic('forest');
  assert.equal(failed.plays, 5, 'a later cue makes a fresh attempt rather than accepting a stuck flag');
  failed.begin(); await Promise.resolve(); tick(950);
  assert.equal(failed.paused, false);
  assert.equal(media[0].paused, true);
});

test('a choice made before audio unlock and a late manifest starts only the chosen combat file', async (t) => {
  const { api, media, finishManifest } = await player(t, { manifest: combatManifest, deferManifest: true, init: false });
  api.setMusicTrack('battle', 'spark-rush');
  api.playMusic('forest');
  assert.equal(media.length, 0);
  await finishManifest();
  assert.equal(api.musicState().piece, 'combat-spark-rush');
  assert.equal(media.length, 0, 'manifest arrival must not unlock audio itself');
  api.initAudio();
  assert.equal(media.length, 1);
  assert.equal(media[0].src, 'audio/music/combat/spark-rush-15m.mp3');
  assert.equal(media[0].plays, 1);
});

test('a late manifest recovers the selected music for a waiting run', async (t) => {
  const { api, media, finishManifest } = await player(t, { manifest: combatManifest, deferManifest: true });
  api.setMusicTrack('crypt', 'lantern-guard');
  api.playMusic('dungeon-crypt');
  assert.equal(media.length, 0);
  await finishManifest();
  assert.equal(media.length, 1);
  assert.equal(api.musicState().piece, 'combat-lantern-guard');
  api.stopMusic();
  assert.equal(api.musicState().requestedPiece, null);
});

test('a late manifest cannot revive music stopped before it arrived', async (t) => {
  const { api, media, finishManifest } = await player(t, { manifest: combatManifest, deferManifest: true });
  api.playMusic('forest');
  api.stopMusic();
  await finishManifest();
  assert.equal(media.length, 0);
  assert.equal(api.musicState().piece, null);
  assert.equal(api.musicState().requestedPiece, null);
});

test('a piece loops on one native player, and nothing seeks it near its seam', async (t) => {
  const { api, tick, media, repeating } = await player(t);
  api.playMusic('forest');
  const el = api.musicState().tracks.get('forest').el;
  assert.equal(media.length, 1, 'one player for the piece');
  assert.equal(repeating(), 0, 'no timer watches the loop');
  assert.equal(el.loop, true);
  assert.equal(el.currentTime, 0);
  assert.equal(el.plays, 1);
  assert.equal(el.src, 'audio/music/wildfire-run.ogg');
  for (const remaining of [.09, .03, .001]) {
    el.currentTime = el.duration - remaining;
    const seeks = el.seeks.length;
    tick(100);
    assert.equal(el.currentTime, el.duration - remaining, 'the loop plays to its own end');
    assert.equal(el.seeks.length, seeks, 'no seek at the seam');
    assert.equal(el.plays, 1);
  }
});

test('a piece listed by its file name alone loops on one native player too', async (t) => {
  const { api, tick, media } = await player(t);
  api.playMusic('plain');
  const el = api.musicState().tracks.get('plain').el;
  assert.equal(el.src, 'audio/music/plain-dungeon.mp3');
  assert.equal(el.loop, true);
  el.currentTime = el.duration - .08;
  tick(200);
  assert.equal(media.length, 1, 'no second player to hand the loop to');
  assert.equal(el.currentTime, el.duration - .08);
  assert.equal(el.plays, 1);
  assert.equal(el.paused, false);
});

test('results keep playing until title is requested, then fade and pause', async (t) => {
  const { api, tick, context } = await player(t);
  api.playMusic('results');
  const results = api.musicState().tracks.get('results');
  const el = results.el;
  el.currentTime = 48;
  api.playMusic('results');
  tick(5000);
  assert.equal(el.currentTime, 48, 'reopening results does not restart its music');
  assert.equal(el.plays, 1);
  const transitionTime = context.currentTime;
  api.playMusic('title');
  const state = api.musicState(), title = state.tracks.get('title');
  assert.equal(state.piece, 'title');
  assert.equal(results.playing, false);
  assert.equal(title.playing, true);
  assert.equal(title.el.loop, true);
  assert.equal(title.el.currentTime, 0);
  assert.deepEqual(results.gain.gain.events.at(-1), ['ramp', 0, transitionTime + .9]);
  tick(949);
  assert.equal(el.paused, false, 'the old track remains available during its crossfade');
  tick(1);
  assert.equal(el.paused, true, 'the old player is stopped after its fade');
  assert.equal(title.el.paused, false);
});

test('a change of scene keeps equal power through the centre of the musical crossfade', async (t) => {
  const { api, tick } = await player(t);
  api.playMusic('results');
  const tracks = api.musicState().tracks, out = tracks.get('results');
  tick(1000);
  out.gain.gain.value = out.level; // this stand-in records ramps but does not run them
  api.playMusic('title');
  const into = tracks.get('title');
  const ramps = track => track.gain.gain.events.filter(e => e[0] === 'ramp' && e[2] > 1);
  const a = ramps(out), b = ramps(into);
  assert.equal(a.length, b.length);
  assert.ok(a.length > 1 && a.some(e => e[2] === 1.45));
  for (const [i, [, level, at]] of a.entries()) {
    assert.equal(at, b[i][2]);
    assert.ok(Math.abs((level / out.level) ** 2 + (b[i][1] / into.level) ** 2 - 1) < 1e-8);
  }
});

test('returning to a native track cancels its pending fade-stop', async (t) => {
  const { api, tick } = await player(t);
  api.playMusic('results');
  const results = api.musicState().tracks.get('results');
  api.playMusic('title');
  tick(500);
  api.playMusic('results');
  tick(500);
  assert.equal(results.playing, true);
  assert.equal(results.el.paused, false, 'an obsolete results fade must not pause its new playback');
  tick(500);
  assert.equal(api.musicState().tracks.get('title').el.paused, true);
});

test('native ended and visibility recovery restart at zero safely, but never revive stopped music', async (t) => {
  const { api, context, doc, wake, media } = await player(t);
  api.playMusic('results');
  const track = api.musicState().tracks.get('results'), el = track.el;
  el.currentTime = el.duration; el.ended = true; el.paused = true;
  assert.doesNotThrow(() => el.emit('ended'));
  assert.equal(el.currentTime, 0);
  assert.equal(el.plays, 2);
  assert.equal(media.length, 1, 'one player for the piece');
  el.currentTime = 37; el.paused = true; context.state = 'suspended';
  doc.hidden = true; wake();
  assert.equal(context.resumes, 0, 'a hidden document stays suspended');
  doc.hidden = false; wake();
  assert.equal(context.resumes, 1);
  assert.equal(el.currentTime, 37, 'ordinary visibility recovery resumes the current phrase');
  assert.equal(el.plays, 3);
  el.currentTime = el.duration; el.ended = true; el.paused = true;
  assert.doesNotThrow(wake);
  assert.equal(el.currentTime, 0, 'an ended native player recovers from the exact start');
  assert.equal(el.plays, 4);
  api.stopMusic();
  el.currentTime = el.duration; el.ended = true; el.paused = true;
  el.emit('ended'); wake();
  assert.equal(el.plays, 4, 'stopped music cannot restart from an ended or visibility callback');
});

// Out of sight the run pauses (input.js away), and the sound with it: the music's player pauses
// and the context is suspended; back in sight, the piece plays on from the bar where it stopped.
test('a hidden page goes quiet, and comes back where its music stopped', async (t) => {
  const { api, context, doc, wake } = await player(t);
  api.playMusic('plain');
  const track = api.musicState().tracks.get('plain'), a = track.el;
  a.currentTime = 50;
  doc.hidden = true; wake();
  assert.equal(a.paused, true, 'the piece heard is paused');
  assert.equal(context.suspends, 1);
  assert.equal(context.state, 'suspended');
  assert.equal(context.resumes, 0);
  doc.hidden = false; wake();
  assert.equal(context.resumes, 1);
  assert.equal(a.paused, false);
  assert.equal(a.plays, 2);
  assert.equal(a.currentTime, 50, 'it plays on from where it stopped');
  assert.equal(track.playing, true);
  // A browser that would not restart it from the tab being shown: the next key or click does.
  a.paused = true;
  api.initAudio();
  assert.equal(a.plays, 3);
  assert.equal(a.currentTime, 50);
});

test('a piece still loading when the page is hidden is left to start', async (t) => {
  const { api, doc, wake, media } = await player(t, { manifest: combatManifest, deferTrack: 'steel-tread-v2' });
  api.playMusic('forest');
  api.setMusicTrack('battle', 'steel-tread');
  const heard = media[0], loading = media[1];
  doc.hidden = true; wake();
  assert.equal(heard.paused, true, 'the piece heard stops');
  assert.equal(loading.pauses, 0, 'pausing a piece still loading would fail its start');
  loading.begin(); await Promise.resolve();
  doc.hidden = false; wake();
  assert.equal(api.musicState().piece, 'combat-steel-tread');
  assert.equal(api.musicState().tracks.get('combat-steel-tread').playing, true);
  assert.equal(loading.paused, false);
});

test('a hide and a show at once still wake the sound', async (t) => {
  const { api, context, doc, wake } = await player(t);
  api.playMusic('results');
  const el = api.musicState().tracks.get('results').el;
  // The suspend has not landed: the state still reads 'running' when the page is shown again.
  context.suspend = function () { this.suspends++; return Promise.resolve(); };
  doc.hidden = true; wake();
  assert.equal(context.suspends, 1);
  assert.equal(context.state, 'running');
  doc.hidden = false; wake();
  assert.equal(context.resumes, 1, 'resumed although the state still read running');
  assert.equal(el.paused, false);
  assert.equal(el.plays, 2);
});

test('a preview plays only its short middle excerpt for ten seconds and restores the menu without restarting it', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.playMusic('title');
  const title = media[0]; title.currentTime = 72;
  api.previewMusicTrack('steel-tread');
  await Promise.resolve();
  const excerpt = media[1];
  assert.equal(excerpt.src, 'audio/music/combat/previews/steel-tread-10s.mp3');
  assert.equal(excerpt.loop, false);
  assert.equal(excerpt.currentTime, 0);
  assert.equal(media.length, 2, 'browsing does not load any full combat recordings');
  assert.deepEqual(api.musicPreview(), { id: 'steel-tread', recording: 'steel-tread', playing: true, seconds: 10, sourceStart: 445 });
  assert.equal(api.musicState().backgroundGain, 0);
  assert.equal(api.musicState().piece, 'title');
  tick(9999);
  assert.equal(excerpt.paused, false);
  tick(1);
  assert.equal(excerpt.paused, true);
  assert.equal(api.musicPreview(), null);
  assert.equal(api.musicState().backgroundGain, 1);
  assert.equal(title.currentTime, 72);
  assert.equal(title.plays, 1);
});

test('confirmed combat choices buffer silently during the preview, then start the selected full recording', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.playMusic('forest');
  const old = media[0]; old.currentTime = 283;
  api.previewMusicTrack('bootheel-loop');
  api.setMusicTrack('battle', 'bootheel-loop');
  await Promise.resolve();
  assert.equal(api.musicState().piece, 'combat-clockwork-charge');
  assert.equal(api.musicState().musicTracks.battle, 'bootheel-loop');
  assert.equal(media.length, 3, 'confirmation starts buffering the selected full recording');
  assert.equal(media[2].preload, 'auto');
  assert.equal(media[2].paused, true, 'the full recording stays silent during the excerpt');
  assert.equal(media[2].plays, 0);
  tick(10000);
  assert.equal(api.musicState().piece, 'combat-bootheel-loop');
  assert.equal(media.length, 3);
  assert.equal(media[2].src, 'audio/music/combat/bootheel-loop-steel-15m.mp3');
  assert.equal(media[2].currentTime, 0);
  tick(300);
  assert.equal(old.paused, true);
});

test('browsing a different track without confirming it restores the existing combat recording and position', async (t) => {
  const { api, media } = await player(t, { manifest: combatManifest });
  api.playMusic('forest');
  const original = media[0]; original.currentTime = 164;
  api.previewMusicTrack('neon-motor');
  await Promise.resolve();
  api.stopMusicPreview();
  assert.equal(api.musicState().musicTracks.battle, 'clockwork-charge');
  assert.equal(api.musicState().piece, 'combat-clockwork-charge');
  assert.equal(original.currentTime, 164);
  assert.equal(original.plays, 1);
  assert.equal(api.musicState().backgroundGain, 1);
});

test('rapid previews replace each other and stale playing or ended callbacks cannot revive an old excerpt', async (t) => {
  const { api, tick, media } = await player(t, { previewPlay: 'deferred' });
  api.previewMusicTrack('steel-tread');
  const old = media[0];
  api.previewMusicTrack('neon-motor');
  const current = media[1];
  assert.equal(old.paused, true);
  old.begin(); old.emit('playing'); old.emit('ended');
  await Promise.resolve();
  assert.equal(old.paused, true);
  assert.equal(api.musicPreview().id, 'neon-motor');
  assert.equal(api.musicState().backgroundGain, 1, 'a stale callback cannot mute the music while loading');
  current.begin(); await Promise.resolve();
  assert.equal(api.musicState().backgroundGain, 0);
  tick(5000);
  api.previewMusicTrack('neon-motor');
  assert.equal(media.length, 2, 'drawing the same focused option does not restart it');
  tick(5000);
  assert.equal(api.musicPreview(), null);
  assert.equal(current.paused, true);
});

test('the ten-second limit starts with actual playback, not the initial loading request', async (t) => {
  const { api, tick, media } = await player(t, { previewPlay: 'deferred' });
  api.previewMusicTrack('lantern-guard');
  const excerpt = media[0];
  tick(4000);
  assert.equal(api.musicPreview().playing, false);
  excerpt.begin(); await Promise.resolve();
  tick(9999);
  assert.equal(api.musicPreview().playing, true);
  tick(1);
  assert.equal(api.musicPreview(), null);
});

test('preview failure and missing-media errors restore music, and obsolete failure callbacks do not stop a new preview', async (t) => {
  const { api, media } = await player(t, { previewPlay: 'deferred' });
  api.playMusic('title');
  api.previewMusicTrack('steel-tread');
  const old = media[1];
  api.previewMusicTrack('neon-motor');
  const current = media[2];
  old.fail(new Error('Late failed request')); await Promise.resolve();
  assert.equal(api.musicPreview().id, 'neon-motor');
  current.emit('error');
  assert.equal(api.musicPreview(), null);
  assert.equal(api.musicState().backgroundGain, 1);
  assert.equal(api.musicState().piece, 'title');
  assert.equal(media[0].plays, 1);
});

test('buffering does not consume the remaining preview, and playback resumes with only its remaining seconds', async (t) => {
  const { api, tick, media } = await player(t);
  api.previewMusicTrack('neon-motor'); await Promise.resolve();
  const excerpt = media[0];
  excerpt.currentTime = 4;
  tick(4000); excerpt.emit('waiting');
  tick(8000);
  assert.equal(api.musicState().backgroundGain, 1, 'music recovers during buffering');
  assert.equal(api.musicPreview().playing, false);
  excerpt.emit('playing');
  assert.equal(api.musicState().backgroundGain, 0);
  tick(5999);
  assert.equal(api.musicPreview().playing, true);
  tick(1);
  assert.equal(api.musicPreview(), null);
});

test('a request that never starts times out safely and its late play resolution stays silent', async (t) => {
  const { api, tick, media } = await player(t, { previewPlay: 'deferred' });
  api.previewMusicTrack('spark-rush');
  const excerpt = media[0];
  tick(15000);
  assert.equal(api.musicPreview(), null);
  assert.equal(api.musicState().backgroundGain, 1);
  excerpt.begin(); await Promise.resolve();
  assert.equal(excerpt.paused, true);
});

test('previews share the music volume bus while leaving sound effects alone', async (t) => {
  const { api, context, media } = await player(t);
  api.setVolumes(.4, .7);
  api.previewMusicTrack('steel-tread'); await Promise.resolve();
  const source = context.mediaSources.find((entry) => entry.el === media[0]).source;
  const gain = source.connections[0], musicBus = gain.connections[0];
  assert.equal(musicBus, context.gains[2]);
  assert.equal(musicBus.gain.value, .2);
  assert.equal(context.gains[1].gain.value, .7 * .8);
  api.setVolumes(0, .7);
  assert.equal(musicBus.gain.value, 0);
  api.stopMusicPreview();
  assert.equal(musicBus.gain.value, 0, 'ending a preview cannot undo a silenced music volume');
  api.setVolumes(.4, .7);
  assert.equal(musicBus.gain.value, .2);
});

test('real game cues cancel previews immediately and no timer changes the new playback later', async (t) => {
  const { api, tick, media } = await player(t, { manifest: combatManifest });
  api.previewMusicTrack('steel-tread'); await Promise.resolve();
  api.setMusicTrack('battle', 'steel-tread');
  api.playMusic('forest');
  assert.equal(api.musicPreview(), null);
  assert.equal(media[0].paused, true);
  assert.equal(api.musicState().piece, 'combat-steel-tread');
  tick(12000);
  assert.equal(api.musicState().piece, 'combat-steel-tread');
  for (const action of [() => api.cutToMusic('boss'), () => api.stopMusic()]) {
    api.previewMusicTrack('lantern-guard'); await Promise.resolve();
    action();
    assert.equal(api.musicPreview(), null);
    assert.equal(api.musicState().backgroundGain, 1);
  }
});

test('preview before audio unlock and a late manifest never starts a full recording until audition ends', async (t) => {
  const { api, media, finishManifest } = await player(t, { manifest: combatManifest, deferManifest: true, init: false });
  api.playMusic('forest');
  api.previewMusicTrack('steel-tread');
  api.setMusicTrack('battle', 'steel-tread');
  await Promise.resolve();
  assert.equal(media.length, 1);
  assert.equal(media[0].src, 'audio/music/combat/previews/steel-tread-10s.mp3');
  await finishManifest();
  api.initAudio();
  assert.equal(media.length, 1, 'manifest arrival/unlock leaves the preview in control');
  api.stopMusicPreview();
  assert.equal(media.length, 2);
  assert.equal(api.musicState().piece, 'combat-steel-tread');
});

// A boss stirring (Game.bossStir) or a Dungeon Run's guardian asleep on its floor (Game.spawnBoss):
// the boss piece starts loading then, so the cut's slam lands on time on a hosted page, and nothing
// that plays is touched (the review of 22 November 2026, AU-12).
test('the boss piece is primed while the boss stirs, without a sound or a second load', async (t) => {
  const { api, tick } = await player(t, { manifest: fullManifest, roleDefaults: true });
  api.playMusic('forest');
  tick(1000);
  api.primeMusic('boss');
  const boss = api.musicState().tracks.get('combat-bull-rush');
  assert.ok(boss, 'its player is made');
  assert.equal(boss.playing, false);
  const el = boss.el;
  assert.equal(el.preload, 'auto');
  assert.equal(el.loads, 1);
  assert.equal(el.plays, 0, 'not heard');
  assert.equal(api.musicState().piece, 'combat-outfox', 'the night\'s piece plays on');
  assert.equal(api.musicState().tracks.get('combat-outfox').playing, true);
  api.primeMusic('boss');
  assert.equal(el.loads, 1, 'primed once');
  api.cutToMusic('boss', .4);
  tick(400);
  assert.equal(api.musicState().piece, 'combat-bull-rush');
  assert.equal(boss.playing, true);
  assert.equal(el.loads, 1, 'the cut does not load it again');
});

test('nothing is primed before the sound is on', async (t) => {
  const { api, media } = await player(t, { manifest: fullManifest, roleDefaults: true, init: false });
  api.primeMusic('boss');
  assert.equal(media.length, 0);
});

// A pad's press is no gesture to a browser: on the title screen it starts the sound from the frame
// loop, and the browser refuses the music. The first key, click or tap starts the piece still wanted.
test('music the browser refused before a gesture starts at the first key, click or tap', async (t) => {
  const harness = await player(t, { init: false, autoplayBlocked: true }), { api } = harness;
  api.initAudio();
  api.playMusic('title');
  await new Promise(setImmediate);
  const track = api.musicState().tracks.get(api.musicState().piece), el = track.el;
  assert.equal(el.plays, 1);
  assert.equal(track.playing, false, 'refused');
  api.initAudio();
  assert.equal(harness.context.state, 'running');
  assert.equal(el.plays, 2, 'started again at the gesture');
  assert.equal(track.playing, true);
  await new Promise(setImmediate);
  api.initAudio();
  assert.equal(el.plays, 2, 'a piece playing is not started over');
  assert.equal(track.playing, true);
});

test('a gesture does not revive a refused piece no longer wanted', async (t) => {
  const blocked = await player(t, { init: false, autoplayBlocked: true });
  blocked.api.initAudio();
  blocked.api.playMusic('title');
  await new Promise(setImmediate);
  const title = blocked.api.musicState().tracks.get(blocked.api.musicState().piece).el;
  blocked.api.stopMusic();
  blocked.api.initAudio();
  assert.equal(title.plays, 1, 'stopped before the gesture: it stays off');
});

test('the trial preview follows its destination and confirmation loads the active floor, not the first', async (t) => {
  const { api, media } = await player(t, { manifest: fullManifest, roleDefaults: true });
  api.playMusic('title');
  api.previewMusicTrack('map-themes', 'frozen');
  assert.match(media.at(-1).src, /previews\/rime-runner-10s\.ogg$/);
  api.previewMusicTrack('map-themes', 'meadow');
  assert.match(media.at(-1).src, /previews\/foxglove-10s\.ogg$/);
  api.stopMusicPreview();
  api.setMusicTrack('crypt', 'battle-theme-a');
  api.playMusic('dungeon-inferno');
  api.previewMusicTrack('floor-themes');
  assert.match(media.at(-1).src, /previews\/ashen-ascent-10s\.ogg$/);
  api.setMusicTrack('crypt', 'floor-themes');
  assert.match(media.at(-1).src, /watchfire\/ashen-ascent\.ogg$/);
  api.stopMusicPreview();
  assert.equal(api.musicState().piece, 'combat-ashen-ascent');
});

test('one saved recording stays in time across all maps and all crypt choices', async (t) => {
  const { api } = await player(t, { manifest: fullManifest, roleDefaults: true });
  api.setMusicTracks({ battle: 'boss-battle-2', crypt: 'battle-theme-a' });
  for (const [cues, piece] of [[['forest', 'hell', 'frozen', 'meadow', 'desert'], 'combat-boss-battle-2'],
    [['crypt', 'dungeon-crypt', 'dungeon-catacombs', 'dungeon-inferno'], 'combat-battle-theme-a']]) {
    api.playMusic(cues[0]);
    const current = api.musicState().tracks.get(piece).el;
    current.currentTime = 14;
    for (const cue of cues) api.playMusic(cue);
    assert.equal(api.musicState().piece, piece);
    assert.equal(current.plays, 1);
    assert.equal(current.currentTime, 14);
  }
});

test('players without Vorbis request one MP3 for the same recording and its preview', async t => {
  const { api, media } = await player(t, { manifest: fullManifest, roleDefaults: true, mp3: true });
  api.playMusic('desert');
  const current = api.musicState().tracks.get('combat-saltwind');
  assert.equal(current.el.src, 'audio/music/portable/fang-and-feather/saltwind.mp3?mix=' + SCORE_VERSION);
  assert.equal(api.musicState().musicTracks.battle, 'by-map');
  api.previewMusicTrack('menu-harp');
  assert.equal(media.at(-1).src, 'audio/music/portable/curated/previews/menu-harp-10s.mp3');
  api.stopMusicPreview();
  api.setMusicTrack('battle', 'clockwork-charge');
  assert.equal(media.at(-1).src, 'audio/music/combat/clockwork-charge-15m.mp3');
  assert.equal(media.length, 3);
});

test('direct playback respects saved silence, visibility, previews, fades and cuts without a Web Audio context', async t => {
  const { api, media, tick, doc, wake } = await player(t, {
    manifest: fullManifest, roleDefaults: true, mp3: true, direct: true, init: false,
  });
  api.setVolumes(0, .7);
  api.playMusic('forest');
  assert.equal(media.length, 0);
  api.initAudio();
  const map = media[0];
  assert.equal(map.volume, 0);
  tick(1200);
  assert.equal(map.volume, 0);
  api.setVolumes(.6, 0);
  const normal = map.volume;
  assert.ok(normal > 0 && normal < .25);
  map.currentTime = 31;
  api.previewMusicTrack('foxglove');
  const preview = media[1];
  tick(100);
  assert.equal(map.volume, 0);
  assert.ok(preview.volume > 0);
  doc.hidden = true;
  wake();
  assert.ok(map.paused);
  assert.equal(preview.volume, 0);
  doc.hidden = false;
  wake();
  assert.ok(!map.paused && preview.volume > 0);
  api.stopMusicPreview();
  tick(250);
  assert.ok(preview.paused);
  assert.equal(map.volume, normal);
  api.cutToMusic('boss', .4, 2);
  tick(200);
  assert.equal(map.volume, 0);
  tick(400);
  const boss = media[2];
  assert.ok(boss.volume > 0 && !boss.paused && map.paused);
  assert.equal(boss.currentTime, 0);
  assert.equal(boss.src, 'audio/music/portable/fang-and-feather/wingclap.mp3?mix=' + SCORE_VERSION);
  api.playMusic('forest', { resume: true });
  tick(450);
  assert.ok(map.volume > 0 && map.volume < normal && boss.volume > 0);
  tick(650);
  assert.ok(boss.paused);
  assert.equal(map.currentTime, 31);
  assert.equal(map.volume, normal);
  api.stopMusic();
  tick(900);
  assert.ok(map.paused && map.volume === 0);
});

test('a native loop paused at zero after the last beat resumes only while wanted and visible', async t => {
  const { api, media, tick, doc, wake } = await player(t, { manifest: fullManifest, roleDefaults: true, mp3: true, direct: true });
  api.playMusic('forest');
  tick(1000);
  const el = media[0];
  const reset = (earlyRewind = false, offset = 0) => {
    el.currentTime = el.duration - .2;
    el.emit('timeupdate');
    el.currentTime = offset;
    // Some WebKit loops report zero while still playing, then pause
    // and finally send seeked. Others pause before that timeupdate.
    if (earlyRewind) el.emit('timeupdate');
    el.pause();
    el.emit('pause');
    el.emit('seeked');
  };
  reset();
  assert.ok(!el.paused);
  assert.equal(el.plays, 2);
  el.emit('pause');
  assert.equal(el.plays, 2);
  reset(true);
  assert.ok(!el.paused);
  assert.equal(el.plays, 3);
  reset(true, .07);
  assert.ok(!el.paused);
  assert.equal(el.plays, 4);
  el.currentTime = 12;
  el.pause();
  el.emit('pause');
  assert.ok(el.paused);
  api.initAudio();
  assert.ok(!el.paused);
  doc.hidden = true;
  wake();
  reset();
  assert.ok(el.paused);
  doc.hidden = false;
  wake();
  assert.ok(!el.paused);
  api.stopMusic();
  reset();
  assert.ok(el.paused);
});

test('fixed or inaccessible volume controls never risk full-volume direct playback', () => {
  for (const probe of [
    null, {}, { canPlayType: () => 'probably', get volume() { return 1; } },
    { canPlayType: () => 'probably', get volume() { return 1; }, set volume(v) {} },
  ]) assert.equal(elementMixer(probe, 0), null);
});
