'use strict';

const { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, net, powerSaveBlocker, protocol, screen, session } = require('electron');
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { ORIGIN, GAME, LAB, assetHandler } = require('./host.cjs');
const { SaveStore } = require('./save-store.cjs');

app.enableSandbox();
protocol.registerSchemesAsPrivileged([{
  scheme: 'survivor', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

let game, lab;
const prefs = { sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: false, spellcheck: false };
const hidden = app.commandLine.hasSwitch('no-startup-window');
const title = app.getName();

function focus(win) {
  if (!win || win.isDestroyed() || hidden) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function mountRelease() {
  const root = join(__dirname, 'game');
  const files = new Set(readdirSync(root, { recursive: true }).map(name => name.replaceAll('\\', '/')));
  protocol.handle('survivor', assetHandler(root, files, (url, opts) => net.fetch(url, opts)));
  const ses = session.defaultSession;
  // Neither window needs remote content. Recording credits offer a copyable
  // address for anyone who wants to visit a source in their own browser.
  ses.webRequest.onBeforeRequest((details, done) => {
    done({ cancel: /^(https?|wss?|ftp):/.test(details.url) });
  });
  const permitted = (wc, permission) => !!game && !game.isDestroyed() && wc === game.webContents &&
    (permission === 'fullscreen' || permission === 'clipboard-sanitized-write');
  ses.setPermissionCheckHandler(permitted);
  ses.setPermissionRequestHandler((wc, permission, reply) => reply(permitted(wc, permission)));
  ses.on('will-download', (event, item, wc) => {
    if (!game || game.isDestroyed() || wc !== game.webContents || !item.getURL().startsWith('blob:' + ORIGIN) ||
        !/^forest-survivor-(?:demo-)?save-\d{4}-\d\d-\d\d\.txt$/.test(item.getFilename())) {
      event.preventDefault();
      return;
    }
    item.setSaveDialogOptions({ title: 'Export a Forest Survivor save', filters: [{ name: 'Save file', extensions: ['txt'] }] });
  });
}

// Only the game's own page, in its own window, is answered.
const trusted = e => game && !game.isDestroyed() && e.sender === game.webContents &&
  e.senderFrame === e.sender.mainFrame && e.senderFrame.url === GAME;

function installStorage(store) {
  ipcMain.on('save:read', (e, key) => {
    try { e.returnValue = trusted(e) ? store.read(key) : false; }
    catch { e.returnValue = false; }
  });
  ipcMain.on('save:write', (e, key, value) => {
    try { e.returnValue = trusted(e) && store.write(key, value); }
    catch { e.returnValue = false; }
  });
}

// The window's own fullscreen and its way out (preload.cjs). A page's fullscreen is left by Esc
// before the page hears the key, so Esc could neither pause a run nor go back in a menu without
// also dropping to a window; the window's fullscreen leaves the key to the game. QUIT GAME closes
// the window as its X does, so the question over a run in play still stands.
function installWindow() {
  ipcMain.on('window:fullscreen', e => { if (trusted(e)) game.setFullScreen(!game.isFullScreen()); });
  ipcMain.on('window:quit', e => { if (trusted(e)) game.close(); });
}

function openLab() {
  if (lab) return focus(lab);
  lab = new BrowserWindow({
    parent: game, width: 1060, height: 760, minWidth: 580, minHeight: 420,
    show: false, backgroundColor: '#11131f', webPreferences: prefs,
  });
  lab.once('ready-to-show', () => focus(lab));
  lab.on('closed', () => { lab = null; });
  lab.webContents.on('will-navigate', (event, url) => {
    event.preventDefault();
    if (url === GAME) { lab.close(); focus(game); }
  });
  lab.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      dialog.showMessageBox(lab, {
        type: 'info', buttons: ['Copy address', 'Close'], cancelId: 1,
        message: 'View this recording credit in your browser', detail: url,
      }).then(({ response }) => { if (!response) clipboard.writeText(url); });
    }
    return { action: 'deny' };
  });
  lab.loadURL(LAB).catch(() => lab?.close());
}

async function start() {
  const store = new SaveStore(join(app.getPath('userData'), 'Progress'));
  installStorage(store);
  installWindow();
  mountRelease();
  Menu.setApplicationMenu(null);
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const scale = Math.min(1, (width - 24) / 1280, (height - 56) / 720);
  game = new BrowserWindow({
    title, width: Math.round(1280 * scale), height: Math.round(720 * scale),
    useContentSize: true, minWidth: 640, minHeight: 360, show: false, backgroundColor: '#0d0b14',
    webPreferences: { ...prefs, preload: join(__dirname, 'preload.cjs') },
  });
  const wc = game.webContents;
  // The game goes nowhere but back to itself: its own RELOAD and TRY AGAIN, offered when a screen is
  // stuck or a load failed. The close question below still guards a run in play.
  wc.on('will-navigate', (event, url) => {
    if (url !== GAME) event.preventDefault();
  });
  wc.setWindowOpenHandler(({ url }) => {
    if (url === LAB) openLab();
    return { action: 'deny' };
  });
  wc.on('will-prevent-unload', event => {
    const selection = dialog.showMessageBoxSync(game, {
      type: 'question', buttons: ['Keep playing', 'Leave run'], defaultId: 0, cancelId: 0,
      message: 'Leave this run without its rewards?',
      detail: 'You cannot resume a run. To bank your rewards, go back and choose Quit Run from the pause menu.',
    });
    // Electron keeps the window open unless this event is cancelled.
    if (selection === 1) event.preventDefault();
  });
  // The page is told how the window stands at every change and each time it has loaded (its own
  // RELOAD starts the page over in a window that may be fullscreen). Each event says which way it
  // went: the window's own answer may not have turned yet while the event is being sent.
  const tellFullscreen = on => { if (game && !game.isDestroyed()) wc.send('window:fullscreen', on); };
  game.on('enter-full-screen', () => tellFullscreen(true));
  game.on('leave-full-screen', () => tellFullscreen(false));
  wc.on('did-finish-load', () => tellFullscreen(game.isFullScreen()));
  // A pad's stick and buttons are no input to Windows, which would dim and then sleep the display in
  // the middle of a run played on one. Kept awake only while the game's window is the one in use.
  let awake = null;
  const stayAwake = on => {
    if (on === (awake !== null)) return;
    if (on) awake = powerSaveBlocker.start('prevent-display-sleep');
    else {
      powerSaveBlocker.stop(awake);
      awake = null;
    }
  };
  game.on('focus', () => stayAwake(true));
  game.on('blur', () => stayAwake(false));
  game.once('ready-to-show', () => focus(game));
  game.on('closed', () => {
    stayAwake(false);
    game = null;
    if (lab && !lab.isDestroyed()) lab.close();
  });
  await game.loadURL(GAME);
  if (store.recovered) await dialog.showMessageBox(game, {
    type: 'warning', message: 'Restored your last backup', detail: 'The latest save was missing or unreadable. Recent changes may be missing.',
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => focus(lab || game));
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start).catch(error => {
    dialog.showErrorBox(title, 'Could not start the game. Existing save files are kept in ' +
      join(app.getPath('userData'), 'Progress') + '.\n\n' + error.message);
    app.quit();
  });
}
