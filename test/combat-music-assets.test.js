// Release contract between the pre-run choices, playback manifest and approved recordings.
// Hash one recording at a time: this needs neither a decoder nor the installed instruments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LONG_COMBAT_TRACKS as COMBAT_MUSIC, MUSIC_TRACKS, DEFAULT_MUSIC, musicRoleForCue, recordingFor, WATCHFIRE, FANG_AND_FEATHER } from '../public/js/engine/combat-music.js';
import { musicFile } from '../public/js/engine/music-output.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const music = join(root, 'public/audio/music');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const playback = json(join(music, 'tracks.json'));
const approved = json(join(music, 'combat/manifest.json'));
const suites = json(join(root, 'tools/music/handmade-fight/suite-report.json'));
const reprise = json(join(root, 'tools/music/handmade-fight/steel-string.json'));
const grooves = json(join(root, 'tools/music/handmade-fight/repeating-grooves/render-report.json'));
const previews = json(join(music, 'combat/previews/manifest.json'));
const selections = [
  ['clockwork-charge', 'clockwork-long', 'combat/clockwork-charge-15m.mp3'],
  ['lantern-guard', 'lantern-guard-v2', 'combat/lantern-guard-v2-15m.mp3'],
  ['spark-rush', 'spark-rush-long', 'combat/spark-rush-15m.mp3'],
  ['dusty-trail-stampede', 'dusty-trail', 'combat/dusty-trail-stampede-steel-15m.mp3'],
  ['steel-tread', 'steel-tread', 'combat/steel-tread-v2-15m.mp3'],
  ['bootheel-loop', 'bootheel-loop', 'combat/bootheel-loop-steel-15m.mp3'],
  ['neon-motor', 'neon-motor', 'combat/neon-motor-v2-15m.mp3'],
  ['breakbeat-circuit', 'breakbeat-circuit', 'combat/breakbeat-circuit-v2-15m.mp3'],
];

function sourcePath(reference) {
  assert.equal(typeof reference, 'string');
  assert.equal(isAbsolute(reference), false, reference);
  assert.ok(!reference.split(/[\\/]/).includes('..'), reference);
  return join(root, reference);
}

async function sha256(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

test('all eight long music choices keep their published duration and playback ids', () => {
  assert.deepEqual(COMBAT_MUSIC.map((track) => track.id), selections.map(([id]) => id));
  assert.equal(new Set(approved.tracks.map((track) => track.id)).size, selections.length);
  assert.equal(approved.tracks.length, selections.length);
  assert.equal(approved.default, 'clockwork-charge');
  for (const [id, , file] of selections) {
    const choice = COMBAT_MUSIC.find((track) => track.id === id);
    const recording = approved.tracks.find((track) => track.id === id);
    assert.ok(recording, id);
    assert.equal(choice.piece, 'combat-' + id);
    assert.equal(choice.file, file);
    assert.equal(choice.seconds, 900);
    assert.equal(recording.piece, choice.piece);
    assert.equal('combat/' + recording.file, file);
    assert.equal(recording.title, choice.name);
    assert.equal(choice.genre, recording.genre);
    assert.ok(choice.genre.length > 0);
    assert.deepEqual(playback[choice.piece], { file, gapless: true, gain: recording.playback_gain });
    assert.ok(recording.playback_gain > 0 && recording.playback_gain <= 1);
  }
});

test('shipped MP3 bytes and metadata match the original scores and final renders', async () => {
  const credits = readFileSync(join(music, 'CREDITS.md'), 'utf8');
  for (const [id, kind, file] of selections) {
    const recording = approved.tracks.find((track) => track.id === id);
    const original = suites.tracks.find((track) => track.kind === kind) || grooves.tracks.find((track) => track.slug === kind);
    assert.ok(original, kind);
    const steel = reprise.find(r => r.id === id);
    if (steel) {
      assert.equal(recording.mix, 'Steel String');
      assert.deepEqual(Object.values(steel.stems).map(t => t.voice).filter(v => v.startsWith('MuseScore')), ['MuseScore General program 25']);
      assert.equal(Object.keys(steel.stems).length, 6);
      assert.ok(Object.values(steel.stems).every(t => t.voice !== 'acoustic'));
      assert.notEqual(recording.sha256, original.mp3_sha256 || original.sha256);
      assert.equal(previews.tracks.find(track => track.id === id).sha256, steel.preview.sha256);
    }
    assert.equal(recording.approved_version, steel?.full.file ?? original.listening_file);
    assert.equal(recording.sha256, steel?.full.sha256 ?? original.mp3_sha256 ?? original.sha256);
    assert.equal(recording.seconds, 900);
    assert.equal(recording.samples, 39690000);
    assert.equal(recording.sample_rate, 44100);
    assert.equal(recording.samples, recording.seconds * recording.sample_rate);
    assert.equal(recording.seconds, original.seconds);
    assert.equal(recording.samples, original.samples);
    assert.equal(recording.bpm, original.bpm);
    assert.equal(recording.encoded_lufs, steel?.full.encoded_lufs ?? original.encoded.lufs);
    assert.equal(recording.encoded_true_peak_db, steel?.full.encoded_true_peak_db ?? original.encoded.true_peak_db);
    assert.ok(Number.isFinite(recording.encoded_lufs));
    assert.ok(recording.encoded_true_peak_db < -0.5);
    assert.equal(statSync(join(music, file)).size, recording.bytes, id);
    assert.equal(await sha256(join(music, file)), recording.sha256, id);
    assert.equal(recording.composition_source, original.source);
    assert.equal(recording.score_source, original.midi);
    assert.ok(existsSync(sourcePath(recording.composition_source)), id + ' composition');
    assert.equal(readFileSync(sourcePath(recording.score_source)).subarray(0, 4).toString(), 'MThd', id + ' MIDI');
    assert.ok(credits.includes(file), id + ' credits');
  }
});

test('every music choice has a verified ten-second excerpt centred on its full recording', async () => {
  assert.deepEqual(previews.tracks.map((track) => track.id), COMBAT_MUSIC.map((track) => track.id));
  assert.equal(new Set(previews.tracks.map((track) => track.file)).size, selections.length);
  for (const choice of COMBAT_MUSIC) {
    const full = approved.tracks.find((track) => track.id === choice.id);
    const preview = previews.tracks.find((track) => track.id === choice.id);
    assert.equal(choice.preview, 'combat/previews/' + preview.file);
    assert.equal(choice.preview, 'combat/' + full.preview_file);
    assert.equal(choice.previewStart, 445);
    assert.equal(choice.previewStart, full.preview_start);
    assert.equal(choice.previewStart, preview.start_seconds);
    assert.equal(choice.previewSeconds, 10);
    assert.equal(choice.previewSeconds, full.preview_seconds);
    assert.equal(choice.previewSeconds, preview.seconds);
    assert.equal(preview.start_seconds, (full.seconds - preview.seconds) / 2);
    assert.equal(preview.source_file, choice.file);
    assert.equal(preview.source_sha256, full.sha256);
    assert.equal(preview.sample_rate, 44100);
    assert.equal(preview.samples, 441000);
    assert.equal(preview.samples, preview.seconds * preview.sample_rate);
    assert.equal(preview.channels, 2);
    assert.equal(preview.bit_rate, 256000);
    assert.ok(Number.isFinite(preview.encoded_lufs));
    assert.ok(preview.encoded_true_peak_db < -0.5);
    assert.match(preview.file, /^[a-z0-9-]+-10s\.mp3$/);
    assert.equal(statSync(join(music, choice.preview)).size, preview.bytes);
    assert.ok(preview.bytes < full.bytes / 50, 'browsing uses a small clip, not the full recording');
    assert.equal(await sha256(join(music, choice.preview)), preview.sha256);
  }
});

test('fallback cues match the four role defaults while results keeps its own music', () => {
  for (const cue of ['title', 'village', 'forest', 'desert', 'frozen', 'meadow', 'hell', 'boss', 'boss-2', 'boss-3', 'crypt', 'dungeon-crypt', 'dungeon-catacombs', 'dungeon-inferno']) {
    const defaultTrack = recordingFor(DEFAULT_MUSIC[musicRoleForCue(cue)], cue);
    assert.equal(playback[cue].file, defaultTrack.file, cue);
    assert.equal(playback[cue].gapless, true, cue);
    assert.equal(playback[cue].gain, playback[defaultTrack.piece].gain, cue);
  }
  assert.deepEqual(playback.results, playback['music-warm-ash']);
  assert.deepEqual(playback.victory, playback['music-gilded-leaves']);
  assert.notEqual(playback.results.file, playback.victory.file);
});

test('curated recordings and all seven preview clips ship with matching provenance and hashes', async () => {
  const battle = json(join(music, 'curated/manifest.json')).tracks;
  const menu = json(join(music, 'curated/menu-sources.json')).tracks;
  const curated = MUSIC_TRACKS.filter(track => track.file.startsWith('curated/'));
  assert.equal(curated.length, 7);
  assert.equal(battle.length + menu.length, curated.length);
  for (const choice of curated) {
    const record = battle.find(track => track.id === choice.id) || menu.find(track => track.id === choice.id);
    assert.equal(record.license, 'CC0-1.0');
    assert.match(record.source_url || record.sourcePage, /^https:\/\/opengameart\.org\//);
    const full = record.audio || record;
    assert.ok(Math.abs(choice.seconds - (full.duration ?? full.seconds)) < 0.00003);
    assert.ok(choice.seconds > 10 && choice.seconds < 240);
    assert.equal(statSync(join(music, choice.file)).size, full.bytes);
    assert.ok(full.bytes < 5 * 1024 * 1024, 'curated songs stay small enough for prompt loading');
    assert.equal(await sha256(join(music, choice.file)), full.sha256);
    assert.equal(readFileSync(join(music, choice.file)).subarray(0, 4).toString(), 'OggS');
    assert.equal(playback[choice.piece].file, choice.file);
    assert.equal(playback[choice.piece].gapless, true);
    const preview = record.preview;
    assert.equal(preview.duration ?? preview.seconds, 10);
    assert.equal(preview.decodedFrames ?? preview.samples, 441000);
    assert.ok(Math.abs(choice.previewStart - (record.previewStart ?? record.preview_start)) < 0.00003);
    assert.equal(statSync(join(music, choice.preview)).size, preview.bytes);
    assert.equal(await sha256(join(music, choice.preview)), preview.sha256);
  }
});

test('all fifteen Fang & Feather destinations have distinct themes and no previous recording was reused', () => {
  const hashes = new Set(Object.values(json(join(music, 'watchfire/manifest.json'))).map(t => t.audio.sha256));
  const masters = json(join(music, 'fang-and-feather/manifest.json'));
  assert.equal(new Set(FANG_AND_FEATHER.map(t => t.cue)).size, 15);
  for (const track of FANG_AND_FEATHER) {
    const { audio } = masters[track.id];
    assert.ok(!hashes.has(audio.sha256), track.id);
    hashes.add(audio.sha256);
    assert.deepEqual(playback[track.cue], playback[track.piece]);
    if (track.role !== 'menu') assert.ok(track.bpm >= 140 && track.seconds >= 120, track.id);
  }
  for (const [i, id] of ['bull-rush', 'wingclap', 'sky-hunt'].entries()) {
    assert.equal(recordingFor(DEFAULT_MUSIC.boss, 'boss', i + 1).id, id);
  }
});

for (const [name, songs, expected] of [['watchfire', WATCHFIRE, 12], ['fang-and-feather', FANG_AND_FEATHER, 15]]) {
  test(name + ' themes, editable scores and matched ten-second clips are intact', async () => {
    await verifyScore(name, songs, expected);
  });
}

async function verifyScore(name, songs, expected) {
  const renders = json(join(music, name, 'manifest.json'));
  assert.equal(songs.length, expected);
  assert.deepEqual(Object.keys(renders).sort(), songs.map(track => track.id).sort());
  for (const track of songs) {
    const { audio, preview, rate, bpm, bars, preview_start } = renders[track.id];
    assert.equal(rate, 44100);
    assert.equal(bpm, track.bpm);
    assert.equal(audio.samples, Math.round(240 * bars * rate / bpm));
    assert.equal(audio.samples, Math.round(track.seconds * rate));
    assert.equal(preview.samples, 10 * rate);
    assert.equal(Math.round(track.previewStart * rate), Math.round(preview_start * rate));
    assert.equal(playback[track.piece].file, track.file);
    assert.equal(playback[track.piece].gapless, true);
    assert.ok(audio.bytes < 5 * 1024 * 1024 && preview.bytes < 330000);
    assert.ok(audio.wrap_step < .08 && audio.mono_db > -4);
    const level = { hearthward: -20, 'one-more-ember': -20, 'banners-at-dawn': -18,
      'through-the-gate': -18.7, 'fox-and-firkin': -19.2, 'warm-ash': -19.2, 'gilded-leaves': -17.5 }[track.id] ?? -16;
    assert.ok(Math.abs(audio.lufs - level) < .6);
    for (const [file, info] of [[track.file, audio], [track.preview, preview]]) {
      assert.ok(file.endsWith('/' + info.file));
      assert.ok(info.true_peak_db < -.9);
      assert.equal(statSync(join(music, file)).size, info.bytes);
      assert.equal(await sha256(join(music, file)), info.sha256);
    }
    const source = join(root, 'tools/music', name);
    assert.ok(existsSync(join(source, track.id + '.py')), track.id);
    assert.equal(readFileSync(join(source, 'midi', track.id + '.mid')).subarray(0, 4).toString(), 'MThd');
  }
}

test('MP3 alternatives match the released originals, including every ten-second preview', async () => {
  const records = json(join(music, 'portable/manifest.json'));
  const mp3 = { canPlayType: type => type === 'audio/mpeg' ? 'probably' : '' };
  const vorbis = { canPlayType: () => 'probably' };
  const paths = MUSIC_TRACKS.flatMap(track => [track.file, track.preview]);
  assert.deepEqual(Object.keys(records).sort(), paths.filter(path => path.endsWith('.ogg')).sort());
  for (const track of MUSIC_TRACKS) {
    for (const file of [track.file, track.preview]) {
      assert.equal(musicFile(file, vorbis), file);
      assert.equal(musicFile(file, null), file);
      const alternate = musicFile(file, mp3);
      if (file.endsWith('.mp3')) {
        assert.equal(alternate, file);
        continue;
      }
      const info = records[file];
      const preview = file === track.preview;
      assert.equal(info.source_sha256, await sha256(join(music, file)), file);
      assert.equal(await sha256(join(music, alternate)), info.sha256, alternate);
      assert.equal(statSync(join(music, alternate)).size, info.bytes);
      const frames = Math.round(44100 * (preview ? 10 : track.seconds));
      const allowance = !preview && file.startsWith('curated/') ? 46 : 0;
      assert.ok(Math.abs(info.samples - frames) <= allowance, alternate);
      assert.ok(info.true_peak_db <= -.5 && Number.isFinite(info.lufs));
    }
  }
});
