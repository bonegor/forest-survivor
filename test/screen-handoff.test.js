// A screen change made by a button's press, in the middle of the leaving screen's frame, keeps the
// focus the new screen's enter() chose (MX-1 of the 22 November 2026 review): the leaving screen's
// later items and its ui.end() moved it onto one of its own, and the new screen fell to its first
// item. After a death, RETURN TO CAMP put the roster's top row in focus (the inspected hero became
// the Knight) and PLAY put NORMAL in focus on the trial screen (picking it, and saving it); the
// owner's way back is three presses with the same hero and the same difficulty. main.js go() takes a
// snapshot (ui.handoff) and the loop gives it back once the frame is over (ui.settle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The browser, as far as the settings need one: an address and a cookie jar (ModeScreen saves).
globalThis.location = { protocol: 'http:', hostname: 'localhost', search: '' };
const jar = new Map();
await import('../tools/headless.mjs');
Object.defineProperty(document, 'cookie', {
  configurable: true,
  get: () => [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
  set: (line) => {
    const [pair] = line.split(';');
    const i = pair.indexOf('=');
    jar.set(pair.slice(0, i).trim(), pair.slice(i + 1));
  },
});
const { UI, button } = await import('../public/js/ui/ui.js');
const { input } = await import('../public/js/engine/input.js');
const { HeroScreen, ModeScreen, ArmoryScreen, CodexScreen, TitleScreen } = await import('../public/js/ui/screens.js');
const { loadSettings } = await import('../public/js/engine/storage.js');
const { defaultProfile, openEverything, HERO_ORDER } = await import('../public/js/shared/profile.js');

const ctx = document.createElement('canvas').getContext('2d');

// The results' two buttons, as ResultsOverlay draws them: the first goes where `to` says, mid-frame,
// and the second is drawn after it, as UPGRADES is after RETURN TO CAMP.
class FakeResults {
  constructor(to) {
    this.to = to;
  }
  enter(app) {
    this.app = app;
    app.ui.focusId = 'camp';
  }
  draw(c, W, H, dt) {
    const ui = this.app.ui;
    ui.begin(dt);
    if (button(c, ui, 'camp', 10, 200, 100, 14, 'RETURN TO CAMP')) this.to(this.app);
    button(c, ui, 'upgrades', 120, 200, 100, 14, 'UPGRADES');
    ui.end();
  }
}

const SCREENS = { hero: HeroScreen, mode: ModeScreen, armory: ArmoryScreen, codex: CodexScreen, title: TitleScreen };
function makeApp(profile, choice = {}) {
  jar.clear();
  return {
    ui: new UI(), scene: { draw() {} }, store: { profile }, settings: { ...loadSettings() }, audioUnlocked: true,
    choice: { hero: 'knight', mode: 's15', diff: 'easy', nightmare: false, ...choice }, screen: null, entered: [],
    // As main.js's go: the focus cleared, the new screen's enter(), the snapshot.
    go(name, params = {}) {
      this.screen?.leave?.();
      this.screen = new SCREENS[name]();
      this.screenName = name;
      this.ui.focusId = null;
      this.screen.enter(this, params);
      this.entered.push([name, this.ui.focusId]);
      this.ui.handoff();
    },
    startRun() {
      this.started = { ...this.choice };
    },
  };
}
// One frame as main.js's loop runs it: the screen's draw, then the snapshot given back if it changed.
function frame(app) {
  const s = app.screen;
  s.draw(ctx, 480, 270, 0.3);
  if (app.screen !== s) app.ui.settle();
  input.endFrame();
  Object.assign(input.mouse, { clicked: false, moved: false, wheel: 0 });
}
const enter = (app) => {
  input.justDown.add('Enter');
  frame(app);
};
function everyone() {
  const p = openEverything(defaultProfile());
  p.heroes = [...HERO_ORDER];
  return p;
}

test('handoff keeps the focus and the pending one through a frame; settle gives them back once', () => {
  const ui = new UI();
  ui.begin(0);
  ui.item('camp', 0, 0, 10, 10);
  ui.focusId = 'hero_continue';
  ui.handoff();
  ui.item('upgrades', 20, 0, 10, 10);
  ui.end();
  assert.equal(ui.focusId, 'camp', "the leaving screen's end() moved it, as it did");
  ui.settle();
  assert.equal(ui.focusId, 'hero_continue');
  assert.equal(ui.pending, undefined);
  ui.focusId = 'x';
  ui.settle();
  assert.equal(ui.focusId, 'x', 'a second settle changes nothing');
  // A pending focus set by enter() (ui.focus) is kept too.
  ui.focus('reveal');
  ui.handoff();
  ui.pending = undefined;
  ui.settle();
  assert.equal(ui.pending, 'reveal');
});

test("after a run RETURN TO CAMP keeps the run's hero, and three presses start the next run with the same hero and difficulty", () => {
  const app = makeApp(everyone(), { hero: 'mage', diff: 'hard' });
  app.settings.diff = 'hard';
  app.screen = new FakeResults((a) => a.go('hero', { again: true }));
  app.screen.enter(app);
  frame(app);
  enter(app); // 1: RETURN TO CAMP
  assert.equal(app.screenName, 'hero');
  frame(app);
  assert.equal(app.ui.focusId, 'hero_continue', 'PLAY in focus');
  assert.equal(app.screen.lastHero, 'mage', 'the Sorcerer still the one shown');
  enter(app); // 2: PLAY
  assert.equal(app.screenName, 'mode');
  frame(app);
  assert.equal(app.screen.step, 'difficulty');
  assert.equal(app.ui.focusId, 'begin', 'BEGIN in focus, not NORMAL');
  assert.equal(app.choice.diff, 'hard');
  assert.equal(app.settings.diff, 'hard', 'and nothing saved over it');
  enter(app); // 3: BEGIN
  assert.deepEqual([app.started?.hero, app.started?.diff], ['mage', 'hard']);
});

test('a trial chosen before stays chosen when the trial screen opens on its first step', () => {
  const p = everyone();
  p.feats.necromancer = 3;
  const app = makeApp(p, { hero: 'knight', mode: 'dungeon', diff: 'medium' });
  app.screen = new FakeResults((a) => a.go('hero'));
  app.screen.enter(app);
  frame(app);
  enter(app);
  frame(app);
  app.ui.focusId = 'hero_continue';
  enter(app);
  assert.equal(app.screenName, 'mode');
  frame(app);
  assert.equal(app.screen.step, 'destination');
  assert.equal(app.ui.focusId, 'm_dungeon', 'the Dungeon Run in focus');
  assert.equal(app.choice.mode, 'dungeon', 'still chosen, not Survival');
});

test('the Armory opened mid-frame on a rank keeps it; the Codex keeps its first tile', () => {
  const app = makeApp(everyone());
  app.store.profile.gold = 1000;
  app.screen = new FakeResults((a) => a.go('armory', { focus: 'haste' }));
  app.screen.enter(app);
  frame(app);
  enter(app);
  frame(app);
  assert.equal(app.ui.focusId, 'u_haste');
  assert.equal(app.screen.selected, 'haste');
  app.screen = new FakeResults((a) => a.go('codex'));
  app.screen.enter(app);
  frame(app);
  enter(app);
  const first = app.entered.at(-1)[1];
  assert.ok(first, 'the Codex chose a tile');
  frame(app);
  assert.equal(app.ui.focusId, first, 'on its first tile, not on a tab');
});

test('main.js gives the hand-off its two lines: the snapshot in go(), the settle after a frame', () => {
  const src = readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  assert.match(src, /this\.screen\.enter\(this, params\);\s*this\.ui\.handoff\(\);/);
  assert.match(src, /if \(app\.screen !== s\) app\.ui\.settle\(\)/);
});
