// The loading line before the game is up (public/js/boot-guard.js), run in a stand-in page with
// a stand-in resource observer and timers: it counts the game's script files as they come in, says
// the connection is slow after a quiet spell, says the game could not load on an error, stops once
// main.js has run or the line is gone, and never writes over a line main.js wrote.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../public/js/boot-guard.js', import.meta.url), 'utf8');
const FIRST = 'LIGHTING THE TORCHES…';
const SLOW = 'STILL LOADING · SLOW CONNECTION · RELOAD IF THIS STAYS';
const FAILED = 'THE GAME COULD NOT LOAD. RELOAD THE PAGE TO TRY AGAIN.';
const MAINS = 'THE GAME COULD NOT START: no title · RELOAD THE PAGE TO TRY AGAIN.';
// The line with n files counted: the count and its word kept together by a no-break space.
const counted = (n) => `${FIRST} ${n}\u00a0${n === 1 ? 'FILE' : 'FILES'}`;
const at = (path) => 'https://game.invalid/' + path;

// The page as index.html has it when the script runs. observer: false for a browser with none;
// 'legacy' for one that takes only the older entryTypes form.
function page({ observer = true } = {}) {
  const line = { textContent: FIRST };
  let shown = true, ms = 0, next = 0;
  const timers = new Map(), watchers = [];
  const listen = (bag) => (type, fn) => (bag[type] ||= []).push(fn);
  const onMain = {}, onWindow = {};
  class PerformanceObserver {
    constructor(fn) {
      this.fn = fn;
      this.options = null;
      this.connected = false;
      watchers.push(this);
    }
    observe(options) {
      if (observer === 'legacy' && !options.entryTypes) throw new TypeError('entryTypes is required');
      this.options = options;
      this.connected = true;
    }
    disconnect() {
      this.connected = false;
    }
  }
  const sandbox = {
    document: {
      getElementById: (id) => (id === 'loading' && shown ? line : null),
      querySelector: (sel) => (sel === 'script[type="module"][src$="js/main.js"]' ? { addEventListener: listen(onMain) } : null),
    },
    window: { addEventListener: listen(onWindow) },
    setTimeout: (fn, delay) => {
      timers.set(++next, { fn, due: ms + delay });
      return next;
    },
    clearTimeout: (id) => timers.delete(id),
  };
  if (observer) sandbox.PerformanceObserver = PerformanceObserver;
  vm.runInNewContext(SRC, sandbox);
  const fire = (bag, type) => (bag[type] || []).forEach((fn) => fn({ type }));
  return {
    line,
    timers,
    watch: watchers[0] || null,
    get text() {
      return line.textContent;
    },
    // A batch of resources in, by address, as the observer hears them.
    arrive(...names) {
      assert.ok(this.watch?.connected, 'the observer is listening');
      this.watch.fn({ getEntries: () => names.map((name) => ({ name, entryType: 'resource' })) });
    },
    // Time passes: the timers due by then run, in order.
    tick(elapsed) {
      const end = ms + elapsed;
      for (;;) {
        const due = [...timers].filter(([, t]) => t.due <= end).sort((a, b) => a[1].due - b[1].due)[0];
        if (!due) break;
        timers.delete(due[0]);
        ms = due[1].due;
        due[1].fn();
      }
      ms = end;
    },
    main: (type) => fire(onMain, type),
    window: (type) => fire(onWindow, type),
    remove: () => (shown = false),
  };
}

test('the loading line counts the script files as they come in, each once', () => {
  const p = page();
  assert.deepEqual({ ...p.watch.options }, { type: 'resource', buffered: true }, 'the files fetched before it ran too');
  assert.equal(p.text, FIRST);
  p.arrive(at('js/main.js'));
  assert.equal(p.text, counted(1));
  p.arrive(at('js/engine/view.js'), at('audio/music/tracks.json'), at('favicon.svg'));
  assert.equal(p.text, counted(2), 'two scripts; the music list and the icon are not counted');
  p.arrive(at('js/engine/view.js'), at('js/engine/input.js?v=2'), at('js/engine/audio.js#x'));
  assert.equal(p.text, counted(4), 'a file heard twice counts once; a query or a hash is no part of the name');
});

test('no new file for 20 seconds says the connection is slow; the next file brings the count back', () => {
  const p = page();
  p.arrive(at('js/main.js'), at('js/engine/view.js'));
  p.tick(19000);
  assert.equal(p.text, counted(2));
  p.arrive(at('js/engine/input.js'));
  p.tick(19000);
  assert.equal(p.text, counted(3), 'each file starts the wait again');
  p.tick(1000);
  assert.equal(p.text, SLOW);
  p.arrive(at('js/engine/audio.js'));
  assert.equal(p.text, counted(4));
  const q = page();
  q.tick(20000);
  assert.equal(q.text, SLOW, 'no file at all is slow too');
});

test('an error before the game is up says the game could not load, over the count or the slow line', () => {
  for (const [source, type] of [['main', 'error'], ['window', 'error'], ['window', 'unhandledrejection']]) {
    const p = page();
    p.arrive(at('js/main.js'), at('js/engine/view.js'));
    p[source](type);
    assert.equal(p.text, FAILED, `${source} ${type}`);
    assert.equal(p.watch.connected, false, 'the count stops');
    p.tick(60000);
    assert.equal(p.text, FAILED, 'and the line stays');
    const q = page();
    q.tick(20000);
    q[source](type);
    assert.equal(q.text, FAILED, `${source} ${type} over the slow line`);
  }
});

test('a line main.js wrote is left alone', () => {
  const p = page();
  p.arrive(at('js/main.js'));
  p.line.textContent = MAINS;
  p.arrive(at('js/engine/view.js'));
  p.tick(60000);
  p.window('unhandledrejection');
  p.main('error');
  assert.equal(p.text, MAINS);
});

test('once main.js has run the watch stops: no slow line while the game starts', () => {
  const p = page();
  p.arrive(at('js/main.js'), at('js/engine/view.js'));
  p.main('load');
  assert.equal(p.watch.connected, false, 'the observer let go');
  assert.equal(p.timers.size, 0, 'no wait left');
  p.tick(60000);
  assert.equal(p.text, counted(2));
});

test('once the line is gone the observer lets go at its next call, and the wait does nothing', () => {
  const p = page();
  p.arrive(at('js/main.js'));
  p.remove();
  p.watch.fn({ getEntries: () => [{ name: at('js/dev/panel.js'), entryType: 'resource' }] });
  assert.equal(p.watch.connected, false);
  assert.equal(p.timers.size, 0);
  const q = page();
  q.remove();
  q.tick(20000);
  assert.equal(q.watch.connected, false, 'the wait ran out with the line gone: the observer let go');
  assert.equal(q.text, FIRST, 'the removed line is not written');
});

test('without a resource observer the guard still says slow and failed; an older one is asked the older way', () => {
  const p = page({ observer: false });
  assert.equal(p.watch, null);
  p.tick(20000);
  assert.equal(p.text, SLOW);
  p.window('error');
  assert.equal(p.text, FAILED);
  const q = page({ observer: 'legacy' });
  assert.deepEqual([...q.watch.options.entryTypes], ['resource']);
  q.arrive(at('js/main.js'));
  assert.equal(q.text, counted(1));
});

test('the guard stays plain ES5 for any browser', () => {
  const code = SRC.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /=>|\blet\b|\bconst\b|`|\?\.|\?\?|\bclass\b|\.\.\./);
});
