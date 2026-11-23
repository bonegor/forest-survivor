import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Prologue, ROAD, STAND, roadY, needsPrologue } from '../public/js/game/prologue.js';
import { PrologueScreen } from '../public/js/ui/prologue.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { TitleScreen } from '../public/js/ui/screens.js';
import { defaultProfile, runReward, upgradeCost, UPGRADES } from '../public/js/shared/profile.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { UI, textCanvas } from '../public/js/ui/ui.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });
const step = (g, seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) g.update(1 / 60); };
const withGame = (fn) => {
  const bot = input.bot;
  try { fn(new Prologue({ headless: true, settings: {} })); }
  finally { input.bot = bot; }
};
function makeApp() {
  return {
    ui: new UI(), settings: {}, choice: { hero: 'knight', mode: 's15', diff: 'easy' },
    store: { profile: defaultProfile(), submitRun() { throw new Error('A prologue must not submit a night result'); } },
    visits: [], go(name, params) { this.visits.push({ name, params }); },
  };
}

// FH-8 of the 22 November 2026 review: the road no longer ends the moment he stands at the camp.
// A last stand comes up round him there (STAND), his ultimate open for it alone and the orb full;
// one press shows the Whirlwind, and the road ends once its coins have flown in.
test('following the crooked road takes about 40 seconds, with more rats and no levels, and ends in a last stand', () => withGame((g) => {
  const seen = new Set(), spawnYs = [];
  let elapsed = 0;
  while (!g.stand && elapsed < 44) {
    const x = Math.min(ROAD.length + 10, g.player.x + 40), y = roadY(x);
    const dx = x - g.player.x, dy = y - g.player.y, distance = Math.hypot(dx, dy) || 1;
    input.bot = { x: dx / distance, y: dy / distance };
    g.update(1 / 60);
    elapsed += 1 / 60;
    if (g.stand) break; // the stand's ring came up this frame: not the road's encounters
    for (const e of g.enemies) if (!seen.has(e.id)) {
      seen.add(e.id);
      spawnYs.push(e.y);
      assert.ok(Math.abs(e.y - roadY(e.x)) < 35, 'mice spawn beside the curved road');
    }
  }
  assert.ok(g.stand, 'the stand begins at the road\'s end');
  assert.equal(g.reached, false, 'the road waits for the stand');
  assert.ok(elapsed >= 39 && elapsed <= 43, `${elapsed.toFixed(2)} seconds along the bends`);
  assert.equal(seen.size, 16, 'six small packs, up from the original eleven mice');
  assert.equal(g.enemies.filter((e) => !seen.has(e.id)).length, STAND.ring, 'a ring of rats round the camp');
  assert.ok(spawnYs.some((y) => y < -60) && spawnYs.some((y) => y > 60), 'encounters follow both turns');
  assert.equal(g.player.dead, false, 'the starter Knight can walk the road');
  assert.equal(g.encounters.size, ROAD.encounters.length);
  assert.ok(g.kills > 0, 'the actual automatic sword fought the road encounters');
  assert.equal(g.player.ultLocked, false, 'his ultimate open for the stand');
  assert.equal(g.player.fury, 100, 'and the orb full');
  // One press: the launch, the spin, more rats into it, the coins in, and the road's end.
  input.bot = { x: 0, y: 0 };
  input.virtual.add('ult');
  try { g.update(1 / 60); } finally { input.virtual.clear(); }
  assert.ok(g.ultLaunch, 'the press launches the Whirlwind');
  assert.equal(g.stand.pressed, true);
  let after = 0;
  while (!g.reached && after < 8) { g.update(1 / 60); after += 1 / 60; }
  assert.equal(g.reached, true);
  assert.ok(after < 7, `${after.toFixed(2)} s from the press to the road's end`);
  assert.equal(g.stand.waves, STAND.waves, 'rats came up into the spin');
  assert.ok(g.stats.bestUlt.kills >= STAND.ring, `${g.stats.bestUlt.kills} slain by the Whirlwind`);
  assert.equal(g.stand.slain, g.stats.bestUlt.kills, 'its tally is what it slew');
  assert.equal(g.pickups.filter((p) => p.kind === 'coin' && !p.dead).every((p) => p.pulled), true, 'every coin flies to him');
  assert.equal(g.player.ultLocked, true, 'locked again for the first night');
  assert.equal(g.player.fury, 0);
  assert.equal(g.player.level, 1);
  assert.equal(g.player.xp, 0);
  assert.equal(g.pendingLevels, 0);
  assert.ok(g.enemies.every((e) => e.type === 'rat'));
  assert.ok(g.pickups.every((p) => ['coin', 'potion'].includes(p.kind)));
  assert.equal(g.shrines.length, 0);
  assert.equal(g.crypts.length, 0);
  assert.equal(g.boss, null);
}));

test('a stand never pressed ends the road on its own, the Knight still standing', () => withGame((g) => {
  input.bot = { x: 0, y: 0 };
  g.player.x = ROAD.length; g.player.y = roadY(ROAD.length);
  for (let i = 0; i < ROAD.encounters.length; i++) g.encounters.add(i); // the road's rats left behind
  step(g, 0.1);
  assert.ok(g.stand);
  step(g, STAND.wait - 0.5);
  assert.equal(g.reached, false);
  step(g, 0.6);
  assert.equal(g.reached, true);
  assert.equal(g.stand.pressed, false);
  assert.equal(g.player.dead, false);
  assert.equal(g.player.ultLocked, true);
  assert.equal(g.player.fury, 0);
  assert.equal(g.stats.bestUlt, null);
}));

test('a rat of the stand is worth less gold, and leaves a potion only for a wounded Knight', () => withGame((g) => {
  g.beginStand();
  for (let i = 0; i < 6; i++) g.killEnemy(g.spawnEnemy('rat', 60 + i * 15, 0, { instant: true }));
  const coins = g.pickups.filter((p) => p.kind === 'coin');
  assert.ok(coins.length >= 6, 'a coin each (and the horde\'s odd one)');
  assert.ok(coins.every((p) => p.value === STAND.coin), 'a road rat\'s are worth 3');
  assert.equal(g.pickups.some((p) => p.kind === 'potion'), false, 'none at full health');
  g.player.hp = g.player.maxHp * 0.5;
  g.killEnemy(g.spawnEnemy('rat', 200, 0, { instant: true }));
  assert.equal(g.pickups.some((p) => p.kind === 'potion'), true);
  // The whole stand pays a little, once: every rat it raises at a stand rat's worth.
  assert.ok((STAND.ring + STAND.waves * STAND.wave) * STAND.coin <= 52);
}));

test('the guide returns a wandering player to the curved path on either side of its turns', () => {
  for (const [fraction, offset] of [[0.34, 130], [0.66, -130]]) withGame((g) => {
    g.player.x = ROAD.length * fraction;
    g.player.y = roadY(g.player.x) + offset;
    input.bot = { x: 0, y: 0 };
    step(g, 10);
    assert.ok(g.guideAlpha > 0.9);
    const target = g.guideTarget();
    assert.equal(target.y, roadY(target.x));
    assert.ok((target.y - g.player.y) * offset < 0, 'the reminder points back toward the actual road');
  });
});

test('waiting does not finish the journey, and the guide fades in then out on progress', () => withGame((g) => {
  input.bot = { x: 0, y: 0 };
  step(g, 7);
  assert.equal(g.guideAlpha, 0);
  step(g, 3);
  assert.ok(g.guideAlpha > 0.9);
  input.bot = { x: 1, y: 0 };
  step(g, 2);
  assert.ok(g.guideAlpha < 0.05);
  input.bot = { x: 0, y: 0 };
  step(g, 60);
  assert.equal(g.reached, false);
  assert.equal(g.state, 'play');
}));

test('the camp blocks the west, while the woods above and below remain explorable', () => withGame((g) => {
  input.bot = { x: -1, y: 0 };
  step(g, 4);
  assert.ok(g.player.x >= ROAD.left);
  g.player.x = 500; g.player.y = 500;
  input.bot = { x: 0, y: 1 };
  step(g, 3);
  assert.ok(g.player.y > 600, 'no corridor walls hold the player to the road');
  assert.ok(g.guideTarget().y < g.player.y);
}));

test('passing the destination far from the path does not complete it', () => withGame((g) => {
  input.bot = { x: 0, y: 0 };
  g.player.x = ROAD.length + 100; g.player.y = 400;
  step(g, 10);
  assert.equal(g.reached, false);
  assert.deepEqual(g.guideTarget(), { x: ROAD.length, y: 0 });
  assert.ok(g.guideAlpha > 0.9);
  g.player.y = 0;
  step(g, 0.1);
  assert.ok(g.stand, 'on the road at its end: the last stand');
  assert.equal(g.reached, false);
  step(g, STAND.wait + 0.2);
  assert.equal(g.reached, true);
}));

test('rats drop gold and healing potions, without experience or other night rewards', () => withGame((g) => {
  for (let i = 0; i < 3; i++) {
    const e = g.spawnEnemy('rat', 60 + i * 15, 0, { instant: true });
    g.killEnemy(e);
  }
  assert.equal(g.kills, 3);
  assert.ok(g.pickups.filter((p) => p.kind === 'coin').length >= 3);
  assert.ok(g.pickups.some((p) => p.kind === 'potion'));
  assert.ok(g.pickups.every((p) => ['coin', 'potion'].includes(p.kind)));
  assert.equal(g.player.xp, 0);
}));

test('only a new player is routed through the prologue; existing saves and completed intros skip it', () => {
  const p = defaultProfile();
  assert.equal(needsPrologue(p, {}), true);
  assert.equal(needsPrologue({ ...p, runs: 1 }, {}), false);
  assert.equal(needsPrologue(p, { prologueDone: true }), false);
  const app = makeApp(), screen = new TitleScreen(); screen.app = app;
  screen.pick('play'); assert.equal(app.visits.at(-1).name, 'prologue');
  app.settings.prologueDone = true;
  screen.pick('play'); assert.equal(app.visits.at(-1).name, 'hero');
  screen.pick('prologue'); assert.deepEqual(app.visits.at(-1), { name: 'prologue', params: { replay: true } });
});

// FH-3 of the 22 November 2026 review: the caravan pays for the escort (ROAD.pay), once, with the
// coins: the first night carries both, banked with its ordinary end-of-run save.
test('completion or skipping starts one fresh Knight night carrying the collected gold and the caravan\'s pay', () => {
  const app = makeApp(), screen = new PrologueScreen();
  screen.enter(app); screen.game.gold = 12;
  screen.finish(); screen.finish();
  assert.equal(app.settings.prologueDone, true);
  // The road ends in the desert, where the first night is spent (the owner's, 28 October 2026: "the
  // first one where we start is the desert map"); remembered for the trial screen in the same write.
  assert.deepEqual(app.choice, { hero: 'knight', mode: 's15', diff: 'easy', nightmare: false, map: 'desert' });
  assert.equal(app.settings.map, 'desert');
  assert.deepEqual(app.visits, [{ name: 'game', params: { prologueGold: 12 + ROAD.pay } }]);
  assert.equal(app.store.profile.runs, 0);
  assert.equal(app.store.profile.gold, 0, 'nothing banked before the night ends');
  screen.leave();
  const night = new GameScreen(); night.enter(app, app.visits[0].params);
  assert.equal(night.game.map.id, 'desert', 'the first night in the desert');
  assert.equal(night.game.gold, 12 + ROAD.pay);
  assert.equal(night.game.stats.gold, 12 + ROAD.pay);
  assert.equal(night.game.time, 0);
  assert.equal(night.game.player.level, 1);
  night.leave();
});

test('the caravan\'s pay alone buys a first Armory rank, even from a fall at once on Normal', () => {
  const cheapest = Math.min(...UPGRADES.filter((u) => !u.lock).map((u) => upgradeCost(u.id, 0)));
  const banked = runReward({ gold: ROAD.pay, time: 0, diff: 'easy', mode: 's15' }).total;
  assert.ok(banked >= cheapest, `${banked} gold banked against a cheapest rank of ${cheapest}`);
});

test('replaying returns to camp without changing progression or crediting gold', () => {
  const app = makeApp(), screen = new PrologueScreen();
  screen.enter(app, { replay: true }); screen.game.gold = 30;
  screen.finish();
  assert.deepEqual(app.visits, [{ name: 'title', params: undefined }]);
  assert.equal(app.settings.prologueDone, undefined);
  assert.equal(app.store.profile.gold, 0);
  screen.leave();
});

test('pause freezes the path and its reminder, and the screen draws at compact sizes', () => {
  const app = makeApp(), screen = new PrologueScreen(), bot = input.bot;
  screen.enter(app); input.bot = { x: 1, y: 0 };
  try {
    screen.game.headless = true;
    screen.paused = true; screen.game.state = 'paused';
    for (let i = 0; i < 60; i++) screen.frame(1 / 60);
    assert.equal(screen.game.time, 0);
    assert.equal(screen.game.guideIdle, 0);
    for (const [W, H] of [[320, 180], [180, 320]]) {
      screen.drawHud(ctx, W, H, 1 / 60);
      screen.drawPause(ctx, W, H, 1 / 60);
    }
    assert.equal(screen.ultRect, null, 'no stand, no key panel');
  } finally { screen.leave(); input.bot = bot; }
});

// The stand's key panel: drawn at every size, clear of the II button, a tap on it the press as the
// night's orb is; its press launches the cut-in on the road's own screen.
test('the stand shows its key, a tap on it looses the Whirlwind, and the cut-in draws', () => {
  const app = makeApp(), screen = new PrologueScreen(), bot = input.bot, size = [view.W, view.H];
  screen.enter(app); input.bot = { x: 0, y: 0 };
  try {
    const g = screen.game;
    g.headless = true;
    g.beginStand();
    for (const [W, H] of [[480, 270], [320, 180], [180, 320]]) {
      Object.assign(view, { W, H });
      screen.drawHud(ctx, W, H, 1 / 60);
      const r = screen.ultRect;
      assert.ok(r && r.x >= 0 && r.x + r.w <= W - 36 && r.y > 49 && r.y + r.h <= H, `the panel at ${W}x${H}: ${JSON.stringify(r)}`);
      assert.equal(input.touchRegions(r.x + r.w / 2, r.y + r.h / 2), 'ult');
      assert.equal(input.touchRegions(W - 10, H - 10), 'pause');
      assert.equal(input.touchRegions(W - 20, 10), 'skip');
    }
    Object.assign(view, { W: size[0], H: size[1] });
    screen.drawHud(ctx, view.W, view.H, 1 / 60);
    // A tap as input.js gives one: the region's action, pressed this frame.
    input.virtual.add(input.touchRegions(screen.ultRect.x + 4, screen.ultRect.y + 4));
    screen.frame(1 / 60);
    input.endFrame();
    assert.ok(g.ultLaunch, 'the tap launched it');
    assert.equal(g.stand.pressed, true);
    for (let i = 0; i < 60; i++) { screen.frame(1 / 60); input.endFrame(); }
    assert.ok(g.player.ult, 'the spin under way');
    assert.equal(screen.ultRect, null, 'the panel gone once pressed');
    assert.equal(screen.finished, false);
  } finally { Object.assign(view, { W: size[0], H: size[1] }); screen.leave(); input.bot = bot; }
});

test('the road\'s end card names the pay, and the Whirlwind\'s goal once it was shown, holding longer for it', () => {
  const bot = input.bot;
  input.bot = { x: 0, y: 0 };
  try {
    const run = (pressed) => {
      const app = makeApp(), screen = new PrologueScreen();
      screen.enter(app);
      screen.game.headless = true;
      screen.game.beginStand();
      screen.game.stand.pressed = pressed;
      screen.game.endStand();
      let t = 0;
      while (!screen.finished && t < 8) { screen.frame(1 / 60); input.endFrame(); t += 1 / 60; }
      const said = screen.cardBlocks.flatMap(([lines]) => lines).join(' ');
      // Drawn again at the small sizes (finished, so not a second time): the title and every line
      // on the screen, as the card centres them.
      const title = textCanvas('The Sunscorch', ['#fff6c2', '#fee761', '#feae34', '#f77622'], '#181425', '#0d0b14', 'heading');
      for (const [W, H] of [[320, 180], [180, 320]]) {
        Object.assign(view, { W, H });
        screen.arrival = 1.5;
        screen.frame(0);
        const b = screen.cardBlocks, textH = b.reduce((n, [ls]) => n + ls.length * 11, 0) + (b.length - 1) * 5;
        const top = Math.round(H / 2 - Math.max(0, (textH - 8 - title.height) / 2));
        assert.ok(top - 8 - title.height >= 4 && top + textH <= H - 4, `the card fits ${W}x${H}`);
      }
      Object.assign(view, { W: 480, H: 270 });
      screen.leave();
      return { t, said, app };
    };
    const shown = run(true), not = run(false);
    // A replay's card, the stand never pressed: its RETURN TO CAMP takes a tap at any size (the
    // stand's key panel, last drawn just before, is gone with the road).
    const app = makeApp(), screen = new PrologueScreen();
    screen.enter(app, { replay: true });
    screen.game.headless = true;
    screen.game.beginStand();
    screen.drawHud(ctx, 320, 180, 1 / 60);
    assert.ok(screen.ultRect);
    screen.game.endStand();
    screen.frame(1 / 60); input.endFrame();
    assert.equal(screen.ultRect, null);
    assert.equal(input.touchRegions(160, 140), null, 'over RETURN TO CAMP at 320x180');
    screen.leave();
    assert.match(shown.said, new RegExp(`caravan pays you ${ROAD.pay} gold`));
    assert.match(shown.said, /Survive 2:00 to use the Whirlwind from your next run\./);
    assert.ok(shown.t > 5.4 && shown.t < 5.6, `${shown.t.toFixed(2)} s with the goal`);
    assert.match(not.said, /caravan pays you/);
    assert.doesNotMatch(not.said, /Whirlwind/);
    assert.ok(not.t > 3.9 && not.t < 4.1, `${not.t.toFixed(2)} s without it`);
    assert.equal(shown.app.visits.length, 1, 'one night, however often the card is drawn');
    assert.equal(shown.app.visits[0].params.prologueGold, ROAD.pay, 'the pay with the night');
    assert.deepEqual(shown.app.settings.hints, { move: 1 });
  } finally { input.bot = bot; Object.assign(view, { W: 480, H: 270 }); }
});

// MX-2 of the 22 November 2026 review: SKIP INTRO and the pause button were ordinary buttons, the
// walking keys moving a focus between them (a tick each time) and Enter or a pad's A pressing the one
// in focus: the only tutorial thrown away by the attack button. Now a click or a tap only; Esc,
// P or Start opens the pause panel, where SKIP THE ROAD is.
test('walking keys and Enter leave SKIP INTRO and the pause button alone; Esc or a click reaches them', () => {
  const bot = input.bot, device = input.device;
  const app = makeApp(), screen = new PrologueScreen();
  const frame = () => { screen.frame(1 / 60); input.endFrame(); };
  const press = (code) => { input.justDown.add(code); frame(); };
  try {
    screen.enter(app); screen.game.headless = true; input.bot = { x: 0, y: 0 };
    for (let i = 0; i < 30; i++) frame();
    assert.equal(app.ui.items.length, 0, 'no key focus on either');
    assert.equal(app.ui.focusId, null);
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
      press(code);
      assert.equal(app.ui.focusId, null, `${code} moves no focus`);
    }
    for (const code of ['Enter', 'NumpadEnter', 'Space']) press(code);
    assert.equal(screen.finished, false, 'Enter does not skip the road');
    assert.equal(screen.paused, false);
    assert.deepEqual(app.visits, []);
    press('Escape');
    assert.equal(screen.paused, true, 'Esc pauses');
    for (let i = 0; i < 15; i++) frame();
    assert.deepEqual(app.ui.items.map((i) => i.id), ['road_resume', 'road_music', 'road_leave']);
    assert.equal(app.ui.focusId, 'road_resume');
    press('ArrowDown'); press('ArrowDown'); press('Enter');
    assert.equal(app.visits.at(-1)?.name, 'game', 'SKIP THE ROAD from the panel');
    screen.leave();
    // The mouse still skips with a click.
    const other = makeApp(), s2 = new PrologueScreen();
    s2.enter(other); s2.game.headless = true;
    for (let i = 0; i < 30; i++) { s2.frame(1 / 60); input.endFrame(); }
    input.device = 'mouse';
    Object.assign(input.mouse, { x: view.W - 40, y: 14, clicked: true });
    s2.frame(1 / 60); input.endFrame();
    assert.equal(s2.finished, true, 'a click on SKIP INTRO');
    s2.leave();
  } finally {
    input.bot = bot; input.device = device;
    Object.assign(input.mouse, { x: -1, y: -1, clicked: false });
    input.justDown.clear();
  }
});

// FH-5: one who walked the whole road is not told how to move again on the first night (the
// existing 'move' hint, in the one write the road's end makes); a skipped road marks nothing.
test('walking the whole road marks the move hint as said; skipping it does not', () => {
  const app = makeApp(), screen = new PrologueScreen();
  screen.enter(app); screen.game.reached = true;
  screen.finish();
  assert.deepEqual(app.settings.hints, { move: 1 });
  screen.leave();
  const skip = makeApp(), s2 = new PrologueScreen();
  s2.enter(skip);
  s2.finish();
  assert.equal(skip.settings.hints, undefined);
  s2.leave();
  // At the road's end, the stand skipped: the road was walked all the same, and the caravan pays.
  const stand = makeApp(), s3 = new PrologueScreen();
  s3.enter(stand); s3.game.beginStand();
  s3.finish();
  assert.deepEqual(stand.settings.hints, { move: 1 });
  assert.equal(stand.visits[0].params.prologueGold, ROAD.pay);
  s3.leave();
});
