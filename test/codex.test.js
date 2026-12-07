// The progression's screens (shared/progress.js): the Codex's tiles fit a desktop, a laptop and a
// phone held upright, scrolled where a tab runs over; the results' UNLOCKED rows keep inside the
// panel and the nearest locks are the furthest along; the HUD's plates hold only the slots a run can
// fill, and the ultimate a run hasn't opened stays locked.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { CodexScreen, codexLayout, codexTab, codexDetail, CODEX_TILE, menuEntries } from '../public/js/ui/screens.js';
import { evolutionName, evolutionSummary, relicEvolutions, codexSummary } from '../public/js/ui/menu-copy.js';
import { PROGRESS } from '../public/js/shared/progress.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { chipRows, chipPages, chipView, TALLY } from '../public/js/ui/gamescreen.js';
import { codexEntries, codexRecord, nearestLocks, goalText } from '../public/js/ui/ladder.js';
import { HEROES } from '../public/js/data/heroes.js';
import { UI } from '../public/js/ui/ui.js';
import { buildSprites, SPR } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { loadoutItems } from '../public/js/game/loadout.js';
import { mulberry32, fmtTime } from '../public/js/engine/util.js';
import { MAX_WEAPONS, MAX_RELICS, WEAPONS } from '../public/js/data/weapons.js';
import { defaultProfile, metaBonuses, openFor, openEverything, HERO_ORDER, runLocks } from '../public/js/shared/profile.js';

if (!SPR.i_might) buildSprites();
const ctx = document.createElement('canvas').getContext('2d');
// 1280 x 720, 1920 x 1080 and a 390 x 844 phone at three device pixels, in the UI's pixels.
const SIZES = [[640, 360], [480, 270], [293, 633]];

const everything = () => {
  const p = openEverything(defaultProfile());
  p.heroes = [...HERO_ORDER];
  return p;
};

test('the Codex: every tab\'s tiles on the screen at every size, scrolling where they run over', () => {
  const prof = everything();
  for (const [W, H] of SIZES) {
    for (const type of ['weapon', 'relic', 'ult', 'evo']) {
      const n = codexTab(prof, type).length, L = codexLayout(W, H, n);
      assert.ok(L.x0 >= 4 && L.x0 + L.cols * L.cw + (L.cols - 1) * CODEX_TILE.gap <= W - 4, `${W}x${H} ${type}: within the sides`);
      assert.ok(L.y0 + L.ch <= H - CODEX_TILE.foot, `${W}x${H} ${type}: above the foot`);
      assert.ok(L.total * L.step - CODEX_TILE.gap - L.most <= L.view, `${W}x${H} ${type}: scrolled to the end, the last row in sight`);
      assert.equal(L.most > 0, L.total * L.step - CODEX_TILE.gap > L.view, `${W}x${H} ${type}: it scrolls only where it runs over`);
      assert.ok(L.cw >= CODEX_TILE.min || L.cols === 1, `${W}x${H} ${type}: tiles wide enough for their lines`);
      assert.equal(L.rows, 1, `${W}x${H} ${type}: one horizontal row`);
    }
  }
});

test("the Codex's tabs hold every category; a tile of another tab in focus shows its tab, scrolled to it", () => {
  for (const prof of [defaultProfile(), everything()]) {
    for (const [W, H] of SIZES) {
      const app = { ui: new UI(), scene: { draw() {} }, store: { profile: prof }, go() {} };
      const s = new CodexScreen();
      s.enter(app);
      s.draw(ctx, W, H, 1 / 60);
      const entries = menuEntries(prof), ults = codexTab(prof, 'ult'), L = codexLayout(W, H, ults.length);
      assert.deepEqual([...new Set(entries.map(e => e.type))], ['feature', 'weapon', 'relic', 'ult']);
      assert.equal(s.tab, 'weapon');
      assert.equal(codexTab(prof, 'weapon').at(-1).id, 'exclusions', 'the exclusion slots after the weapons');
      assert.ok(app.ui.items.some(i => i.id === 'cx_feature_exclusions'));
      assert.ok(['ct_weapon', 'ct_relic', 'ct_ult', 'ct_evo'].every(id => app.ui.items.some(i => i.id === id)), 'the four tabs');
      assert.ok(!app.ui.items.some(i => i.id.startsWith('cx_relic_')), 'one tab at a time');
      assert.ok(app.ui.items.some(i => i.id === 'back'));
      for (const it of app.ui.items) {
        if (!it.id.startsWith('cx_')) assert.ok(it.x >= 0 && it.x + it.w <= W);
        assert.ok(it.y >= 0 && (it.id.startsWith('cx_') ? it.y < H : it.y + it.h <= H));
      }
      const last = ults.at(-1);
      app.ui.focusId = `cx_${last.type}_${last.id}`;
      for (let i = 0; i < 90; i++) s.draw(ctx, W, H, 1 / 60);
      assert.equal(s.tab, 'ult');
      assert.equal(s.want, L.most);
      const tile = app.ui.items.find(i => i.id === `cx_${last.type}_${last.id}`);
      assert.ok(tile && tile.x >= L.x0 && tile.x + tile.w <= L.x0 + L.view);
    }
  }
});

test('the locks nearest to opening come furthest along first, each told in its own measure', () => {
  const p = defaultProfile();
  p.best.time = 44;
  p.best.level = 5;
  const near = nearestLocks(p, 2);
  assert.equal(near.length, 2);
  assert.ok(near.every((e) => !e.open));
  assert.ok(near[0].progress >= near[1].progress);
  assert.equal(near[0].id, 'frost', 'Survive 1:00, at 0:44');
  assert.match(codexRecord(near[0]), /0:44 best$/);
  assert.equal(codexRecord({ ...near[0], open: true }), '', 'nothing told of one open');
});

test('the results\' UNLOCKED rows keep within the panel', () => {
  const list = codexEntries(everything()).filter((e) => !e.start);
  for (const w of [277, 324]) {
    const rows = chipRows(list, w);
    assert.equal(rows.flat().filter((c) => c.e).length, list.length, 'every one in a row');
    for (const row of rows) assert.ok(row.reduce((s, c) => s + c.w, 0) + 10 * (row.length - 1) <= w, 'no row wider than the panel');
  }
  assert.deepEqual(chipRows([], 300), [], 'nothing opened: no rows');
});

// More rows than the panel has room for come a page at a time, each row on one page, the chips of a
// page one by one (the review's C5, 28 October 2026): nothing lost behind a "+N MORE".
test("the results' UNLOCKED rows come a page at a time, their chips one by one", () => {
  const rows = chipRows(codexEntries(everything()).filter((e) => !e.start), 277);
  const pages = chipPages(rows, 2);
  assert.deepEqual(pages.flat(), rows, 'every row on one page, in order');
  assert.ok(pages.every((p) => p.length >= 1 && p.length <= 2));
  assert.ok(pages.length > 1, 'more than one page');
  const chips = (p) => p.flat().filter((c) => c.e).length;
  assert.deepEqual(chipView(pages, 0), { page: 0, shown: 1, first: true }, 'the first chip at once');
  assert.equal(chipView(pages, TALLY.row * 2.5).shown, Math.min(3, chips(pages[0])), 'one every TALLY.row');
  const next = chipView(pages, chips(pages[0]) * TALLY.row + TALLY.page + 1e-6);
  assert.equal(next.page, 1, 'a page held, then the next');
  assert.equal(chipView([rows.slice(0, 1)], 1e3).page, 0, 'a single page stays');
  assert.equal(chipView([rows.slice(0, 1)], 1e3).shown, chips(rows.slice(0, 1)), 'a single page stays whole');
});

test('the HUD\'s plates hold only the slots a run can fill, and a shut ultimate stays locked', () => {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(3);
  try {
    input.bot = { x: 0, y: 0 };
    const prof = defaultProfile();
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(prof), open: openFor(prof, 'knight'), settings: { numbers: false } });
    g.player.devGod = true;
    g.spawner.update = () => {};
    g.update(1 / 60);
    g.hud.draw(ctx, 480, 270, 1);
    assert.ok(g.maxWeapons < MAX_WEAPONS && g.maxRelics < MAX_RELICS, 'a new player has fewer than six of each');
    const { weapons } = loadoutItems(g, null);
    assert.equal(weapons.length, g.maxWeapons, 'the weapons plate: the slots this run can fill, no more');
    assert.equal(weapons.filter(Boolean).length, g.player.weapons.length, 'his weapon, the rest empty');
    assert.ok(g.player.ultLocked, 'his ultimate shut');
    const before = g.hud.comets?.length || 0;
    g.hud.comet(g.player.x + 40, g.player.y, 0);
    assert.equal(g.hud.comets?.length || 0, before, 'no fury comet flies to a locked orb');
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
});

// The locked orb names the ultimate this run opens and counts down to it, then says NEXT RUN (the
// review of 22 November 2026, FH-7); a run that opens nothing, nothing.
test('a locked fury orb counts down to the ultimate its run opens', () => {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(3);
  try {
    input.bot = { x: 0, y: 0 };
    const prof = defaultProfile();
    const make = (locks) => {
      const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(prof), open: openFor(prof, 'knight'), locks, settings: { numbers: false } });
      g.player.devGod = true;
      g.spawner.update = () => {};
      return g;
    };
    const g = make(runLocks(prof, 'knight'));
    assert.ok(g.player.ultLocked && g.ultAt === PROGRESS.ultTime, 'his ultimate opens at its time');
    const name = g.player.hero.ultName.toUpperCase();
    g.time = 1;
    assert.equal(g.hud.lockLabel(480), `${name} ${fmtTime(PROGRESS.ultTime - 1)}`);
    g.time = PROGRESS.ultTime + 1;
    assert.equal(g.hud.lockLabel(480), `${name} · NEXT RUN`);
    const drawn = (game) => {
      let n = 0;
      const rec = new Proxy({}, { get: (t, k) => (k === 'drawImage' ? () => n++ : () => {}), set: () => true });
      game.hud.drawOrbs(rec, 480, 270, game.player, 0.1);
      return n;
    };
    const plain = make(undefined);
    plain.player.ultLocked = true;
    assert.equal(plain.ultAt, 0);
    assert.equal(plain.hud.lockLabel(480), '', 'a run that opens nothing says nothing');
    assert.ok(drawn(g) > drawn(plain), 'the countdown is drawn over the orb');
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
});

test('the Codex scrolls: the wheel a row, the keys bring the focused tile into view; Consecration leads the second line', () => {
  const prof = everything();
  const entries = menuEntries(prof);
  const weapons = entries.filter((e) => e.type === 'weapon');
  const starts = weapons.filter((e) => e.start).length;
  assert.equal(starts, 4, "four open from the start: a line of four on a 1280-wide screen");
  assert.equal(weapons[starts].id, 'aura', 'Consecration first on the second line');
  const [W, H] = [480, 270]; // 1920 x 1080: the relics run over
  const app = { ui: new UI(), scene: { draw() {} }, store: { profile: prof }, go() {} };
  const s = new CodexScreen();
  s.enter(app);
  app.ui.lockT = 0;
  const relics = codexTab(prof, 'relic');
  app.ui.focusId = `cx_relic_${relics[0].id}`;
  const L = codexLayout(W, H, relics.length);
  assert.ok(L.most > 0, 'every relic is more than a screen');
  const frame = () => {
    s.draw(ctx, W, H, 1 / 60);
    input.mouse.wheel = 0;
  };
  input.mouse.x = input.mouse.y = -1;
  frame();
  input.mouse.wheel = 1;
  for (let i = 0; i < 60; i++) frame();
  assert.equal(s.scroll, L.step, 'a notch, a row');
  // The last tile focused (as the keys would): scrolled to it.
  const last = relics.at(-1);
  app.ui.focusId = `cx_${last.type}_${last.id}`;
  for (let i = 0; i < 60; i++) frame();
  assert.equal(s.scroll, L.most, 'down to the end');
  const tile = app.ui.items.find((it) => it.id === `cx_${last.type}_${last.id}`);
  assert.ok(tile && tile.x >= L.x0 && tile.x + tile.w <= L.x0 + L.view, 'the last tile in full view');
  // A drag down with the mouse: back to the top, and lifting is no click.
  input.mouse.x = W / 2;
  input.mouse.y = L.y0 + 10;
  input.mouse.down = true;
  frame();
  input.mouse.x = W / 2 + L.most;
  frame();
  input.mouse.down = false;
  input.mouse.clicked = true;
  frame();
  assert.equal(s.scroll, 0, 'dragged back to the top');
  assert.equal(input.mouse.clicked, false, 'the drag is no click');
  input.mouse.x = input.mouse.y = -1;
});

// J4-03 of the 29 November 2026 review: the EVOLUTIONS tab, one tile for each evolution the save
// keeps, '???' until a run has made it and its relic never named before (the owner's, 27 October
// 2026); its recipe once made, and the relic's panel tells what it is known to evolve.
test("the Codex's EVOLUTIONS: every evolution, unnamed and its relic untold until a run has made it", () => {
  const fresh = defaultProfile(), evos = codexTab(fresh, 'evo');
  const text = (l) => (typeof l === 'string' ? l : l.text);
  const relics = Object.values(PASSIVES).map((r) => r.name).filter(Boolean);
  assert.equal(evos.length, PROGRESS.evolutions.length, 'one tile for each evolution the save keeps');
  assert.equal(new Set(evos.map((e) => e.id)).size, evos.length);
  for (const e of evos) {
    const words = [evolutionName(e), evolutionSummary(e), ...codexDetail(e, fresh).map(text)].join(' ');
    assert.equal(e.open, false);
    assert.equal(evolutionName(e), '???');
    for (const r of relics) assert.ok(!words.includes(r), `${e.id}: ${r} named before it is made`);
    if (e.hideFrom) assert.ok(!words.includes(WEAPONS[e.from].name), `${e.id}: a hidden weapon's name told`);
  }
  assert.ok(evos.some((e) => e.hideFrom), "a second-circle weapon's evolutions keep it unnamed");
  const known = { ...defaultProfile(), ek: 2 ** PROGRESS.evolutions.indexOf('whirlwind') };
  const axe = codexTab(known, 'evo').find((e) => e.id === 'whirlwind');
  assert.equal(axe.open, true);
  assert.equal(evolutionName(axe), 'Whirlwind');
  assert.equal(evolutionSummary(axe), "Throwing Axe + Giant's Belt");
  assert.ok(codexDetail(axe, known).map(text).some((t) => t.includes("Throwing Axe rank 8 + Giant's Belt + chest → Whirlwind")));
  assert.equal(codexTab(known, 'evo').filter((e) => e.open).length, 1, 'only the one made is told');
  assert.match(relicEvolutions('area', known), /Throwing Axe → Whirlwind/);
  assert.equal(relicEvolutions('area', fresh), '', 'nothing told of a relic before it has evolved anything');
  // The tab: a tile of it in focus shows it, its count beside its name.
  const app = { ui: new UI(), scene: { draw() {} }, store: { profile: known }, go() {} };
  const s = new CodexScreen();
  s.enter(app);
  app.ui.focusId = 'cx_evo_whirlwind';
  for (let i = 0; i < 3; i++) s.draw(ctx, 480, 270, 1 / 60);
  assert.equal(s.tab, 'evo');
  assert.ok(app.ui.items.some((i) => i.id === 'cx_evo_whirlwind'));
});

test("every ultimate's and relic's tile has its short line, never the whole description", () => {
  for (const id of HERO_ORDER) assert.notEqual(codexSummary({ type: 'ult', id, open: true }), HEROES[id].ultDesc, id);
  for (const id of Object.keys(PASSIVES)) assert.notEqual(codexSummary({ type: 'relic', id, open: true }), PASSIVES[id].desc.replace(/[{}]/g, ''), id);
  assert.equal(codexSummary({ type: 'ult', id: 'footman', open: true }), codexSummary({ type: 'ult', id: 'knight', open: true }), 'one line for one ultimate');
});

test("a relic's tile names only numbers its rank adds or its description gives", () => {
  const nums = (s) => (s.match(/\d+(\.\d+)?/g) || []).map(Number);
  for (const [id, p] of Object.entries(PASSIVES)) {
    const shares = Object.values(p.stat).flatMap((v) => [Math.abs(v), +(Math.abs(v) * 100).toFixed(2)]);
    const told = new Set([...nums(p.desc), ...shares]);
    for (const n of nums(codexSummary({ type: 'relic', id, open: true }))) assert.ok(told.has(n), `${id}: ${n}`);
  }
  assert.match(codexSummary({ type: 'relic', id: 'cooldown', open: true }), /^-\d+% cooldowns$/, 'a cut keeps its minus');
});

test("the NEXT line: a recruit's time and the Dungeon's night with any hero, a Dungeon clear with the named one", () => {
  assert.equal(goalText({ type: 'survive', hero: null, unlocks: 'archer', minutes: 5 }), 'Survive 5 minutes in one run with any hero to unlock the Ranger');
  assert.equal(goalText({ type: 'survivalHard', hero: null, unlocks: 'dungeon' }), 'Win a night with any hero to open the Dungeon');
  assert.equal(goalText({ type: 'dungeon', hero: 'knight', unlocks: 'archer' }), 'Beat the Dungeon with the Knight to bring the Ranger into it');
});
