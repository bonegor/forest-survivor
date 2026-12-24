'use strict';

// Synchronous like localStorage. Only the game gets this bridge, never an
// iframe or the sound browser. The main process validates every key/value.
const { contextBridge, ipcRenderer } = require('electron');
if (process.isMainFrame && location.href === 'survivor://game/index.html') {
  // The window's fullscreen as the main process last reported it: at every change, and once a page
  // has loaded (a reloaded page begins again while the window stays as it was).
  let full = false;
  ipcRenderer.on('window:fullscreen', (_event, on) => { full = on === true; });
  contextBridge.exposeInMainWorld('forestDesktop', {
    storage: {
      read(name) {
        const value = ipcRenderer.sendSync('save:read', name);
        if (value !== null && typeof value !== 'string') throw new Error('The saved data could not be opened.');
        return value;
      },
      write: (name, value) => ipcRenderer.sendSync('save:write', name, value) === true,
    },
    // The window goes fullscreen, not the page: Chromium leaves a page's fullscreen on Esc before
    // the page hears the key, and Esc is the game's pause and its way back out of a menu. The main
    // process turns it over from how the window really stands, never from what this page last
    // heard. And the title's QUIT GAME, which closes the window as its X does.
    window: {
      isFullscreen: () => full,
      toggleFullscreen: () => ipcRenderer.send('window:fullscreen'),
      quit: () => ipcRenderer.send('window:quit'),
    },
  });
}
