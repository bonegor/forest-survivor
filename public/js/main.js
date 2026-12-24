// Forest Survivor — boot, screen management and the main loop.

import { initView, view, presentUI } from './engine/view.js';
import { initInput, input } from './engine/input.js';
import { buildSprites } from './engine/sprites.js';
import { warmGpu } from './engine/warm.js';
import { warmBatch } from './engine/glbatch.js';
import { store, loadSettings, saveSettings, DEBUG, onThisMachine } from './engine/storage.js';
import { RELEASE } from './engine/build.js';
import { validOaths } from './data/oaths.js';
import { initAudio, setVolumes, setMusicTracks, stopMusicPreview } from './engine/audio.js';
import { drawText } from './engine/font.js';
import { makeCanvas } from './engine/util.js';
import { loadHistory, lastHero } from './shared/history.js';
import { UI } from './ui/ui.js';
import { drawMenuHelp } from './ui/menu-help.js';
import { toggleFullscreen } from './engine/fullscreen.js';
import { MenuScene } from './ui/background.js';
import { TitleScreen, HeroScreen, ModeScreen, ArmoryScreen, CodexScreen, RecordsScreen, OptionsScreen } from './ui/screens.js';
import { GameScreen } from './ui/gamescreen.js';
import { SpoilsScreen } from './ui/reward-reels.js';
import { VillageScreen } from './ui/village.js';
import { guardedGo, frameGuard } from './ui/flow.js';
import { MAPS } from './data/maps.js';
import { demoChoice } from './shared/demo.js';

const SCREENS = {
  title: TitleScreen,
  hero: HeroScreen,
  mode: ModeScreen,
  armory: ArmoryScreen,
  codex: CodexScreen,
  records: RecordsScreen,
  options: OptionsScreen,
  game: GameScreen,
  spoils: SpoilsScreen,
  village: VillageScreen,
};

const app = {
  ui: new UI(),
  scene: new MenuScene(),
  store,
  settings: loadSettings(),
  choice: { hero: 'knight', mode: 's15' }, // the difficulty, Nightmare, oaths and map: as last chosen (settings), below
  screen: null,
  screenName: '',
  audioUnlocked: false,

  go(name, params = {}) {
    // A run still to settle or reveal goes to the spoils screen first, and a Daily Night turned away
    // with it leaves the choice (ui/flow.js).
    name = guardedGo(name, this.store, this.choice);
    // The one place a menu's music preview stops when the screen changes.
    stopMusicPreview();
    if (this.screen && this.screen.leave) this.screen.leave();
    const S = SCREENS[name], was = { screen: this.screen, screenName: this.screenName, ui: this.ui };
    try {
      this.screen = new S();
      this.screenName = name;
      // The screen being left still finishes its frame after go(), on the ui it took at the top of
      // its draw: the new screen gets a fresh one, so the old one's later widgets and end() cannot
      // move the focus its enter() sets.
      this.ui = new UI();
      this.screen.enter(this, params);
    } catch (e) {
      // A screen that fails to open is not left as the current one, half entered: the one before
      // stays, and the throw goes on to the caller (the loop's frameGuard, or boot).
      Object.assign(this, was);
      throw e;
    }
  },

  startRun() {
    // The trial screen's preview ends before the run's music is chosen, not after (audio.js
    // setMusicTrack buffers a track rather than play it while a preview sounds).
    stopMusicPreview();
    this.choice = demoChoice(this.choice);
    setMusicTracks(this.settings.musicTracks);
    this.go('game', {});
  },

  applySettings() {
    setVolumes(this.settings.music, this.settings.sfx);
    setMusicTracks(this.settings.musicTracks);
    if (this.screen && this.screen.game) {
      this.screen.game.settings = this.settings;
      this.screen.game.numbers.enabled = this.settings.numbers !== false;
      this.screen.game.numbers.steady = this.settings.softFlash === true;
    }
  },

  toggleFullscreen,
};

// Normal, Veteran or Elite, and Nightmare or not, as the player last chose (the trial screen saves
// them with the settings); a new player starts on Normal.
app.choice.diff = ['easy', 'medium', 'hard'].includes(app.settings.diff) ? app.settings.diff : 'easy';
app.choice.nightmare = app.settings.nightmare === true;
// The oaths last sworn on the trial screen (data/oaths.js, settings.oaths), known ones only.
app.choice.oaths = validOaths(app.settings.oaths);
// The Survival map as last chosen on the trial screen (settings.map, data/maps.js), where it names
// one; else none, and the trial screen shows its default (ui/screens.js shownMap: for a save from
// before the maps, the Darkwood). Begin Adventure saves the desert on the first launch.
if (Object.hasOwn(MAPS, app.settings.map ?? '')) app.choice.map = app.settings.map;

// Scanline overlay for the optional CRT look: one line of S pixels, and its pattern, made anew only
// when the scale changes.
let scan = null, scanFill = null;
function scanlines(ctx) {
  const S = view.S;
  if (!scan || scan.height !== S) {
    scan = makeCanvas(1, S);
    const g = scan.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(0, S - Math.max(1, Math.floor(S / 3)), 1, Math.max(1, Math.floor(S / 3)));
    scanFill = ctx.createPattern(scan, 'repeat');
  }
  ctx.fillStyle = scanFill;
  ctx.fillRect(0, 0, view.pxW, view.pxH);
}

// A frame that threw can leave a context part way through a drawing: saved states still pushed, a
// transform, a clip, an alpha. Popped (a restore with nothing saved does nothing) and set back to
// plain drawing, so the next frames are not drawn shifted, scaled or faded.
function settle(c) {
  for (let i = 0; i < 32; i++) c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.filter = 'none';
  c.imageSmoothingEnabled = false;
}

// A screen that throws frame after frame (frameGuard) can be neither played nor left by its own
// buttons, which it draws and reads. A notice over the top of the game says so, with a way back to
// the title and a reload; it goes once frames draw again. A run in play is not saved by either:
// progress is kept only when a run ends.
let notice = null;
function showCrash(err) {
  if (notice) return;
  notice = document.createElement('div');
  notice.setAttribute('role', 'alert');
  Object.assign(notice.style, {
    position: 'fixed', left: '0', right: '0', top: '0', zIndex: '10', padding: '10px 12px', textAlign: 'center',
    background: 'rgba(13,11,20,0.94)', color: '#c0cbdc', font: '14px/1.5 monospace', letterSpacing: '1px',
  });
  const line = document.createElement('div');
  line.textContent = 'SOMETHING WENT WRONG: ' + String(err?.message || err).slice(0, 160);
  notice.append(line);
  const choice = (label, act) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    Object.assign(b.style, { margin: '6px 6px 0', padding: '4px 10px', font: 'inherit', color: '#fee761', background: '#262b44', border: '1px solid #5a6988', cursor: 'pointer' });
    b.addEventListener('click', act);
    notice.append(b);
  };
  choice('RETURN TO TITLE', () => {
    hideCrash();
    frames.reset();
    try {
      app.go('title');
    } catch (e) {
      console.error(e);
      location.reload();
    }
  });
  choice('RELOAD', () => location.reload());
  document.body.append(notice);
}
function hideCrash() {
  notice?.remove();
  notice = null;
}
const frames = frameGuard();

let last = performance.now();
let fps = 60, fpsAcc = 0, fpsFrames = 0;

function loop(now) {
  // Limit simulation catch-up. The FPS readout needs the real interval,
  // otherwise even a machine drawing six frames a second reports 20.
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.05, elapsed);
  last = now;
  fpsAcc += elapsed;
  fpsFrames++;
  if (fpsAcc >= 0.5) {
    fps = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0;
    fpsFrames = 0;
  }
  const s = app.screen;
  // Input inside the try too: a throw there would otherwise stop the loop for good.
  try {
    input.update();
    // F11 at any time; F not while a run is on the screen with no panel up (the fight, its dawn, the
    // loot walk after it, the stairs) nor in the village, where the hand is on WASD and a stray F
    // would leave the window (mid-fight with nothing paused).
    const plainF = (!s?.game || !!s.overlay) && app.screenName !== 'village';
    if (input.pressed('fullscreen') && (input.justDown.has('F11') || plainF)) app.toggleFullscreen();
    if (s.frame) s.frame(dt);
    else s.draw(view.uctx, view.W, view.H, dt);
    if (s === app.screen) drawMenuHelp(app.ui, view, app.settings.menuHelp !== false);
    presentUI();
    if (app.settings.crt) scanlines(view.ctx);
    if (app.settings.fps) {
      const c = view.ctx;
      c.save();
      c.fillStyle = 'rgba(0,0,0,0.6)';
      c.fillRect(0, view.pxH - 12 * view.S, 44 * view.S, 12 * view.S);
      c.restore();
      // A release shows the frame rate alone, which is what the option promises and what its plate
      // holds; the enemy and particle counts are for development.
      const g = !RELEASE && app.screen.game;
      drawFps(c, `${fps} FPS${g ? ' · ' + g.enemies.length + 'E ' + g.particles.n + 'P' : ''}`);
    }
    if (frames.ok()) hideCrash();
  } catch (err) {
    // The loop goes on: a throw now and then costs a frame. Each error is logged the first time
    // only, and one that comes back frame after frame puts up the notice (showCrash).
    settle(view.uctx);
    settle(view.ctx);
    const f = frames.fail(err);
    if (f.log) console.error(err);
    if (f.stuck) showCrash(err);
  }
  input.endFrame();
  requestAnimationFrame(loop);
}

const fpsCanvas = makeCanvas(160, 12);
function drawFps(ctx, text) {
  const g = fpsCanvas.getContext('2d');
  g.clearRect(0, 0, 160, 12);
  drawText(g, text, 2, 2, { color: '#63c74d' });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(fpsCanvas, 0, view.pxH - 12 * view.S, 160 * view.S, 12 * view.S);
}

async function boot() {
  const canvas = document.getElementById('game');
  initView(canvas);
  initInput(canvas);
  warmGpu(view); // first: the GPU builds its shaders while the torches are lit, not in the run (engine/warm.js)
  warmBatch(view.pxW, view.pxH); // and the horde's batch, where the GPU draws it (engine/glbatch.js)
  buildSprites();
  try {
    await store.init();
  } catch (e) {
    // The save can't be opened at all (a disk error on the desktop): said, not torches for ever.
    const loading = document.getElementById('loading');
    if (loading) loading.textContent = 'THE SAVE COULD NOT BE OPENED: ' + (e?.message || e);
    throw e;
  }
  // The hero of the latest run kept (this browser's run history), if the save still has him: a
  // player who mains the Sorcerer finds him chosen, not the Knight, at the start of a session.
  const last = lastHero(loadHistory(), store.profile?.heroes || []);
  if (last) app.choice.hero = last;
  setVolumes(app.settings.music, app.settings.sfx);
  setMusicTracks(app.settings.musicTracks);
  // Browsers only allow audio after a user gesture.
  const unlock = () => {
    initAudio();
    app.audioUnlocked = true;
  };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { passive: true });
  // Leaving over a live run is asked about first: a run cannot be resumed, and one left this way
  // banks nothing. The desktop window puts its own question (desktop/main.cjs); a browser puts its
  // own too, on a reload, a closed tab or a link followed, once the page has been clicked or keyed.
  // Death and victory already have a receipt or can park one in pagehide below; so does a Dungeon
  // Run whose last guardian is down (Game.gearThenWin), which pagehide parks as won. A browser
  // driven by a test harness is asked nothing: the question would hold its scripted reload.
  window.addEventListener('beforeunload', e => {
    if (!globalThis.forestDesktop && globalThis.navigator?.webdriver) return;
    const game = app.screen?.game;
    if (!game || game.result || game.levelComplete || game.gearThenWin || game.state === 'dying') return;
    e.preventDefault();
    e.returnValue = true;
  });
  // A tab switch only pauses. A page in the back/forward cache can still
  // resume, so keep its run on the field until the player finishes.
  window.addEventListener('pagehide', e => {
    if (!e.persisted) app.screen?.parkFinishedRun?.();
  });
  // The first screen opened before the loading line goes: a screen that fails to open says so there
  // (boot-guard.js leaves a line it did not write alone), not a dark page with no loop.
  try {
    app.go(!store.unreadable && (store.pendingRun || store.pendingReveal) ? 'spoils' : 'title');
  } catch (e) {
    const loading = document.getElementById('loading');
    // The Windows build has no page to reload (desktop/main.cjs).
    if (loading) loading.textContent = 'THE GAME COULD NOT START: ' + (e?.message || e) + (globalThis.forestDesktop ? ' · CLOSE THE GAME AND START IT AGAIN.' : ' · RELOAD THE PAGE TO TRY AGAIN.');
    throw e;
  }
  document.getElementById('loading')?.remove();
  // A store embed takes focus on a click or tap. Focusing on load would
  // steal the creator page's keyboard and can violate the frame policy.
  if (window.top === window) canvas.focus({ preventScroll: true });
  requestAnimationFrame(loop);
  // The web packager drops both DEV_ONLY blocks, including dynamic imports.
  DEV_ONLY: if (!RELEASE) {
    // Developer panel: loaded on demand with ` (or straight away with ?dev, for its DEV button),
    // where developer mode is on (the server's --dev or DEV_KEY, or the static game on this
    // machine), and at the debug address wherever it is served, GitHub Pages too, its DEV button
    // there from the start (a phone has no `). The debug game keeps a save of its own, a client
    // save (storage.js DEBUG), so what the panel does there never reaches a player's. A release
    // (engine/build.js RELEASE) has no panel: the zip leaves it out.
    let devPanel = null;
    const openDev = async () => {
      if (!devPanel && !DEBUG && !(await store.devStatus()).enabled) return null;
      devPanel = devPanel || (await import('./dev/panel.js')).createDevPanel(app);
      return devPanel;
    };
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Backquote' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      e.preventDefault();
      openDev().then((p) => p?.toggle());
    });
    if (DEBUG || new URLSearchParams(location.search).has('dev')) openDev();
  }
}

if (onThisMachine()) window.__fs = { app, view, input, saveSettings };

DEV_ONLY: if (!RELEASE && onThisMachine()) {
  // Hooks for automated play-testing (tools/balance.mjs, play.mjs, watch.mjs, flow-check.mjs):
  // fast-forward the current run with a bot from js/bots/, loaded on first use.
  //   __fs.sim(seconds, { bot: 'autopilot' | 'kite:r=40' | false, pick: 'build', random, hz: 30 })
  // Only where the game is opened on this machine (engine/storage.js onThisMachine).
  // Local release tests can inspect the app, but the release has no simulation code.
  const drivers = new WeakMap();
  async function sim(seconds, opts = {}) {
    const { Driver } = await import('./bots/driver.js');
    const g = app.screen.game;
    const bot = opts.bot === false ? 'idle:ult=0' : opts.bot || 'autopilot';
    const pick = opts.pick || (opts.random ? 'random' : 'build');
    const hz = opts.hz || 30;
    // One driver per run and bot, so a strategy remembers between calls.
    const key = `${bot}|${pick}|${hz}`;
    let run = drivers.get(g);
    if (!run || run.key !== key) {
      if (run) run.d.detach();
      run = { key, d: new Driver(g, { bot, pick, hz }) };
      drivers.set(g, run);
    }
    const t0 = performance.now();
    let steps = 0;
    while (steps < seconds * hz && run.d.step()) steps++;
    const p = g.player;
    return {
      stats: g.stats,
      time: Math.round(g.time), state: g.state, victory: !!(g.result && g.result.victory), level: p.level, hp: Math.round(p.hp), maxHp: p.maxHp, kills: g.kills, gold: g.gold,
      enemies: g.enemies.length, floor: g.floor, phase: +g.phase.toFixed(2),
      weapons: p.weapons.map((w) => `${w.id}:${w.level}`).join(' '), passives: [...p.passives].map(([k, v]) => `${k}:${v}`).join(' '),
      msPerStep: +((performance.now() - t0) / Math.max(1, steps)).toFixed(2), boss: g.boss ? g.boss.type + ' ' + Math.round(g.boss.hp) : null,
    };
  }
  window.__fs.sim = sim;
}

boot();
