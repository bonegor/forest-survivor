// Options > CREDITS: who made the music, the sounds and the art, in words a player can read in the
// game, with no file of the repository named (a portal's player cannot open one); and the licence
// file a piece of music's samples ask for, shipped with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { OptionsScreen } from '../public/js/ui/screens.js';
import { AXE_RECORDINGS } from '../public/js/engine/weapon-sounds.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { releaseFiles } from '../tools/build-itch.mjs';

const ctx = document.createElement('canvas').getContext('2d');

// The Credits page as Options opens it: CREDITS pressed with Enter.
function creditLines() {
  const a = { ui: new UI(), scene: { draw() {} }, store: { profile: defaultProfile() }, settings: {}, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {}, applySettings() {} };
  const s = new OptionsScreen();
  s.enter(a);
  s.draw(ctx, 480, 270, 0.3);
  a.ui.lockT = 0;
  a.ui.focusId = 'credits';
  input.justDown.add('Enter');
  try {
    s.draw(ctx, 480, 270, 0.3);
  } finally {
    input.justDown.clear();
  }
  assert.equal(s.dialog?.title, 'Credits');
  return s.dialog.lines;
}

test('the Credits name the field recordists and both optional CC BY-SA axe clips', () => {
  const catalog = JSON.parse(readFileSync(new URL('../public/audio/sfx/library/index.json', import.meta.url), 'utf8'));
  assert.ok(creditLines().some(line => /Joseph Sardin.*Nicholas A. Judy.*CC0/.test(line)));
  const sounds = creditLines().find((line) => line.startsWith('Sound effects:'));
  const bySa = sounds.slice(0, sounds.indexOf('(CC BY-SA)'));
  for (const file of Object.values(AXE_RECORDINGS)) {
    const clip = catalog.find((entry) => entry.id === file);
    assert.match(clip.license, /BY-SA/, file);
    assert.ok(bySa.includes(clip.source.game), `${clip.source.game} among the CC BY-SA sources`);
  }
  assert.match(bySa, /Lugaru HD by Wolfire Games/);
  assert.match(bySa, /Teeworlds by Magnus Auvinen and contributors/);
});

test('the Credits name no file of the repository, and say who made the art', () => {
  const lines = creditLines();
  for (const line of lines) assert.doesNotMatch(line, /CREDITS\.md|audio\/music\//, line);
  const score = lines.find(line => line.includes('Second Wind'));
  for (const source of ['Meta Steel Guitar', 'Versilian Studios']) assert.ok(score.includes(source), source);
  const art = lines.find((line) => line.startsWith('Art:'));
  assert.ok(art, 'a line for the art');
  for (const who of ['Foozle', 'ansimuz', '0x72', 'Pixel-Boy', 'ETTiNGRiNDER', 'Dungeon Crawl Stone Soup', 'Mattz Art', 'Hugo Duprez']) assert.ok(art.includes(who), who);
  assert.match(art, /Sprite Fusion's pixel-art VFX by Hugo Duprez \(MIT\)/);
});

// MuseScore_General's MIT licence asks that its notices go with every copy: the two battle pieces
// that play its samples ship with its licence file, as the font gives it, and their credits name it.
test("MuseScore_General's licence ships with the music that plays its samples", () => {
  const path = 'audio/music/licences/MuseScore_General-MIT.txt';
  assert.ok(releaseFiles().includes(path), 'in the itch.io release');
  const licence = readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
  for (const words of ['FluidR3 (original version) by Frank Wen Copyright (c) 2000-02', 'Mono conversion (FluidR3Mono) by Michael Cowgill Copyright (c) 2014-17',
    'Adaptation for MuseScore_General.sf2 by S. Christian Collins Copyright (c) 2018-19', 'Permission is hereby granted, free of charge',
    'The above copyright notice and this permission notice shall be\nincluded in all copies or substantial portions of the Software.']) assert.ok(licence.includes(words), words);
  const credits = readFileSync(new URL('../public/audio/music/CREDITS.md', import.meta.url), 'utf8');
  for (const file of ['combat/dusty-trail-stampede-steel-15m.mp3', 'combat/bootheel-loop-steel-15m.mp3']) {
    const entry = credits.slice(credits.indexOf(`- **${file}`)).split(/\n(?=- |\n)/)[0];
    assert.match(entry, /MuseScore_General/, file);
    assert.ok(entry.includes('(licences/MuseScore_General-MIT.txt)'), `${file}: its credit names the licence file`);
  }
});
