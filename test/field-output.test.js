import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FIELD_BANKS, FIELD_CUES } from '../public/js/engine/foley-map.js';
import { elementEffects } from '../public/js/engine/field-output.js';

const probe = { volume: .5, canPlayType: mime => mime === 'audio/mpeg' ? 'probably' : '' };
function rig() {
  let clock = 0;
  const players = [], starts = [];
  function make() {
    const el = { paused: true, currentTime: 0, volume: 1, preservesPitch: true,
      async play() {
        this.paused = false;
        this.currentTime = .01;
        starts.push(this.src.split('/').pop().split('.')[0]);
        this.onplaying?.();
      },
      pause() { this.paused = true; },
    };
    players.push(el);
    return el;
  }
  const effects = elementEffects(probe, .75, () => clock, make);
  const play = (key, options = {}) => effects.play(key, options, clock, 0);
  return { effects, players, starts, play, advance: dt => { clock += dt; } };
}

test('element voices have one self-contained MP3 per field cue and no unused files', () => {
  const dir = new URL('../public/audio/sfx/field/direct/', import.meta.url);
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(FIELD_CUES).map(id => id + '.mp3').sort());
  for (const [id, [, , , frames]] of Object.entries(FIELD_CUES)) {
    const data = readFileSync(new URL(id + '.mp3', dir));
    assert.equal(data.toString('ascii', 0, 3), 'ID3', id);
    // One mono 112 kbps encode with a header and MP3 frame padding.
    const expected = frames / 44100 * 14000;
    assert.ok(data.length >= expected && data.length < expected + 1400, id);
  }
});

test('direct output needs both a volume control and an MP3 decoder', () => {
  assert.equal(elementEffects({ ...probe, volume: 1 }, .75), null);
  assert.equal(elementEffects({ ...probe, canPlayType: () => '' }, .75), null);
});

test('only known clips preload, a completed voice is reusable and mute cancels scheduled impacts', async () => {
  const { effects, players, starts, play, advance } = rig();
  effects.preload('unknown');
  effects.preload('constructor');
  assert.equal(players.length, 0);
  effects.preload('sword', true);
  effects.preload('sword', true);
  assert.equal(players.length, 3);
  assert.equal(starts.length, 0);
  assert.ok(players[0].src.endsWith('/direct/sword.mp3?v=' + FIELD_BANKS.steel[2]));
  play('slash', { weaponId: 'sword' });
  assert.equal(players[0].paused, false);
  assert.ok(players[0].volume > .3 && players[0].volume <= .75);
  players[0].onended();
  advance(.5);
  play('slash', { weaponId: 'sword' });
  assert.equal(players.length, 3);
  play('hit', { formId: 'sword', surface: 'bone' });
  effects.setVolume(0);
  effects.setVolume(.75);
  await new Promise(done => setTimeout(done, 60));
  assert.deepEqual(starts, ['sword','sword']);
  assert.ok(players.every(el => el.paused));
});

test('crowds leave space for danger and the element pool stays bounded across a whole arsenal', () => {
  const { effects, players, starts, play, advance } = rig();
  for (let i = 0; i < 40; i++) play('gem');
  assert.equal(players.filter(el => !el.paused).length, 8);
  play('hurt');
  assert.equal(starts.at(-1), 'hurt');
  effects.stopAll();
  for (const [id, [, family]] of Object.entries(FIELD_CUES)) {
    if (!family) continue;
    advance(.2);
    play('slash', { weaponId: id });
    assert.equal(starts.at(-1), id);
    effects.stopAll();
  }
  assert.ok(players.length <= 20);
  assert.ok(players.every(el => el.paused));
});
