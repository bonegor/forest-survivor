// The weapon recordings' loader: a file that cannot be fetched or decoded is not asked for again on
// every cue (an axe fires up to about twelve a second), only once its wait has passed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AXE_RECORDINGS } from '../public/js/engine/weapon-sounds.js';

let copies = 0;
// A fresh loader with fetch and Date.now under the test's hand: every fetch fails.
async function loader(t) {
  const fetch = globalThis.fetch, now = Date.now;
  t.after(() => { globalThis.fetch = fetch; Date.now = now; });
  const clock = { ms: 1e6, fetches: [] };
  Date.now = () => clock.ms;
  globalThis.fetch = url => { clock.fetches.push(String(url)); return Promise.reject(new Error('offline')); };
  const api = await import(`../public/js/engine/weapon-recordings.js?retry-test=${++copies}`);
  return { api, clock };
}
const settle = promise => promise.then(() => 'loaded', () => 'failed');
const ctx = { decodeAudioData: () => Promise.reject(new Error('never reached')) };

test('a recording that failed to load is not fetched again on every cue until its wait has passed', async t => {
  const { api, clock } = await loader(t);
  const axe = AXE_RECORDINGS.axe;
  for (let i = 0; i < 10; i++) assert.equal(await settle(api.loadWeaponRecording(ctx, axe)), 'failed');
  assert.equal(clock.fetches.length, 1, 'ten cues, one fetch');
  clock.ms += 29000;
  assert.equal(await settle(api.loadWeaponRecording(ctx, axe)), 'failed');
  assert.equal(clock.fetches.length, 1);
  clock.ms += 2000;
  assert.equal(await settle(api.loadWeaponRecording(ctx, axe)), 'failed');
  assert.equal(clock.fetches.length, 2, 'tried again once the wait has passed');
});

test('a catalog that failed to load is not fetched again until its wait has passed', async t => {
  const { api, clock } = await loader(t);
  for (let i = 0; i < 5; i++) assert.equal(await settle(api.weaponRecordingCatalog()), 'failed');
  // A bank clip needs the catalog: its cues wait on the same failure.
  for (let i = 0; i < 5; i++) assert.equal(await settle(api.loadWeaponRecording(ctx, 'weapons-melee/teeworlds/wp-ninja-hit-02.ogg')), 'failed');
  assert.deepEqual(clock.fetches.map(url => url.split('/').pop()), ['index.json']);
  clock.ms += 31000;
  assert.equal(await settle(api.weaponRecordingCatalog()), 'failed');
  assert.equal(clock.fetches.length, 2);
});
