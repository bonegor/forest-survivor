// Before the game is up (index.html): the loading line counts the game's files as they come in
// ("LIGHTING THE TORCHES… 120 FILES"), says the connection is slow when no file has come for
// QUIET_MS, and says the game could not load when one of its modules fails to load or to start, so
// it never stands unchanged for ever. A plain script in ES5, loaded after main.js's tag so that tag
// is there to listen to; same-origin, as the page's policy wants. It changes only the loading line,
// and only while that shows one of its own lines: main.js boot writes its own line where the save
// can't be opened or the first screen can't open, and that one stays. It stops once main.js has
// run (what is left is the game starting, not the connection) or the line is gone.
(function () {
  var line = document.getElementById('loading');
  if (!line) return;
  var first = line.textContent;
  var SLOW = 'STILL LOADING · SLOW CONNECTION · RELOAD IF THIS STAYS';
  var QUIET_MS = 20000;
  var files = 0, seen = {}, timer = null, watch = null;

  // The loading line while it shows the page's first line (with or without the count) or the slow
  // one; null once it is gone or says something else.
  var ours = function () {
    var now = document.getElementById('loading');
    if (!now) return null;
    var text = now.textContent;
    return text === SLOW || (first && text.slice(0, first.length) === first) ? now : null;
  };
  var write = function (text) {
    var now = ours();
    if (now) now.textContent = text;
  };
  var stop = function () {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (watch) watch.disconnect();
    watch = null;
  };
  // The slow line after QUIET_MS with no new file, counted from now.
  var wait = function () {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = null;
      if (document.getElementById('loading')) write(SLOW);
      else stop();
    }, QUIET_MS);
  };
  var fail = function () {
    stop();
    write('THE GAME COULD NOT LOAD. RELOAD THE PAGE TO TRY AGAIN.');
  };
  // Each script file once, by its address without a query. The count keeps to its word (a no-break
  // space): a narrow screen wraps the line after the torches.
  var count = function (list) {
    if (!document.getElementById('loading')) return stop();
    var entries = list.getEntries(), more = false;
    for (var i = 0; i < entries.length; i++) {
      var name = String(entries[i].name || '').split(/[?#]/)[0];
      if (!/\.js$/.test(name) || Object.prototype.hasOwnProperty.call(seen, name)) continue;
      seen[name] = true;
      files++;
      more = true;
    }
    if (!more) return;
    write(first + ' ' + files + (files === 1 ? '\u00a0FILE' : '\u00a0FILES'));
    wait();
  };

  var main = document.querySelector('script[type="module"][src$="js/main.js"]');
  if (main) {
    main.addEventListener('error', fail);
    main.addEventListener('load', stop);
  }
  window.addEventListener('error', fail);
  window.addEventListener('unhandledrejection', fail);
  wait();
  if (typeof PerformanceObserver !== 'function') return;
  try {
    watch = new PerformanceObserver(count);
    try {
      watch.observe({ type: 'resource', buffered: true });
    } catch (e) {
      // A browser that knows only the older form: the files from now on.
      watch.observe({ entryTypes: ['resource'] });
    }
  } catch (e) {
    watch = null;
  }
})();
