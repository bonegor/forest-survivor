// Menus remember where they were opened from (FH-2 and MX-4 of the 22 November 2026 review): the
// Armory opened from a run's results opens on the rank they named and its BACK returns to the hero
// screen with PLAY in focus; opened from the title, BACK lands on UPGRADES, as Records and Options
// land on their own buttons; a Ranked row's dialog closes back onto its row; a save with one hero
// opens the hero screen on PLAY.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { ArmoryScreen, RecordsScreen, OptionsScreen, HeroScreen } from '../public/js/ui/screens.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
function app(profile = defaultProfile()) {
  const a = { ui: new UI(), scene: { draw() {} }, store: { profile }, settings: {}, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, went: [] };
  a.go = (name, params) => a.went.push([name, params]);
  a.applySettings = () => {};
  return a;
}
function draw(screen, a, W = 480, H = 270) {
  screen.draw(ctx, W, H, 0.3);
  input.justDown.clear();
  Object.assign(input.mouse, { clicked: false, moved: false, wheel: 0 });
}
const press = (screen, a, key) => {
  input.justDown.add(key);
  draw(screen, a);
};

test("the Armory opened from the results' UPGRADES is on the rank they named, BUY ready, and goes back to the village gate", () => {
  const a = app();
  a.store.profile.gold = 66;
  const s = new ArmoryScreen();
  s.enter(a, { focus: 'magnet', afterRun: true });
  draw(s, a);
  assert.equal(a.ui.focusId, 'u_magnet');
  assert.equal(s.selected, 'magnet');
  assert.equal(a.ui.items.find((i) => i.id === 'buy_upgrade').disabled, false, 'the gold buys it');
  press(s, a, 'Escape');
  assert.deepEqual(a.went.at(-1), ['village', { again: true, atGate: true }], 'Escape: the village gate');
  a.ui.focusId = 'back';
  press(s, a, 'Enter');
  assert.deepEqual(a.went.at(-1), ['village', { again: true, atGate: true }], 'BACK too');
});

test('the Armory opened from the title goes back onto UPGRADES; Records and Options onto their own buttons', () => {
  let a = app();
  const s = new ArmoryScreen();
  s.enter(a);
  draw(s, a);
  press(s, a, 'Escape');
  assert.deepEqual(a.went.at(-1), ['title', { focus: 'armory' }]);
  a.ui.focusId = 'back';
  press(s, a, 'Enter');
  assert.deepEqual(a.went.at(-1), ['title', { focus: 'armory' }]);
  a = app();
  const r = new RecordsScreen();
  r.enter(a);
  draw(r, a);
  press(r, a, 'Escape');
  assert.deepEqual(a.went.at(-1), ['title', { focus: 'records' }]);
  a = app();
  Object.assign(a.settings, { music: 0.5, sfx: 0.5 });
  const o = new OptionsScreen();
  o.enter(a, { back: 'title' });
  draw(o, a);
  press(o, a, 'Escape');
  assert.deepEqual(a.went.at(-1), ['title', { focus: 'options' }]);
});

test("a Ranked row's dialog closes back onto its row", () => {
  const a = app(), r = new RecordsScreen();
  r.enter(a);
  r.tab = 'ranked';
  draw(r, a);
  a.ui.focusId = 'record_mage';
  press(r, a, 'Enter');
  assert.ok(r.dialog, 'the row opened its dialog');
  draw(r, a);
  press(r, a, 'Escape');
  assert.equal(r.dialog, null);
  draw(r, a);
  assert.equal(a.ui.focusId, 'record_mage');
});

test('a save with one hero opens the hero screen on PLAY; with two, on the hero last chosen', () => {
  const one = app();
  new HeroScreen().enter(one);
  assert.equal(one.ui.focusId, 'hero_continue', 'nothing to choose');
  const p = defaultProfile();
  p.heroes = ['knight', 'archer'];
  const two = app(p);
  two.choice.hero = 'archer';
  new HeroScreen().enter(two);
  assert.equal(two.ui.focusId, 'h_archer');
  const again = app(p);
  again.choice.hero = 'archer';
  new HeroScreen().enter(again, { again: true });
  assert.equal(again.ui.focusId, 'hero_continue', 'back from a run: PLAY');
});
