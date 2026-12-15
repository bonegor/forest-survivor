// Level-ups and chests once the build is maxed. The owner: "once user has leveled up all it can
// and has no choice, boxes should still give the remaining upgrades; additionally, for the
// remaining upgrades the user should have an option to 'always pick' — e.g. either pick gold, or
// select 'always pick gold' and that would make level-up seamless". Chests and level-ups draw from
// one pool; with it empty a level-up shows the fillers, each with an ALWAYS toggle, and a run
// with an auto-pick levels up with no screen and no pause (the pause menu asks again).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, isFiller } from '../public/js/game/game.js';
import { FILLER_IDS, PASSIVES, BLESSING } from '../public/js/data/passives.js';
import { GameScreen, LevelUpOverlay, ChestOverlay, PauseOverlay, LEVELUP_DELAY } from '../public/js/ui/gamescreen.js';
import { choiceInfo } from '../public/js/ui/card-info.js';
import { CEREMONY } from '../public/js/game/chests.js';
const PAST = LEVELUP_DELAY + 0.05; // a level-up screen past its first moments, when a card can be taken
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { xpFor } from '../public/js/game/player.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { Driver } from '../public/js/bots/driver.js';
import { sanitizeProfile, metaBonuses } from '../public/js/shared/profile.js';

// A save from before progression (21 October 2026): six weapon and relic slots, two rerolls and
// banishes, as these tests were written for.
const before = () => sanitizeProfile({ v: 3 });

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// A seeded run behind a game screen of its own, as the browser has (no title screen, no server).
function screen(fn, o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(o.seed ?? 21);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(before()), settings: { numbers: false }, ...o });
    g.player.devGod = true;
    const gs = new GameScreen();
    gs.app = { ui: new UI(), settings: {}, devHold: false, store: {} };
    gs.game = g;
    gs.overlay = null;
    gs.frame(1 / 60);
    return fn(g, gs, g.player);
  } finally {
    input.bot = oldBot;
    input.endFrame();
    input.held.clear();
    Math.random = oldRandom;
  }
}

// The developer panel's way to the top: 150 levels, each taking the first card.
function maxOut(g) {
  const p = g.player;
  for (let i = 0; i < 150; i++) {
    p.level++;
    p.xpNext = xpFor(p.level);
    g.applyChoice(g.levelChoices(g.choiceCount())[0]);
  }
  p.recompute();
  assert.equal(g.upgradePool().length, 0, 'the whole build is maxed');
  assert.equal(p.weapons.length, 6);
  assert.equal(p.passives.size, 6);
}

// Plays on until the level-up screen opens, after the beam's lead-in (Game MOMENT.levelup).
function openScreen(gs) {
  for (let f = 0; f < 30 && !gs.overlay; f++) gs.frame(1 / 60);
}

// Levels gained as gems would bring them.
const levelUp = (p, n) => {
  for (let i = 0; i < n; i++) p.addXp((p.xpNext - p.xp) / p.growth / 1.1 + 0.01);
};

const ids = (gs) => gs.app.ui.items.map((it) => it.id);
const isToggle = (id) => /^a\d$/.test(id); // a card's ALWAYS ('a0'…), not 'ask'

// What the run says over the hero, as it says it (Numbers.text, its one way of putting words there).
function sayings(g) {
  const said = [], text = g.numbers.text;
  g.numbers.text = function (...a) {
    said.push(a[2]);
    return text.apply(this, a);
  };
  return said;
}

test('a maxed build is offered every filler, even on a four-card level-up, and no reroll', () => {
  screen((g, gs, p) => {
    maxOut(g);
    // The owner's (27 October 2026): the Blessing in three kinds, all of them on a full build's
    // screen; and since 21 November 2026 (G9) the Overcharge with them.
    assert.deepEqual(FILLER_IDS, ['bless', 'heal', 'gold', 'haste', 'reach', 'over']);
    assert.deepEqual(g.levelChoices(4).map((c) => c.type), FILLER_IDS, 'all six, whatever the count');
    assert.deepEqual(g.levelChoices(3).map((c) => c.type), FILLER_IDS, 'all six, whatever the count');
    g.choiceCount = () => 4;
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    assert.equal(lv.choices.length, FILLER_IDS.length);
    assert.ok(lv.fillersOnly && lv.choices.every(isFiller));
    const rerolls = p.rerolls;
    assert.ok(rerolls > 0);
    lv.draw(ctx, 480, 270, PAST);
    input.justDown.add('KeyR');
    lv.draw(ctx, 480, 270, 0.1);
    input.endFrame();
    assert.ok(!ids(gs).includes('reroll'), 'no reroll button');
    assert.deepEqual(ids(gs).filter(isToggle), FILLER_IDS.map((t, i) => 'a' + i), 'an ALWAYS under each card');
    assert.equal(p.rerolls, rerolls, 'R spends nothing on fillers');
  });
  // With upgrades left there is no ALWAYS, and the reroll is there.
  screen((g, gs) => {
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    lv.draw(ctx, 480, 270, PAST);
    assert.ok(!lv.fillersOnly);
    assert.ok(ids(gs).includes('reroll'));
    assert.ok(!ids(gs).some(isToggle));
  });
});

test('ALWAYS on a filler sets the auto-pick, and the levels after it come with no screen', () => {
  for (const [type, i] of [['bless', 0], ['heal', 1], ['gold', 2], ['haste', 3], ['reach', 4]]) {
    screen((g, gs, p) => {
      maxOut(g);
      levelUp(p, 1);
      openScreen(gs);
      assert.equal(g.state, 'levelup');
      assert.ok(gs.overlay instanceof LevelUpOverlay);
      // Tick the card's ALWAYS (a click on the toggle), then take the card.
      const lv = gs.overlay;
      lv.draw(ctx, 480, 270, PAST);
      const box = gs.app.ui.items.find((it) => it.id === 'a' + i);
      Object.assign(input.mouse, { x: box.x + 2, y: box.y + 2, clicked: true });
      gs.app.ui.lockT = 0;
      gs.frame(1 / 60);
      input.endFrame();
      assert.equal(lv.always, i, 'ticked');
      input.justDown.add(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'][i]);
      gs.frame(1 / 60);
      input.endFrame();
      assert.equal(g.autoPick, type);
      assert.ok(gs.overlay === null);
      assert.equal(g.state, 'play');
      // Then, playing on: a burst of levels, and one more later. No screen, no pause.
      const before = { bless: p.blessings, haste: p.hastes, reach: p.reaches, gold: g.gold, stats: g.stats.gold, level: p.level };
      p.hp = 1;
      if (type === 'heal') p.regen = 0; // keep the orb at 1 before the first auto-pick
      const states = new Set(), said = sayings(g);
      // One line over the hero for the burst of three, one for the level after (shown with
      // damage numbers off too).
      const want = {
        bless: [`Blessing ×${before.bless + 3}`, `Blessing ×${before.bless + 4}`],
        heal: [`+${p.maxHp - 1} HP`, '+1 Valor'],
        gold: [/^\+\d+ gold$/, /^\+\d+ gold$/],
        haste: [`Haste ×${before.haste + 3}`, `Haste ×${before.haste + 4}`],
        reach: [`Reach ×${before.reach + 3}`, `Reach ×${before.reach + 4}`],
      }[type];
      levelUp(p, 3);
      for (let f = 0; f < 120; f++) {
        if (f === 60) levelUp(p, 1);
        gs.frame(1 / 60);
        states.add(g.state);
        assert.ok(!(gs.overlay instanceof LevelUpOverlay), 'no level-up screen');
        const now = said.splice(0);
        if (f !== 0 && f !== 60) assert.equal(now.length, 0, `frame ${f}: ${now}`);
        else {
          assert.equal(now.length, 1, `frame ${f}: ${now}`);
          const w = want[f ? 1 : 0];
          if (typeof w === 'string') assert.equal(now[0], w);
          else assert.match(now[0], w);
        }
      }
      assert.ok(!states.has('levelup'), [...states].join());
      assert.equal(p.level, before.level + 4);
      assert.equal(g.pendingLevels, 0);
      if (type === 'bless') assert.equal(p.blessings, before.bless + 4);
      if (type === 'haste') assert.equal(p.hastes, before.haste + 4);
      if (type === 'reach') assert.equal(p.reaches, before.reach + 4);
      if (type === 'heal') assert.ok(p.hp > p.maxHp * 0.5, `healed: ${p.hp} of ${p.maxHp}`);
      if (type === 'gold') {
        assert.ok(g.gold >= before.gold + 4 * 30, `gold: ${before.gold} → ${g.gold}`);
        assert.ok(g.stats.gold - before.stats >= 4 * 30, 'and counted as gold found');
      }
    });
  }
});

test('Shift and the card\'s number take it for good; the pause menu asks again', () => {
  screen((g, gs, p) => {
    maxOut(g);
    levelUp(p, 2);
    openScreen(gs);
    assert.ok(gs.overlay instanceof LevelUpOverlay);
    gs.overlay.draw(ctx, 480, 270, PAST);
    gs.app.ui.lockT = 0;
    input.held.add('ShiftLeft');
    input.justDown.add('Digit3');
    const said = sayings(g);
    gs.frame(1 / 60);
    input.endFrame();
    input.held.clear();
    assert.equal(g.autoPick, 'gold');
    assert.ok(gs.overlay === null, 'the second level waiting went the same way');
    assert.equal(g.pendingLevels, 0);
    assert.equal(said.length, 1, 'one line over the hero');
    assert.match(said[0], /^\+\d+ gold$/, 'it says what it gave');
    // Pause: "Level-ups: always Gold", and ASK AGAIN clears it.
    g.state = 'paused';
    const pause = new PauseOverlay(gs);
    gs.app.ui.lockT = 0;
    pause.draw(ctx, 480, 270, 0.1);
    const ask = gs.app.ui.items.find((it) => it.id === 'ask');
    assert.ok(ask, 'the pause menu offers to ask again');
    Object.assign(input.mouse, { x: ask.x + 2, y: ask.y + 2, clicked: true });
    pause.draw(ctx, 480, 270, 0.1);
    input.endFrame();
    assert.equal(g.autoPick, null);
    pause.draw(ctx, 480, 270, 0.1);
    assert.ok(!ids(gs).includes('ask'));
    // And the next level-up is a screen again.
    g.state = 'play';
    gs.overlay = null;
    levelUp(p, 1);
    openScreen(gs);
    assert.equal(g.state, 'levelup');
  });
});

test('Shift held for a crypt strike as a level-up opens is no ALWAYS until it is let go and pressed again', () => {
  screen((g, gs, p) => {
    maxOut(g);
    levelUp(p, 2);
    input.held.add('ShiftLeft'); // striking as the levels come
    openScreen(gs);
    assert.ok(gs.overlay instanceof LevelUpOverlay);
    gs.overlay.draw(ctx, 480, 270, PAST);
    gs.app.ui.lockT = 0;
    input.justDown.add('Digit3');
    gs.frame(1 / 60);
    input.endFrame();
    assert.equal(g.autoPick, null, 'the Shift from before the screen ticks nothing');
    assert.equal(g.pendingLevels, 1);
    assert.ok(gs.overlay instanceof LevelUpOverlay, 'so the next level is asked');
    // Let go, then Shift and a number: that is ALWAYS.
    input.held.delete('ShiftLeft');
    gs.overlay.draw(ctx, 480, 270, PAST);
    gs.app.ui.lockT = 0;
    input.held.add('ShiftLeft');
    input.justDown.add('Digit1');
    gs.frame(1 / 60);
    input.endFrame();
    assert.equal(g.autoPick, 'bless');
    assert.ok(gs.overlay === null);
    assert.equal(g.pendingLevels, 0);
  });
});

test('a bot run over an open level-up screen (__fs.sim) takes its level, and the next level-up is still asked', () => {
  screen((g, gs, p) => {
    levelUp(p, 1);
    openScreen(gs);
    const lv = gs.overlay;
    assert.ok(lv instanceof LevelUpOverlay);
    const d = new Driver(g, { bot: 'idle:ult=0' });
    d.run(0.5);
    d.detach();
    assert.equal(g.pendingLevels, 0, 'the bot took the card');
    gs.frame(1 / 60);
    assert.ok(gs.overlay === null, 'the screen of a level already taken steps aside');
    assert.equal(g.state, 'play');
    lv.choose(0); // a pick from it all the same owes no level
    assert.equal(g.pendingLevels, 0);
    levelUp(p, 1);
    openScreen(gs);
    assert.ok(gs.overlay instanceof LevelUpOverlay, 'the next level-up has its screen, not swallowed');
    assert.equal(g.pendingLevels, 1);
  });
});

test('the auto-pick lasts the run, and a new run asks again', () => {
  screen((g) => {
    g.autoPick = 'heal';
    const fresh = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(before()), settings: { numbers: false } });
    assert.equal(fresh.autoPick, null, 'a new run asks again');
  });
});

test('six fillers stay legible in portrait and describe the benefit even on single line cards', () => {
  screen((g, gs, p) => {
    maxOut(g);
    levelUp(p, 1);
    openScreen(gs);
    const lv = gs.overlay, old = input.device;
    try {
      input.device = 'touch';
      for (const [w, h] of [[390, 844], [260, 563], [240, 450], [320, 240], [240, 210], [844, 390]]) {
        lv.draw(ctx, w, h, PAST);
        assert.equal(lv.choices.length, 6);
        for (const [i, card] of lv.choices.entries()) {
          const box = lv.rects[i], tick = gs.app.ui.items.find(it => it.id === 'a' + i);
          assert.ok(box.y + box.h <= h && box.x >= 0 && box.x + box.w <= w);
          assert.ok(tick.x + tick.w <= w && tick.y + tick.h <= h);
          assert.ok(tick.x >= box.x + box.w || tick.y >= box.y + box.h);
          if (h >= 450) assert.ok(tick.h >= 28 && box.w > w / 2);
          if (box.h < 31) assert.match(choiceInfo(g, card).brief, /[0-9]|Valor/);
        }
      }
    } finally { input.device = old; }
  });
});

test('Roast Chicken shows the health orb gain, then gives Valor at full HP and keeps healing armed', () => {
  for (const hero of ['knight', 'paladin']) screen((g, gs, p) => {
    maxOut(g);
    p.hp = 5.2;
    const c = g.filler('heal'), before = Math.ceil(p.hp);
    const preview = choiceInfo(g, c);
    const first = g.applyChoice(c);
    assert.ok(first.healed > 0);
    assert.equal(first.healed, Math.ceil(p.hp) - before);
    assert.ok(preview.desc.includes(first.healed + ' HP'));
    p.hp = p.maxHp - 7;
    assert.ok(choiceInfo(g, c).desc.includes('7 HP'));
    const count = p.blessings;
    g.autoPick = 'heal';
    g.pendingLevels = 3;
    const said = sayings(g);
    g.resolveAutoLevels();
    assert.equal(g.autoPick, 'heal');
    assert.equal(p.blessings, count + 2);
    assert.equal(p.hp, p.maxHp);
    assert.deepEqual(said, ['+7 HP · +2 Valor']);
    assert.ok(choiceInfo(g, c).desc.includes('Valor'));
    p.hp = p.maxHp - 2;
    g.pendingLevels = 1;
    g.resolveAutoLevels();
    assert.equal(p.hp, p.maxHp);
    assert.equal(p.blessings, count + 2);
    for (const w of p.weapons) if (w.def.evo) w.evolve();
    p.hp -= 4;
    const items = g.rollChest('boss').items;
    assert.equal(items[0].healed, 4);
    assert.ok(items.slice(1).every(item => item.type === 'bless'));
    assert.equal(p.blessings, count + 1 + items.length);
  }, { hero });
});

test('a chest draws from the level-up pool: never gold alone while upgrades remain, new weapons while a slot is free', () => {
  screen((g, gs, p) => {
    let newWeapons = 0, newRelics = 0;
    for (let k = 0; k < 40; k++) {
      const left = g.upgradePool().length;
      const roll = g.rollChest(k % 3 ? 'elite' : 'boss');
      const real = roll.items.filter((it) => !isFiller(it));
      if (left) assert.ok(real.length >= 1, `chest ${k}: ${JSON.stringify(roll.items.map((it) => it.type))}`);
      for (const it of real) {
        if (it.type === 'weapon' && it.isNew) newWeapons++;
        if (it.type === 'passive' && it.isNew) newRelics++;
        // Given as rolled (the same weapon may grow twice in one chest).
        if (it.type === 'weapon') assert.ok(p.weapons.find((w) => w.id === it.id)?.level >= it.level, 'given as rolled');
      }
      assert.ok(p.weapons.length <= 6 && p.passives.size <= 6);
    }
    assert.ok(newWeapons >= 1, `new weapons from chests: ${newWeapons}`);
    assert.ok(newRelics >= 1, `new relics from chests: ${newRelics}`);
  });
});

test('a chest on a maxed build gives the auto-pick, else Blessings, and its screen shows them', () => {
  for (const auto of [null, 'bless', 'heal', 'gold', 'haste']) {
    screen((g, gs, p) => {
      maxOut(g);
      for (const w of p.weapons) if (w.def.evo) w.evolve(); // nothing left to evolve either
      g.autoPick = auto;
      const bless = p.blessings, hastes = p.hastes;
      g.state = 'chest';
      const chest = new ChestOverlay(gs, 'boss');
      const items = chest.roll.items;
      assert.ok(items.length >= 3, 'a boss chest holds three or five');
      const earned = !auto || auto === 'heal' ? 'bless' : auto;
      assert.deepEqual([...new Set(items.map((it) => it.type))], [earned]);
      if (earned === 'bless') assert.equal(p.blessings, bless + items.length);
      if (auto === 'haste') assert.equal(p.hastes, hastes + items.length, 'a Blessing of Haste each');
      for (let i = 0; i < 30; i++) chest.draw(ctx, 480, 270, 0.15);
      assert.equal(chest.revealed, items.length, 'every item shown');
      assert.equal(chest.slots.length, 1, 'alike, they share one place on the screen');
    });
  }
});

// AU-3 of the 22 November 2026 review: a first press on a chest that holds an evolution not yet
// broken lands on its flash (its stinger, the music's duck, the new weapon and its name), held for
// the flash; the next press shows the rest. A chest with none still shows it all at the first press.
test('a first press on an evolving chest lands on the evolution, the next shows it all', () => {
  screen((g, gs, p) => {
    const sword = p.weapons.find((w) => w.id === 'sword');
    while (sword.level < 8) sword.levelUp();
    g.addPassive('might', 1);
    g.state = 'chest';
    const chest = new ChestOverlay(gs, 'boss');
    assert.ok(chest.evo, 'it evolves the Longsword');
    chest.draw(ctx, 480, 270, 0.7);
    chest.skip();
    chest.draw(ctx, 480, 270, 0);
    assert.equal(chest.stung, true, 'the stinger played');
    assert.equal(chest.revealed, chest.items.length, 'everything up to it shown');
    assert.ok(chest.t < chest.tl.end && !chest.goldShown, 'the gold not yet');
    assert.equal(chest.lockTime, chest.evoAt + CEREMONY.crack + CEREMONY.flash, 'presses held for the flash');
    chest.skip();
    chest.draw(ctx, 480, 270, 0);
    assert.ok(chest.t >= chest.tl.end && chest.goldShown, 'the second press shows it all');
  });
  screen((g, gs) => {
    g.state = 'chest';
    const chest = new ChestOverlay(gs, 'boss');
    assert.equal(chest.evo, null);
    chest.draw(ctx, 480, 270, 0.7);
    chest.skip();
    chest.draw(ctx, 480, 270, 0);
    assert.ok(chest.t >= chest.tl.end && chest.goldShown, 'no evolution: one press shows it all');
  });
});

// CB-1/CB-2/AN-3/AN-7/AN-8: every frame of a chest's screen draws, the five-draw roll's and the
// evolution's ceremony among them, at the 2x size and a phone's.
test("a chest's screen draws through every moment, a rich roll and an evolution's ceremony, wide and narrow", () => {
  for (const W of [480, 270]) {
    screen((g, gs, p) => {
      const sword = p.weapons.find((w) => w.id === 'sword');
      while (sword.level < 8) sword.levelUp();
      g.addPassive('might', 1);
      g.state = 'chest';
      const random = Math.random;
      Math.random = () => 0.01; // a boss's five draws
      const chest = new ChestOverlay(gs, 'boss');
      Math.random = random;
      assert.equal(chest.tease.rich, 2);
      for (let t = 0; t < chest.tl.end + 0.5; t += 1 / 30) chest.draw(ctx, W, 270, 1 / 30);
      assert.ok(chest.goldShown && chest.stung);
    });
  }
});

test('a Purse of Gold grows with the night and the hero\'s greed, and counts as gold found', () => {
  screen((g, gs, p) => {
    assert.equal(g.filler('gold').value, 30, 'at dusk');
    g.time = 600; // phase 14
    assert.equal(g.filler('gold').value, Math.round(30 * 2.4));
    p.greed = 1.5;
    const purse = g.filler('gold');
    assert.equal(purse.value, Math.round(30 * 2.4 * 1.5));
    const gold = g.gold, found = g.stats.gold;
    g.applyChoice(purse);
    assert.equal(g.gold, gold + purse.value);
    assert.equal(g.stats.gold, found + purse.value);
  });
});

test('a Phoenix Heart spent frees its slot: the auto-pick hands the level-ups back to their screen', () => {
  screen((g, gs, p) => {
    maxOut(g);
    // The Knight's sword evolved, and the Phoenix Heart held in another relic's place.
    p.weapons.find((w) => w.id === 'sword').evolve();
    p.passives.delete([...p.passives.keys()][0]);
    g.applyChoice({ type: 'passive', id: 'phoenix' });
    assert.ok(g.fillersOnly(), 'nothing left to offer but the fillers');
    g.autoPick = 'gold';
    levelUp(p, 1);
    gs.frame(1 / 60);
    assert.ok(gs.overlay === null && g.state === 'play' && g.pendingLevels === 0, 'a level taken unseen');
    // He falls and rises by it: the heart is spent, and the relics can be offered again.
    g.spendRelic('phoenix');
    assert.ok(!g.fillersOnly() && !g.autoReady());
    levelUp(p, 1);
    openScreen(gs);
    assert.equal(g.state, 'levelup');
    assert.ok(gs.overlay instanceof LevelUpOverlay && !gs.overlay.fillersOnly, 'its screen is back, upgrades on it');
    assert.ok(gs.overlay.choices.some((c) => c.type === 'passive' && c.isNew), 'a relic for the free slot');
    assert.equal(g.autoPick, 'gold', 'ALWAYS kept for when the build is full again');
    // And the heart itself comes back among them in its time (Game.relicOffered).
    const heart = () => g.upgradePool().some((c) => c.id === 'phoenix');
    assert.ok(!heart());
    p.level += PASSIVES.phoenix.again;
    assert.ok(heart());
  });
});

test('a chest\'s gold is the hero\'s once, opened on its screen or by a bot', () => {
  screen((g, gs) => {
    const gold = g.gold, found = g.stats.gold;
    g.state = 'chest';
    const chest = new ChestOverlay(gs, 'elite');
    assert.ok(chest.roll.gold > 0);
    assert.equal(g.gold, gold + chest.roll.gold, 'given as it is rolled');
    assert.equal(g.stats.gold, found + chest.roll.gold, 'and counted as gold found');
    for (let i = 0; i < 30; i++) chest.draw(ctx, 480, 270, 0.15);
    assert.equal(g.gold, gold + chest.roll.gold, 'showing it gives no more');
    // A bot's chest, settled as the game screen would.
    g.state = 'play';
    const d = new Driver(g, { bot: 'idle:ult=0' });
    const roll = g.rollChest;
    let rolled = null;
    g.rollChest = (kind) => (rolled = roll.call(g, kind));
    const before = g.gold;
    g.chestQueue.push('boss');
    d.settle();
    d.detach();
    assert.ok(rolled && rolled.gold > 0);
    assert.equal(g.gold, before + rolled.gold);
  });
});

// The owner's (27 October 2026): the Blessing in three kinds, Valor, Haste and Reach.
test('the Blessings of Haste and Reach: cooldowns down to their floor, area up to +100%', () => {
  screen((g, gs, p) => {
    const cd = p.cooldown, area = p.area, might = p.might;
    g.applyChoice(g.filler('haste'));
    assert.equal(p.hastes, 1);
    assert.ok(Math.abs(p.cooldown - cd * (1 + BLESSING.cooldown)) < 1e-9, `${cd} → ${p.cooldown}`);
    assert.equal(p.might, might, 'Haste gives no might');
    p.hastes = 1000;
    p.recompute();
    assert.equal(p.cooldown, 0.35, 'no lower than every cooldown\'s floor');
    g.applyChoice(g.filler('reach'));
    assert.ok(Math.abs(p.area - area * (1 + BLESSING.area)) < 1e-9);
    p.reaches = BLESSING.reachMost + 7;
    p.recompute();
    assert.ok(Math.abs(p.area - area * (1 + BLESSING.area * BLESSING.reachMost)) < 1e-9, 'counted up to its most');
    assert.ok(Math.abs(BLESSING.area * BLESSING.reachMost - 1) < 1e-9, '+100% at most');
  });
});

// A Blessing that would give nothing more (Game.blessingCapped, 27 October 2026): Haste with his
// cooldowns at their floor, Reach taken its most times. It leaves a full build's screen, a
// banished card's place and a chest, and an ALWAYS on it turns to Valor, no level spent on nothing.
test('a Blessing at its cap is offered no more, and an ALWAYS on it turns to Valor', () => {
  screen((g, gs, p) => {
    maxOut(g);
    assert.ok(!g.blessingCapped('haste') && !g.blessingCapped('reach') && !g.blessingCapped('bless'));
    p.hastes = 1000;
    p.reaches = BLESSING.reachMost;
    p.recompute();
    assert.ok(g.blessingCapped('haste') && g.blessingCapped('reach'));
    assert.ok(!g.blessingCapped('bless') && !g.blessingCapped('heal') && !g.blessingCapped('gold'));
    const shown = g.levelChoices(4);
    assert.deepEqual(shown.map((c) => c.type), ['bless', 'heal', 'gold', 'over'], 'Haste and Reach no more');
    assert.equal(g.filler('haste').type, 'bless');
    assert.equal(g.filler('reach').type, 'bless');
    assert.equal(g.redrawCard(shown), null, 'nothing capped in a banished card\'s place');
    // ALWAYS on Haste at the floor: Valor from then on, as the line over the hero and the pause menu say.
    g.autoPick = 'haste';
    g.state = 'play';
    const bless = p.blessings, hastes = p.hastes, said = sayings(g);
    g.pendingLevels = 2;
    assert.ok(g.resolveAutoLevels());
    assert.equal(p.hastes, hastes);
    assert.equal(p.blessings, bless + 2);
    assert.equal(g.autoPick, 'bless');
    assert.deepEqual(said, [`Blessing ×${bless + 2}`]);
    // And a chest gives Valor in its place.
    g.autoPick = 'reach';
    const reaches = p.reaches;
    const roll = g.rollChest('boss');
    assert.ok(roll.items.every((it) => it.type === 'bless' || it.type === 'evolve'), JSON.stringify(roll.items.map((it) => it.type)));
    assert.equal(p.reaches, reaches);
  });
});
