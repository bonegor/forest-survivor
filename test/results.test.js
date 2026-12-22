// The results screen reports a run as it was played. Its difficulty goes with the report, so a
// Veteran run is paid and recorded as Veteran (a report without one was taken for Elite, ×1.5);
// the results screen leads only back to the village; and a run the store didn't take says so,
// rather than counting up "+0 GOLD".
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { GameScreen, woundLines, worstWound, WOUND_TIPS, heroGoalBar, goldSteps, goldParts, PAYOUT, TALLY } from '../public/js/ui/gamescreen.js';
import { blowsLine, nextLine, runHighlight, ResultsOverlay } from '../public/js/ui/results.js';
import { unlockText } from '../public/js/ui/ladder.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { textWidth, textCanvas, fitText, stripMarkup } from '../public/js/engine/font.js';
import { SPR } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, applyRun, metaBonuses, sanitizeProfile, resolveSpoil, HERO_ORDER, heroUnlockTime, FIRST_WIN, FEAT, LADDER, PROGRESS } from '../public/js/shared/profile.js';
import { momentsLine } from '../public/js/shared/history.js';
import { MAPS } from '../public/js/data/maps.js';
import { HEROES } from '../public/js/data/heroes.js';
import { DIFFS } from '../public/js/data/difficulty.js';
import { COPPER_IDS, COPPER_EVOLUTIONS } from '../public/js/data/copper.js';
import { MAX_WEAPON_LEVEL, WEAPONS } from '../public/js/data/weapons.js';
import { Game } from '../public/js/game/game.js';
import { musicState, playMusic } from '../public/js/engine/audio.js';
import { rollItem } from '../public/js/shared/items.js';
import { packSpoils } from '../public/js/shared/spoils.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// The game as the browser runs it, from the trial screen's choice: a store that pays as the
// static build's does (applyRun on the profile, a bare zero when it refuses) unless `pay` says
// otherwise, and keeps every report it was sent.
function makeApp(choice, pay) {
  const sent = [];
  const store = {
    profile: defaultProfile(),
    async submitRun(run) {
      sent.push(run);
      if (pay) return pay(run);
      const r = applyRun(this.profile, run);
      if (!r.ok) return { collected: 0, bonus: 0, total: 0, multiplier: 1 };
      this.profile = r.profile;
      return r.reward;
    },
  };
  return {
    ui: new UI(), settings: { numbers: false }, devHold: false, store, sent, choice: { ...choice }, screen: null,
    go(name, params) {
      this.screen?.leave();
      this.went = name;
      this.params = params;
      this.wentWith = params;
    },
    startRun() {
      this.screen?.leave();
      this.screen = new GameScreen();
      this.screen.enter(this);
    },
  };
}

const frame = (gs) => {
  gs.frame(1 / 60);
  input.endFrame();
};

// Starts a seeded run, plays a few seconds standing still, then the hero (with `gold` found)
// falls; frames on until the results are up and the store has answered.
async function playToResults(app, { gold = 120, seed = 5, win = false, prepare } = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  input.bot = { x: 0, y: 0 };
  try {
    app.startRun();
    const gs = app.screen, g = gs.game;
    for (let f = 0; f < 130; f++) frame(gs); // past two seconds of real time: long enough for 120 gold (profile.js MAX_GOLD_PER_SEC)
    g.gold = gold;
    prepare?.(g);
    if (win) {
      g.time = g.duration;
      g.finalBossDefeated = true;
      g.finish(true);
    } else g.player.hurt(1e9);
    for (let f = 0; f < 900 && !(g.state === 'over' && gs.overlay?.res); f++) frame(gs);
    assert.equal(g.state, 'over');
    assert.ok(gs.overlay?.res, 'the results are up');
    await new Promise((r) => setImmediate(r));
    return gs;
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}

// Clicks a widget the overlay drew last frame.
function click(gs, id) {
  const it = gs.app.ui.items.find((i) => i.id === id);
  assert.ok(it, `${id} is on screen`);
  Object.assign(input.mouse, { x: it.x + 2, y: it.y + 2, clicked: true });
  frame(gs);
}

test('early Ranger falls explain how to turn and fire without hiding oath or boss advice', () => {
  const stats = { wounds: { Rat: 10 }, fromBoss: 0, fromMobs: 10, fromShots: 0, damageTaken: 10 };
  const res = { hero: 'archer', died: true, time: 55, stats };
  assert.match(woundLines(res)[1][0], /gold bar fills/);
  const short = woundLines(res, 150)[1][0];
  assert.ok(textWidth(short) <= 150 && short.includes('dodge'));
  assert.match(woundLines({ ...res, oaths: ['iron'] })[1][0], /Oath of Iron/);
  assert.equal(woundLines({ ...res, time: 125 })[1][0], WOUND_TIPS.mobs);
  assert.equal(woundLines({ ...res, stats: { ...stats, fromMobs: 0, fromBoss: 10 } })[1][0], WOUND_TIPS.boss);
});

test('a fresh save celebrates actual progress past the starting level and floor', () => {
  const best = changes => {
    const res = { mode: 's15', time: 0.3, level: 1, floor: 1, gold: 0, kills: 0,
      stats: { bosses: 0, damage: 0 }, ...changes };
    return ResultsOverlay.prototype.tally.call({ res, before: {} }).filter(r => r[2]).map(r => r[0]);
  };
  assert.deepEqual(best({}), []);
  assert.deepEqual(best({ time: 2 }), [], 'opening the menu and leaving earns no record fanfare');
  assert.deepEqual(best({ time: 2, died: true }), ['Time']);
  assert.deepEqual(best({ mode: 'dungeon' }), []);
  assert.deepEqual(best({ level: 2, time: 10, kills: 2 }), ['Time', 'Level', 'Kills']);
  assert.deepEqual(best({ mode: 'dungeon', floor: 2 }), ['Floor reached']);
});

test('a time-only payout explains how the player earned the gold', () => {
  const reward = { gold: 0, collected: 0, multiplier: .75, wage: 1, total: 1 };
  const plan = goldSteps(reward, 1);
  assert.deepEqual(goldParts(reward, 0, 2, plan, 260), ['Survival pay', ' for 00:02']);
});

test('page close protects only a won field or a fall, leaves the run untouched and banks at most once', () => {
  for (const phase of ['dying', 'dawn', 'cleared', 'paused']) {
    const app = makeApp({ hero: 'knight', mode: 's15', map: 'desert', diff: 'easy' });
    const parked = [];
    app.store.stow = report => parked.push(report);
    app.startRun();
    const gs = app.screen, g = gs.game;
    gs.parkFinishedRun();
    assert.equal(parked.length, 0, 'a live run has no result');
    g.time = g.duration;
    g.findGold(137);
    g.kills = 100;
    if (phase === 'dying') g.player.hurt(1e9);
    else {
      g.finalBossDefeated = true;
      assert.ok(g.victory('survival'));
      g.state = phase;
    }
    assert.equal(g.state, phase);
    g.chestQueue.push('boss');
    const before = g.runReport();
    gs.parkFinishedRun();
    gs.parkFinishedRun();
    assert.equal(parked.length, 1);
    assert.equal(app.sent.length, 0);
    assert.equal(g.state, phase);
    assert.deepEqual(g.runReport(), before);
    assert.equal(g.result, null);
    assert.deepEqual(g.chestQueue, ['boss']);
    const [report] = parked;
    assert.equal(report.died, phase === 'dying');
    assert.equal(report.victory, phase !== 'dying');
    assert.equal(report.runId, gs.runId);
    assert.equal(report.gold, 137);
    const paid = applyRun(app.store.profile, report);
    assert.ok(paid.ok, paid.error);
    assert.equal(paid.profile.runs, 1);
    assert.equal(paid.profile.wins.s15.some(n => n > 0), phase !== 'dying');
    const retry = applyRun(paid.profile, report);
    assert.ok(retry.repeated);
    assert.equal(retry.profile.gold, paid.profile.gold);
    assert.equal(retry.profile.runs, 1);
    gs.leave();
  }
});

test('closing after results does not replace a settled report or a choice of spoils', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'easy' });
  app.store.stow = () => assert.fail('already submitted');
  const gs = await playToResults(app, { win: true });
  gs.parkFinishedRun();
  assert.equal(app.sent.length, 1);
});

test('a death keeps the lament playing until leaving the results', async () => {
  const gs = await playToResults(makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }));
  assert.equal(musicState().piece, 'results');
  for (let f = 0; f < 180; f++) frame(gs);
  assert.equal(musicState().piece, 'results', 'the tally does not switch back to the title');
});

test('winning starts the victory march at dawn and keeps it on the results screen', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  app.startRun();
  const gs = app.screen;
  playMusic('boss');
  gs.game.time = gs.game.duration;
  gs.game.finalBossDefeated = true;
  gs.game.victory('survival');
  assert.equal(musicState().piece, 'victory');
  gs.game.finish(true);
  frame(gs);
  await new Promise((r) => setImmediate(r));
  assert.ok(gs.overlay?.res?.victory);
  assert.equal(musicState().piece, 'victory');
});

test('winning with six copper slots reports them through the results screen and persists Ea-nāṣir', async () => {
  for (const evolved of [false, true]) {
    const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
    assert.ok(!app.store.profile.heroes.includes('eanasir'));
    const gs = await playToResults(app, { win: true, prepare(g) {
      // Six actual curse hits acquire six different slots. Leaving the crypt
      // keeps them; one Phoenix-forged slot must still fulfil the contract.
      g.inCrypt = { key: 'results-test' };
      for (let i = 0; i < 6; i++) assert.equal(g.infestCopper(), true);
      g.inCrypt = null;
      if (evolved) {
        g.addPassive('phoenix');
        const w = g.player.weapons[0];
        w.level = MAX_WEAPON_LEVEL;
        w.recompute();
        assert.equal(w.evolve(), true);
      }
    } });
    const expected = [...COPPER_IDS];
    if (evolved) expected[0] = COPPER_EVOLUTIONS[0];
    assert.equal(app.sent.length, 1, 'the browser submits the victory once');
    assert.deepEqual(app.sent[0].copperWeapons, expected, 'the results report retains all six identities');
    assert.equal(app.sent[0].victory, true);
    assert.ok(!gs.overlay.reward.unsaved, 'the store accepted the completed run');
    assert.ok(gs.overlay.reward.unlocks.includes('hero:eanasir'), 'the reward announces the new hero');
    assert.ok(app.store.profile.heroes.includes('eanasir'), 'the hero is saved');
    assert.ok(sanitizeProfile(JSON.parse(JSON.stringify(app.store.profile))).heroes.includes('eanasir'), 'the hero survives a saved-profile reload');
    gs.leave();
  }
});

test('quitting a living run returns to menu music', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  app.startRun();
  playMusic('forest');
  app.screen.game.finish(false);
  frame(app.screen);
  await new Promise((r) => setImmediate(r));
  assert.equal(musicState().piece, 'title');
});

test('a Veteran run is reported as Veteran, and paid ×1', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gs = await playToResults(app);
  assert.equal(gs.game.diffId, 'medium');
  assert.equal(app.sent.length, 1);
  assert.equal(app.sent[0].diff, 'medium', 'the report carries the difficulty');
  assert.equal(app.sent[0].gold, 120);
  const reward = gs.overlay.reward;
  assert.equal(reward.multiplier, 1);
  assert.equal(reward.collected, 120);
  assert.equal(reward.total, 120 + reward.wage, 'and the wage for its time (shared/progress.js)');
  assert.ok(!reward.unsaved);
  assert.equal(app.store.profile.gold, reward.total);
  // The gold found is a record of its own.
  assert.deepEqual(gs.overlay.rows.find(([k]) => k === 'Gold found'), ['Gold found', '120', true], 'the first gold on record');
  // And an Elite one as Elite.
  const vet = makeApp({ hero: 'knight', mode: 's15', diff: 'hard' });
  const vs = await playToResults(vet);
  assert.equal(vet.sent[0].diff, 'hard');
  assert.equal(vs.overlay.reward.multiplier, 1.5);
  assert.equal(vet.store.profile.gold, 180 + vs.overlay.reward.wage);
});

// The rows give way before the unlocked do (28 October 2026): on a screen too low for one row of
// them under the rows, Damage dealt is left out (never a record; each weapon's damage is beside it).
test('on a low screen the results leave out Damage dealt before the unlocked', async () => {
  const gs = await playToResults(makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }));
  const o = gs.overlay, has = (k) => o.rows.some(([label]) => label === k);
  o.reward = { ...o.reward, unlocked: [{ type: 'weapon', id: 'axe', need: 'Survive 1:00 in one run' }] };
  o.skip();
  o.draw(ctx, 480, 600, 0);
  assert.ok(has('Damage dealt'), 'kept where there is room');
  o.draw(ctx, 427, 200, 0);
  o.draw(ctx, 427, 200, 0);
  assert.ok(!has('Damage dealt'), 'left out where there is none');
  assert.ok(has('Gold found') && has('Kills'), 'the rest stay');
  assert.equal(o.ticked, o.rows.length);
  // Left out for that size only: the window made taller again, the row is back.
  o.draw(ctx, 480, 600, 0);
  assert.ok(has('Damage dealt'), 'back where there is room again');
  assert.equal(o.rows.at(-1)[0], 'Damage dealt');
});

// Home is the village since the loot layer's round 2 (28 November 2026): the hero comes back in
// through its gate, the same run's hero, with the hero menu's and the trial screen's focus on PLAY
// and BEGIN passed on (again).
test("the results screen leads only back to the village: in through its gate, the run's hero ready, once the count has landed", async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gs = await playToResults(app);
  app.choice.hero = 'archer'; // whatever was chosen since, the run's hero comes back
  for (let f = 0; f < 150; f++) frame(gs);
  assert.ok(!gs.app.ui.items.some((i) => i.id === 'again'), 'no TRY AGAIN');
  assert.ok(gs.app.ui.items.some((i) => i.id === 'camp'), 'RETURN TO VILLAGE is there');
  assert.ok(!gs.overlay.landed, 'the gold still counting');
  click(gs, 'camp');
  assert.equal(app.went, undefined, 'a press before the count has landed only shows it all');
  assert.ok(gs.overlay.landed && gs.overlay.shown === gs.overlay.reward.total, 'all shown');
  for (let f = 0; f < 20; f++) frame(gs);
  click(gs, 'camp');
  assert.equal(app.went, 'village', 'back home: the village');
  assert.deepEqual(app.params, { again: true, atGate: true, suggest: gs.overlay.pick.id }, 'in through the gate, the same hero again');
  assert.equal(app.choice.hero, 'knight', "with the run's hero focused");
  assert.equal(app.sent.length, 1, 'the run reported once');
});

test('a run the store pays nothing for says it was not saved, and a run with nothing to pay does not', async () => {
  // Refused (on static hosting: a bare zero, with no reason given).
  const refused = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }, () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }));
  let gs = await playToResults(refused);
  assert.equal(gs.overlay.reward.unsaved, true, 'the "not saved" line instead of +0 GOLD');
  for (let f = 0; f < 90; f++) frame(gs);
  assert.equal(gs.overlay.shown, 0, 'no gold counted up');
  assert.ok(!refused.ui.items.some(i => i.id === 'journey'), 'no progress claimed on a rejected run');
  assert.ok(!gs.app.ui.items.some((i) => i.id === 'resubmit'), 'nothing to try again: the server is not down');
  gs.leave();
  // The game server down: the reason, and SAVE AGAIN.
  const down = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }, () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1, unsaved: true, down: true, error: 'fetch failed' }));
  gs = await playToResults(down);
  for (let f = 0; f < 90; f++) frame(gs);
  assert.ok(gs.app.ui.items.some((i) => i.id === 'resubmit'));
  gs.leave();
  // A run that found no gold is paid nothing, and that is no refusal.
  const none = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  gs = await playToResults(none, { gold: 0 });
  assert.equal(gs.overlay.reward.total, gs.overlay.reward.wage, 'only the wage for its time');
  assert.ok(!gs.overlay.reward.unsaved);
  assert.equal(none.store.profile.runs, 1, 'recorded');
  gs.leave();
});

// A fall's results tell what dealt the hero's wounds, the three worst by their share, and one tip
// for the worst kind (27 October 2026); a win or a quit tells none.
test("a fall's results name what wounded the hero most, with a tip for the worst kind", () => {
  const stats = { damageTaken: 100, fromBoss: 15, fromMobs: 22, fromShots: 63, wounds: { "Cultist's bolt": 63, Wolf: 22, 'Bone King': 15 } };
  assert.deepEqual(woundLines({ died: true, stats }), [["Wounds: Cultist's bolt 63% · Wolf 22% · Bone King 15%", '#c0cbdc'], [WOUND_TIPS.shots, '#8b9bb4']]);
  assert.deepEqual(woundLines({ died: false, victory: true, stats }), [], 'a win');
  assert.deepEqual(woundLines({ died: false, stats }), [], 'a quit');
  assert.equal(worstWound({ died: true, stats }), 'shots');
  assert.equal(worstWound({ died: false, victory: true, stats }), null, 'a win');
  assert.equal(worstWound({ died: false, stats }), null, 'a quit');
  const narrow = woundLines({ died: true, stats }, 212);
  assert.equal(narrow[0][0], "Wounds: Cultist's bolt 63% · Wolf 22%");
  assert.ok(narrow.every(([text]) => textWidth(text) <= 212));
});

test('a fall coaches only a charge held before the hit, a drink off cooldown or a real unlock', () => {
  const player = { hero: HEROES.knight, fury: 100, furyFullAt: 20, potionMul: 1 };
  const loot = { potions: 1, drinkAt: 20 };
  const g = { result: { hero: 'knight', died: true }, player, loot, clock: 20 };
  assert.equal(runHighlight(g), null, 'the fatal hit can fill the orb, and another drink would have failed');
  g.clock += 4;
  assert.equal(runHighlight(g).text, 'Fury full for 4 s · {Press SPACE} for Whirlwind');
  player.ult = { type: 'whirlwind' };
  assert.match(runHighlight(g).text, /^1 potion left · \{Press C\}/, 'already casting');
  player.ult = null;
  player.ultLocked = true;
  loot.potions++;
  assert.match(runHighlight(g).text, /^2 potions left/);
  player.potionMul = 0;
  assert.equal(runHighlight(g), null, 'the oaths forbid both');
  const saved = { unlocked: [{ type: 'ult', id: 'knight' }] };
  assert.equal(runHighlight(g, saved).text, 'Whirlwind unlocked · {Press SPACE} when fury fills');
  assert.equal(runHighlight(g, { ...saved, unsaved: true }), null);
  assert.equal(runHighlight(g, { unlocked: [{ type: 'ult', id: 'mage' }] }), null);
  g.result.died = false;
  assert.equal(runHighlight(g, saved), null, 'a quit');
});

test('a fall to gas or a missed set of suns gives a movement tip even on a narrow phone', () => {
  const g = { result: { died: true, stats: { killedBy: "a Bloater's gas" } }, player: { hero: HEROES.knight }, world: { seals: { missed: true } } };
  assert.match(runHighlight(g, null, 212).text, /ring/);
  g.result.stats.killedBy = 'Shieldbearer';
  assert.match(runHighlight(g, null, 189).text, /Circle behind/);
  g.result.stats.killedBy = 'Carrion Scarab';
  assert.match(runHighlight(g, null, 212).text, /3 suns/);
  g.world.seals.missed = false;
  assert.equal(runHighlight(g), null);
});

test('a win celebrates the strongest single cast, counting the last one if still in flight', () => {
  const stats = { bestUlt: { kills: 12, dmg: 9110 } };
  const g = { result: { victory: true, stats }, player: { hero: HEROES.knight }, ultRun: { kills: 11, dmg: 12344 } };
  assert.equal(runHighlight(g).text, 'Best {Whirlwind} · 12 slain in one cast · 9.1K damage');
  g.ultRun.kills++;
  assert.match(runHighlight(g).text, /12\.3K damage$/, 'the tie goes to the harder hit');
  g.ultRun = null;
  stats.bestUlt = { kills: 0, dmg: 857 };
  assert.equal(runHighlight(g).text, 'Best {Whirlwind} · 857 damage');
  stats.bestUlt = null;
  assert.equal(runHighlight(g), null);
});

test('the advice uses the device in hand and fits the narrowest phone with every ultimate', () => {
  const device = input.device, ps = input.pad.ps;
  try {
    for (const [dev, pad, fire, drink] of [['kb', false, 'SPACE', 'C'], ['touch', false, 'Tap the fury orb', 'Tap the flask'], ['pad', false, 'Press X', 'RS'], ['pad', true, 'Press □', 'R3']]) {
      input.device = dev;
      input.pad.ps = pad;
      for (const hero of Object.values(HEROES)) {
        const player = { hero, fury: 100, furyFullAt: 0, potionMul: 1 };
        const g = { result: { hero: hero.id, died: true }, player, clock: 1200, loot: { potions: 3, drinkAt: 0 } };
        const check = (word, reward) => {
          const { icon, text } = runHighlight(g, reward, 212);
          assert.ok(text.includes(word), text);
          assert.ok(textWidth(stripMarkup(text)) + SPR[icon].frames[0].c.width + 4 <= 212, text);
        };
        check(fire);
        player.fury = 0;
        check(drink);
        g.loot.potions = 0;
        check(fire, { unlocked: [{ type: 'ult', id: hero.id }] });
      }
    }
  } finally {
    input.device = device;
    input.pad.ps = ps;
  }
});

test('short results keep weapons and the tally clear of the gold receipt after a resize', async () => {
  const gs = await playToResults(makeApp({ hero: 'knight', mode: 's15', diff: 'easy', map: 'desert' }), {
    prepare(g) { g.addWeapon('flask'); g.addWeapon('wisps'); },
  });
  const o = gs.overlay, calls = [];
  o.skip();
  o.t += 0.3;
  const rec = new Proxy(ctx, { get: (t, k) => k === 'drawImage' ? (c, x, y) => calls.push({ c, x, y }) : t[k] });
  const weapons = o.res.weapons.map(w => SPR[WEAPONS[w.id].icon].frames[0].c);
  for (const [W, H] of [[480, 270], [240, 210], [580, 180], [228, 172], [320, 240], [480, 270]]) {
    calls.length = 0;
    o.draw(rec, W, H, 0);
    const total = calls.find(d => d.c === textCanvas(`+${o.reward.total} GOLD`, ['#fff3a8', '#fee761', '#feae34'], '#181425'));
    const last = calls.find(d => d.c === textCanvas(o.rows.at(-1)[0], '#8b9bb4'));
    const icons = calls.filter(d => weapons.includes(d.c));
    assert.ok(total && last, `${W}×${H} shows the receipt and last tally row`);
    const formulaY = total.y - 9;
    assert.ok(last.y + 10 <= formulaY, 'the payout clears the tally');
    for (const d of icons) assert.ok(d.y + 16 <= formulaY, `${W}×${H} keeps the weapon above the gold`);
    if (W === 480) assert.equal(icons.length, weapons.length, 'all weapons return when space permits');
    if (H === 210) assert.ok(icons.length > 0, 'a compact heading makes room for the best weapon');
  }
  gs.leave();
});

test('the first fall fits the reminder between the unlocks and the receipt on a short screen', async () => {
  const gs = await playToResults(makeApp({ hero: 'knight', mode: 's15', diff: 'easy', map: 'desert' }), { prepare(g) {
    g.time = 181;
    g.loot.tuck();
    g.addWeapon('flask');
    g.addWeapon('wisps');
  } });
  const o = gs.overlay, calls = [];
  o.skip();
  o.t += 0.6;
  const rec = new Proxy(ctx, { get: (t, k) => k === 'drawImage' ? (c, x, y) => calls.push({ c, x, y }) : t[k] });
  for (const [W, H] of [[480, 270], [427, 240], [240, 427], [480, 270]]) {
    calls.length = 0;
    o.draw(rec, W, H, 0);
    const at = c => calls.find(d => d.c === c);
    const action = at(textCanvas('Press C', '#fee761')), icon = at(SPR.potion.frames[0].c);
    const head = at(textCanvas('UNLOCKED', ['#ffffff', '#9ee562', '#63c74d']));
    const row = at(textCanvas(o.rows.at(-1)[0], '#8b9bb4'));
    const total = at(textCanvas(`+${o.reward.total} GOLD`, ['#fff3a8', '#fee761', '#feae34'], '#181425'));
    assert.ok(head.y - 3 >= row.y + 10, 'the chips clear the tally');
    assert.ok(icon.y >= head.y - 3 + 16 && icon.y + icon.c.height < total.y, 'the flask is between the chips and the gold');
    assert.ok(action.x > icon.x && action.x + action.c.width < W);
    if (W === 480) assert.ok(at(textCanvas('Wounds: Unknown 100%', '#c0cbdc')), 'the wounds still fit in the embed');
  }
  gs.leave();
});

// UPGRADES opens the Armory on the rank the line names, bought or not yet, with the run's hero
// chosen and a way back to his PLAY (FH-2, MX-4, ME-2 and FH-10 of the 22 November 2026 review).
test("UPGRADES opens the Armory on the rank the results name, its BACK set to the village gate", async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gs = await playToResults(app, { gold: 40 });
  app.choice.hero = 'archer';
  gs.overlay.skip();
  for (let f = 0; f < 70; f++) frame(gs);
  const pick = gs.overlay.pick;
  assert.ok(pick, 'a rank named');
  click(gs, 'upgrades');
  assert.equal(app.went, 'armory');
  assert.deepEqual(app.wentWith, { afterRun: true, again: true, focus: pick.id });
  assert.equal(app.choice.hero, 'knight', "the run's hero, as RETURN TO CAMP sets him");
  gs.leave();
});

// CB-9: a new hero, land or trial gets a card of its own once the gold has landed, one press each,
// before RETURN TO CAMP; the Dungeon's entry for a hero keeps its note line alone.
test('a run that opens a hero and a land shows a card for each before RETURN TO CAMP; one that opens none shows none', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gs = await playToResults(app);
  const o = gs.overlay;
  o.reward = { ...o.reward, unlocks: ['hero:archer', 'map:frozen', 'dungeon:archer'] };
  o.skip();
  for (let f = 0; f < 160; f++) frame(gs); // the total stood (PAYOUT.reveal), then the card's lock (RECRUIT.lock)
  const ids = () => gs.app.ui.items.map((i) => i.id);
  assert.ok(ids().includes('unlock_next') && !ids().includes('camp'), 'the card, not the results');
  assert.equal(o.unlockReveal.cards.length, 2);
  click(gs, 'unlock_next');
  for (let f = 0; f < 60; f++) frame(gs);
  assert.equal(o.unlockReveal.i, 1, 'the second card');
  click(gs, 'unlock_next');
  for (let f = 0; f < 30; f++) frame(gs);
  assert.ok(o.unlockReveal.done && ids().includes('camp'), 'back to the results');
  assert.equal(app.ui.focusId, 'camp');
  gs.leave();
  const plain = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gp = await playToResults(plain);
  gp.overlay.reward = { ...gp.overlay.reward, unlocks: ['dungeon:knight'] };
  gp.overlay.skip();
  for (let f = 0; f < 110; f++) frame(gp); // past PAYOUT.reveal
  assert.equal(gp.overlay.unlockReveal, null);
  assert.ok(gp.app.ui.items.some((i) => i.id === 'camp'));
  gp.leave();
});

// The spoils wait for the ring of coins as the cards do, so a run with both shows its cards first
// (the spoils' reveal had opened on the frame after the landing, the cards only after it).
test('a run with a new hero and crypt spoils: the ring of coins, then the card, then the spoils', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gs = await playToResults(app);
  const o = gs.overlay, item = rollItem(mulberry32(3), { slot: 'ring' }), spoils = packSpoils([{ item, state: 'sealed' }]);
  app.store.pendingReveal = { id: gs.runId, spoils, claims: spoils };
  o.reward = { ...o.reward, unlocks: ['hero:archer'] };
  o.skip();
  frame(gs);
  assert.ok(o.landedAt != null && !o.reveal && o.unlockReveal === undefined, 'the ring first: neither yet');
  assert.equal(o.announced, true, "the notes' and chips' unlock bell held: the card rings its own");
  for (let f = 0; f < 160; f++) frame(gs); // the total stood (PAYOUT.reveal), then past the card's lock (RECRUIT.lock)
  assert.ok(o.unlockReveal && !o.unlockReveal.done, 'the card');
  assert.equal(o.reveal, undefined, 'the spoils wait for it');
  click(gs, 'unlock_next');
  frame(gs);
  assert.ok(o.unlockReveal.done && o.reveal, 'then the spoils');
  gs.leave();
});

test('choosing a Journey before the cards still reveals every unlock, then sets the gate without starting a run', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', map: 'desert', diff: 'easy' });
  const gs = await playToResults(app, { win: true });
  const o = gs.overlay;
  o.skip();
  for (let f = 0; f < 65; f++) frame(gs);
  click(gs, 'journey');
  for (let f = 0; f < 100; f++) frame(gs);
  assert.equal(o.unlockReveal, undefined, 'the cards wait for the planner to close');
  click(gs, 'route_next');
  frame(gs);
  click(gs, 'route_choose');
  for (let i = 0; i < 3; i++) {
    for (let f = 0; f < 60; f++) frame(gs);
    assert.equal(o.unlockReveal.i, i);
    assert.equal(app.went, undefined);
    assert.equal(app.choice.hero, 'knight', 'still on the completed run until all cards close');
    click(gs, 'unlock_next');
  }
  frame(gs);
  assert.equal(app.went, 'village');
  assert.deepEqual(app.params, { again: true, atGate: true, suggest: gs.overlay.pick.id });
  assert.deepEqual(app.choice, { hero: 'archer', mode: 's15', map: 'desert', diff: 'easy', nightmare: false, daily: null, oaths: [] });
  assert.equal(app.sent.length, 1);
});

test('a Journey to Ranked still passes through its one-time introduction', async () => {
  for (const seen of [false, true]) {
    const app = makeApp({ hero: 'knight', mode: 's15', map: 'desert', diff: 'easy' });
    app.settings.rankedNote = seen;
    const p = app.store.profile;
    p.heroes = [...LADDER];
    p.feats = Object.fromEntries(LADDER.map(h => [h, FEAT.survivalHard | FEAT.dungeon]));
    p.wins.s15[0] = 1;
    const gs = await playToResults(app);
    gs.overlay.skip();
    for (let f = 0; f < 110; f++) frame(gs);
    click(gs, 'journey');
    for (let f = 0; f < 16; f++) frame(gs);
    click(gs, 'route_prev'); // from the next land back to the last option, Ranked
    click(gs, 'route_choose');
    frame(gs);
    assert.equal(app.choice.mode, 'ranked');
    assert.equal(app.went, 'village');
    assert.deepEqual(app.params, { again: seen, atGate: true, suggest: gs.overlay.pick.id });
  }
});

test('collected gear keeps all and returns to the village, or leaves safely for the title', async () => {
  for (const collect of [true, false]) {
    const app = makeApp({ hero: 'knight', mode: 's15', diff: 'easy' });
    Object.defineProperty(app.store, 'pendingReveal', { get() { return this.profile.lastRun?.pending ? this.profile.lastRun : null; } });
    app.store.resolveSpoil = async function (decision) {
      const result = resolveSpoil(this.profile, decision);
      this.profile = result.profile;
      return result;
    };
    const item = rollItem(mulberry32(49), { slot: 'ring' });
    const gs = await playToResults(app, { prepare(g) {
      g.itemsFound = 1;
      g.queueItem(item);
    } });
    const o = gs.overlay;
    o.skip();
    for (let f = 0; f < 160; f++) frame(gs);
    assert.ok(o.reveal, 'gear collection opens after the results');
    const before = structuredClone(app.store.profile);
    assert.equal(app.ui.focusId, 'finds_keep', 'the planner stays optional');
    click(gs, 'finds_journey');
    for (let f = 0; f < 16; f++) frame(gs);
    click(gs, collect ? 'route_choose' : 'route_back');
    for (let f = 0; f < 16; f++) frame(gs);
    assert.equal(app.went, undefined);
    assert.equal(app.ui.focusId, collect ? 'finds_keep' : 'finds_journey');
    assert.deepEqual(app.store.profile, before, 'browsing or setting a route never resolves gear');
    click(gs, collect ? 'finds_keep' : 'finds_leave');
    await new Promise(resolve => setImmediate(resolve));
    frame(gs);
    assert.equal(app.went, collect ? 'village' : 'title');
    if (collect) {
      assert.deepEqual(app.store.profile.stash, [item]);
      assert.equal(app.store.pendingReveal, null);
      assert.equal(app.store.profile.gold, before.gold);
      assert.equal(app.choice.hero, 'knight');
    } else assert.deepEqual(app.store.profile, before);
  }
});

// The landed total, its stamps and its ring of coins stand PAYOUT.reveal s before a card covers
// them (they had stood only the ring's half second, and a first win's total went unread); a press
// once the ring is out brings the card on at once, and RETURN TO CAMP in the wait never leaves it unseen.
test('the landed gold stands a moment before a new hero\'s card covers it; a press brings the card on', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gs = await playToResults(app);
  const o = gs.overlay;
  o.reward = { ...o.reward, unlocks: ['hero:archer'] };
  o.skip();
  for (let f = 0; f < 80; f++) frame(gs); // the ring long out, the results' own lock too
  assert.ok(o.t - o.landedAt > PAYOUT.ring && o.t - o.landedAt < PAYOUT.reveal);
  assert.equal(o.unlockReveal, undefined, 'the total still up');
  click(gs, 'camp');
  assert.notEqual(app.went, 'hero', 'RETURN TO CAMP does not leave the card unseen');
  frame(gs);
  assert.ok(o.unlockReveal && !o.unlockReveal.done, 'the press brought the card on');
  gs.leave();
  // Left alone, the card comes at PAYOUT.reveal.
  const still = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const gt = await playToResults(still);
  gt.overlay.reward = { ...gt.overlay.reward, unlocks: ['hero:archer'] };
  gt.overlay.skip();
  for (let f = 0; f < 90; f++) frame(gt);
  assert.equal(gt.overlay.unlockReveal, undefined);
  for (let f = 0; f < 15; f++) frame(gt);
  assert.ok(gt.overlay.unlockReveal, 'then the card, unasked');
  gt.leave();
});

// CB-11: the gold's landing is a moment (the total pops, a ring of coins); a won night's title
// slams in, coins fall while it counts and the hero stands beside the panel. All drawn within the
// tally's own time; a run the store refused lands with none of it.
test('the gold lands with a pop and a ring of coins; a win celebrates through its count; a refused run gets none', async () => {
  assert.deepEqual(PAYOUT, { slam: 0.25, pop: 0.12, ring: 0.5, coins: 12, every: 0.09, reveal: 1.6 });
  const fall = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  let gs = await playToResults(fall);
  gs.overlay.skip();
  assert.ok(gs.overlay.landedAt != null, 'a skipped count still lands with its hit');
  for (let f = 0; f < 40; f++) frame(gs);
  gs.leave();
  const win = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  gs = await playToResults(win, { win: true });
  const o = gs.overlay;
  for (let f = 0; f < 600 && !o.landed; f++) frame(gs);
  assert.ok(o.landed && o.landedAt != null, 'landed in its own time');
  assert.ok(o.landedAt <= o.rowsEnd + TALLY.gap + TALLY.goldMax + 0.1, 'the cascade no longer than it was');
  for (let f = 0; f < 40; f++) frame(gs);
  gs.leave();
  const refused = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }, () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }));
  gs = await playToResults(refused);
  for (let f = 0; f < 120; f++) frame(gs);
  assert.ok(gs.overlay.landed);
  assert.equal(gs.overlay.landedAt, null);
  gs.leave();
});

// A boss's slams and shots count with his touch, under his name alone and as a boss's, so one boss
// takes one place of the three and his tip comes for them (names.js bossOf, 27 October 2026).
test("a boss's every blow is one line of the wounds, and counts as a boss's", () => {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(4);
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.update(1 / 60);
    const p = g.player;
    p.maxHp = p.hp = 1e6;
    Object.assign(g.stats, { damageTaken: 0, fromBoss: 0, fromMobs: 0, fromShots: 0, wounds: {} });
    for (const [by, boss] of [['King Ossarian, The Bone King', 'King Ossarian'], ["King Ossarian's bone", 'King Ossarian'], ["Cultist's bolt", null]]) {
      p.invuln = 0;
      assert.ok(p.hurt(10, null, by, boss) > 0, by);
    }
    assert.deepEqual(Object.keys(g.stats.wounds).sort(), ["Cultist's bolt", 'King Ossarian'], 'his slam and his bone under his name');
    assert.equal(g.stats.fromBoss, g.stats.wounds['King Ossarian'], "a boss's, both");
    assert.equal(g.stats.fromShots, g.stats.wounds["Cultist's bolt"], "the horde's bolt a shot");
  } finally {
    Math.random = random;
    input.bot = bot;
  }
});

// Where the next goal is a time to survive with any hero (shared/profile.js nextGoal), the NEXT line
// is this run's real distance from it, as a bar; a run that made it, or another goal, none.
test("the results' NEXT line is this run's distance to the next recruit's time", () => {
  const goal = { type: 'survive', hero: null, unlocks: 'archer', minutes: 5 };
  const bar = heroGoalBar(goal, { hero: 'knight', time: 271 });
  assert.equal(bar.text, 'Survive 5:00 in one run to recruit the Ranger · 29 s short');
  assert.ok(Math.abs(bar.k - 271 / 300) < 1e-9);
  assert.match(heroGoalBar(goal, { hero: 'knight', time: 100 }).text, /3:20 short$/, 'a minute or more told as a time');
  assert.equal(heroGoalBar(goal, { hero: 'knight', time: 300 }), null, 'made it');
  assert.equal(heroGoalBar({ type: 'dungeon', hero: 'knight', unlocks: 'archer' }, { hero: 'knight', time: 271 }), null, 'another goal');
  // The requirement is the same regardless of whom the player picks.
  assert.equal(heroGoalBar({ ...goal, unlocks: 'mage' }, { hero: 'archer', time: 271 }).text, 'Survive 5:00 in one run to recruit the Sorcerer · 29 s short');
  assert.equal(heroGoalBar(goal, { time: 0 }).text, 'Survive 5:00 in one run to recruit the Ranger');
  assert.match(heroGoalBar({ ...goal, met: true }, { time: 299.8 }).text, /in your next run to recruit the Ranger · 1 s short$/);
  // Narrow forms must keep both the time and the recruit.
  const run = { hero: 'knight', time: 271 };
  assert.equal(heroGoalBar(goal, run, textWidth(bar.text)).text, bar.text, 'the whole where it fits');
  assert.equal(heroGoalBar(goal, run, textWidth(bar.text) - 1).text, 'Survive 5:00 in one run to recruit the Ranger');
  assert.equal(heroGoalBar(goal, run, 100).text, 'Ranger · Survive 5:00');
});

// The review's C11 (28 October 2026): the gold found counts up, then each step of the formula is
// stamped in, a beat apart, all in the span the single count took; a rate of ×1 or under is never a
// stamp (no step down), and nothing paid changes.
test("the results' gold comes as a cascade: the gold found, then the rate above ×1, the wage, a win's bonus", () => {
  const s = goldSteps({ gold: 340, multiplier: 1.5, collected: 510, wage: 450, bonus: 500, total: 1460 }, 2.5);
  assert.equal(s.countTo, 340);
  assert.deepEqual(s.stamps.map((st) => [st.key, st.to]), [['mult', 510], ['wage', 960], ['bonus', 1460]]);
  assert.ok(Math.abs(s.end - 2.5) < 1e-9, 'in the span the count took');
  assert.ok(s.count > 0 && s.stamps.every((st, i) => st.at > (i ? s.stamps[i - 1].at : s.count)), 'each in its turn');
  const normal = goldSteps({ gold: 340, multiplier: 0.75, collected: 255, wage: 100, bonus: 0, total: 355 }, 2);
  assert.equal(normal.countTo, 255, "Normal's gold counted at its rate");
  assert.ok(!normal.stamps.some((st) => st.key === 'mult'), 'never a step down');
  assert.equal(normal.stamps.at(-1).to, 355);
  const first = { gold: 0, multiplier: 0.75, collected: 0, wage: 11, bonus: 0, armoryGrant: 75, total: 86 };
  const grant = goldSteps(first, 1.5);
  assert.deepEqual(grant.stamps.map(({ key, to }) => [key, to]), [['wage', 11], ['armory', 86]]);
  assert.equal(goldSteps({ gold: 0, multiplier: 1, collected: 0, wage: 5, bonus: 0, total: 5 }, 1.5).count, 0, 'no gold found: only the wage');
});

// ME-1 (22 November 2026): what the run opened pays its bounty, the cascade's last stamp, read off
// the total (shared/profile.js bountyOf: the receipt keeps no field of its own for it).
test("the unlock bounty is the cascade's last stamp, and only where a run opened something", () => {
  const r = { gold: 40, multiplier: 0.75, collected: 30, wage: 23, bonus: 0, total: 30 + 23 + 250 };
  const s = goldSteps(r, 2);
  assert.deepEqual(s.stamps.map((st) => [st.key, st.to]), [['wage', 53], ['bounty', 303]]);
  assert.ok(Math.abs(s.end - 2) < 1e-9, 'in the same span');
  const parts = goldParts(r, 40, 185, s, 1000);
  assert.deepEqual(parts, ['Collected 40 × 0.75', ' + 23 wage for 03:05', ' + 250 unlock bounty']);
  assert.equal(goldParts(r, 40, 185, s, 60).at(-1), ' + 250 bounty', 'its short form where the line is narrow');
  assert.ok(!goldSteps({ ...r, total: 53 }, 2).stamps.some((st) => st.key === 'bounty'), 'nothing opened, no stamp');
});

// CB-5 (22 November 2026): a run that made an evolution for the first time says so once, after the
// save: its relic is named on the cards from now on. The next run that makes it again says nothing.
test('the results tell a recipe learned, once', async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  const learned = [];
  for (let run = 0; run < 2; run++) {
    const gs = await playToResults(app, { prepare: (g) => { g.time = 130; g.addWeapon('excalibur'); } }); // known only from two minutes on (EVO_AFTER)
    for (let f = 0; f < 240; f++) frame(gs);
    learned.push(gs.overlay.learned);
  }
  assert.deepEqual(learned, [['excalibur'], []]);
});

// ME-6 (22 November 2026): a first win's bounty, paid in the bonus, is its own stamp after the
// victory bonus; where the bonus does not hold it (an older server), no split.
test("a first win's bounty is a stamp of its own after the victory bonus", () => {
  const r = { gold: 340, multiplier: 1.5, collected: 510, wage: 450, bonus: 300 + 500, total: 510 + 450 + 800, first: 500 };
  const s = goldSteps(r, 2.5);
  assert.deepEqual(s.stamps.map((st) => [st.key, st.to]), [['mult', 510], ['wage', 960], ['bonus', 1260], ['first', 1760]]);
  assert.equal(s.first, 500);
  assert.deepEqual(goldParts(r, 340, 900, s, 1000).slice(-2), [' + 300 victory bonus', ' + 500 first win']);
  const stale = goldSteps({ ...r, bonus: 300, total: 1260 }, 2.5);
  assert.ok(!stale.stamps.some((st) => st.key === 'first'), 'not paid: no split');
  assert.equal(stale.first, 0);
});

// The receipt tells a rate only where it is not 1; where its words do not fit the panel (a first
// win's wage, bonus, first win and bounty), it gives the numbers alone after the word Gold, whole,
// so the sum can be read.
test("the receipt drops a rate of 1, and gives a first win's long sum whole, in numbers alone", () => {
  const vet = { gold: 3903, multiplier: 1, collected: 3903, wage: 450, bonus: 300, total: 3903 + 450 + 300 };
  const parts = goldParts(vet, 3903, 900, goldSteps(vet, 2.5), 1000);
  assert.deepEqual(parts, ['Collected 3903', ' + 450 wage for 15:00', ' + 300 victory bonus']);
  assert.ok(!parts.join('').includes('×'), 'no × 1');
  const r = { gold: 2096, multiplier: 0.75, collected: 1572, wage: 338, bonus: 200 + 250, total: 1572 + 338 + 450 + 1200 };
  const plan = goldSteps({ ...r, first: 250 }, 2.5);
  assert.deepEqual(plan.stamps.map((st) => st.key), ['wage', 'bonus', 'first', 'bounty']);
  assert.ok(textWidth(goldParts(r, 2096, 900, plan, 1000).join('')) > 328, 'its words do not fit the 328 of the panel');
  const line = goldParts(r, 2096, 900, plan, 328).join('');
  assert.equal(line, 'Gold 2096 × 0.75 + 338 + 200 + 250 + 1200');
  assert.ok(textWidth(line) <= 328);
  const [, ...added] = line.split(' + ');
  assert.equal(2096 * 0.75 + added.reduce((n, x) => n + Number(x), 0), r.total, 'and it adds up to the total');
});

// A fall's last blows are told as many whole as fit the panel, the hardest first: a name is never cut.
test("a fall's last blows are told whole, as many as fit, the hardest first", async () => {
  const blows = [['Carrion Scarab', 4, 20], ['Quicksand Ooze', 1, 7], ['Carrion Vulture', 1, 5], ['Bone Archer', 2, 4], ['Dune Stalker', 1, 3]].map(([who, n, dmg]) => ({ who, n, dmg }));
  assert.equal(blowsLine(blows, Infinity), momentsLine(blows));
  assert.equal(blowsLine(blows, 328), 'Last 5 s: 4× Carrion Scarab 20 · 1× Quicksand Ooze 7');
  assert.equal(blowsLine(blows, 100), momentsLine(blows.slice(0, 1)), 'the hardest alone, cut only as it is drawn');
  const gs = await playToResults(makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }));
  const o = gs.overlay, drawn = new Set(), rec = new Proxy(ctx, { get: (t, k) => (k === 'drawImage' ? (c) => drawn.add(c) : t[k]) });
  o.blows = blows;
  o.skip();
  o.draw(rec, 480, 600, 0);
  assert.ok(drawn.has(textCanvas('Last 5 s: 4× Carrion Scarab 20 · 1× Quicksand Ooze 7', '#f6757a')), 'two whole');
  assert.ok(!drawn.has(textCanvas(fitText(momentsLine(blows), 328), '#f6757a')), 'none cut through');
  gs.leave();
});

// The NEXT line where it is no bar: the goal whole where it fits, else the recruit first, with any
// hero and then without, so a long name is never cut; a time the save's longest run has met already
// is asked of the next run, as one recruit joins a run.
test("the results' NEXT line names the next recruit whole, and asks a time met already of the next run", () => {
  const necro = { type: 'survive', hero: null, unlocks: 'necromancer', minutes: 5 };
  assert.equal(nextLine(necro, 1000), 'NEXT: Survive 5 minutes in one run with any hero to unlock the Necromancer');
  assert.equal(nextLine(necro, 328), 'NEXT: Necromancer · survive 5:00 in one run with any hero');
  assert.equal(nextLine(necro, 220), 'NEXT: Necromancer · survive 5:00 in one run');
  assert.equal(nextLine({ ...necro, unlocks: 'mage', met: true }, 328), 'NEXT: Sorcerer · survive 5:00 in your next run with any hero');
  for (const id of HERO_ORDER.slice(1, -1)) {
    for (const met of [false, true]) {
      const line = nextLine({ type: 'survive', hero: null, unlocks: id, minutes: heroUnlockTime(id) / 60, ...(met && { met }) }, 328);
      assert.ok(!line.endsWith('…'), line);
    }
  }
  assert.equal(nextLine({ type: 'dungeon', hero: 'knight', unlocks: 'archer' }, 328), 'NEXT: Beat the Dungeon with the Knight to bring the Ranger into it', 'any other goal as it was');
});

// After a run that opened a land or a trial, the way home has the trial screen start at its
// destinations, where the new one is (ModeScreen.enter's again); after any other run, at BEGIN.
test('after a run that opened a land or a trial, RETURN TO VILLAGE has the trial screen open at its destinations', async () => {
  for (const [unlocks, again] of [[['map:frozen'], false], [['mode:dungeon'], false], [['hero:archer'], true], [['dungeon:archer'], true]]) {
    const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
    const gs = await playToResults(app);
    const o = gs.overlay;
    o.reward = { ...o.reward, unlocks };
    o.skip();
    for (let f = 0; f < 160; f++) frame(gs); // the total stood (PAYOUT.reveal), then a card's lock (RECRUIT.lock)
    while (o.unlockReveal && !o.unlockReveal.done) {
      click(gs, 'unlock_next');
      for (let f = 0; f < 60; f++) frame(gs);
    }
    click(gs, 'camp');
    assert.equal(app.went, 'village', unlocks[0]);
    assert.deepEqual(app.params, { again, atGate: true, suggest: gs.overlay.pick.id }, unlocks[0]);
    gs.leave();
  }
});

// A first win's notes at the 480x270 embed size: where the panel cannot hold them all, the lines a
// card of its own tells again give way, the last first, then the recipes' note, so the UNLOCKED row
// stands clear under the rows and the weapons; where not even one row of it fits after that, it is
// left out rather than printed over them.
test("a first win's results at the embed size let the lines its cards tell again give way, and never print UNLOCKED over the rows", async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'easy', map: 'desert' });
  const gs = await playToResults(app, { gold: 332, win: true });
  const o = gs.overlay;
  assert.deepEqual(o.reward.unlocks, ['hero:archer', 'mode:dungeon', 'map:frozen'], 'a new hero, trial and land: a card each');
  assert.ok(o.reward.unlocked.length > 0, 'and milestones, the UNLOCKED row');
  // Six weapons, and a recipe learned: six notes in all.
  o.res.weapons = ['sword', 'flask', 'wisps', 'arcane', 'axe', 'daggers'].map((id, i) => ({ id, level: 3, dmg: 5000 - 700 * i, kills: 10, since: 0 }));
  o.learned = ['excalibur'];
  o.skip();
  const cards = o.reward.unlocks.map((k) => [unlockText(k), '#fee761']), recipe = [`RECIPE LEARNED · ${WEAPONS.excalibur.name} · its relic is named from now on`, '#9ee562'];
  const notes = [[`FIRST WIN · ${MAPS.desert.name.toUpperCase()} · ${DIFFS.easy.name.toUpperCase()} · +${FIRST_WIN.easy} GOLD`, '#fee761'], ...cards, recipe, [`THE SECOND CIRCLE STIRS · ${PROGRESS.locks.filter((l) => l.deep && !l.retired).length} weapons revealed`, '#fee761']];
  const calls = [], rec = new Proxy(ctx, { get: (t, k) => (k === 'drawImage' ? (c, x, y) => calls.push({ c, x, y }) : t[k]) });
  const at = (text, color) => calls.filter((d) => d.c === textCanvas(text, color)).map((d) => d.y + 1); // a line's y, as drawText had it
  const draw = (W, H) => {
    calls.length = 0;
    o.draw(rec, W, H, 0);
    // The foot of the rows, and of the weapons' icons (16 high) in their column beside them.
    const icon = (id) => SPR[WEAPONS[id].icon].frames[0].c, col = calls.find((d) => d.c === icon('sword')).x;
    const weapons = calls.filter((d) => d.x === col && o.res.weapons.some((w) => d.c === icon(w.id))).map((d) => d.y + 16);
    const shown = notes.filter(([text, color]) => at(fitText(text, 328), color).length);
    return { foot: Math.max(at(o.rows.at(-1)[0], '#8b9bb4')[0] + 9, ...weapons), chips: at('UNLOCKED', ['#ffffff', '#9ee562', '#63c74d']).map((y) => y - 4), shown, top: Math.min(...shown.map(([text, color]) => at(fitText(text, 328), color)[0])) };
  };
  let d = draw(480, 600);
  assert.deepEqual(d.shown, notes, 'room for every note');
  assert.ok(d.chips[0] >= d.foot);
  d = draw(480, 270);
  const gone = notes.filter((n) => !d.shown.includes(n));
  assert.ok(gone.length > 0, 'some give way');
  assert.deepEqual(gone, cards.slice(cards.length - gone.length), "the lines a card tells again, the last first");
  assert.equal(d.chips.length, 1, 'one row of UNLOCKED');
  assert.ok(d.chips[0] >= d.foot, `UNLOCKED at ${d.chips[0]}, under the rows and weapons (to ${d.foot})`);
  assert.ok(d.top >= d.chips[0] + 17, 'the notes under it');
  d = draw(427, 240);
  assert.deepEqual(notes.filter((n) => !d.shown.includes(n)), [...cards, recipe], 'lower still, the recipes too');
  assert.deepEqual(d.chips, [], 'and UNLOCKED left out rather than printed over the rows');
  assert.ok(d.top >= d.foot, 'the notes under the rows');
  gs.leave();
});
