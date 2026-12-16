// An outgoing button may finish drawing after it changes screens. The incoming screen keeps its
// own focus, including the selected hero and trial when setting out from the village: each screen
// draws on the UI it was entered with (main.js go makes a fresh one for every screen).
import test from 'node:test';
import assert from 'node:assert/strict';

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
const { VillageScreen } = await import('../public/js/ui/village.js');
const { view } = await import('../public/js/engine/view.js');
const { loadSettings } = await import('../public/js/engine/storage.js');
const { defaultProfile, openEverything, HERO_ORDER, FEAT } = await import('../public/js/shared/profile.js');

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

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

const SCREENS = { village: VillageScreen, hero: HeroScreen, mode: ModeScreen, armory: ArmoryScreen, codex: CodexScreen, title: TitleScreen };
function makeApp(profile, choice = {}) {
  jar.clear();
  return {
    ui: new UI(), scene: { draw() {} }, store: { profile }, settings: { ...loadSettings() }, audioUnlocked: true,
    choice: { hero: 'knight', mode: 's15', diff: 'easy', nightmare: false, ...choice }, screen: null, entered: [],
    // As main.js's go: the old screen left, a fresh UI, then the new screen's enter().
    go(name, params = {}) {
      this.screen?.leave?.();
      this.screen = new SCREENS[name]();
      this.screenName = name;
      this.ui = new UI();
      this.screen.enter(this, params);
      this.entered.push([name, this.ui.focusId]);
    },
    startRun() {
      this.started = { ...this.choice };
    },
  };
}
// One frame as main.js's loop runs it: the screen's draw.
function frame(app) {
  const s = app.screen;
  if (s.frame) s.frame(0.05);
  else s.draw(ctx, 480, 270, 0.3);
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

test("returning to the village and setting out keeps the hero and difficulty", () => {
  const app = makeApp(everyone(), { hero: 'mage', diff: 'hard' });
  app.settings.diff = 'hard';
  app.screen = new FakeResults((a) => a.go('village', { again: true, atGate: true }));
  app.screen.enter(app);
  frame(app);
  enter(app);
  assert.equal(app.screenName, 'village');
  frame(app);
  assert.equal(app.screen.hero, 'mage');
  assert.equal(app.screen.atGate, true);
  for (let i = 0; i < 6; i++) frame(app);
  enter(app);
  assert.equal(app.screenName, 'mode');
  frame(app);
  assert.equal(app.screen.step, 'difficulty');
  assert.equal(app.ui.focusId, 'begin', 'BEGIN in focus, not NORMAL');
  assert.equal(app.choice.diff, 'hard');
  assert.equal(app.settings.diff, 'hard', 'and nothing saved over it');
  enter(app); // BEGIN with the saved difficulty
  assert.deepEqual([app.started?.hero, app.started?.diff], ['mage', 'hard']);
});

test('a previous Dungeon choice returns through its gate directly to the challenge', () => {
  const p = everyone();
  p.feats.knight = FEAT.survivalHard;
  const app = makeApp(p, { hero: 'knight', mode: 'dungeon', diff: 'medium' });
  app.screen = new FakeResults((a) => a.go('hero'));
  app.screen.enter(app);
  frame(app);
  enter(app);
  frame(app);
  app.ui.focusId = 'hero_continue';
  enter(app);
  app.ui.focusId = 'hero_continue';
  enter(app);
  assert.equal(app.screenName, 'village');
  frame(app);
  assert.equal(app.screen.setOut(app.screen.village.gates.find(g => g.mode === app.choice.mode)), true);
  assert.equal(app.screenName, 'mode');
  frame(app);
  assert.equal(app.screen.gate.id, 'north');
  assert.equal(app.screen.step, 'difficulty');
  assert.equal(app.ui.focusId, 'begin', 'ready to start the chosen Dungeon Run');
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
