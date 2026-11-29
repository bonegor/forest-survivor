// Before the game is up (index.html): a module of the game that fails to load or to start left
// "LIGHTING THE TORCHES…" up for ever (the 29 November 2026 review, J1-02). A plain script, loaded
// after main.js's tag so that tag is there to listen to; same-origin, as the page's policy wants.
// It changes only the loading line, and only while that still says the torches are being lit (a
// save that can't be opened says so itself: main.js boot).
(function () {
  var line = document.getElementById('loading');
  if (!line) return;
  var first = line.textContent;
  var fail = function () {
    var now = document.getElementById('loading');
    if (now && now.textContent === first) now.textContent = 'THE GAME COULD NOT LOAD. RELOAD THE PAGE TO TRY AGAIN.';
  };
  var main = document.querySelector('script[type="module"][src$="js/main.js"]');
  if (main) main.addEventListener('error', fail);
  window.addEventListener('error', fail);
  window.addEventListener('unhandledrejection', fail);
})();
