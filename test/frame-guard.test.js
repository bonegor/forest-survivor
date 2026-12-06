// The main loop's handling of a frame that throws (ui/flow.js frameGuard, main.js loop): each error
// logged once, a screen stuck only after FRAME_FAILS throws in a row, and the notice taken down once
// frames draw again. And the play-testing hooks (window.__fs) kept to the game opened on this machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameGuard, FRAME_FAILS } from '../public/js/ui/flow.js';

test('a frame that throws is logged the first time its error is seen, not every frame', () => {
  const f = frameGuard(), a = new Error('a'), b = new Error('b');
  assert.equal(f.fail(a).log, true);
  assert.equal(f.fail(a).log, false, 'the same error again: not logged');
  assert.equal(f.fail(b).log, true, 'another error: logged');
  f.ok();
  assert.equal(f.fail(a).log, false, 'still known after a good frame');
  assert.equal(f.fail('plain string').log, true, 'a thrown string too');
});

test('a screen is stuck only after FRAME_FAILS throws in a row, said once, and clear after as many good frames', () => {
  const f = frameGuard(), err = new Error('x');
  for (let i = 1; i < FRAME_FAILS; i++) assert.equal(f.fail(err).stuck, false, `throw ${i}`);
  assert.equal(f.ok(), false, 'a good frame between');
  for (let i = 1; i < FRAME_FAILS; i++) assert.equal(f.fail(err).stuck, false, `the count started again: throw ${i}`);
  assert.equal(f.fail(err).stuck, true, 'the last of a row of throws');
  assert.equal(f.fail(err).stuck, false, 'said once');
  for (let i = 1; i < FRAME_FAILS; i++) assert.equal(f.ok(), false, `good frame ${i}`);
  assert.equal(f.ok(), true, 'enough good frames in a row: the notice can go');
  assert.equal(f.ok(), false, 'and only once');
});

test('reset starts the count again, so a screen that fails after RETURN TO TITLE is told again', () => {
  const f = frameGuard(3), err = new Error('x');
  f.fail(err);f.fail(err);
  assert.equal(f.fail(err).stuck, true);
  f.reset();
  f.fail(err);f.fail(err);
  assert.equal(f.fail(err).stuck, true, 'stuck again after the reset');
});

test('the play-testing hooks (window.__fs) are set only where the game is opened on this machine', () => {
  const main = readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  const sets = main.split('\n').filter((line) => /window\.__fs\s*=/.test(line));
  assert.ok(sets.length > 0, 'main.js sets them');
  for (const line of sets) assert.match(line, /^if \(onThisMachine\(\)\) window\.__fs = /, line);
});
