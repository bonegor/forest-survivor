// Sound effects use Web Audio synthesis and short recordings. The music
// player crossfades between recordings listed in audio/music/tracks.json.
// Live fights can add the recorded parts in second-wind/parts/manifest.json.
// A piece is listed as its file, or as { "file": ..., "gain": ... } to play it louder or softer.
// Each piece is one file the browser loops natively. A piece with no file is silent.

import { DEBUG_FLAG } from './debugflag.js';
import { scoreEncounter, scoreLandscape, scoreStair, stairBeat } from './encounters.js';
import { RELEASE } from './build.js';
import { elementMixer, recordingUrl } from './music-output.js';
import { BattleScore, battleParts } from './battle-score.js';
import { mulberry32 } from './util.js';
import { bossEntryTime, recordingFor, MUSIC_TRACKS, DEFAULT_MUSIC, normalizeMusicTrack, normalizeMusicTracks, musicRoleForCue } from './combat-music.js';
import { weaponSoundChoice, resolveWeaponSound, scheduleWeaponSound } from './weapon-sounds.js';
import { loadWeaponRecording, playWeaponRecording } from './weapon-recordings.js';
import { playWeaponVoice } from './weapon-voices.js';

const MUSIC_DIR = 'audio/music/';
// Recorded music is mastered loud; this keeps it level with the sound effects.
const FILE_LEVEL = 0.55;
// Timbre, noise and the choice of a recorded footstep must never advance
// gameplay's random stream, even when the player mutes or unmutes mid-fight.
const timbre = mulberry32(0x51b311);

// The music ducks under the biggest beats (the top of the reward ladder: an evolution or a fusion, an Epic or
// Legendary piece, a boss slain, a night won, a revive, a record, an unlock): DUCK.db for DUCK.secs,
// back smoothly. The stingers that do it:
export const DUCK = { db: -8, secs: 1.2, down: 0.08, up: 0.4 };
export const DUCKED = new Set(['evolve', 'fuse', 'epic', 'legendary', 'bossslain', 'dawn', 'revive', 'record', 'unlock']);
// A piece of gear landing in a run ducks it too, from Epic up (its rarity is the sound's size);
// Common to Enchanted clinks do not.
export const ducks = (name, size = 1) => DUCKED.has(name) || (name === 'gear' && size >= 3);

// The fight's own sounds (blows, blasts, deaths) go through a bus of their own, which dips
// COMBAT_DUCK.db under the cues that tell the player something: CUTS[name] seconds each (gear by
// rarity, GEAR_CUT). Measured in a dense fight (Veteran Knight at 6:00, 150-450 foes): the combat
// bed at -22 dB RMS at the effects bus, while the fury chime, a rare find, Enchanted
// gear, a lord's waking, the level-up, the warnings and the hero's own hurt came to -36 to -21 dB over
// their loudest 40 ms, under it or level with it. The ultimate's launch and the DUCKED stingers are
// 4-8 dB over it already and dip nothing. Gems, coins, enemy shots, chargers and slams stay out of the
// bus: pips the player counts and tells he must hear. db: 0 turns the dip off.
export const COMBAT = new Set(['hit', 'crit', 'slash', 'whoosh', 'reap', 'arrow', 'dagger', 'fireball', 'explode', 'zap', 'axe', 'shard', 'flask', 'burn', 'blade', 'aura', 'die', 'bones', 'goo', 'bigdie', 'wood', 'scald', 'combust', 'shatter']);
export const COMBAT_DUCK = { db: -6, down: 0.03, up: 0.2 };
// The hurt's dip outlasts the 0.22 s grace after a hit, so a hero hit over and over holds the bed
// down (between about -6 and -3.5 dB) instead of fluttering it. The heartbeats (the hero's under 30%
// health every 0.9 to 0.55 s, a boss's drum in its last tenth every 0.7 s) dip for less than a
// beat, so the fight breathes with them. A champion's horn and the thief's coins dip like a lord's
// waking.
export const CUTS = { sunrise: 0.45, sunseal: 0.3, suncrown: 0.75, furyready: 0.6, find: 0.5, treasure: 0.8, chestland: 0.4, levelup: 0.6, milestone: 1, lordsting: 0.6, champion: 0.8, thief: 0.8,
  warnswarm: 0.9, warnring: 0.9, warnpack: 1, warnstand: 1.2, rumble: 1.6, boss: 1.4, hurt: 0.35, heartbeat: 0.3, bossbeat: 0.3 };
export const GEAR_CUT = { rarity: 2, secs: 0.6 };

const A = {
  ctx: null,
  direct: null, // HTML audio output only where Web Audio is absent
  master: null,
  sfxBus: null,
  combatBus: null, // the fight's own sounds, into sfxBus: what duckCombat lowers
  combatDuckEnd: 0,
  crowd: null,
  activity: 0,
  lastImpact: -Infinity,
  lastTrim: -Infinity,
  hushed: false, // out of sight: hush() stopped the sound, wake() brings it back
  musicBus: null,
  battle: null, // optional, follows one active recording
  backgroundMusicBus: null, // normal recordings can be quiet while a short preview uses the music bus
  preview: null,
  duck: null, // between the music and the mix: what duckMusic lowers
  comp: null,
  noiseBuf: null,
  vol: { music: 0.55, sfx: 0.75 },
  voices: new Map(),
  songName: null,
  requestedMusic: null, // the game's cue, retained while its selected recording is loading
  requestedStage: 1, // retained during preview, track changes and a late manifest
  musicTracks: { ...DEFAULT_MUSIC }, // role -> the track id chosen for it (engine/combat-music.js)
  menuOverride: false,
  weaponAudition: null,
  samplesReady: null,
  files: null, // piece -> file name, from tracks.json
  tracks: new Map(), // piece -> its player and gain, created only when requested
  refused: null, // the piece whose start the browser refused for want of a gesture; wake() starts it
  dead: false, // the browser would not make the sound (initAudio): the game goes on silent
};

// The list of music files (tracks.json), asked for again after each of LIST_RETRY's waits (ms) when
// a request fails or is refused; {} (no music) only once the last has. The list stays null meanwhile,
// so a piece asked for waits for it.
const LIST_RETRY = [2000, 4000, 8000, 16000];
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function loadTrackList(fetchFile, wait = sleep) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetchFile(MUSIC_DIR + 'tracks.json', { cache: 'no-cache' });
      if (r.ok) {
        const list = await r.json();
        return list && typeof list === 'object' ? list : {};
      }
    } catch {
      // a dropped connection, or a list cut short: asked for again
    }
    if (i >= LIST_RETRY.length) return {};
    await wait(LIST_RETRY[i]);
  }
}

// A piece asked for before the list arrives starts once it does.
if (typeof fetch === 'function' && typeof document !== 'undefined' && typeof Audio === 'function') {
  loadTrackList((url, o) => fetch(url, o)).then((list) => {
    A.files = list;
    menuOverride();
    if (A.requestedMusic) A.songName = resolveMusic(A.requestedMusic);
    if (musicReady() && !A.preview && A.songName && A.files[A.songName]) startPiece(A.songName);
  }).catch((e) => console.error(e));
}

// Debug only (the debug flag): the music audition page (an unlisted page) can pick one of the menu-music
// candidates in audio/music/menu/ to play as the title piece, so it is heard on the real menus.
// It keeps the choice in localStorage as { file, gain }.
function menuOverride() {
  try {
    if (RELEASE || !new URLSearchParams(location.search).has(DEBUG_FLAG)) return;
    const pick = JSON.parse(localStorage.getItem('fs_menu_music') || 'null');
    if (!pick || !/^(found\/)?[\w.-]+\.(ogg|mp3|wav)$/.test(pick.file)) return;
    A.files.title = { file: 'menu/' + pick.file, gain: pick.gain > 0 ? pick.gain : 1 };
    A.menuOverride = true;
  } catch {
    // no localStorage, or a stale value: the listed title piece plays
  }
}

const musicReady = () => !!(A.ctx || A.direct);
const musicTime = () => A.ctx ? A.ctx.currentTime : A.direct.now();
let probe;
function musicProbe() {
  // A detached element can report formats without making a network request.
  return probe ??= globalThis.document?.createElement?.('audio');
}

// Returning from the album should leave only the game audible. Broadcast
// between these two pages without reading or changing the other tab's save.
function takeMusicFocus() {
  if (RELEASE || !A.vol.music || globalThis.document?.hidden || !globalThis.window?.BroadcastChannel) return;
  try {
    const channel = new window.BroadcastChannel('fs-soundtrack');
    channel.postMessage('game');
    channel.close();
  } catch { /* Storage partitioning may prevent cross-tab communication. */ }
}

function listenForVisibility() {
  takeMusicFocus();
  if (!RELEASE) globalThis.window?.addEventListener?.('focus', takeMusicFocus);
  globalThis.document?.addEventListener?.('visibilitychange', () => (globalThis.document.hidden ? hush() : wake()));
}

export function initAudio() {
  if (musicReady()) {
    // Suspended, or Safari's interrupted (a call, Siri), which only a resume brings back; and a
    // piece a browser would not restart from the tab being shown again plays on at this gesture.
    wake();
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (A.dead) return;
  if (!Ctx) {
    // Don't override a refused or broken context. This is for engines
    // without the API that do support adjustable-volume recordings.
    if (typeof Audio !== 'function') return;
    A.direct = elementMixer(musicProbe(), A.vol.music);
    if (!A.direct) return;
    if (A.songName && !A.startingPreview) startPiece(A.songName);
    listenForVisibility();
    return;
  }
  let ctx = null;
  try {
    ctx = new Ctx();
    A.ctx = ctx;
    A.comp = ctx.createDynamicsCompressor();
    A.comp.threshold.value = -14;
    A.comp.knee.value = 12;
    A.comp.ratio.value = 4;
    A.comp.attack.value = 0.003;
    A.comp.release.value = 0.2;
    A.master = ctx.createGain();
    A.master.gain.value = 0.9;
    A.sfxBus = ctx.createGain();
    A.musicBus = ctx.createGain();
    A.backgroundMusicBus = ctx.createGain();
    A.backgroundMusicBus.connect(A.musicBus);
    A.sfxBus.connect(A.comp);
    A.duck = ctx.createGain();
    A.musicBus.connect(A.duck);
    A.duck.connect(A.comp);
    // Made after the others: test/music-playback.test.js finds them by their order of creation.
    A.combatBus = ctx.createGain();
    A.crowd = ctx.createGain();
    A.combatBus.connect(A.crowd);
    A.crowd.connect(A.sfxBus);
    A.comp.connect(A.master);
    A.master.connect(ctx.destination);
    applyVolumes(true);
    const len = ctx.sampleRate * 1.5;
    A.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = A.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = timbre() * 2 - 1;
  } catch (e) {
    // The browser would not make the sound (at its limit of sound contexts, or a profile or an
    // extension that blocks Web Audio): no sound this session, and no gesture asks again.
    try {
      ctx?.close?.()?.catch?.(() => {});
    } catch {
      // already unusable
    }
    Object.assign(A, { ctx: null, comp: null, master: null, sfxBus: null, musicBus: null, backgroundMusicBus: null, duck: null, combatBus: null, crowd: null, noiseBuf: null, dead: true });
    console.warn('No sound:', e?.message || e);
    return;
  }
  A.samplesReady = loadSamples();
  if (A.songName && !A.preview && !A.startingPreview) startPiece(A.songName);
  listenForVisibility();
}

// ------------------------------------------------------------- samples --

// The recorded sounds (audio/sfx/, credited in its CREDITS.md): the weather's thunder and rain,
// the hero's steps on wet ground, and the weapons' blows. Fetched and decoded once the sound
// starts; until a file is in, or if it never comes, its sound falls back to the synthesised one or
// stays quiet.
const SFX_DIR = 'audio/sfx/';
const SAMPLES = {
  thunder: ['thunder-2.ogg', 'thunder-3.ogg', 'thunder-4.ogg', 'thunder-5.ogg', 'thunder-6.ogg'],
  bigthunder: ['thunder-1.ogg'],
  rain: ['rain.ogg'],
  wetstep: ['step-wet-1.ogg', 'step-wet-2.ogg', 'step-wet-3.ogg', 'step-wet-4.ogg', 'step-wet-5.ogg', 'step-wet-6.ogg'],
  slash: ['sword-slash.ogg'],
  hit: ['hit.ogg'],
  crit: ['crit.ogg'],
  arrow: ['bow.ogg'],
  axe: ['axe-throw.ogg'],
  dagger: ['dagger.ogg'],
  fireball: ['fireball.ogg'],
  explode: ['explosion.ogg'],
  zap: ['lightning.ogg'],
  flask: ['flask.ogg'],
  shard: ['frost.ogg'],
  blade: ['blades.ogg'],
  whoosh: ['scythe.ogg'],
  wood: ['wood-snap.ogg'],
};
// The sounds whose recording, once in, plays instead of their synthesised self (the weapons'). The
// files are levelled alike (peak 100 ms loudness, K-weighted, at -16 dB) and play at RECORDED.vol,
// the level they were auditioned at. A recording follows the game's pitch at RECORDED.pitch of its
// spread, so a high or low call doesn't turn it into a chipmunk or a growl, and a bigger blast
// (`size`) plays deeper.
const RECORDED = { names: new Set(['slash', 'hit', 'crit', 'arrow', 'axe', 'dagger', 'fireball', 'explode', 'zap', 'flask', 'shard', 'blade', 'whoosh', 'wood']), vol: 0.55, pitch: 0.4 };
// Leave space for the attack itself in a horde. Continuous weapon contact
// voices have their own levels. Only the generic impact layer loses 4 dB.
const IMPACT_GAIN = 10 ** (-4 / 20);
const BUFS = new Map(); // file -> AudioBuffer

function loadSamples() {
  if (typeof fetch !== 'function') return Promise.resolve();
  return Promise.all([...new Set(Object.values(SAMPLES).flat())].map(file =>
    fetch(SFX_DIR + file)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(file))))
      .then((data) => new Promise((ok, fail) => A.ctx.decodeAudioData(data, ok, fail)))
      .then((buf) => BUFS.set(file, buf))
      .catch(() => {})
  ));
}

// The audition page waits for the current recordings, then compares alternatives
// through the same live effects bus. Merely previewing never saves a preference.
export async function prepareWeaponAudio(choice) {
  initAudio();
  if (!A.ctx) throw new Error('Audio is unavailable in this browser.');
  await Promise.all([A.samplesReady, choice?.startsWith('clip:') && loadWeaponRecording(A.ctx, choice.slice(5))]);
}
export function setWeaponSoundAudition(style = null) {
  A.weaponAudition = style;
  if (A.crowd) {
    A.crowd.gain.cancelScheduledValues(A.ctx.currentTime);
    A.crowd.gain.setValueAtTime(1, A.ctx.currentTime);
    A.activity = 0;
  }
  A.voices.clear();
}
export function preloadWeaponChoice(id, formId) {
  const choice = resolveWeaponSound(weaponSoundChoice(id), id, formId);
  if (A.ctx && choice.startsWith('clip:')) loadWeaponRecording(A.ctx, choice.slice(5)).catch(() => {});
}

// One of the sample's files, at random among those in.
function sampleBuf(name) {
  const files = SAMPLES[name];
  if (!files) return null;
  // The repeated hits, weapon releases and rain loop all have one file.
  if (files.length === 1) return BUFS.get(files[0]);
  const bufs = files.map(f => BUFS.get(f)).filter(Boolean);
  return bufs.length ? bufs[Math.floor(timbre() * bufs.length)] : null;
}

// A sample played once: false if none of its files is in yet. `echo` sends it through a few
// repeats, each softer and darker than the last, as off the hills around.
function sample(t, name, o = {}) {
  const buf = sampleBuf(name);
  if (!buf) return false;
  const ctx = A.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = o.rate ?? 1;
  g.gain.value = o.vol ?? 0.5;
  src.connect(g);
  const dest = out(o.pan);
  g.connect(dest);
  if (o.echo) {
    const d = ctx.createDelay(2), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), wet = ctx.createGain();
    d.delayTime.value = o.echo.delay;
    fb.gain.value = o.echo.feedback;
    lp.type = 'lowpass';
    lp.frequency.value = o.echo.lp;
    wet.gain.value = o.echo.wet;
    g.connect(d);
    d.connect(lp);
    lp.connect(fb);
    fb.connect(d);
    lp.connect(wet);
    wet.connect(out(-(o.pan || 0) * 0.6));
    // The loop dies away by itself; cut it once it has, so it holds nothing.
    const left = buf.duration / (o.rate ?? 1) + o.echo.delay * 14;
    setTimeout(() => {
      try {
        fb.disconnect();
      } catch {
        /* already gone */
      }
    }, left * 1000);
  }
  src.start(t);
  return true;
}

export function setVolumes(music, sfx) {
  A.vol.music = music;
  if (!music) A.battle?.stop();
  A.vol.sfx = sfx;
  applyVolumes();
}

function applyVolumes(initial = false) {
  if (A.direct) return A.direct.setVolume(A.vol.music);
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  // A new gain defaults to unity. Apply the saved levels before the first
  // sample. Later changes ease in, with a much shorter fade into silence.
  for (const [bus, level] of [[A.musicBus, A.vol.music * 0.5], [A.sfxBus, A.vol.sfx * 0.8]]) {
    if (initial) bus.gain.value = level;
    else bus.gain.setTargetAtTime(level, t, level === 0 ? 0.003 : 0.05);
  }
}

// ------------------------------------------------------------ primitives --

function env(g, t, vol, attack, dur, curve = 'exp') {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  else g.gain.linearRampToValueAtTime(0, t + dur);
}

// The bus the sound sfx() is making goes to (the combat bus for COMBAT names), set for its recipe.
let BUS = null;

function out(pan) {
  const bus = BUS || A.sfxBus;
  if (!pan || !A.ctx.createStereoPanner) return bus;
  const p = A.ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(bus);
  return p;
}

function tone(t, o) {
  const ctx = A.ctx;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.type || 'square';
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + o.dur);
  if (o.detune) osc.detune.value = o.detune;
  env(g, t, o.vol ?? 0.2, o.attack ?? 0.002, o.dur, o.curve);
  let node = osc;
  if (o.lp) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    node.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(out(o.pan));
  osc.start(t);
  osc.stop(t + o.dur + 0.05);
  return osc;
}

function noise(t, o) {
  const ctx = A.ctx;
  const src = ctx.createBufferSource();
  src.buffer = A.noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = o.filter || 'lowpass';
  f.frequency.setValueAtTime(o.f0 || 2000, t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t + o.dur);
  f.Q.value = o.q ?? 1;
  const g = ctx.createGain();
  env(g, t, o.vol ?? 0.2, o.attack ?? 0.002, o.dur, o.curve);
  src.connect(f);
  f.connect(g);
  g.connect(out(o.pan));
  src.start(t, timbre());
  src.stop(t + o.dur + 0.05);
}

const arp = (t, notes, step, o) => notes.forEach((f, i) => tone(t + i * step, { ...o, f0: f }));

// Follow the same bearing as the warning arrow. A flock or pack approaches
// the centre without crossing it. Keep both ears audible, and use pitch to
// separate north from south even on a mono speaker.
function approach(t, from, seconds) {
  if (!from) return 1;
  const [x, y] = from, d = Math.hypot(x, y);
  if (!d) return 1;
  const pan = 0.68 * x / d;
  if (Math.abs(pan) > 0.01 && A.ctx.createStereoPanner) {
    BUS = out(pan); // one panner for the whole call, including the wing beats
    BUS.pan.setValueAtTime?.(pan, t);
    BUS.pan.linearRampToValueAtTime?.(pan * 0.45, t + seconds);
  }
  return 2 ** (-y / d / 4);
}

// Struck bronze with a short, slightly sharp upper partial. A quieter
// answering note lets a collection ring on without masking the next one.
function sunBell(t, f, level) {
  tone(t, { type: 'sine', f0: f, dur: 0.85, vol: level, attack: 0.004 });
  tone(t, { type: 'sine', f0: f * 2.013, dur: 0.23, vol: level * 0.44 });
  tone(t + 0.08, { type: 'triangle', f0: f / 2, dur: 0.5, vol: level * 0.38, attack: 0.016 });
}

// ------------------------------------------------------------------ sfx --

// [minInterval seconds, maxVoices]
const LIMITS = {
  stair: [0.12, 2],
  villageStep: [0.18, 1], leaveTown: [0.7, 1],
  sunrise: [0.75, 1], sunseal: [0.025, 2], suncrown: [0.75, 1],
  hit: [0.035, 6], crit: [0.05, 4], slash: [0.05, 3], whoosh: [0.3, 1], reap: [0.08, 2], arrow: [0.04, 4], dagger: [0.03, 4], fireball: [0.08, 3],
  explode: [0.06, 4], zap: [0.06, 3], axe: [0.08, 3], shard: [0.1, 2], gem: [0.025, 5], coin: [0.04, 4],
  die: [0.03, 6], hurt: [0.15, 1], flask: [0.1, 2], burn: [0.15, 2], blade: [0.12, 2], aura: [0.3, 1],
  bigdie: [0.1, 2], wood: [0.05, 3], enemyshot: [0.12, 3], charge: [0.2, 2], ui: [0.03, 2], step: [0.2, 1],
  furyready: [1, 1], tally: [0.05, 2], thunk: [0.3, 1], chestshake: [0.15, 1], reveal: [0.05, 2], evolve: [1, 1], fuse: [1, 1], gear: [0.08, 2], milestone: [1, 1],
  rumble: [1, 1], thunder: [0.8, 2], bigthunder: [4, 1], wetstep: [0.15, 2], lordsting: [0.5, 1], heartbeat: [0.3, 1], bossbeat: [0.3, 1], warnswarm: [1, 1], warnring: [1, 1], warnpack: [1, 1], warnstand: [1, 1],
  // His armor ringing (Player.hurt, PLATE limits it on the game's clock too); a buff running out.
  plate: [0.3, 1], buffout: [0.3, 1],
  // A reaction's own sound (reactions.js), each kind on its own so one never swallows another.
  scald: [0.4, 1], combust: [0.4, 1], shatter: [0.4, 1],
  levelup: [0.15, 1], chest: [0.3, 1], bossslain: [1, 1], lordslain: [0.6, 1], champslain: [0.5, 1], revive: [1, 1], record: [1, 1], unlock: [1, 1], dawn: [2, 1],
  thud: [0.12, 2], // a blow by hand landing in a crypt (Game.handLanded)
  // The payouts' own: a rich gem's bell, a gold pile's purse, a chest's lid by
  // tier, a NEW thing a chest shows.
  gemrich: [0.07, 2], purse: [0.06, 3], chestlid: [0.3, 1], revealnew: [0.05, 2],
  thaw: [0.5, 1], banish: [0.1, 1], find: [0.12, 2], treasure: [0.5, 1], chestland: [0.15, 2], coinland: [0.02, 6],
  stamp: [0.1, 2], // the results' gold formula, a beat (TALLY.beat) apart
  // Nanni's stall, the inventory and the belt (game/loot): one bell as the shop opens, one gamble
  // unwrapped and one potion drunk at a time; coins, climbs, hammer blows and clinks may overlap.
  shopbell: [1, 1], buy: [0.05, 3], sell: [0.05, 3], wrap: [0.2, 1], tierup: [0.05, 3], forge: [0.1, 2], drinkPotion: [0.3, 1], tuck: [0.08, 2],
  // The spoils reels land 0.22 s apart (reward-reels GAP), so each Epic and Legendary on a page
  // rings; one frame's (STOP REELS) still fold into one. At [1, 1] the second Epic on a page would be mute.
  epic: [0.15, 2], legendary: [0.15, 2],
  // Deaths by kind, as 'die': a screen cleared at once is one rattle and one squelch a frame, not
  // one per skeleton or slime (unlimited, a skeleton ring makes some 360 audio nodes in a frame and a
  // slime pack pulls the mix down about 7 dB). The Necromancer's raise and the Gravebinder share
  // 'bones', so its interval is under a frame: the next frame's launch still sounds.
  bones: [0.012, 6], goo: [0.04, 4],
  // One-shots a frame can ask for several times over: fury orbs drawn in together, a boss's circles
  // ending at once, gusts, two Holy Relics in one magnet's pull.
  pick: [0.05, 2], freeze: [0.3, 1], slam: [0.1, 2], teleport: [0.1, 2], boss: [0.4, 1], bell: [0.3, 2], shrine: [0.3, 1], relic: [0.5, 1], chestopen: [0.2, 1],
  // Cues of their own: a Shaman's rally, the Gem Eater's gulp, a champion's horn,
  // the thief's coins, a boss's boon taken, a level-up card flipping face up and the lucky fourth.
  rally: [0.9, 1], gulp: [0.12, 2], champion: [0.5, 1], thief: [1, 1], boon: [0.5, 1], flip: [0.04, 4], lucky: [0.5, 1],
};

// Level factors that keep the reward ladder in order as measured through the real chain (RMS over
// a sound's first 1.5 s): the evolution 2 dB over the boss chest's opening, a record 3 dB over a
// level-up, the boss's stir 3 dB under its fall; the swarm's and the pack's warnings within 3 dB
// of the ring's; the fury orb's chime between a level-up and a record.
// A night won's fanfare (dawn) strikes between a boss's fall and an evolution.
const LEVEL = { evolve: 1.6, chest3: 0.72, record: 1.8, rumble: 0.55, warnswarm: 5.5, warnpack: 4, furyready: 1.4, dawn: 1.2 };

// The recorded weather's levels (the files are levelled to about -18 LUFS, the rain -20, the steps
// peaking at -3 dBFS). The opening clap's echo: a repeat every `delay` seconds, each `feedback`
// as loud as the last and darker (`lp`), all of them `wet` under the clap.
const THUNDER = { vol: 0.5, big: 0.6, echo: { delay: 0.42, feedback: 0.42, lp: 1400, wet: 0.55 } };
const RAIN_LEVEL = 0.4;
const WET_STEP = 0.15;

// Each ultimate's chord in its launch (SFX.ult): the four notes, their wave and pace, at the
// launch's level. The Whirlwind's stands in for a kind with none of its own.
const ULT_VOICE = {
  whirlwind: { notes: [262, 392, 523, 784], type: 'sawtooth', step: 0.06, vol: 0.06 },
  arrowstorm: { notes: [523, 659, 784, 1047], type: 'triangle', step: 0.045, vol: 0.09 },
  cataclysm: { notes: [196, 233, 294, 392], type: 'sawtooth', step: 0.07, vol: 0.06 },
  liquidation: { notes: [659, 784, 1047, 1319], type: 'square', step: 0.05, vol: 0.04 },
  shadowdance: { notes: [622, 523, 392, 311], type: 'triangle', step: 0.05, vol: 0.09 },
  deadrise: { notes: [131, 156, 196, 262], type: 'sawtooth', step: 0.08, vol: 0.07 },
  sanctum: { notes: [262, 330, 392, 523], type: 'triangle', step: 0.08, vol: 0.09 },
  overgrowth: { notes: [196, 247, 294, 392], type: 'triangle', step: 0.07, vol: 0.09 },
  frenzy: { notes: [220, 330, 220, 440], type: 'sawtooth', step: 0.04, vol: 0.06 },
  purge: { notes: [294, 440, 587, 880], type: 'triangle', step: 0.06, vol: 0.09 },
};
export const ultVoices = () => Object.keys(ULT_VOICE);

const SFX = {
  // Off the cobbles, a longer brush of grass replaces the heel's sharp
  // click. Keep the two feet a little different at the same walking pace.
  villageStep: (t, o) => {
    const p = o.p, toe = t + 0.027 + timbre() * 0.012;
    if (o.kind === 'grass') {
      noise(t, { f0: 610 * p, f1: 160, dur: 0.095, attack: 0.008, vol: 0.13 });
      noise(toe, { filter: 'bandpass', f0: 3100 * p, f1: 1050, q: 1.6, dur: 0.115, attack: 0.018, vol: 0.058, curve: 'lin' });
    } else {
      tone(t, { type: 'sine', f0: 185 * p, f1: 86 * p, dur: 0.085, vol: 0.042 });
      noise(t, { filter: 'bandpass', f0: 2350 * p, f1: 710, q: 1.4, dur: 0.04, vol: 0.09 });
      noise(toe, { f0: 960 * p, f1: 260, dur: 0.063, vol: 0.072 });
    }
  },
  // The gate opens onto the road. A breath of wind under the harp's
  // open fifth, ending in a little shimmer above the octave.
  leaveTown: t => {
    noise(t, { filter: 'bandpass', f0: 420, f1: 2250, q: 0.85, attack: 0.17, dur: 0.42, curve: 'lin', vol: 0.056 });
    tone(t, { type: 'triangle', f0: 220, attack: 0.02, dur: 0.48, vol: 0.052 });
    arp(t + 0.025, [440, 659, 880], 0.075, { type: 'sine', attack: 0.013, dur: 0.6, vol: 0.079 });
    tone(t + 0.175, { type: 'sine', f0: 1766, attack: 0.013, dur: 0.31, vol: 0.022 });
  },
  // Two little collar bells above the pulse of a purr.
  purr: t => {
    for (let i = 0; i < 2; i++) {
      const pitch = i ? 1760 : 1318;
      tone(t + i * 0.12, { type: 'sine', f0: pitch, f1: pitch * 0.99, vol: 0.036, dur: 0.38 });
      tone(t + i * 0.12, { type: 'sine', f0: pitch * 2.45, vol: 0.012, dur: 0.18 });
    }
    for (let i = 0; i < 21; i++) {
      const k = Math.sin(i * Math.PI / 21);
      noise(t + i * 0.045, { filter: 'lowpass', f0: 335, f1: 140, dur: 0.085, attack: 0.012, vol: 0.15 * k, curve: 'lin' });
    }
  },
  hit: (t, o) => {
    tone(t, { type: 'square', f0: 260 * o.p, f1: 90, dur: 0.06, vol: 0.09 * IMPACT_GAIN, pan: o.pan });
    noise(t, { f0: 2400, f1: 500, dur: 0.05, vol: 0.12 * IMPACT_GAIN, pan: o.pan });
  },
  crit: (t, o) => {
    tone(t, { type: 'square', f0: 520 * o.p, f1: 140, dur: 0.09, vol: 0.12 * IMPACT_GAIN, pan: o.pan });
    tone(t, { type: 'triangle', f0: 1650 * o.p, f1: 1500, dur: 0.18, vol: 0.06 * IMPACT_GAIN, pan: o.pan });
    noise(t, { f0: 5000, f1: 900, dur: 0.07, vol: 0.14 * IMPACT_GAIN, pan: o.pan });
  },
  slash: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 3200 * o.p, f1: 700, q: 1.6, dur: 0.16, vol: 0.32, attack: 0.01, pan: o.pan });
    tone(t, { type: 'sawtooth', f0: 700 * o.p, f1: 220, dur: 0.1, vol: 0.03, pan: o.pan });
  },
  // Reaper's Scythe: a slow, soft whoosh of air as the blade goes round, and a hollow falling
  // two-note sigh for each foe it reaps.
  whoosh: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 320 * o.p, f1: 1100 * o.p, q: 0.9, dur: 0.6, vol: 0.2, attack: 0.22, curve: 'lin', pan: o.pan });
    tone(t, { type: 'sine', f0: 120 * o.p, f1: 80, dur: 0.5, vol: 0.035, attack: 0.12 });
  },
  reap: (t, o) => {
    tone(t, { type: 'triangle', f0: 660 * o.p, f1: 330 * o.p, dur: 0.32, vol: 0.05, pan: o.pan });
    tone(t + 0.06, { type: 'sine', f0: 494 * o.p, f1: 247 * o.p, dur: 0.4, vol: 0.04, detune: 12, pan: o.pan });
  },
  arrow: (t, o) => {
    noise(t, { filter: 'highpass', f0: 3000, dur: 0.06, vol: 0.12, pan: o.pan });
    tone(t, { type: 'triangle', f0: 1100 * o.p, f1: 380, dur: 0.08, vol: 0.08, pan: o.pan });
  },
  dagger: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 6000 * o.p, f1: 2500, q: 3, dur: 0.05, vol: 0.12, pan: o.pan });
  },
  fireball: (t, o) => {
    noise(t, { f0: 600 * o.p, f1: 2600, dur: 0.22, vol: 0.18, attack: 0.03, pan: o.pan });
    tone(t, { type: 'sawtooth', f0: 140, f1: 260, dur: 0.18, vol: 0.04, lp: 900, pan: o.pan });
  },
  explode: (t, o) => {
    noise(t, { f0: 1600 * o.p, f1: 120, dur: 0.5 * o.size, vol: 0.38, pan: o.pan });
    tone(t, { type: 'sine', f0: 110, f1: 38, dur: 0.35 * o.size, vol: 0.36, pan: o.pan });
  },
  zap: (t, o) => {
    for (let i = 0; i < 3; i++) tone(t + i * 0.025, { type: 'sawtooth', f0: (1800 + timbre() * 900) * o.p, f1: 300, dur: 0.06, vol: 0.06, pan: o.pan });
    noise(t, { filter: 'highpass', f0: 2500, dur: 0.18, vol: 0.18, pan: o.pan });
    tone(t, { type: 'sine', f0: 90, f1: 50, dur: 0.15, vol: 0.18 });
  },
  axe: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 900 * o.p, f1: 1800, q: 4, dur: 0.18, vol: 0.12, attack: 0.04, curve: 'lin', pan: o.pan });
  },
  shard: (t, o) => {
    for (let i = 0; i < 4; i++) tone(t + i * 0.018, { type: 'triangle', f0: (2400 + i * 420) * o.p, f1: 1800, dur: 0.12, vol: 0.05, pan: o.pan });
    noise(t, { filter: 'highpass', f0: 6000, dur: 0.12, vol: 0.08 });
  },
  freeze: (t) => {
    for (let i = 0; i < 6; i++) tone(t + i * 0.03, { type: 'sine', f0: 1800 + i * 300, f1: 2400 + i * 200, dur: 0.3, vol: 0.05 });
    noise(t, { filter: 'highpass', f0: 4000, f1: 9000, dur: 0.5, vol: 0.12 });
  },
  // The guardian's seal breaking (Dungeon.thawBurst): the synthesised ice shards over the synthesised
  // wood's snap, a crack. A name of its own: the blow that broke it plays 'shard' in the same moment,
  // and that sound's limit would swallow this one.
  thaw: (t, o) => {
    SFX.shard(t, o);
    SFX.wood(t, o);
  },
  // A card banished at the level-up: the synthesised shards, never the frost weapon's recording,
  // which stays the weapon's own.
  banish: (t, o) => SFX.shard(t, o),
  flask: (t, o) => {
    noise(t, { filter: 'highpass', f0: 3500, dur: 0.08, vol: 0.16, pan: o.pan });
    tone(t, { type: 'triangle', f0: 2600, f1: 3100, dur: 0.07, vol: 0.06, pan: o.pan });
    noise(t + 0.04, { f0: 500, f1: 1800, dur: 0.35, vol: 0.14, attack: 0.05, pan: o.pan });
  },
  burn: (t, o) => noise(t, { f0: 900, f1: 400, dur: 0.25, vol: 0.06, attack: 0.05, pan: o.pan }),
  blade: (t, o) => noise(t, { filter: 'bandpass', f0: 2600, f1: 4200, q: 6, dur: 0.22, vol: 0.06, attack: 0.05, pan: o.pan }),
  aura: (t) => tone(t, { type: 'sine', f0: 520, f1: 480, dur: 0.25, vol: 0.025 }),
  gem: (t, o) => {
    tone(t, { type: 'square', f0: 1046 * o.p, dur: 0.05, vol: 0.05 });
    tone(t + 0.035, { type: 'square', f0: 1568 * o.p, dur: 0.07, vol: 0.045 });
  },
  coin: (t, o) => {
    tone(t, { type: 'square', f0: 988 * o.p, dur: 0.06, vol: 0.06 });
    tone(t + 0.06, { type: 'square', f0: 1319 * o.p, dur: 0.16, vol: 0.06 });
  },
  // A chest's coin landing on the gold counter (ChestOverlay.drawFlyers), each a step higher: the
  // coin's own chime, with a limit of its own (LIMITS) that lets all ten through, two or three
  // frames apart at 60 Hz, where the coin's 0.04 s would drop those two frames after the last.
  coinland: (t, o) => SFX.coin(t, o),
  // A red soul gem (o.size 2) or a gold one (3) picked up (Pickup.collect): a ring over the gem's
  // own two notes, the gold one's a fifth and an octave higher on; a name and a limit of its own so a
  // stream of small gems never swallows it. No bass: late in the night gold gems are common.
  gemrich: (t, o) => {
    tone(t + 0.07, { type: 'triangle', f0: 2093 * o.p, dur: 0.14, vol: 0.045 });
    if (o.size >= 3) {
      tone(t + 0.11, { type: 'triangle', f0: 3136 * o.p, dur: 0.3, vol: 0.04 });
      tone(t + 0.11, { type: 'sine', f0: 4186 * o.p, dur: 0.22, vol: 0.015 });
    }
  },
  // A gold pile picked up: a run of coins up to a ring, longer for a big pile (o.size 2: a
  // boss's, the thief's, a lord's, the map's purse), over a soft thump and a jingle.
  purse: (t, o) => {
    const notes = o.size >= 2 ? [988, 1175, 1319, 1568, 1976] : [988, 1319, 1568];
    notes.forEach((f, i) => tone(t + i * 0.045, { type: 'square', f0: f * o.p, dur: i === notes.length - 1 ? 0.22 : 0.07, vol: 0.055 }));
    tone(t, { type: 'sine', f0: 180, f1: 110, dur: 0.1, vol: 0.1 });
    noise(t, { filter: 'bandpass', f0: 5000, q: 2, dur: 0.12, vol: 0.05 });
    if (o.size >= 2) tone(t + 0.2, { type: 'sine', f0: 3951 * o.p, dur: 0.35, vol: 0.02 });
  },
  // An evolution: the longest and brightest - a low swell, a rising major arpeggio over two octaves
  // and a shimmering high chord ringing out.
  evolve: (t) => {
    const k = LEVEL.evolve;
    tone(t, { type: 'sine', f0: 65, f1: 130, dur: 0.9, vol: 0.32 * k, attack: 0.05 });
    arp(t, [262, 330, 392, 523, 659, 784, 1046, 1318], 0.055, { type: 'square', dur: 0.3, vol: 0.06 * k });
    for (const [f, v] of [[1046, 0.07], [1318, 0.05], [1568, 0.05], [2093, 0.03]]) tone(t + 0.45, { type: 'triangle', f0: f, dur: 1.4, vol: v * k, attack: 0.01 });
    noise(t + 0.4, { filter: 'highpass', f0: 6000, f1: 11000, dur: 1.2, vol: 0.08 * k, attack: 0.05 });
  },
  // A fusion (the chest's ceremony, ChestOverlay.fusion): a heavy hit, then the evolution's swell
  // with its arpeggio answered a fifth up; built of the evolution's own pieces, a little over it.
  fuse: (t) => {
    tone(t, { type: 'sine', f0: 70, f1: 35, dur: 0.6, vol: 0.4 });
    SFX.evolve(t + 0.1);
    arp(t + 0.1275, [392, 494, 587, 784, 988, 1175, 1568, 1976], 0.055, { type: 'square', dur: 0.3, vol: 0.035 * LEVEL.evolve });
  },
  // A piece of gear landing, by rarity (o.size): Common and Uncommon a soft clink; Rare a bright
  // ping; Epic a ringing chord; Legendary a deep thud under a struck bell chord.
  gear: (t, o) => {
    const r = o.size;
    if (r <= 1) {
      tone(t, { type: 'triangle', f0: 1200 + r * 200, dur: 0.12, vol: 0.1, pan: o.pan });
      return;
    }
    if (r === 2) {
      arp(t, [988, 1480], 0.06, { type: 'triangle', dur: 0.35, vol: 0.08, pan: o.pan });
      return;
    }
    if (r === 3) {
      for (const f of [523, 659, 988, 1319]) tone(t, { type: 'triangle', f0: f, dur: 0.9, vol: 0.06, attack: 0.005, pan: o.pan });
      noise(t, { filter: 'highpass', f0: 5000, dur: 0.5, vol: 0.06 });
      return;
    }
    tone(t, { type: 'sine', f0: 80, f1: 45, dur: 0.6, vol: 0.4 });
    for (const [f, v] of [[220, 0.14], [440, 0.08], [554, 0.06], [659, 0.06], [880, 0.04], [1319, 0.03]]) tone(t + 0.02, { type: 'sine', f0: f, dur: 2.2, vol: v, attack: 0.004 });
  },
  // The gear screen's Epic slam: a ringing chord over a thump.
  epic: (t) => {
    tone(t, { type: 'sine', f0: 110, f1: 55, dur: 0.4, vol: 0.3 });
    arp(t + 0.03, [392, 494, 587, 784], 0.03, { type: 'triangle', dur: 0.9, vol: 0.07 });
    noise(t, { filter: 'highpass', f0: 4000, dur: 0.6, vol: 0.07, attack: 0.02 });
  },
  // The gear screen's Legendary slam: a heavy hit, a choir-like chord swelling, a bell on top.
  legendary: (t) => {
    tone(t, { type: 'sine', f0: 70, f1: 35, dur: 0.7, vol: 0.45 });
    noise(t, { f0: 900, f1: 80, dur: 0.5, vol: 0.3 });
    for (const [f, v] of [[262, 0.08], [330, 0.06], [392, 0.06], [523, 0.05]]) tone(t + 0.05, { type: 'sawtooth', f0: f, dur: 1.6, vol: v * 0.6, attack: 0.25, lp: 1800 });
    for (const [f, v] of [[1046, 0.08], [2093, 0.04], [2637, 0.03]]) tone(t + 0.1, { type: 'sine', f0: f, dur: 2, vol: v, attack: 0.004 });
  },
  // A milestone level: a fanfare of three rising chords, a bell under the last.
  milestone: (t) => {
    [[392, 494, 587], [440, 554, 659], [523, 659, 784]].forEach((ch, i) => ch.forEach((f) => tone(t + i * 0.14, { type: 'square', f0: f, dur: 0.22 + i * 0.15, vol: 0.045 })));
    tone(t + 0.28, { type: 'sine', f0: 262, dur: 1.4, vol: 0.12, attack: 0.005 });
  },
  // A shut chest shaking: a wooden rattle, pitched up a step each set.
  chestshake: (t, o) => {
    for (let i = 0; i < 4; i++) noise(t + i * 0.05, { filter: 'bandpass', f0: 700 * o.p, f1: 450 * o.p, q: 3, dur: 0.05, vol: 0.18 });
    tone(t, { type: 'square', f0: 120 * o.p, f1: 90 * o.p, dur: 0.18, vol: 0.05, lp: 600 });
  },
  // One thing a chest shows: a bright note, its pitch the step on the chest's scale.
  reveal: (t, o) => {
    tone(t, { type: 'triangle', f0: 784 * o.p, dur: 0.22, vol: 0.09 });
    tone(t + 0.02, { type: 'square', f0: 1568 * o.p, dur: 0.12, vol: 0.03 });
  },
  // A NEW weapon or relic a chest shows: its reveal note answered a fifth up, in the chest's
  // scale at every step.
  revealnew: (t, o) => {
    SFX.reveal(t, o);
    tone(t + 0.07, { type: 'triangle', f0: 1175 * o.p, dur: 0.4, vol: 0.08 });
    tone(t + 0.07, { type: 'sine', f0: 2349 * o.p, dur: 0.35, vol: 0.02 });
  },
  // A rare find popping out of a broken box (Game.boxFind): a bright two-note chime, a fifth up,
  // synthesised, over the box's own recorded break.
  find: (t, o) => {
    tone(t, { type: 'triangle', f0: 1319 * o.p, dur: 0.22, vol: 0.128, pan: o.pan });
    tone(t + 0.09, { type: 'triangle', f0: 1976 * o.p, dur: 0.45, vol: 0.112, pan: o.pan });
    tone(t + 0.09, { type: 'sine', f0: 3951 * o.p, dur: 0.3, vol: 0.032, pan: o.pan });
  },
  // The rarest find (an elixir, a Holy Relic, a Treasure Map; a Cursed Skull lower): a soft thump
  // under a rising four-note run, a bell ringing on and a shimmer, well under a chest's opening.
  treasure: (t, o) => {
    tone(t, { type: 'sine', f0: 196 * o.p, f1: 98 * o.p, dur: 0.3, vol: 0.18, pan: o.pan });
    arp(t + 0.02, [784, 988, 1175, 1568].map((f) => f * o.p), 0.06, { type: 'triangle', dur: 0.4, vol: 0.07, pan: o.pan });
    tone(t + 0.22, { type: 'sine', f0: 2349 * o.p, dur: 0.9, vol: 0.04, attack: 0.005, pan: o.pan });
    noise(t + 0.15, { filter: 'highpass', f0: 6000, f1: 10000, dur: 0.5, vol: 0.035, attack: 0.05, pan: o.pan });
  },
  // A champion's chest landing (the thief's too; Pickup.update): a wooden thud and a glint of
  // struck bells off its lid.
  chestland: (t, o) => {
    tone(t, { type: 'sine', f0: 140, f1: 45, dur: 0.28, vol: 0.26, pan: o.pan });
    noise(t, { filter: 'lowpass', f0: 900, f1: 150, dur: 0.12, vol: 0.2, pan: o.pan });
    tone(t + 0.1, { type: 'sine', f0: 2637, dur: 0.25, vol: 0.035, attack: 0.003, pan: o.pan });
    tone(t + 0.15, { type: 'sine', f0: 3520, dur: 0.3, vol: 0.025, attack: 0.003, pan: o.pan });
  },
  // A results row ticking in: a soft wooden click.
  tally: (t, o) => {
    tone(t, { type: 'triangle', f0: 880 * o.p, f1: 660 * o.p, dur: 0.05, vol: 0.06 });
    noise(t, { filter: 'bandpass', f0: 2500, q: 3, dur: 0.03, vol: 0.05 });
  },
  // The gold count landing: a low, full thunk.
  thunk: (t) => {
    tone(t, { type: 'sine', f0: 140, f1: 55, dur: 0.3, vol: 0.32 });
    tone(t, { type: 'triangle', f0: 523, dur: 0.25, vol: 0.06 });
    tone(t + 0.02, { type: 'triangle', f0: 784, dur: 0.35, vol: 0.05 });
    noise(t, { f0: 900, f1: 120, dur: 0.18, vol: 0.18 });
  },
  // A step of the results' gold formula stamped in (the difficulty's rate above ×1, the wage, a win's
  // bonus): a short pitched thunk, a step up the chest's scale each (ui/results.js goldSteps).
  // Synthesised, as every sound of the screens.
  stamp: (t, o) => {
    tone(t, { type: 'sine', f0: 160 * o.p, f1: 70 * o.p, dur: 0.16, vol: 0.22 });
    tone(t, { type: 'triangle', f0: 659 * o.p, dur: 0.14, vol: 0.06 });
    noise(t, { filter: 'bandpass', f0: 1800 * o.p, q: 2, dur: 0.06, vol: 0.12 });
  },
  // Nanni's stall, the inventory and the belt (game/loot, ui/shop.js, ui/bag.js): eight
  // sounds of their own, all synthesised, none a jackpot (a Legendary's reveal rings 'legendary', and
  // that is what ducks the music).
  // The shop opening (ShopOverlay): a small brass handbell, two notes falling, and over each the
  // thin twelfth a handbell rings with.
  shopbell: (t) => {
    arp(t, [1568, 1175], 0.14, { type: 'triangle', dur: 0.5, vol: 0.07 });
    arp(t, [4704, 3525], 0.14, { type: 'sine', dur: 0.28, vol: 0.015, attack: 0.003 });
  },
  // A ware bought: a knuckle on the counter's wood, then two coins set down, rising, a fourth
  // above the coin picked up off the ground, so the two are never taken for one another.
  buy: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 520, f1: 300, q: 2, dur: 0.05, vol: 0.14 });
    tone(t, { type: 'sine', f0: 170, f1: 95, dur: 0.07, vol: 0.14 });
    tone(t + 0.05, { type: 'square', f0: 1319 * o.p, dur: 0.06, vol: 0.055 });
    tone(t + 0.11, { type: 'square', f0: 1760 * o.p, dur: 0.18, vol: 0.055 });
  },
  // A piece of gear sold: three coins scooped off the counter, stepping down to the note a coin picked
  // up begins on. A purchase rises and a sale falls.
  sell: (t, o) => {
    arp(t, [1568, 1319].map((f) => f * o.p), 0.05, { type: 'square', dur: 0.06, vol: 0.055 });
    tone(t + 0.1, { type: 'square', f0: 988 * o.p, dur: 0.16, vol: 0.055 });
  },
  // A gamble bought and shaken before it opens (the gamble's reveal, ui/loot-ui.js): its cloth
  // rustling in two pairs, a pair a shake, then the cord pulled tight with a short rising creak.
  // It is over before the reveal's first climb, 0.45 s on.
  wrap: (t) => {
    for (const [d, f] of [[0, 2400], [0.08, 3100], [0.2, 2400], [0.28, 3100]]) {
      noise(t + d, { filter: 'bandpass', f0: f, f1: 1500, q: 1.2, dur: 0.07, vol: 0.1, attack: 0.02, curve: 'lin' });
    }
    tone(t + 0.34, { type: 'triangle', f0: 330, f1: 560, dur: 0.08, vol: 0.04 });
  },
  // The reveal's frame climbing a rarity: one ping sliding up a fifth and ringing where it lands.
  // Its pitch is the caller's step, so each climb sounds higher than the last.
  tierup: (t, o) => {
    tone(t, { type: 'triangle', f0: 880 * o.p, f1: 1320 * o.p, dur: 0.12, vol: 0.09, curve: 'lin' });
    tone(t + 0.11, { type: 'triangle', f0: 1320 * o.p, dur: 0.28, vol: 0.07, attack: 0.008 });
    tone(t + 0.11, { type: 'sine', f0: 2640 * o.p, dur: 0.2, vol: 0.02, attack: 0.004 });
  },
  // A piece of gear put on: the hammer's blow, a low thud and the crack of its face
  // on the iron, and the anvil ringing out over them as a struck bar does.
  forge: (t) => {
    tone(t, { type: 'sine', f0: 150, f1: 60, dur: 0.16, vol: 0.24 });
    noise(t, { filter: 'bandpass', f0: 3400, f1: 1500, q: 1.2, dur: 0.04, vol: 0.12 });
    for (const [f, dur, vol] of [[1175, 0.7, 0.07], [3243, 0.42, 0.03], [6345, 0.2, 0.012]]) {
      tone(t, { type: 'sine', f0: f, dur, vol, attack: 0.003 });
    }
  },
  // A potion drunk from the belt (Loot.drink): the cork's pop, then two swallows, each a dip and a
  // rise, the second lower, all of it under the heal's rising notes that Player.heal plays in the
  // same moment. Tones only, as 'tuck' below: noise() rolls a die for where it starts, and these
  // two sound on paths a seeded run takes.
  drinkPotion: (t) => {
    tone(t, { type: 'sine', f0: 880, f1: 440, dur: 0.05, vol: 0.14 });
    tone(t, { type: 'triangle', f0: 1760, f1: 880, dur: 0.02, vol: 0.05 });
    for (const [d, k] of [[0.1, 1], [0.26, 0.86]]) {
      tone(t + d, { type: 'sine', f0: 230 * k, f1: 120 * k, dur: 0.07, vol: 0.16, attack: 0.01 });
      tone(t + d + 0.05, { type: 'sine', f0: 150 * k, f1: 420 * k, dur: 0.08, vol: 0.12, attack: 0.015, curve: 'lin' });
    }
  },
  // A potion walked over at full health and tucked into the belt (Loot.tuck, out of
  // Pickup.collect): glass against glass, two high clinks, the second a third up, each with the
  // brief bright edge of the knock. Tones only (see 'drinkPotion').
  tuck: (t) => {
    for (const [d, f] of [[0, 2960], [0.07, 3729]]) {
      tone(t + d, { type: 'sine', f0: f, dur: 0.14, vol: 0.05, attack: 0.002 });
      tone(t + d, { type: 'sine', f0: f * 2.76, dur: 0.04, vol: 0.015 });
    }
  },
  die: (t, o) => {
    const pan = o.pan, p = o.p * (0.94 + timbre() * 0.12);
    if (o.kind === 'ice') {
      noise(t, { filter: 'bandpass', f0: 3900, f1: 820, q: 1.1, dur: 0.13, vol: 0.18, pan });
      tone(t + 0.012, { type: 'sine', f0: 1130 * p, f1: 960 * p, dur: 0.17, vol: 0.036, pan });
    } else if (o.kind === 'ecto' || o.kind === 'dark') {
      noise(t, { filter: 'bandpass', f0: 1440, f1: 280, q: 4, dur: 0.26, attack: 0.024, vol: 0.19, pan });
      tone(t, { type: 'triangle', f0: 401 * p, f1: 82, dur: 0.25, vol: 0.063, pan });
    } else if (o.kind === 'sand' || o.kind === 'ash') {
      noise(t, { filter: 'bandpass', f0: o.kind === 'ash' ? 1840 : 3560, f1: 380, q: 1, dur: 0.2, vol: 0.134, pan });
      tone(t, { type: 'sine', f0: 228 * p, f1: 63, dur: 0.15, vol: 0.069, pan });
    } else {
      noise(t, { f0: 2400 * p, f1: 200, dur: 0.104, vol: 0.185, pan });
      tone(t, { type: 'triangle', f0: 239 * p, f1: 65, dur: 0.13, vol: 0.09, pan });
    }
  },
  bones: (t, o) => {
    // Three hollow knocks. A loose joint rebounds sooner and more softly.
    for (let i = 0; i < 3; i++) {
      const f = (580 + timbre() * 520) * o.p;
      tone(t + i * (0.046 - i * 0.006), { type: 'triangle', f0: f, f1: f * 0.69, dur: 0.063, vol: 0.092 - i * 0.018, pan: o.pan });
    }
    noise(t, { filter: 'bandpass', f0: 2760, f1: 1220, q: 1, dur: 0.058, vol: 0.13, pan: o.pan });
  },
  goo: (t, o) => {
    const sap = o.kind === 'sap';
    tone(t, { type: 'sine', f0: 324 * o.p, f1: 80, dur: 0.133, vol: 0.105, pan: o.pan });
    noise(t + 0.02, { filter: 'bandpass', f0: sap ? 3300 : 570, f1: sap ? 720 : 1890, q: sap ? 1 : 5, dur: 0.146, attack: 0.013, vol: 0.17, pan: o.pan });
  },
  wood: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 600, f1: 300, q: 2, dur: 0.18, vol: 0.3, pan: o.pan });
    tone(t, { type: 'square', f0: 180, f1: 90, dur: 0.08, vol: 0.07, pan: o.pan });
  },
  bigdie: (t, o) => {
    noise(t, { f0: 1000, f1: 80, dur: 0.45, vol: 0.3, pan: o.pan });
    tone(t, { type: 'sawtooth', f0: 160, f1: 40, dur: 0.4, vol: 0.12, lp: 800, pan: o.pan });
  },
  // A wound, as loud and as long as the blow was heavy (o.size 0.8-1.8, the share of his health it
  // took: Player.hurt): a bite, and a blow of 15% of his health or more with a low thump under it.
  hurt: (t, o) => {
    const v = 0.14 + 0.1 * o.size;
    tone(t, { type: 'square', f0: 180, f1: 70, dur: 0.18 * o.size, vol: v, lp: 1500 });
    noise(t, { f0: 1500, f1: 200, dur: 0.15, vol: v });
    tone(t, { type: 'sawtooth', f0: 420, f1: 160, dur: 0.12, vol: 0.1, lp: 1600 });
    if (o.size >= 1.4) tone(t, { type: 'sine', f0: 90, f1: 40, dur: 0.3, vol: 0.3 });
  },
  // His armor turning much of a blow (Player.hurt, PLATE): a short ring of struck plate, quietly
  // over the hurt, never in its place.
  plate: (t) => {
    noise(t, { filter: 'bandpass', f0: 3200, q: 3, dur: 0.06, vol: 0.08 });
    tone(t, { type: 'triangle', f0: 1760, f1: 1480, dur: 0.1, vol: 0.05 });
  },
  heal: (t) => arp(t, [523, 659, 784, 1046], 0.05, { type: 'triangle', dur: 0.18, vol: 0.08 }),
  levelup: (t) => {
    arp(t, [523, 659, 784, 1046, 1318], 0.07, { type: 'square', dur: 0.2, vol: 0.07 });
    arp(t, [262, 330, 392, 523], 0.07, { type: 'triangle', dur: 0.3, vol: 0.1 });
    tone(t + 0.35, { type: 'square', f0: 1568, dur: 0.45, vol: 0.05, attack: 0.01 });
  },
  // A card taken, a box ticked, a results row stamped NEW BEST: its pitch the caller's (the results'
  // NEW BEST rows step up; other callers give none). Its size the card's: 1 the two notes alone; 2 a
  // NEW weapon or relic, the octave ringing on; 3 the card that completes an evolution, a thump under
  // it and a bell and a shimmer over it.
  pick: (t, o) => {
    tone(t, { type: 'square', f0: 784 * o.p, dur: 0.06, vol: 0.09 });
    tone(t + 0.07, { type: 'square', f0: 1175 * o.p, dur: 0.15, vol: 0.09 });
    if (o.size >= 2) tone(t + 0.14, { type: 'triangle', f0: 1568 * o.p, dur: 0.3, vol: 0.05 });
    if (o.size >= 3) {
      tone(t, { type: 'sine', f0: 196, f1: 98, dur: 0.3, vol: 0.16 });
      tone(t + 0.21, { type: 'sine', f0: 2349 * o.p, dur: 0.7, vol: 0.04, attack: 0.005 });
      noise(t + 0.15, { filter: 'highpass', f0: 6000, f1: 10000, dur: 0.4, vol: 0.03, attack: 0.05 });
    }
  },
  // A level-up card turning face up: a papery snap and a soft note, its pitch the card's step up the
  // scale (the caller's); its size what the card's back shows, 2 a NEW card with a glint over it, 3
  // a gold one with two bells and a shimmer.
  flip: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 2600, f1: 1400, q: 2, dur: 0.035, vol: 0.09 });
    tone(t, { type: 'triangle', f0: 523 * o.p, dur: 0.07, vol: 0.05 });
    if (o.size === 2) tone(t + 0.02, { type: 'sine', f0: 2093 * o.p, dur: 0.18, vol: 0.03, attack: 0.003 });
    if (o.size >= 3) {
      tone(t + 0.02, { type: 'sine', f0: 1568, dur: 0.5, vol: 0.07, attack: 0.003 });
      tone(t + 0.1, { type: 'sine', f0: 2349, dur: 0.6, vol: 0.05, attack: 0.003 });
      noise(t + 0.08, { filter: 'highpass', f0: 6000, f1: 10000, dur: 0.4, vol: 0.03, attack: 0.05 });
    }
  },
  // The lucky fourth card dealt: a quick run of four high notes over its flip.
  lucky: (t) => arp(t + 0.03, [1568, 2093, 2637, 3136], 0.04, { type: 'triangle', dur: 0.16, vol: 0.045 }),
  // A chest coming up, by tier (o.size 1 champion's, 2 lord's, 3 boss's): one family rising in size,
  // a wooden knock and a glitter of struck bells falling then climbing; the lord's adds a low horn
  // under it, the boss's a deep boom, a gong and a longer glitter. Not the level-up's square arpeggio.
  chest: (t, o) => {
    const n = Math.max(1, Math.min(3, o.size || 1));
    noise(t, { filter: 'lowpass', f0: 700, f1: 200, dur: 0.12, vol: 0.25 });
    tone(t, { type: 'sine', f0: 160, f1: 90, dur: 0.15, vol: 0.2 });
    const bells = [2093, 1760, 1568, 1319, 1568, 1760, 2093, 2637, 3136, 3520].slice(0, 5 + n * 2);
    bells.forEach((f, i) => tone(t + 0.08 + i * 0.055, { type: 'sine', f0: f, dur: 0.5 + n * 0.15, vol: 0.05, attack: 0.003 }));
    if (n >= 2) for (const f of [131, 196, 262]) tone(t + 0.05, { type: 'sawtooth', f0: f, dur: 0.6 + n * 0.3, vol: 0.05, attack: 0.12, lp: 900 });
    if (n >= 3) {
      tone(t, { type: 'sine', f0: 55, f1: 32, dur: 1.2, vol: 0.4 * LEVEL.chest3 });
      for (const [f, v] of [[110, 0.12], [163, 0.06], [231, 0.05], [349, 0.03]]) tone(t + 0.02, { type: 'sine', f0: f, dur: 2.2, vol: v * LEVEL.chest3, attack: 0.005 });
    }
    noise(t + 0.1, { filter: 'highpass', f0: 6000, f1: 11000, dur: 0.6 + n * 0.3, vol: 0.03 + n * 0.015, attack: 0.15, curve: 'lin' });
  },
  // A swarm coming: wings, a fluttering hiss rising.
  warnswarm: (t, o) => {
    const k = LEVEL.warnswarm, p = approach(t, o.from, 0.5);
    for (let i = 0; i < 8; i++) noise(t + i * 0.07, { filter: 'bandpass', f0: (1800 + i * 250) * p, q: 3, dur: 0.06, vol: 0.09 * k });
    tone(t, { type: 'triangle', f0: 880 * p, f1: 1320 * p, dur: 0.6, vol: 0.04 * k });
  },
  // A ring closing: a bone rattle over two low drum beats.
  warnring: (t) => {
    // A descending pair of knocks carries the warning above the kick
    // drum and gives it a voice even on speakers that lose the low end.
    for (const d of [0, 0.32]) {
      tone(t + d, { type: 'sine', f0: 90, f1: 50, dur: 0.25, vol: 0.28 });
      const f = d ? 470 : 690;
      tone(t + d, { type: 'triangle', f0: f, f1: f * .65, dur: .14, vol: .095 });
    }
    for (let i = 0; i < 6; i++) noise(t + 0.05 + i * 0.05, { filter: 'highpass', f0: 2500, dur: 0.03, vol: 0.08 });
  },
  // A pack on the hunt: a howl, rising and falling.
  warnpack: (t, o) => {
    const k = LEVEL.warnpack, p = approach(t, o.from, 0.65);
    tone(t, { type: 'sawtooth', f0: 330 * p, f1: 620 * p, dur: 0.45, vol: 0.04 * k, lp: 1400, attack: 0.08 });
    tone(t + 0.45, { type: 'sawtooth', f0: 620 * p, f1: 400 * p, dur: 0.5, vol: 0.04 * k, lp: 1400 });
    tone(t + 0.05, { type: 'sine', f0: 166 * p, f1: 303 * p, dur: 0.45, vol: 0.022 * k, attack: 0.33 });
    tone(t + 0.44, { type: 'sine', f0: 303 * p, f1: 195 * p, dur: 0.46, vol: 0.02 * k, attack: 0.025 });
  },
  // The last stand (data/waves.js LAST_STAND): three heavy drum beats under a low horn rising.
  warnstand: (t) => {
    for (const d of [0, 0.28, 0.56]) tone(t + d, { type: 'sine', f0: 80, f1: 45, dur: 0.3, vol: 0.32 });
    tone(t + 0.1, { type: 'sawtooth', f0: 110, f1: 165, dur: 1.1, vol: 0.06, lp: 900, attack: 0.25 });
  },
  // Something stirs before a boss: a low rumble rising for 1.5 s.
  rumble: (t) => {
    noise(t, { filter: 'lowpass', f0: 120, f1: 420, dur: 1.6, vol: 0.32 * LEVEL.rumble, attack: 1.3, curve: 'lin' });
    tone(t, { type: 'sine', f0: 38, f1: 52, dur: 1.6, vol: 0.3 * LEVEL.rumble, attack: 1.2 });
  },
  // Thunder (game/weather.js): a recorded clap and roll, softer the smaller `size` (far off). Until
  // the recordings are in, synthesised: size 1 close by, a crack and a heavy roll; less, only a
  // soft late rumble.
  thunder: (t, o) => {
    const k = o.size;
    if (sample(t, 'thunder', { vol: THUNDER.vol * k, pan: o.pan, rate: 0.94 + timbre() * 0.12 })) return;
    if (k > 0.6) noise(t, { filter: 'highpass', f0: 1800, f1: 500, dur: 0.3, vol: 0.22 * k, pan: o.pan });
    noise(t + 0.02, { filter: 'lowpass', f0: 250 + 700 * k, f1: 50, dur: 2.2 + 1.2 * (1 - k), vol: 0.42 * k, attack: 0.03 + 0.5 * (1 - k), pan: o.pan });
    tone(t, { type: 'sine', f0: 52, f1: 30, dur: 1.8, vol: 0.22 * k, attack: 0.05 + 0.4 * (1 - k) });
    noise(t + 0.7, { filter: 'lowpass', f0: 320, f1: 60, dur: 2.6, vol: 0.18 * k, attack: 0.4, curve: 'lin', pan: -o.pan * 0.5 });
  },
  // The thunder that opens a spell of rain: the biggest clap, echoing off the hills.
  bigthunder: (t, o) => {
    if (!sample(t, 'bigthunder', { vol: THUNDER.big, pan: o.pan, echo: THUNDER.echo })) SFX.thunder(t, o);
  },
  // A step on wet ground (game/player.js, while it rains): a squelch in the mud.
  wetstep: (t) => sample(t, 'wetstep', { vol: WET_STEP, rate: 0.9 + timbre() * 0.2 }),
  // A crypt's lord waking: a short sting, two low stabs.
  lordsting: (t) => {
    tone(t, { type: 'sawtooth', f0: 147, dur: 0.18, vol: 0.12, lp: 1200 });
    tone(t, { type: 'sawtooth', f0: 156, dur: 0.18, vol: 0.1, lp: 1200 });
    tone(t + 0.2, { type: 'sawtooth', f0: 110, f1: 98, dur: 0.45, vol: 0.14, lp: 900 });
    noise(t, { filter: 'lowpass', f0: 500, f1: 100, dur: 0.3, vol: 0.15 });
  },
  // A boss slain: low and heavy - a falling boom, a long rumble - and a great bell struck over it.
  bossslain: (t) => {
    tone(t, { type: 'sine', f0: 70, f1: 28, dur: 1.4, vol: 0.5 });
    noise(t, { filter: 'lowpass', f0: 600, f1: 60, dur: 1.8, vol: 0.4, attack: 0.01 });
    for (const [f, v] of [[147, 0.2], [294, 0.1], [352, 0.07], [441, 0.06], [587, 0.04], [880, 0.025]]) tone(t + 0.18, { type: 'sine', f0: f, dur: 3.2, vol: v, attack: 0.004 });
  },
  // A crypt's lord slain: the same, smaller - a shorter boom and a smaller, higher bell.
  lordslain: (t) => {
    tone(t, { type: 'sine', f0: 95, f1: 45, dur: 0.7, vol: 0.38 });
    noise(t, { filter: 'lowpass', f0: 900, f1: 120, dur: 0.8, vol: 0.28 });
    for (const [f, v] of [[294, 0.12], [588, 0.06], [704, 0.04], [880, 0.03]]) tone(t + 0.12, { type: 'sine', f0: f, dur: 1.8, vol: v, attack: 0.004 });
  },
  // A champion slain (Game.killEnemy, CHAMP_FALL): the lord's bell an octave up and half as long, no
  // boom under it (its death's bigdie is the thud).
  champslain: (t, o) => {
    for (const [f, v] of [[588, 0.09], [1176, 0.045], [1408, 0.03], [1760, 0.02]]) tone(t + 0.04, { type: 'sine', f0: f, dur: 0.9, vol: v, attack: 0.004, pan: o.pan });
  },
  // A blow struck by hand landing in a crypt (Game.handLanded): a short low knock under the weapon's
  // own sound, a little lower for a crit or a killing blow (o.p).
  thud: (t, o) => {
    tone(t, { type: 'sine', f0: 120 * o.p, f1: 48, dur: 0.1, vol: 0.2, pan: o.pan });
    noise(t, { f0: 700, f1: 160, dur: 0.05, vol: 0.1, pan: o.pan });
  },
  // Aldric's shield rim hits the ground. The low plate rings briefly after the initial scrape.
  shieldfall: (t) => {
    noise(t, { filter: 'bandpass', f0: 2600, f1: 850, q: 0.8, dur: 0.05, vol: 0.24 });
    tone(t, { type: 'sine', f0: 114, f1: 68, dur: 0.14, vol: 0.26 });
    for (const [f, dur, vol] of [[263, 0.28, 0.15], [727, 0.19, 0.09], [1397, 0.11, 0.06]]) {
      tone(t, { type: 'sine', f0: f, dur, vol });
    }
  },
  // Air escaping the empty helm, thinning as Aldric's spirit rises.
  souldepart: (t) => {
    noise(t, { filter: 'bandpass', f0: 460, f1: 1150, q: 1.4, dur: 0.64, vol: 0.12, attack: 0.09, curve: 'lin' });
    tone(t, { type: 'sine', f0: 174, f1: 204, dur: 0.42, vol: 0.037, attack: 0.09 });
    noise(t + 0.1, { filter: 'bandpass', f0: 1150, f1: 1750, q: 3, dur: 0.49, vol: 0.047, attack: 0.14 });
  },
  // The hero rising again: a swell climbing from below into a bright held chord.
  revive: (t) => {
    tone(t, { type: 'sine', f0: 110, f1: 440, dur: 0.8, vol: 0.2, attack: 0.3 });
    noise(t, { filter: 'bandpass', f0: 400, f1: 6000, q: 1.5, dur: 0.9, vol: 0.12, attack: 0.6 });
    for (const [f, v] of [[440, 0.06], [554, 0.05], [659, 0.05], [880, 0.04]]) tone(t + 0.7, { type: 'sawtooth', f0: f, dur: 1.3, vol: v * 0.7, attack: 0.05, lp: 3000 });
  },
  // A new record, a personal best: a fanfare - three quick notes and a held chord, a bell on top.
  record: (t) => {
    const k = LEVEL.record;
    [[523, 0], [659, 0.11], [784, 0.22]].forEach(([f, d]) => tone(t + d, { type: 'square', f0: f, dur: 0.1, vol: 0.06 * k }));
    for (const f of [523, 659, 784, 1046]) tone(t + 0.36, { type: 'square', f0: f, dur: 0.9, vol: 0.035 * k, attack: 0.01 });
    tone(t + 0.36, { type: 'sine', f0: 2093, dur: 1.4, vol: 0.05 * k, attack: 0.003 });
  },
  // A hero unlocked: the bell, then a rising call answered.
  unlock: (t) => {
    for (const [f, v] of [[220, 0.18], [440, 0.09], [556, 0.06], [660, 0.05]]) tone(t, { type: 'sine', f0: f, dur: 2.4, vol: v, attack: 0.005 });
    arp(t + 0.3, [440, 554, 659, 880, 1109], 0.09, { type: 'triangle', dur: 0.5, vol: 0.07 });
  },
  chestopen: (t) => {
    tone(t, { type: 'sawtooth', f0: 90, f1: 60, dur: 0.25, vol: 0.12, lp: 600 });
    arp(t + 0.1, [784, 988, 1175, 1568, 1976], 0.05, { type: 'triangle', dur: 0.4, vol: 0.08 });
  },
  // A chest's lid flying up on its screen (ui/chest.js), by tier (o.size 1 a champion's, 2 a
  // lord's, 3 a boss's): chestopen's sweep over a wooden knock; a lord's two bells and a low chord
  // under them, a boss's a deep boom and a long shimmer too, kept under the boss chest's own lead-in.
  chestlid: (t, o) => {
    const n = Math.max(1, Math.min(3, o.size || 1));
    SFX.chestopen(t);
    noise(t, { filter: 'lowpass', f0: 900, f1: 200, dur: 0.1, vol: 0.2 });
    tone(t, { type: 'sine', f0: 150, f1: 70, dur: 0.16, vol: 0.18 });
    if (n >= 2) {
      arp(t + 0.35, [2349, 3136], 0.05, { type: 'triangle', dur: 0.5, vol: 0.06 });
      for (const f of [392, 587]) tone(t + 0.1, { type: 'triangle', f0: f, dur: 0.6, vol: 0.05, attack: 0.02 });
    }
    if (n >= 3) {
      tone(t, { type: 'sine', f0: 60, f1: 32, dur: 0.8, vol: 0.2 });
      noise(t + 0.1, { filter: 'highpass', f0: 5000, f1: 11000, dur: 1, vol: 0.05, attack: 0.1 });
    }
  },
  // The Sunscorch's three seals. The opening call leaves the fifth hanging.
  // The player's footsteps play D, A, high D and release the chord.
  sunrise: (t) => {
    sunBell(t, 294, 0.14);
    sunBell(t + 0.13, 440, 0.12);
  },
  sunseal: (t, o) => sunBell(t, o.size === 2 ? 880 : 587, 0.15),
  suncrown: (t) => {
    sunBell(t, 1175, 0.16);
    tone(t, { type: 'sine', f0: 147, f1: 73, dur: 0.38, vol: 0.22, attack: 0.012 });
    arp(t + 0.045, [294, 440, 587, 740, 880], 0.053, { type: 'triangle', vol: 0.08, dur: 0.84, attack: 0.023 });
  },
  shrine: (t) => {
    arp(t, [440, 554, 659, 880], 0.08, { type: 'triangle', dur: 0.6, vol: 0.08, attack: 0.04 });
    noise(t, { filter: 'bandpass', f0: 2000, f1: 6000, q: 2, dur: 1, vol: 0.06, attack: 0.3 });
  },
  // A boss's boon taken for the night (the trophy's card): a warm rising swell under a slow triangle
  // chord and a bell, not the altar's shrine (heard when it is touched) or the level-up's square run;
  // just under the level-up.
  boon: (t) => {
    tone(t, { type: 'sine', f0: 131, f1: 196, dur: 0.5, vol: 0.105, attack: 0.03 });
    arp(t, [392, 494, 587, 784], 0.07, { type: 'triangle', dur: 0.5, vol: 0.052, attack: 0.01 });
    tone(t + 0.28, { type: 'sine', f0: 1568, dur: 0.9, vol: 0.034, attack: 0.005 });
  },
  boss: (t, o) => scoreEncounter(tone, noise, t, o.kind, o.size < 1),
  bell: (t) => {
    for (const [f, v] of [[220, 0.2], [440, 0.1], [556, 0.06], [660, 0.05], [880, 0.03]]) {
      tone(t, { type: 'sine', f0: f, dur: 2.5, vol: v, attack: 0.005 });
    }
  },
  // A night won (Game.victory): the longest of them. A swell from below under two rising
  // chords, the third held with the great bell struck on it (in A),
  // a run up the top and a shimmer; placed between a boss's fall and an evolution by measurement.
  dawn: (t) => {
    const k = LEVEL.dawn;
    tone(t, { type: 'sine', f0: 55, f1: 110, dur: 1.2, vol: 0.2, attack: 0.6 });
    [[294, 370, 440], [330, 415, 494]].forEach((ch, i) => ch.forEach((f) => tone(t + 0.25 + i * 0.32, { type: 'sawtooth', f0: f, dur: 0.5, vol: 0.07 * k, attack: 0.03, lp: 2600 })));
    for (const f of [440, 554, 659, 880]) tone(t + 0.89, { type: 'sawtooth', f0: f, dur: 2.6, vol: 0.05 * k, attack: 0.04, lp: 2600, curve: 'lin' });
    tone(t + 0.89, { type: 'sine', f0: 110, f1: 55, dur: 0.6, vol: 0.3 * k });
    for (const [f, v] of [[220, 0.26], [440, 0.13], [556, 0.078], [660, 0.065], [880, 0.039], [1320, 0.026]]) tone(t + 0.89, { type: 'sine', f0: f, dur: 3.4, vol: v * k, attack: 0.005 });
    arp(t + 1.0, [880, 1109, 1319, 1760, 2217], 0.08, { type: 'triangle', dur: 0.7, vol: 0.045 * k });
    noise(t + 0.89, { filter: 'highpass', f0: 5000, f1: 11000, dur: 2.2, vol: 0.06 * k, attack: 0.1 });
  },
  // The fury orb full: a bright two-note chime over a soft low swell and a shimmer, rising.
  furyready: (t) => {
    const k = LEVEL.furyready;
    tone(t, { type: 'sine', f0: 220, f1: 440, dur: 0.5, vol: 0.12 * k, attack: 0.04 });
    tone(t, { type: 'triangle', f0: 1046, dur: 0.35, vol: 0.09 * k, attack: 0.004 });
    tone(t + 0.09, { type: 'triangle', f0: 1568, dur: 0.6, vol: 0.09 * k, attack: 0.004 });
    tone(t + 0.09, { type: 'sine', f0: 3136, dur: 0.4, vol: 0.025 * k, attack: 0.004 });
    noise(t + 0.05, { filter: 'highpass', f0: 5000, f1: 9000, dur: 0.5, vol: 0.05 * k, attack: 0.08 });
  },
  // The ultimate's launch: a rising rush and a chord, a low hit under it; the chord each
  // ultimate's own (ULT_VOICE, o.kind: Game.launchUlt), the rush, the hit and the level the same.
  ult: (t, o) => {
    const v = ULT_VOICE[o.kind] || ULT_VOICE.whirlwind;
    tone(t, { type: 'sine', f0: 75, f1: 38, dur: 0.35, vol: 0.4 });
    noise(t, { filter: 'lowpass', f0: 900, f1: 120, dur: 0.18, vol: 0.3 });
    noise(t, { f0: 300, f1: 5000, dur: 0.6, vol: 0.3, attack: 0.15 });
    arp(t + 0.05, v.notes, v.step, { type: v.type, dur: 0.5, vol: v.vol, lp: 2500 });
    tone(t + 0.15, { type: 'sine', f0: 60, f1: 120, dur: 0.6, vol: 0.25 });
  },
  // A foe's shot: a rising zip and a short glint over it, so the threat is heard in a fight.
  enemyshot: (t, o) => {
    const fire = o.kind === 'firebolt' || o.kind === 'cryptfireball';
    const dry = o.kind === 'arrow' || o.kind === 'bone' || o.kind === 'thornbolt' || o.kind === 'queenthorn';
    const ice = o.kind === 'iceshard';
    // Same rising interval on every hostile volley, with different releases.
    tone(t, { type: 'triangle', f0: 330, f1: 990, dur: 0.16, vol: 0.127, pan: o.pan });
    noise(t, { filter: 'bandpass', f0: fire ? 660 : 3400, f1: fire ? 1460 : 760, q: 1.5, dur: dry ? 0.085 : 0.18, vol: 0.24, pan: o.pan });
    tone(t + 0.023, { type: 'sine', f0: ice ? 1830 : dry ? 756 : 928, f1: ice ? 1720 : 602, dur: dry ? 0.08 : 0.19, vol: 0.061, pan: o.pan });
  },
  // A charger's dash, a swarm's batch, a champion come (enemies.js, spawner.js, bosses.js).
  charge: (t, o) => tone(t, { type: 'sawtooth', f0: 90, f1: 240, dur: 0.35, vol: 0.16, lp: 900, pan: o.pan }),
  // The reactions (reactions.js), each a short sound of its own as its word shows: Scald's steam
  // hiss, Combust's whoomph catching (explode() brings its boom), Shatter's glass.
  scald: (t, o) => {
    noise(t, { filter: 'highpass', f0: 3000, f1: 7000, dur: 0.3, vol: 0.1, attack: 0.01, pan: o.pan });
    tone(t, { type: 'triangle', f0: 880, f1: 1320, dur: 0.12, vol: 0.05, pan: o.pan });
  },
  combust: (t, o) => {
    noise(t, { filter: 'bandpass', f0: 500, f1: 2400, q: 0.8, dur: 0.22, vol: 0.12, attack: 0.03, pan: o.pan });
    tone(t, { type: 'sawtooth', f0: 220, f1: 660, dur: 0.16, vol: 0.05, lp: 2000, pan: o.pan });
  },
  shatter: (t, o) => {
    for (let i = 0; i < 5; i++) tone(t + i * 0.012, { type: 'triangle', f0: 3200 - i * 380, f1: 1600, dur: 0.14, vol: 0.05, pan: o.pan });
    noise(t, { filter: 'highpass', f0: 7000, dur: 0.1, vol: 0.1, pan: o.pan });
  },
  // A power-up or a shrine's blessing running out (Player.update): a soft falling chime; the Ward
  // Bubble's a step higher a second before it goes (o.p 1.5), as its shell starts to flicker.
  buffout: (t, o) => {
    tone(t, { type: 'triangle', f0: 880 * o.p, f1: 440 * o.p, dur: 0.25, vol: 0.07 });
    tone(t + 0.12, { type: 'triangle', f0: 660 * o.p, f1: 330 * o.p, dur: 0.3, vol: 0.06 });
  },
  // The horde's own cues, never the hero's sounds: tones only, at or under their neighbours. A
  // Shaman's rally (the horde round it quicker and hardier): two low grunts over two
  // drum beats, not the hero's heal chime.
  rally: (t, o) => {
    for (const d of [0, 0.15]) {
      tone(t + d, { type: 'sawtooth', f0: 185, f1: 139, dur: 0.12, vol: 0.06, lp: 1200, pan: o.pan });
      tone(t + d, { type: 'sine', f0: 110, f1: 65, dur: 0.14, vol: 0.12, pan: o.pan });
    }
  },
  // The Gem Eater swallowing a soul gem: a falling gulp, not the hero's gem ding.
  gulp: (t, o) => {
    tone(t, { type: 'sine', f0: 520, f1: 140, dur: 0.1, vol: 0.09, pan: o.pan });
    tone(t + 0.07, { type: 'square', f0: 180, f1: 110, dur: 0.05, vol: 0.03, pan: o.pan });
  },
  // A champion come: a horn call, two short notes and a long one a fifth up over a low thump; it
  // rises where a lord's waking (lordsting) falls, and is not a charger's dash. Level with that
  // waking (measured at the effects bus: -30 dB over its loudest 40 ms, the waking's -31).
  champion: (t) => {
    for (const d of [0, 0.13]) tone(t + d, { type: 'sawtooth', f0: 165, dur: 0.11, vol: 0.06, lp: 1300 });
    tone(t + 0.26, { type: 'sawtooth', f0: 247, dur: 0.5, vol: 0.066, lp: 1500, attack: 0.015 });
    tone(t + 0.26, { type: 'sawtooth', f0: 249, dur: 0.5, vol: 0.042, lp: 1500, attack: 0.015 });
    tone(t, { type: 'sine', f0: 82, f1: 55, dur: 0.3, vol: 0.12 });
  },
  // The Gilded Thief come: a run of coins up to a bell, not the one coin of every pickup.
  thief: (t) => {
    arp(t, [1319, 988, 1319, 1568, 1976], 0.06, { type: 'square', dur: 0.09, vol: 0.055 });
    tone(t + 0.3, { type: 'triangle', f0: 2637, dur: 0.45, vol: 0.05, attack: 0.003 });
    tone(t + 0.3, { type: 'sine', f0: 1319, dur: 0.45, vol: 0.04, attack: 0.003 });
  },
  slam: (t) => {
    noise(t, { f0: 700, f1: 60, dur: 0.6, vol: 0.4 });
    tone(t, { type: 'sine', f0: 70, f1: 30, dur: 0.5, vol: 0.45 });
  },
  teleport: (t) => {
    tone(t, { type: 'sine', f0: 300, f1: 1800, dur: 0.3, vol: 0.08 });
    noise(t, { filter: 'bandpass', f0: 1000, f1: 5000, q: 3, dur: 0.3, vol: 0.1 });
  },
  relic: (t) => {
    arp(t, [523, 659, 784, 1046, 1318, 1568], 0.04, { type: 'triangle', dur: 0.9, vol: 0.08 });
    noise(t, { filter: 'highpass', f0: 3000, dur: 1.2, vol: 0.12, attack: 0.05 });
    tone(t, { type: 'sine', f0: 80, f1: 40, dur: 0.8, vol: 0.3 });
  },
  // The hero's heart near death (Player.update): two thumps, closer and harder as his health falls
  // (o.size 1 at 30% to 2 at none); the triangle over each sub thump is what small speakers carry.
  heartbeat: (t, o) => {
    const u = o.size - 1, gap = 0.18 / o.size;
    tone(t, { type: 'sine', f0: 70, f1: 45, dur: 0.12, vol: 0.25 });
    tone(t, { type: 'triangle', f0: 180, f1: 100, dur: 0.09, vol: 0.08 + 0.06 * u });
    noise(t, { filter: 'lowpass', f0: 500, f1: 150, dur: 0.04, vol: 0.06 });
    tone(t + gap, { type: 'sine', f0: 62, f1: 40, dur: 0.14, vol: 0.2 });
    tone(t + gap, { type: 'triangle', f0: 160, f1: 90, dur: 0.1, vol: 0.06 + 0.05 * u });
  },
  // A boss nearly done (Game.update, under LOW_HP): a single slow drum of its own, against the
  // hero's double thump, so the two never share one limit.
  bossbeat: (t) => {
    tone(t, { type: 'sine', f0: 55, f1: 36, dur: 0.25, vol: 0.28 });
    tone(t, { type: 'sawtooth', f0: 98, f1: 49, dur: 0.22, vol: 0.12, lp: 500 });
    noise(t, { filter: 'lowpass', f0: 700, f1: 120, dur: 0.08, vol: 0.1 });
  },
  ui: (t, o) => {
    tone(t, { type: 'triangle', f0: 740 * o.p, f1: 637 * o.p, dur: 0.062, vol: 0.071 });
    tone(t, { type: 'sine', f0: 1661 * o.p, dur: 0.029, vol: 0.024 });
  },
  select: (t) => {
    arp(t, [784, 1046], 0.056, { type: 'triangle', dur: 0.15, vol: 0.089 });
    tone(t + 0.059, { type: 'sine', f0: 1568, dur: 0.175, vol: 0.028 });
  },
  back: (t) => arp(t, [523, 392], 0.045, { type: 'triangle', dur: 0.095, vol: 0.078 }),
  deny: (t) => {
    arp(t, [208, 156], 0.074, { type: 'square', lp: 940, dur: 0.13, vol: 0.063 });
  },
  // Fresh snow underfoot (the Frostfell's, Player.update): two short crunches, a little under the
  // wet step.
  step: (t) => {
    noise(t, { filter: 'bandpass', f0: 1800, f1: 900, q: 0.8, dur: 0.07, vol: 0.14 });
    noise(t + 0.035, { filter: 'bandpass', f0: 1400, f1: 700, q: 0.8, dur: 0.05, vol: 0.08 });
  },
  stair: (t, o) => scoreStair(tone, noise, t, o.kind === 'exit', o.size),
  descend: (t, o) => {
    const up = o.kind === 'exit';
    arp(t, up ? [131, 196, 262, 330, 392] : [392, 330, 262, 196, 131], 0.12, { type: 'triangle', dur: 0.5, vol: 0.1 });
    if (o.kind) {
      // The portcullis catches as the scene changes at the fade's midpoint.
      noise(t, { filter: 'bandpass', f0: 260, f1: 830, dur: 0.59, vol: 0.155, attack: 0.26, curve: 'lin' });
      tone(t + 0.565, { type: 'sine', f0: 165, f1: 48, dur: 0.39, vol: 0.17 });
      noise(t + 0.569, { f0: 2100, f1: 310, dur: 0.17, vol: 0.18 });
      tone(t + 0.591, { type: 'sine', f0: up ? 1568 : 785, dur: 0.59, vol: 0.047 });
    }
    noise(t, { f0: 400, f1: 100, dur: 1.5, vol: 0.2, attack: 0.3 });
  },
};

const weaponFamily = { hit: 'slash', crit: 'shard', bones: 'wood', burn: 'fireball', aura: 'shard', rumble: 'whoosh',
  reap: 'whoosh', gem: 'shard', explode: 'fireball', glaive: 'blade', glaiveBack: 'blade', glaiveCatch: 'wood' };
// Persistent fields report every contact. Hear the material in pulses and
// keep the limits separate from pickups, enemy blows and other weapons.
const weaponLimits = { hit: [0.19, 1], crit: [0.18, 1], bones: [0.12, 2], arrow: [0.054, 3], dagger: [0.055, 3],
  explode: [0.21, 1], zap: [0.074, 3],
  glaive: [0.075, 2], glaiveBack: [0.16, 1], glaiveCatch: [0.16, 1] };
export function weaponSfx(w, name, opts) {
  const id = w?.soundId || w?.baseId || w?.id;
  const formId = w?.id || id;
  w?.g?.onWeaponCue?.(id, name, formId, opts);
  sfx(name, id ? { ...opts, weaponId: id, formId } : opts);
}

export function stairSound(before, after, duration, direction) {
  const beat = stairBeat(before, after, duration);
  if (beat) sfx('stair', { kind: direction, size: beat });
}

// Several simultaneous impacts add energy even after each effect's own
// voice limit. Track recent launches/deaths/hits, using the audio clock so
// the result stays independent of frame rate. Leave isolated sounds alone.
// Beyond three overlapping hits, ease down toward a 16 dB cut. In a
// full wave, the longer tails of repeated effects otherwise mask the song.
// This sits after duckCombat: warnings and drops go straight to sfxBus.
function levelCrowd(t) {
  A.activity = A.activity * Math.exp((A.lastImpact - t) / .32) + 1;
  A.lastImpact = t;
  if (A.activity <= 3 || t - A.lastTrim < .032) return;
  A.lastTrim = t;
  const gain = A.crowd.gain;
  anchorGain(gain, t);
  gain.setTargetAtTime(Math.max(.16, 3 / A.activity), t, .025);
  gain.setTargetAtTime(1, t + .24, .18);
}

export function sfx(name, opts = {}) {
  if (!A.ctx || A.vol.sfx <= 0 || A.hushed) return;
  if (A.weaponAudition !== null && !opts.weaponId) return;
  const fn = SFX[name] || (opts.weaponId && SFX[weaponFamily[name]]);
  if (!fn) return;
  const t = A.ctx.currentTime;
  const lim = (opts.weaponId && weaponLimits[name]) || LIMITS[name];
  if (lim) {
    // Reuse a short queue per sound. Release voices on the audio clock
    // even if the main thread is busy, without a timer on every hit.
    const key = opts.weaponId ? opts.weaponId + '/' + name : name;
    let v = A.voices.get(key);
    if (!v) {
      v = { last: -Infinity, next: 0, free: new Float64Array(lim[1]) };
      A.voices.set(key, v);
    }
    if (t - v.last < lim[0] || t < v.free[v.next]) return;
    v.last = t;
    v.free[v.next] = t + 0.16;
    v.next = (v.next + 1) % lim[1];
  }
  try {
    const o = { p: opts.pitch ?? 1, pan: opts.pan ?? 0, size: opts.size ?? 1, kind: opts.kind, from: opts.from };
    // Nested recipes (thaw, banish) follow the outer name's bus.
    BUS = opts.weaponId || COMBAT.has(name) ? A.combatBus : A.sfxBus;
    if (BUS === A.combatBus && A.weaponAudition === null) levelCrowd(t);
    const rate = (1 + (o.p - 1) * RECORDED.pitch) / Math.pow(o.size, 0.25);
    // A cue that is not a weapon's keeps its own sound.
    const style = opts.weaponId ? A.weaponAudition ?? weaponSoundChoice(opts.weaponId) : 'current';
    const choice = resolveWeaponSound(style, opts.weaponId, opts.formId);
    if (choice.startsWith('clip:')) {
      const loading = loadWeaponRecording(A.ctx, choice.slice(5));
      if (loading.ready) {
        // A custom recording is the complete throw, never replayed on the turn and catch.
        if (name === 'glaiveBack' || name === 'glaiveCatch') return;
        playWeaponRecording(A.ctx, out(o.pan), loading.ready, t + 0.005, rate, style === 'current' ? 0.81 : 1);
        if (style === 'current') playWeaponVoice(A.ctx, BUS, name, style, opts, t + 0.005, true);
        return;
      }
      loading.catch(() => {});
    }
    if (opts.weaponId && opts.weaponSound !== false &&
      playWeaponVoice(A.ctx, BUS, name, style.startsWith('clip:') ? 'current' : style, opts, t + 0.005)) return;
    const family = opts.weaponId ? weaponFamily[name] || name : name;
    const alternative = opts.weaponSound !== false && scheduleWeaponSound(A.ctx, BUS, family, choice, opts, t + 0.005);
    const vol = name === 'hit' || name === 'crit' ? RECORDED.vol * IMPACT_GAIN : RECORDED.vol;
    if (!alternative && !(RECORDED.names.has(name) && sample(t + 0.005, name, { vol, pan: o.pan, rate }))) fn(t + 0.005, o);
    if (ducks(name, o.size)) duckMusic();
    // After the limits above: a cue its limit swallowed dips nothing.
    const cut = name === 'gear' ? (o.size >= GEAR_CUT.rarity ? GEAR_CUT.secs : 0) : CUTS[name];
    if (cut) duckCombat(cut);
  } catch {
    /* audio graph errors should never break the game */
  } finally {
    BUS = null;
  }
}

// A cue or a change of scene can arrive partway through an existing ramp.
// Retain the current level before cancelling its endpoint.
function anchorGain(g, now) {
  const level = g.value;
  if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now);
  else {
    g.cancelScheduledValues(now);
    g.setValueAtTime(level, now);
  }
  return level;
}

// The music lowered by `db` for `secs` (down in DUCK.down, back up over DUCK.up), from wherever
// it stands now, so a beat over a beat holds it down without a jump.
export function duckMusic(secs = DUCK.secs, db = DUCK.db) {
  if (!A.ctx || !A.duck) return;
  const g = A.duck.gain, now = A.ctx.currentTime, low = Math.pow(10, db / 20);
  anchorGain(g, now);
  g.linearRampToValueAtTime(low, now + DUCK.down);
  g.setValueAtTime(low, now + Math.max(DUCK.down, secs - DUCK.up));
  g.linearRampToValueAtTime(1, now + secs);
}

// The fight's sounds lowered under a cue (CUTS), as duckMusic lowers the music. A dip never ends
// sooner than one already running, so a short chime can't cut a warning's dip short.
export function duckCombat(secs, db = COMBAT_DUCK.db) {
  if (!A.ctx || !A.combatBus || !(secs > 0) || !db) return;
  const g = A.combatBus.gain, now = A.ctx.currentTime, low = Math.pow(10, db / 20);
  const end = A.combatDuckEnd = Math.max(now + secs, A.combatDuckEnd);
  anchorGain(g, now);
  g.linearRampToValueAtTime(low, now + COMBAT_DUCK.down);
  g.setValueAtTime(low, Math.max(now + COMBAT_DUCK.down, end - COMBAT_DUCK.up));
  g.linearRampToValueAtTime(1, end);
}

// A quiet fire close to the camp and the occasional pair of calls from
// the eaves. Schedule only the current beat, so leaving the village never
// leaves a loop playing, and returning from a background tab never catches up.
let villageBeat = -1;
export function villageBed(t, dx, dy, panel = false) {
  if (!A.ctx || A.hushed || A.vol.sfx <= 0 || A.weaponAudition !== null) return;
  const beat = Math.floor(t * 7);
  if (beat === villageBeat) return;
  villageBeat = beat;
  const now = A.ctx.currentTime + 0.005, level = panel ? 0.25 : 1;
  try {
    const warmth = Math.max(0, 1 - Math.hypot(dx, dy) / 136);
    if (warmth > 0) {
      const vol = level * warmth, pan = Math.max(-0.65, Math.min(0.65, dx / 90));
      if (beat % 2 === 0) noise(now, { filter: 'lowpass', f0: 810, f1: 340, dur: 0.62, attack: 0.12, vol: vol * 0.055, pan, curve: 'lin' });
      if (timbre() < 0.42) {
        const k = timbre();
        noise(now + k * 0.1, { filter: 'bandpass', f0: 900 + k * 2800, f1: 530, dur: 0.07 + 0.08 * k, vol: vol * (0.022 + 0.06 * k), pan });
      }
    }
    if (beat % 53 === 13) {
      const pan = Math.sin(beat) * 0.5, pitch = (beat % 3) * 140;
      tone(now, { type: 'sine', f0: 2100 + pitch, f1: 2750 + pitch, dur: 0.12, vol: 0.009 * level, attack: 0.03, pan });
      tone(now + 0.15, { type: 'sine', f0: 2420 + pitch, f1: 1690 + pitch, dur: 0.13, vol: 0.007 * level, attack: 0.023, pan });
    }
  } catch {
    /* A missing sound must not interrupt a visit. */
  }
}

// Schedule the next sound against the run clock and guard against fast-forward
// on the audio clock as well. A pause or a map change never queues missed calls.
let lastLandscape = -Infinity;
export function landscapeSound(game) {
  const now = game.clock;
  if (now < (game.nextLandscape ?? 1.8)) return;
  game.nextLandscape = now + 5.5 + 6.5 * timbre();
  if (!A.ctx || A.hushed || A.weaponAudition !== null || A.vol.sfx <= 0 ||
      A.ctx.currentTime - lastLandscape < 2 || game.boss || game.card ||
      game.settings.weather === false || (!game.inCrypt && game.weather?.now.rain > 0.3)) return;
  const kind = game.world.info ? game.world.look : game.look.id;
  lastLandscape = A.ctx.currentTime;
  try {
    BUS = A.combatBus;
    scoreLandscape(tone, noise, lastLandscape + 0.005, kind, 0.86 + timbre() * 0.28, 1.32 * timbre() - 0.66);
  } catch {
    // Audio support is optional.
  } finally {
    BUS = null;
  }
}

// The weather's bed (game/weather.js): rain, the recorded shower looping under the sound effects'
// volume (a filtered hiss until the recording is in). Each call holds it where asked for a moment;
// called no more (a pause, the menus, the run's end), it fades out by itself. A bed held at
// nothing for BED_IDLE s (the rain passed, or the run left) stops, so no silent loop runs on in the
// audio thread; the next rain starts a fresh one.
const BED = { rain: null, timer: 0 };
const BED_IDLE = 4;
function bed(make, buf) {
  const ctx = A.ctx, src = ctx.createBufferSource();
  src.buffer = buf || A.noiseBuf;
  src.loop = true;
  const f = buf ? [] : make(ctx), g = ctx.createGain();
  g.gain.value = 0;
  if (f.length) {
    src.connect(f[0]);
    f[f.length - 1].connect(g);
  } else src.connect(g);
  g.connect(A.sfxBus);
  src.start(0, timbre() * src.buffer.duration);
  return { g, f, src, sampled: !!buf };
}
function retireBed() {
  BED.timer = 0;
  const b = BED.rain;
  if (!b) return;
  if (A.ctx.currentTime - b.heard < BED_IDLE) {
    BED.timer = setTimeout(retireBed, 1000);
    return;
  }
  BED.rain = null;
  try {
    b.src.stop();
    b.g.disconnect();
  } catch {
    /* audio graph errors should never break the game */
  }
}
function hold(param, v, now) {
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.setTargetAtTime(v, now, 0.35);
  param.setTargetAtTime(0, now + 0.6, 0.3);
}
export function weatherBed(rain) {
  if (!A.ctx || A.hushed || A.vol.sfx <= 0 || !A.noiseBuf) return;
  try {
    const now = A.ctx.currentTime, shower = sampleBuf('rain');
    // The hiss gives way to the recording once it is in.
    if (BED.rain && !BED.rain.sampled && shower) {
      BED.rain.g.gain.setTargetAtTime(0, now, 0.3);
      BED.rain.src.stop(now + 2);
      BED.rain = null;
    }
    if (!BED.rain && rain > 0) {
      BED.rain = bed((ctx) => {
        const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 700;
        lp.type = 'lowpass';
        lp.frequency.value = 5500;
        hp.connect(lp);
        return [hp, lp];
      }, shower);
    }
    if (BED.rain) {
      hold(BED.rain.g.gain, (BED.rain.sampled ? RAIN_LEVEL : 0.1) * rain, now);
      if (rain > 0) BED.rain.heard = now;
      if (!BED.timer) BED.timer = setTimeout(retireBed, 1000);
    }
  } catch {
    /* audio graph errors should never break the game */
  }
}

// The sounds' names, and those with a limit, for the tests.
export const soundNames = () => Object.keys(SFX);
export const limited = (name) => !!LIMITS[name];

// ---------------------------------------------------------------- music --

function resolveMusic(name, stage = A.requestedStage) {
  if (name === 'title' && A.menuOverride) return name;
  if (name === 'victory' && A.files && !A.files.victory) return 'results';
  const role = musicRoleForCue(name);
  if (!role) return name;
  const selected = recordingFor(A.musicTracks[role], name, stage).piece;
  // A missing or older manifest retains the original cue rather than silencing combat.
  if (A.files?.[selected]) return selected;
  if (role === 'battle' && !A.files?.[name]) return 'forest';
  if (name === 'village' && !A.files?.village) return 'title';
  return name;
}

// Every role's choice at once, as the settings hold them (settings.musicTracks).
export function setMusicTracks(choices) {
  const normalized = normalizeMusicTracks(choices);
  for (const [role, id] of Object.entries(normalized)) setMusicTrack(role, id);
  return { ...A.musicTracks };
}

// One role's choice (a track id the role offers, else its default), returned as kept. A choice made
// in a menu does not start its recording. When the role's cue is the one playing, the new track
// takes over at once, or when a preview sounding now ends.
export function setMusicTrack(role, id) {
  if (!Object.hasOwn(DEFAULT_MUSIC, role)) return null;
  const selected = normalizeMusicTrack(id, role);
  if (selected === A.musicTracks[role]) return selected;
  A.musicTracks[role] = selected;
  if (musicRoleForCue(A.requestedMusic) === role) {
    const piece = resolveMusic(A.requestedMusic);
    if (!A.preview) playMusic(A.requestedMusic, { stage: A.requestedStage });
    else if (musicReady() && A.files?.[piece]) {
      // Once confirmed, use the remaining preview time to buffer the real song.
      // Merely hovering over candidates still downloads only their short excerpts.
      const selectedTrack = track(piece);
      if (!selectedTrack.playing) {
        selectedTrack.el.preload = 'auto';
        selectedTrack.el.load();
      }
    }
  }
  return selected;
}

function connectMusic(el, level, preview = false) {
  if (A.direct) return A.direct.connect(el, level, preview);
  const gain = A.ctx.createGain();
  gain.gain.value = level;
  const source = A.ctx.createMediaElementSource(el);
  source.connect(gain);
  gain.connect(preview ? A.musicBus : A.backgroundMusicBus);
  return { gain, source };
}

function previewBackground(quiet) {
  if (quiet) A.battle?.stop();
  if (A.direct) return A.direct.quiet(quiet);
  if (!A.backgroundMusicBus) return;
  const gain = A.backgroundMusicBus.gain, now = A.ctx.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(quiet ? 0 : 1, now, quiet ? .008 : .04);
}

function disposePreview(preview) {
  if (preview.disposed) return;
  preview.disposed = true;
  clearTimeout(preview.timer);
  clearTimeout(preview.loadingTimer);
  preview.el.pause();
  preview.el.removeAttribute?.('src');
  preview.el.load?.();
  preview.source?.disconnect();
  preview.gain.disconnect();
}

function finishPreview(preview, restore = true) {
  if (A.preview !== preview) return;
  A.preview = null;
  disposePreview(preview);
  if (!restore) return;
  // A track chosen while auditioning is its role's choice at once, but its full recording waits
  // until the preview ends or the menu is left.
  const piece = A.requestedMusic ? resolveMusic(A.requestedMusic) : A.songName;
  if (piece && A.files?.[piece] && (piece !== A.songName || !piecePlaying(piece))) {
    A.songName = piece;
    startPiece(piece, .2);
  }
  previewBackground(false);
}

function cancelPreviewForMusic() {
  if (!A.preview) return;
  finishPreview(A.preview, false);
  previewBackground(false);
}

// These are small, pre-cut excerpts from the selected recording. No
// fifteen-minute file is fetched or sought just to browse a different song.
export function previewMusicTrack(id, cue = A.requestedMusic) {
  const choice = recordingFor(id, cue, A.requestedStage);
  if (!choice) return null;
  const selected = id;
  if (A.preview?.id === selected && A.preview.recording === choice.id) return musicPreview();
  if (typeof Audio !== 'function' || typeof window === 'undefined') return null;
  if (!musicReady()) {
    A.startingPreview = true;
    try { initAudio(); } finally { A.startingPreview = false; }
  } else initAudio();
  if (!musicReady()) return null;
  if (A.preview) cancelPreviewForMusic();
  clearTimeout(A.cutTimer);
  const path = choice.preview || `combat/previews/${selected}-10s.mp3`;
  const el = new Audio(MUSIC_DIR + recordingUrl(path, musicProbe()));
  el.preload = 'auto';
  el.loop = false;
  const file = A.files?.[choice.piece];
  const { gain, source } = connectMusic(el, FILE_LEVEL * (file?.gain > 0 ? file.gain : .9), true);
  const preview = A.preview = { id: selected, recording: choice.id, el, gain, source, playing: false,
    seconds: choice.previewSeconds || 10, sourceStart: choice.previewStart ?? 445,
    timer: 0, loadingTimer: 0, disposed: false };
  const started = () => {
    // A delayed play promise or event belongs only to its own audition.
    if (A.preview !== preview) { el.pause(); return; }
    if (preview.playing) return;
    // A cold or stalled preview must not silence an otherwise playable soundtrack.
    previewBackground(true);
    preview.playing = true;
    clearTimeout(preview.loadingTimer);
    const remaining = Math.max(0, preview.seconds - (Number(el.currentTime) || 0));
    preview.timer = setTimeout(() => finishPreview(preview), remaining * 1000);
  };
  el.addEventListener('playing', started);
  el.addEventListener('waiting', () => {
    if (A.preview !== preview || !preview.playing) return;
    previewBackground(false);
    preview.playing = false;
    clearTimeout(preview.timer);
    preview.loadingTimer = setTimeout(() => finishPreview(preview), 15000);
  });
  el.addEventListener('ended', () => finishPreview(preview));
  el.addEventListener('error', () => finishPreview(preview));
  // A broken or blocked request must not leave normal music quiet indefinitely.
  preview.loadingTimer = setTimeout(() => finishPreview(preview), 15000);
  try {
    const playing = el.play();
    if (playing?.then) playing.then(started, () => finishPreview(preview));
  } catch {
    finishPreview(preview);
  }
  return musicPreview();
}

// The preview ends, and the music under it comes back (a track chosen meanwhile in its place).
export function stopMusicPreview() {
  if (A.preview) finishPreview(A.preview);
}

// The preview sounding (or loading), or null.
export function musicPreview() {
  const p = A.preview;
  return p ? { id: p.id, recording: p.recording, playing: p.playing, seconds: p.seconds, sourceStart: p.sourceStart } : null;
}

// A music file playing through the music bus, so the music volume applies: one player the browser
// loops natively, and `gain`, which fades the piece in and out between silence and its level.
function track(name) {
  let t = A.tracks.get(name);
  if (t) return t;
  const entry = A.files[name];
  const file = typeof entry === 'string' ? entry : entry.file;
  const level = FILE_LEVEL * (entry && entry.gain > 0 ? entry.gain : 1);
  const el = new Audio(MUSIC_DIR + recordingUrl(file, musicProbe()));
  el.preload = name.startsWith('combat-') ? 'metadata' : 'auto';
  el.loop = true;
  const { gain } = connectMusic(el, 0);
  const score = battleParts(file);
  const parts = score && file.replace('second-wind/', 'second-wind/parts/');
  t = { el, gain, level, score, parts, entries: 0, playing: false, fadeTimer: 0, pendingStart: null, retryTimer: 0, retries: 0, resumeAt: null };
  el.addEventListener('playing', () => {
    if (!t.playing) { el.pause(); return; }
    if (t.pendingStart) finishPieceStart(name, t, t.pendingStart);
  });
  el.addEventListener('loadedmetadata', () => {
    if (t.resumeAt === null || !t.playing) return;
    el.currentTime = t.resumeAt;
    t.resumeAt = null;
  });
  // A player that fails (a dropped connection, say) fetches its file again, a few times at most.
  el.addEventListener('error', () => {
    if (!t.playing) return;
    if (++t.retries > 3) {
      cancelRecovery(t);
      t.pendingStart = null;
      t.playing = false;
      return;
    }
    // Reloading resets media time. Retain the phrase, and abandon a queued retry
    // when another song is selected instead of resurrecting an obsolete download.
    t.resumeAt ??= Number(el.currentTime) || 0;
    clearTimeout(t.retryTimer);
    t.retryTimer = setTimeout(() => {
      t.retryTimer = 0;
      if (!t.playing) return;
      el.load();
      el.play().catch(() => {});
    }, 1000 * t.retries);
  });
  // A native loop normally never ends; one a browser stops at its end anyway (in a background tab,
  // say) starts over here, so the piece never falls silent.
  el.addEventListener('ended', () => {
    if (t.playing && !A.hushed) restartLoop(t);
  });
  if (A.direct) {
    // WebKit's Windows media player can rewind a loop and pause without
    // firing ended. Only recover a rewind from the final beat. Ignore a
    // user pause elsewhere, a hidden tab or a track on its way out.
    const atStart = () => el.currentTime <= .05;
    let lastBeat = false;
    el.addEventListener('timeupdate', () => {
      // WebKit can report zero a frame before pause. Remember the final
      // beat until playback actually advances into the new loop.
      if (!el.paused && !atStart()) lastBeat = el.currentTime >= el.duration - 1;
    });
    el.addEventListener('pause', () => {
      if (!lastBeat || !el.paused || !atStart() || !el.loop) return;
      lastBeat = false;
      if (t.playing && !t.pendingStart && !A.hushed && !globalThis.document?.hidden && !el.error) {
        el.play().catch(() => {});
      }
    });
  }
  A.tracks.set(name, t);
  return t;
}

// A piece's player started over from zero, so none of its opening beat is lost.
function restartLoop(t) {
  t.el.currentTime = 0;
  t.el.play().catch(() => {});
}

// Out of sight (another tab, a minimised window): the run has paused (input.js away), so the sound
// stops with it, and the music picks up on the way back at the bar where it stopped. A piece still
// loading is left alone, since pausing it would fail its start and drop it; the suspended context
// keeps it silent. A music preview is left to its own timer too. Only a hidden page: a window
// merely unfocused (an alt-tab) keeps its music under the PAUSED panel.
function hush() {
  if (!musicReady()) return;
  A.direct?.setHidden(true);
  A.hushed = true;
  A.battle?.stop();
  for (const t of A.tracks.values()) {
    if (t.playing && !t.pendingStart) t.el.pause();
  }
  if (A.ctx?.state === 'running') A.ctx.suspend?.()?.catch?.(() => {});
}

// Back in sight (a phone's app switch, a tab shown again): the browser may have suspended the sound
// or stopped a piece's player meanwhile, or hush() did. The context wakes, and each piece playing
// plays on, or starts over if its player ran out. On a key, click or tap (initAudio) it also starts
// the piece still wanted whose start the browser refused before any gesture, as a pad's press is
// not one.
function wake() {
  if (!musicReady() || globalThis.document?.hidden) return;
  if (A.hushed) {
    A.direct?.setHidden(false);
    takeMusicFocus();
  }
  // Suspended, or Safari's interrupted; and a suspend asked for by hush() may not have landed yet
  // (the state still 'running'), so after a hush it resumes regardless.
  if (A.ctx && (A.hushed || A.ctx.state !== 'running') && A.ctx.state !== 'closed') A.ctx.resume().catch(() => {});
  A.hushed = false;
  for (const t of A.tracks.values()) {
    if (!t.playing) continue;
    if (t.el.ended) restartLoop(t);
    else if (t.el.paused) t.el.play().catch(() => {});
  }
  if (A.refused && A.refused === A.songName && !A.preview && !A.startingPreview) startPiece(A.refused);
}

// Equal-power crossfade. Two unrelated recordings each at half gain lose
// 3 dB in the middle. Eight short ramps follow a quarter circle to within
// 0.05 dB, and can be interrupted immediately on another scene change.
function fadeTrack(gain, now, secs, level, entering) {
  for (let i = 1; i < 8; i++) {
    const k = Math.sin((entering ? i : 8 - i) * Math.PI / 16);
    gain.linearRampToValueAtTime(level * k, now + secs * i / 8);
  }
  gain.linearRampToValueAtTime(entering ? level : 0, now + secs);
}

function fadeFiles(except, secs) {
  const now = musicTime();
  for (const [n, t] of A.tracks) {
    if (n === except || !t.playing) continue;
    if (A.battle?.track === t) A.battle.stop(true);
    t.playing = false;
    t.pendingStart = null;
    cancelRecovery(t);
    const level = anchorGain(t.gain.gain, now);
    fadeTrack(t.gain.gain, now, secs, level, false);
    clearTimeout(t.fadeTimer);
    t.fadeTimer = setTimeout(() => t.el.pause(), secs * 1000 + 50);
  }
}

function cancelRecovery(t) {
  clearTimeout(t.retryTimer);
  t.retryTimer = 0;
  t.resumeAt = null;
}

function cancelPending(t) {
  t.pendingStart = null;
  t.playing = false;
  cancelRecovery(t);
  t.el.pause();
}

// Do not fade away the current recording while a newly chosen file is still
// loading. Only an actual playing event (or fulfilled play request) commits it.
function finishPieceStart(name, t, pending) {
  if (!t.playing || t.pendingStart !== pending) return;
  t.pendingStart = null;
  const now = musicTime();
  if (pending.fresh) t.entries++;
  fadeFiles(name, pending.fade);
  t.gain.gain.cancelScheduledValues(now);
  // A cut into a ringing chord needs a short attack to avoid a click.
  t.gain.gain.setValueAtTime(pending.slam && !pending.startAt ? t.level : 0, now);
  if (!pending.slam) fadeTrack(t.gain.gain, now, pending.fade, t.level, true);
  else if (pending.startAt) t.gain.gain.linearRampToValueAtTime(t.level, now + .008);
}

// Start a piece from its file; whatever played before fades out (over `fade` s; the new one comes
// in over the same, or at once when `slam`). A piece with no file is silence.
function startPiece(name, fade = 0.9, { slam = false, resume = false, fresh = false, startAt = 0 } = {}) {
  if (!musicReady()) return;
  A.refused = null;
  if (!(A.files && A.files[name])) {
    fadeFiles(null, 0.6);
    return;
  }
  const t = track(name), now = musicTime();
  // A superseded request may resolve much later. Cancel its intent now, while
  // leaving the last audible song available until this replacement can play.
  for (const other of A.tracks.values()) {
    if (other === t || !other.pendingStart) continue;
    cancelPending(other);
  }
  clearTimeout(t.fadeTimer);
  if (t.playing && !t.pendingStart) {
    // The user returned to the still-audible song while its replacement loaded.
    // Keep its current phrase and volume instead of restarting it at zero.
    fadeFiles(name, fade);
    return;
  }
  t.gain.gain.cancelScheduledValues(now);
  t.gain.gain.setValueAtTime(0, now);
  cancelRecovery(t);
  t.retries = 0;
  if (t.el.error) t.el.load();
  // Returning from a boss or a crypt keeps the paused playhead. Avoid a
  // seek on these returns, especially for the fifteen-minute recordings.
  // On later runs vary the opening at a written downbeat. First plays,
  // pinned songs, boss cuts and resumptions keep their existing timing.
  if (fresh && t.score && !resume) {
    const index = t.entries % (1 + t.score.entries.length);
    if (index) startAt = t.score.entries[index - 1] * 240 / t.score.bpm;
  }
  if (!resume || t.el.ended) t.el.currentTime = startAt;
  const pending = t.pendingStart = { fade, slam, startAt, fresh };
  t.playing = true;
  t.el.play().then(() => finishPieceStart(name, t, pending), (error) => {
    if (t.pendingStart !== pending) return;
    if (t.retryTimer || t.el.error) return;
    t.pendingStart = null;
    t.playing = false;
    if (error?.name === 'NotAllowedError') A.refused = name;
  });
}

const piecePlaying = (name) => A.songName === name && A.tracks.get(name) && A.tracks.get(name).playing;

// o.fade: seconds to cross over (0.9 by default; a boss's fall eases back over longer).
export function playMusic(name, o = {}) {
  cancelPreviewForMusic();
  clearTimeout(A.cutTimer);
  A.requestedMusic = name;
  A.requestedStage = o.stage ?? 1;
  const piece = resolveMusic(name);
  if (piecePlaying(piece)) return;
  A.songName = piece;
  const role = musicRoleForCue(name);
  const fresh = !!o.fresh && (role === 'crypt' || role === 'battle') && A.musicTracks[role] === DEFAULT_MUSIC[role];
  startPiece(piece, o.fade || 0.9, { resume: o.resume, fresh });
}

// A piece about to be wanted (a boss stirring, a Dungeon Run's guardian asleep on its floor): its
// file starts loading now, so the cut's slam lands on time on a hosted page. Nothing is heard and
// nothing that plays is touched; a player already loading, loaded or still fading out is left be
// (load() would start it over). A piece that is no fight's is loaded as it is made (track).
export function primeMusic(name, stage = 1) {
  if (!musicReady() || !A.files) return;
  const piece = resolveMusic(name, stage);
  if (!A.files[piece] || piecePlaying(piece)) return;
  const t = track(piece), el = t.el;
  if (t.playing || el.preload === 'auto' || !el.paused || el.readyState >= 2) return;
  el.preload = 'auto';
  el.load();
}

// A boss's arrival: the music cut to silence for `gap` s, then the piece slams in at full.
export function cutToMusic(name, gap = 0.4, stage = 1) {
  cancelPreviewForMusic();
  clearTimeout(A.cutTimer);
  A.requestedMusic = name;
  A.requestedStage = stage;
  const piece = resolveMusic(name);
  // When roles share a selected recording, keep its phrase moving.
  if (piecePlaying(piece)) return;
  A.songName = piece;
  if (!musicReady()) return;
  // Keep the map player available until we hear the boss track. The
  // scheduled return is cancelled by fadeFiles on a successful start.
  // A slow download therefore gives the same gap and then the map song,
  // instead of indefinite silence. Superseded starts must not cut in.
  const now = musicTime();
  for (const t of A.tracks.values()) {
    if (!t.playing) continue;
    if (t.pendingStart) {
      cancelPending(t);
      continue;
    }
    const gain = t.gain.gain;
    anchorGain(gain, now);
    gain.linearRampToValueAtTime(0, now + Math.min(gap, .05));
    gain.setValueAtTime(0, now + gap);
    gain.linearRampToValueAtTime(t.level, now + gap + .35);
  }
  A.cutTimer = setTimeout(() => {
    if (A.songName === piece) startPiece(piece, .05, {
      slam: true, startAt: name === 'boss' ? bossEntryTime(piece, stage) : 0,
    });
  }, gap * 1000);
}

export function stopMusic() {
  clearTimeout(A.cutTimer);
  cancelPreviewForMusic();
  A.songName = null;
  A.requestedMusic = null;
  A.requestedStage = 1;
  if (musicReady()) fadeFiles(null, 0.6);
}

// Display the recording that actually started, including title/result aliases.
// While a new file buffers the previous song may still be audible.
export function currentMusicTrack() {
  const name = piecePlaying(A.songName) && !A.tracks.get(A.songName).pendingStart ? A.songName
    : [...A.tracks].find(([, t]) => t.playing && !t.pendingStart)?.[0];
  if (!name) return null;
  const entry = A.files?.[name];
  const file = typeof entry === 'string' ? entry : entry?.file;
  return MUSIC_TRACKS.find(track => track.file === file) || null;
}

// Called only by the live GameScreen. No background clock, no influence
// on simulation, no extra downloads for menus, previews or silent runs.
export function scoreFight(game, leaving = false) {
  const track = A.tracks.get(A.songName);
  if (!game || game.state !== 'play' || !track?.score || !track.playing || track.pendingStart ||
      !A.ctx?.decodeAudioData || A.ctx.state !== 'running' || A.hushed || A.preview || !A.vol.music) {
    A.battle?.stop(leaving);
    return;
  }
  const battle = A.battle ??= new BattleScore(A.ctx);
  if (battle.track !== track) {
    battle.load(track, track.score, MUSIC_DIR + recordingUrl(track.parts, musicProbe()));
  }
  battle.tick(game);
}

// What the music is doing, for the tests: the piece, and each file's player.
export function musicState() {
  return { piece: A.songName, requestedPiece: A.requestedMusic, files: A.files, tracks: A.tracks,
    musicTracks: { ...A.musicTracks },
    battle: A.battle && { status: A.battle.status, intensity: A.battle.intensity, starts: A.battle.starts,
      voices: A.battle.voices.size, bar: A.battle.bar },
    preview: musicPreview(), backgroundGain: A.direct?.background ?? A.backgroundMusicBus?.gain.value ?? 1,
    duck: A.duck ? A.duck.gain.value : 1 };
}
