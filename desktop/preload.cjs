'use strict';

// Synchronous like localStorage. Only the game gets this bridge, never an
// iframe or the sound browser. The main process validates every key/value.
const { contextBridge, ipcRenderer } = require('electron');
if (process.isMainFrame && location.href === 'survivor://game/index.html') {
  contextBridge.exposeInMainWorld('forestDesktop', {
    storage: {
      read(name) {
        const value = ipcRenderer.sendSync('save:read', name);
        if (value !== null && typeof value !== 'string') throw new Error('The saved data could not be opened.');
        return value;
      },
      write: (name, value) => ipcRenderer.sendSync('save:write', name, value) === true,
    },
  });
}
