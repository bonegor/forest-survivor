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
const FAILED = 'THE GAME COULD NOT LOAD.';
const AGAIN = 'LIGHTING THE TORCHES AGAIN…';
const MAINS = 'THE GAME COULD NOT START: no title · RELOAD THE PAGE TO TRY AGAIN.';
// The line with n files counted: the count and its word kept together by a no-break space.
const counted = (n) => `${FIRST} ${n}\u00a0${n === 1 ? 'FILE' : 'FILES'}`;
const at = (path) => 'https://game.invalid/' + path;

// The page as index.html has it when the script runs. observer: false for a browser with none;
// 'legacy' for one that takes only the older entryTypes form.
function page({ observer = true, tab, fetch, protocol = 'https:', path = '/', online = true } = {}) {
  let reloads = 0;
  const line = { textContent: FIRST, appendChild(el) { el.parentNode = this; this.button = el; } };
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
  const main = { src: at('js/main.js'), addEventListener: listen(onMain) };
  const sandbox = {
    document: {
      createElement: tag => {
        assert.equal(tag, 'button');
        const listeners = {};
        return { addEventListener: listen(listeners), click() { for (const f of listeners.click) f(); } };
      },
      getElementById: (id) => (id === 'loading' && shown ? line : null),
      querySelector: (sel) => (sel === 'script[type="module"][src$="js/main.js"]' ? main : null),
    },
    window: {
      addEventListener: listen(onWindow),
      location: { pathname: path, protocol, reload() { reloads++; } },
      navigator: { onLine: online },
      sessionStorage: tab, fetch,
    },
    setTimeout: (fn, delay) => {
      timers.set(++next, { fn, due: ms + delay });
      return next;
    },
    clearTimeout: (id) => timers.delete(id),
  };
  if (observer) sandbox.PerformanceObserver = PerformanceObserver;
  vm.runInNewContext(SRC, sandbox);
  const fire = (bag, type, fields) => (bag[type] || []).forEach((fn) => fn({ type, ...fields }));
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
    get reloads() { return reloads; },
    main: (type) => fire(onMain, type, { target: main }),
    window: (type, fields) => fire(onWindow, type, fields),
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

function tabStore() {
  const values = new Map();
  return { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k) };
}

test('a failed import retries once in this tab, then offers a usable retry button', () => {
  const tab = tabStore();
  const first = page({ tab });
  first.main('error');
  first.window('error');
  assert.equal(first.text, AGAIN);
  assert.equal(first.watch.connected, false);
  first.tick(1000);
  assert.equal(first.reloads, 0);
  first.tick(60000);
  assert.equal(first.reloads, 1);

  const retry = page({ tab });
  retry.main('error');
  retry.tick(60000);
  assert.equal(retry.text, FAILED);
  assert.equal(retry.reloads, 0);
  assert.equal(retry.line.button.textContent, 'TRY AGAIN');
  retry.line.button.click();
  assert.equal(retry.reloads, 1);
  const other = page({ tab, path: '/release/' });
  other.main('error');
  assert.equal(other.text, AGAIN);
  page({ tab }).main('load');
  const later = page({ tab });
  later.main('error');
  assert.equal(later.text, AGAIN, 'a successful import clears the earlier failure');
});

test('a stale module export can report a syntax error followed by load', () => {
  const tab = tabStore();
  const fields = { error: new SyntaxError('missing export'), filename: at('js/ui/screens.js') };
  const p = page({ tab });
  p.window('error', fields);
  p.main('load');
  p.tick(3000);
  assert.equal(p.reloads, 1);
  const q = page({ tab });
  q.window('error', fields);
  q.main('load');
  q.tick(3000);
  assert.equal(q.reloads, 0);
  assert.equal(q.text, FAILED);
});

test('a nameless WebKit import error checks only scripts from this game, even when a request fails', async () => {
  const calls = [];
  const p = page({ tab: tabStore(), fetch: async (url, opts) => {
    calls.push([url, opts.cache, opts.mode]);
    if (url === at('js/main.js')) throw Error('unreachable');
    return { arrayBuffer: async () => new ArrayBuffer(4) };
  } });
  p.arrive(at('js/main.js'), at('js/main.js'), at('assets/art/pack.js'), at('elsewhere/app.js'),
    'https://other.invalid/js/main.js', at('audio/music/tracks.json'), at('api/save'));
  p.window('error', { error: new SyntaxError('missing binding'), filename: '' });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls.map(c => c[0]).sort(), [at('assets/art/pack.js'), at('js/main.js')]);
  assert.ok(calls.every(([, cache, mode]) => cache === 'no-cache' && mode === 'same-origin'));
  assert.equal(p.reloads, 1);
  p.tick(30000);
  assert.equal(p.reloads, 1);
});

test('slow script revalidation is bounded and cannot delay a retry forever', () => {
  let count = 0;
  const p = page({ tab: tabStore(), fetch: () => { count++; return new Promise(() => {}); } });
  p.arrive(...Array.from({ length: 60 }, (_, i) => at('js/' + i + '.js')));
  p.window('error', { error: new SyntaxError('invalid'), filename: at('js/ui/screens.js') });
  assert.equal(count, 10);
  assert.equal(p.reloads, 0);
  p.tick(8000);
  assert.equal(p.reloads, 1);
});

test('offline, standalone and restricted storage clients stay on a manual retry', () => {
  for (const opts of [{ online: false }, { protocol: 'survivor:' }, { tab: {} },
    { tab: { getItem() { throw Error('unavailable'); } } }, { tab: { getItem() {}, setItem() {} } }]) {
    const p = page({ tab: tabStore(), ...opts });
    p.main('error');
    p.tick(60000);
    assert.equal(p.text, FAILED);
    assert.equal(p.reloads, 0);
    assert.equal(p.line.button.type, 'button');
  }
});

test('a recovered page, a game error or a save warning cannot trigger an automatic reload', () => {
  for (const state of ['removed', 'warning', 'running', 'rejected']) {
    const p = page({ tab: tabStore() });
    if (state === 'running') p.main('load');
    if (state === 'rejected') p.window('unhandledrejection');
    else p.main('error');
    if (state === 'removed') p.remove();
    if (state === 'warning') p.line.textContent = MAINS;
    p.tick(60000);
    assert.equal(p.reloads, 0, state);
    if (state === 'warning') assert.equal(p.text, MAINS);
    if (state === 'running') assert.equal(p.text, FAILED, 'manual only if the loading line still exists');
    if (state === 'rejected') assert.equal(p.text, FAILED);
  }
});

test('the guard stays plain ES5 for any browser', () => {
  const code = SRC.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /=>|\blet\b|\bconst\b|`|\?\.|\?\?|\bclass\b|\.\.\./);
});
