// What the screens say while a save is not being kept: the title's footer for a newer build's save
// and for a browser that refused a write, LOAD FROM FILE given a newer build's save, the results and
// the spoils screen for a run kept to save again, and the results' note of a bank another window
// spent.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { textWidth } from '../public/js/engine/font.js';
import { store } from '../public/js/engine/storage.js';
import { OptionsScreen, saveWarning } from '../public/js/ui/screens.js';
import { unsavedNotice, shortLine } from '../public/js/ui/gamescreen.js';
import { unsavedLine } from '../public/js/ui/reward-reels.js';
import * as P from '../public/js/shared/profile.js';

const newerFile = () => P.encodeState({ ...P.packProfile({ ...P.defaultProfile(), gold: 777 }), v: P.VERSION + 1 });
const local = (o) => ({ store: { mode: 'local', kept: true, newerSave: false, exportSave() {}, ...o } });

test("the title's footer says a newer build's save needs a reload, or in server mode a newer game server", () => {
  const app = local({ newerSave: true, kept: false });
  assert.equal(saveWarning(app, 368), 'This save is from a newer version of the game. Reload the page.');
  assert.equal(saveWarning({ store: { ...app.store, mode: 'server' } }, 368), 'This save is from a newer version of the game. Update the game server.');
  // A narrow screen keeps the way to the newer build in a shorter form.
  for (const w of [250, 188, 140]) {
    const line = saveWarning(app, w);
    assert.ok(textWidth(line) <= w, `${w}: ${line}`);
    assert.match(line, /newer.*Reload the page/i, `${w}: ${line}`);
  }
  assert.equal(saveWarning(local({ kept: false }), 368), 'This browser could not save · SAVE FILE in Options', 'a refused write, as before');
  for (const w of [128, 180, 240]) {
    const notice = saveWarning(local({ kept: false }), w);
    assert.ok(textWidth(notice) <= w);
    assert.match(notice, /Options/);
    assert.doesNotMatch(notice, /\.\.\./);
  }
  assert.equal(saveWarning(local({}), 368), null, 'nothing while the save is kept');
  assert.equal(saveWarning({ store: { mode: 'server', kept: false, newerSave: false } }, 368), null, "the server's refusals are said where they happen");
});

test('LOAD FROM FILE says a newer build wrote the save, not that it is no save at all', () => {
  const app = { ui: new UI(), store, settings: {}, applySettings() {} };
  const o = new OptionsScreen();
  o.enter(app);
  o.offerSave(newerFile());
  assert.deepEqual(o.dialog.lines, ['This save is from a newer version of the game. Reload the page, then load it.']);
  assert.equal(o.incoming, null);
  o.offerSave('not a save');
  assert.deepEqual(o.dialog.lines, ['That file is not a Forest Survivor save. Nothing was changed.']);
  o.offerSave(P.encodeState(P.packProfile({ ...P.defaultProfile(), gold: 55 })));
  assert.equal(o.dialog.title, 'Load this save?');
  assert.equal(o.incoming.gold, 55);
});

test('the import preview warns when any of the current heroes would be lost, including on legacy files', () => {
  const app = { ui: new UI(), store: Object.create(store), settings: {}, applySettings() {} };
  const full = P.defaultProfile();
  full.heroes = P.HERO_ORDER.slice(0, 21);
  app.store.profile = full;
  const screen = new OptionsScreen();
  screen.enter(app);
  const partial = { ...P.defaultProfile(), heroes: ['knight', 'archer', 'mage'] };
  for (const edition of ['demo', 'full', undefined]) {
    screen.offerSave(P.encodeState({ ...P.packProfile(partial), edition }));
    assert.match(screen.dialog.lines[1].text, /18 of your 21 heroes are missing/);
    assert.equal(app.store.profile.heroes.length, 21);
  }
  screen.offerSave(P.encodeState(P.packProfile(full)));
  assert.equal(screen.dialog.lines.length, 2);
});

test("a run kept to save again is told in the store's words on the results and the spoils screen", () => {
  const parked = { unsaved: true, down: true, retry: true, error: "Collect the other run's spoils first, then save this one again" };
  const newer = { unsaved: true, down: true, retry: true, tradeUpdate: true, error: 'Save from a newer version · Reload the page to save this run' };
  for (const r of [parked, newer]) {
    assert.equal(unsavedNotice(r), r.error);
    assert.equal(unsavedLine(r), r.error);
  }
  assert.equal(unsavedNotice({ unsaved: true, down: true, error: 'fetch failed' }), "This run's gold isn't saved: the game server can't be reached");
  assert.equal(unsavedNotice({ unsaved: true, down: false, error: 'Unknown hero' }), "This run's gold isn't saved: Unknown hero");
  assert.equal(unsavedLine({ unsaved: true, down: true, error: 'fetch failed' }), 'The last run could not be saved.');
  // Each fits the results' widest panel (340, less its margins) and a 480-wide spoils screen.
  for (const r of [parked, newer, { ...newer, error: 'Save from a newer version · Update the game server to save this run' }]) {
    assert.ok(textWidth(r.error) <= 328, r.error);
  }
});

test('the results note a bank another window spent, paid from the unlock bounty as far as it reaches', () => {
  assert.equal(shortLine({ total: 500, collected: 100, wage: 50, bonus: 0 }), null);
  assert.equal(shortLine({ total: 500, collected: 100, wage: 50, bonus: 0, short: 120 }), 'Bank spent in another window · -120 from the unlock bounty');
  assert.equal(shortLine({ total: 160, collected: 100, wage: 50, bonus: 0, short: 120 }), 'Bank spent in another window · -10 from the unlock bounty');
  assert.equal(shortLine({ total: 150, collected: 100, wage: 50, bonus: 0, short: 120 }), 'Bank spent in another window', 'no bounty to pay it from');
});
