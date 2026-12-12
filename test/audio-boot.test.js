// The sound's start (engine/audio.js): a browser that will not make a sound context leaves the game
// silent rather than stuck at the title's "CLICK OR PRESS ANY KEY", and asks no more; the list of
// music files is asked for again after a failed request, and only five failures leave the session
// without music.
import test from 'node:test';
import assert from 'node:assert/strict';

let instance = 0;
const fresh = () => import(`../public/js/engine/audio.js?audio-boot-test=${++instance}`);

// Globals replaced for one test, put back after it.
function replaceGlobals(t, values) {
  const before = new Map();
  for (const [name, value] of Object.entries(values)) {
    before.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
  t.after(() => {
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
}

test('a sound context the browser refuses: initAudio goes on silent, and asks only once', async (t) => {
  let made = 0;
  class Refused {
    constructor() {
      made++;
      throw new Error('The AudioContext could not be created.');
    }
  }
  const warned = [];
  replaceGlobals(t, { window: { AudioContext: Refused } });
  t.mock.method(console, 'warn', (...args) => warned.push(args.join(' ')));
  const audio = await fresh();
  assert.doesNotThrow(() => audio.initAudio(), 'the title wakes all the same');
  assert.doesNotThrow(() => audio.initAudio());
  assert.equal(made, 1, 'a later gesture does not try again');
  assert.equal(warned.length, 1);
  assert.doesNotThrow(() => {
    audio.playMusic('title');
    audio.sfx('hit');
    audio.stopMusic();
  }, 'music and sounds asked for are silence');
  await assert.rejects(audio.prepareWeaponAudio(null), /unavailable/);
});

test('a sound context that fails while its sound is built is closed, and the game goes on silent', async (t) => {
  let made = 0, closed = 0;
  class HalfWay {
    constructor() {
      made++;
    }
    createDynamicsCompressor() {
      throw new Error('blocked');
    }
    close() {
      closed++;
      return Promise.resolve();
    }
  }
  replaceGlobals(t, { window: { AudioContext: HalfWay } });
  t.mock.method(console, 'warn', () => {});
  const audio = await fresh();
  audio.initAudio();
  audio.initAudio();
  assert.deepEqual([made, closed], [1, 1]);
  assert.doesNotThrow(() => audio.sfx('hit'));
  assert.equal(audio.musicState().duck, 1, 'no half-built sound left behind');
});

// A request for the list as fetch answers it: the list, a refusal (404), or a dropped connection.
const answer = (outcome) => {
  if (outcome === 'drop') return Promise.reject(new TypeError('Failed to fetch'));
  if (outcome === 'refused') return Promise.resolve({ ok: false, status: 404 });
  if (outcome === 'cut') return Promise.resolve({ ok: true, json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')) });
  return Promise.resolve({ ok: true, json: async () => outcome });
};

test('the music list is asked for again after 2, 4, 8 and 16 seconds, and {} only after the fifth failure', async () => {
  const { loadTrackList } = await fresh();
  const LIST = { title: 'title.ogg' };
  const run = async (outcomes) => {
    const asked = [], waited = [];
    const list = await loadTrackList((url, o) => {
      asked.push([url, o.cache]);
      return answer(outcomes[asked.length - 1]);
    }, async (ms) => waited.push(ms));
    return { list, asked, waited };
  };
  let r = await run([LIST]);
  assert.deepEqual(r, { list: LIST, asked: [['audio/music/tracks.json', 'no-cache']], waited: [] });
  r = await run(['drop', LIST]);
  assert.deepEqual([r.list, r.asked.length, r.waited], [LIST, 2, [2000]], 'one dropped request, then the list');
  r = await run(['refused', 'cut', 'drop', LIST]);
  assert.deepEqual([r.list, r.asked.length, r.waited], [LIST, 4, [2000, 4000, 8000]], 'a refusal and a list cut short are asked for again too');
  r = await run(['drop', 'drop', 'drop', 'drop', 'drop', LIST]);
  assert.deepEqual([r.list, r.asked.length, r.waited], [{}, 5, [2000, 4000, 8000, 16000]], 'five tries in all');
  r = await run([null]);
  assert.deepEqual(r.list, {}, 'an answer that is no list is an empty one');
});

test('at load the list is null while a failed request waits, and in once the next one answers', async (t) => {
  const timers = [];
  let asked = 0;
  replaceGlobals(t, {
    document: { hidden: false, addEventListener() {} },
    Audio: class {},
    fetch: (url) => (url.endsWith('tracks.json') && ++asked === 1 ? answer('drop') : answer({ title: 'title.ogg' })),
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
  });
  const audio = await fresh();
  await new Promise(setImmediate);
  assert.equal(asked, 1);
  assert.equal(audio.musicState().files, null, 'no list yet: a piece asked for waits');
  assert.deepEqual(timers.map((x) => x.ms), [2000]);
  timers.shift().fn();
  await new Promise(setImmediate);
  assert.equal(asked, 2);
  assert.deepEqual(audio.musicState().files, { title: 'title.ogg' });
});
