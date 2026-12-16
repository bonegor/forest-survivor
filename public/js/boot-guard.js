// Before the game is up (index.html): the loading line counts the game's files as they come in
// ("LIGHTING THE TORCHES… 120 FILES"), says the connection is slow when no file has come for
// QUIET_MS, and says the game could not load when one of its modules fails to load or to start, so
// it never stands unchanged for ever. A plain script in ES5, loaded after main.js's tag so that tag
// is there to listen to. One interrupted module load gets one retry in this tab. If the game
// itself reports a save or startup error, leave its message intact. No automatic navigation
// once main has loaded, or any changes after the loading line disappears.
(function () {
  var line = document.getElementById('loading');
  if (!line) return;
  var first = line.textContent;
  var SLOW = 'STILL LOADING · SLOW CONNECTION · RELOAD IF THIS STAYS';
  var QUIET_MS = 20000;
  var files = 0, seen = {}, timer = null, watch = null;
  var retryKey = 'fs_boot_retry:' + window.location.pathname;
  var RETRY = 'LIGHTING THE TORCHES AGAIN…';
  var failed = false, loaded = false;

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
  // A deploy or a dropped request can leave just one of hundreds of imports
  // unavailable. Retry the navigation once, only before main has started.
  // Leave the address, profile and any pending rewards exactly as they are.
  var retryOnce = function () {
    try {
      if (!/^https?:$/.test(window.location.protocol) || window.navigator.onLine === false) return false;
      var tab = window.sessionStorage;
      if (tab.getItem(retryKey)) return false;
      tab.setItem(retryKey, '1');
      return tab.getItem(retryKey) === '1';
    } catch (e) {
      return false; // no durable guard against a reload loop
    }
  };
  var offerReload = function () {
    line.textContent = 'THE GAME COULD NOT LOAD.';
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'TRY AGAIN';
    button.addEventListener('click', function () {
      if (document.getElementById('loading') === line && button.parentNode === line) window.location.reload();
    });
    line.appendChild(button);
  };
  // A normal reload can reuse the same incompatible cached module. On a
  // link error only, revalidate the game's already requested scripts before
  // reloading. WebKit may supply neither side of the broken import. Avoid
  // parsing browser messages, and never fetch audio, saves or other sites.
  var refreshScripts = function (reload) {
    if (!window.fetch || !main || !main.src) return reload();
    var root = main.src.slice(0, -'js/main.js'.length);
    var paths = Object.keys(seen).filter(function (name) {
      return name.indexOf(root + 'js/') === 0 || name.indexOf(root + 'assets/') === 0;
    });
    if (!paths.length) return reload();
    var pending = paths.length, ended = false;
    var finish = function () {
      if (ended) return;
      ended = true;
      clearTimeout(limit);
      reload();
    };
    var limit = setTimeout(finish, 8000);
    var next = function () {
      if (ended || !paths.length) return;
      window.fetch(paths.pop(), { mode: 'same-origin', cache: 'no-cache', redirect: 'error' })
        .then(function (r) { return r.arrayBuffer(); }).then(settled, settled);
    };
    var settled = function () {
      if (--pending === 0) finish();
      else next();
    };
    for (var i = 0; i < 10; i++) next(); // bounded parallel revalidation
  };
  var fail = function (event) {
    if (failed || !ours()) return stop();
    if (watch && watch.takeRecords) remember(watch.takeRecords());
    else if (window.performance && window.performance.getEntriesByType) {
      remember(window.performance.getEntriesByType('resource'));
    }
    stop();
    failed = true;
    // Network failures reach the module tag. Incompatible exports can raise
    // a syntax error on the window before the tag fires its load event.
    var linkError = event.error && event.error.name === 'SyntaxError' &&
      (!event.filename || /\/(js|assets)\/.+\.js([?#]|$)/.test(event.filename));
    if (!loaded && ((main && event.target === main) || linkError) && retryOnce()) {
      line.textContent = RETRY;
      var reload = function () {
        if (document.getElementById('loading') !== line || line.textContent !== RETRY) return;
        try { window.location.reload(); } catch (e) { offerReload(); }
      };
      if (linkError) refreshScripts(reload);
      else setTimeout(reload, 1200);
    } else offerReload();
  };
  // Each script file once, by its address without a query. The count keeps to its word (a no-break
  // space): a narrow screen wraps the line after the torches.
  var remember = function (entries) {
    var before = files;
    for (var i = 0; i < entries.length; i++) {
      var name = String(entries[i].name || '').split(/[?#]/)[0];
      if (!/\.js$/.test(name) || Object.prototype.hasOwnProperty.call(seen, name)) continue;
      seen[name] = true;
      files++;
    }
    return files > before;
  };
  var count = function (list) {
    if (!document.getElementById('loading')) return stop();
    if (!remember(list.getEntries())) return;
    write(first + ' ' + files + (files === 1 ? '\u00a0FILE' : '\u00a0FILES'));
    wait();
  };

  var main = document.querySelector('script[type="module"][src$="js/main.js"]');
  if (main) {
    main.addEventListener('error', fail);
    main.addEventListener('load', function () {
      stop();
      loaded = true;
      if (!failed) {
        try { window.sessionStorage.removeItem(retryKey); } catch (e) {}
      }
    });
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
