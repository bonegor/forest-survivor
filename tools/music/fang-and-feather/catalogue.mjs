// Run once after recording. Bind the release to the precise renders in public/,
// including the two codecs and both extracts. A stale stem must not pass as a new mix.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { FANG_AND_FEATHER } from '../../../public/js/engine/combat-music.js';

const music = fileURLToPath(new URL('../../../public/audio/music/', import.meta.url));
const out = fileURLToPath(new URL('../out/fang-and-feather/', import.meta.url));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const digest = file => createHash('sha256').update(readFileSync(join(music, file))).digest('hex');
const sort = entries => Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
const catalogue = {};
const portable = json(join(music, 'portable/manifest.json'));
const tracks = json(join(music, 'tracks.json'));
// Remove the retired album's aliases before assigning the current recordings.
for (const key of Object.keys(portable)) if (key.startsWith('second-wind/')) delete portable[key];
for (const [key, value] of Object.entries(tracks)) if (value.file?.startsWith('second-wind/')) delete tracks[key];
for (const track of FANG_AND_FEATHER) {
  const folder = join(out, track.id, 'export');
  const hash = digest(track.file);
  const versions = readdirSync(folder).filter(dir => dir.startsWith('render-') && readdirSync(join(folder, dir)).includes('record.json'));
  const record = versions.map(dir => json(join(folder, dir, 'record.json'))).find(r => r.piece.audio.sha256 === hash);
  assert(record, 'No matching master for ' + track.id);
  const { piece } = record;
  assert.equal(piece.title, track.name);
  assert.equal(piece.bpm, track.bpm);
  assert.equal(piece.audio.samples, Math.round(track.seconds * piece.rate));
  assert.equal(piece.preview.samples, track.previewSeconds * piece.rate);
  assert(Math.abs(piece.preview_start - track.previewStart) < 1e-6);
  assert.equal(piece.preview.sha256, digest(track.preview));
  for (const file of [track.file, track.preview]) {
    const mp3 = record.portable[file];
    assert.equal(mp3.sha256, digest('portable/' + file.replace(/\.ogg$/, '.mp3')));
    assert.equal(mp3.source_sha256, digest(file));
    portable[file] = mp3;
  }
  catalogue[track.id] = piece;
  const entry = { file: track.file, gapless: true, gain: track.role === 'menu' ? 1 : 1.42 };
  tracks[track.piece] = entry;
  tracks[track.cue] = entry;
  if (track.cue === 'dungeon-crypt') tracks.crypt = entry;
}
for (const [file, value] of [['fang-and-feather/manifest.json', catalogue], ['portable/manifest.json', sort(portable)]]) {
  writeFileSync(join(music, file), JSON.stringify(value, null, 2) + '\n');
}
const rows = Object.entries(tracks).map(([id, entry]) => {
  const fields = Object.entries(entry).map(([key, value]) => JSON.stringify(key) + ': ' + JSON.stringify(value));
  return '  ' + JSON.stringify(id) + ': { ' + fields.join(', ') + ' }';
});
writeFileSync(join(music, 'tracks.json'), '{\n' + rows.join(',\n') + '\n}\n');
console.log(Object.keys(catalogue).length, 'songs checked,', Object.keys(portable).length, 'MP3 alternatives.');
