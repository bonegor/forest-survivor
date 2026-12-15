// A level-up card taken goes into the build where it is seen (the review of 22 November 2026, CB-3
// and AN-2, ui/taken.js): its icon flies to its cell on the WEAPONS or POWERS plate, which lights
// for a moment, and as the screen closes a beam and a ring in its colour rise round the hero. No
// wait is added, no dice are rolled, and a card taken with no frame drawn (the tests', the bots')
// shows nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { GameScreen, LevelUpOverlay, PauseOverlay, ChestOverlay } from '../public/js/ui/gamescreen.js';
import { TAKEN, takenCell, drawTaken } from '../public/js/ui/taken.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { SLOT_LIT } from '../public/js/game/hud.js';
import { Beam, Ring } from '../public/js/game/effects.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// A seeded run on the game screen: an unkillable Knight standing still, no spawner.
function run(fn, seed = 5) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  input.bot = { x: 0, y: 0 };
  const app = {
    ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    store: { profile: defaultProfile(), submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
    go() {},
  };
  const gs = new GameScreen();
  try {
    gs.enter(app);
    const g = gs.game;
    g.player.devGod = true;
    g.spawner.update = () => {};
    return fn(gs, g, app);
  } finally {
    gs.leave();
    Math.random = random;
    input.bot = bot;
  }
}

const frame = (gs, n = 1) => {
  for (let i = 0; i < n; i++) {
    gs.frame(1 / 60);
    input.endFrame();
  }
};

// The level-up screen opened and drawn once, dealing these cards; `levels` waiting.
function deal(gs, g, cards, levels = 1) {
  g.levelChoices = () => cards.map((c) => ({ ...c }));
  g.pendingLevels = levels;
  frame(gs);
  assert.ok(gs.overlay instanceof LevelUpOverlay, 'the cards are up');
  assert.equal(gs.overlay.rects.length, cards.length, 'and drawn');
  return gs.overlay;
}

const count = (g, Kind) => g.effects.filter((fx) => fx instanceof Kind).length;

test('a card taken flies to its own cell: a weapon to WEAPONS, a relic or a Blessing to POWERS; gold and a heal to none', () =>
  run((gs, g) => {
    frame(gs, 3);
    g.addWeapon('axe');
    let o = deal(gs, g, [{ type: 'weapon', id: 'axe', level: 2 }]);
    o.choose(0);
    assert.deepEqual(gs.took.cell, { row: 'w', i: 1 }, "the axe's cell, second on the plate");
    assert.equal(gs.took.icon, 'i_axe');
    frame(gs, 40);
    o = deal(gs, g, [{ type: 'passive', id: 'might', level: 1, isNew: true }]);
    o.choose(0);
    assert.deepEqual(gs.took.cell, { row: 'r', i: 0 });
    assert.ok(gs.took.pitch > 1, 'a NEW one lands a note higher');
    frame(gs, 40);
    o = deal(gs, g, [{ type: 'bless', level: 1 }]);
    o.choose(0);
    assert.equal(gs.took.cell.row, 'r', 'a Blessing has its cell among the powers');
    assert.deepEqual(gs.took.cell, takenCell(g, { type: 'bless' }));
    frame(gs, 40);
    o = deal(gs, g, [{ type: 'heal', value: 0.35 }]);
    o.choose(0);
    assert.deepEqual(gs.took?.cell, takenCell(g, { type: 'bless' }), 'Valor at full health flies to POWERS');
    frame(gs, 40);
    g.player.hp -= 10;
    for (const c of [{ type: 'gold', value: 30 }, { type: 'heal', value: 0.35 }]) {
      o = deal(gs, g, [c]);
      o.choose(0);
      assert.ok(!gs.took, `${c.type}: no flight`);
      frame(gs, 2);
    }
  }));

test('the screen closes as ever; on closing, one beam and one ring in the card\'s colour; a chain adds none until its end', () =>
  run((gs, g) => {
    frame(gs, 3);
    let o = deal(gs, g, [{ type: 'weapon', id: 'sword', level: 2 }, { type: 'weapon', id: 'sword', level: 2 }], 2);
    const beams = count(g, Beam), rings = count(g, Ring);
    assert.equal(o.choose(0), null, 'a chain goes on');
    assert.equal(count(g, Beam), beams, 'no beam under the next cards');
    assert.equal(count(g, Ring), rings);
    assert.ok(gs.took, 'the icon flies over the next cards');
    frame(gs);
    assert.equal(o.choose(0), 'close');
    assert.equal(count(g, Beam), beams + 1, 'one beam as it closes');
    assert.equal(count(g, Ring), rings + 1, 'and one ring');
    const beam = g.effects.filter((fx) => fx instanceof Beam).at(-1);
    assert.equal(beam.color, '#c0cbdc', "a weapon rank's colour");
    assert.equal(beam.x, g.player.x);
  }));

test('a card taken with no frame drawn shows nothing and adds nothing', () =>
  run((gs, g) => {
    frame(gs, 3);
    g.pendingLevels = 1;
    g.state = 'levelup';
    const o = new LevelUpOverlay(gs), beams = count(g, Beam);
    gs.took = null;
    assert.equal(o.choose(0), 'close');
    assert.equal(gs.took, null);
    assert.equal(count(g, Beam), beams);
  }));

test('the flight and its light roll no dice and are gone after TAKEN.fly + SLOT_LIT', () =>
  run((gs, g) => {
    frame(gs, 3);
    deal(gs, g, [{ type: 'weapon', id: 'sword', level: 2 }]).choose(0);
    const k = gs.took;
    assert.ok(k, 'flying');
    frame(gs);
    assert.equal(gs.took, k, 'drawn by the game screen');
    frame(gs, Math.ceil(TAKEN.fly * 60));
    assert.ok(k.landed, 'landed on its cell');
    assert.equal(gs.took, k, 'its cell still lit');
    frame(gs, Math.ceil(SLOT_LIT * 60));
    assert.equal(gs.took, null, 'gone');
    // Flown again by hand, frame by frame, counting the dice.
    deal(gs, g, [{ type: 'weapon', id: 'sword', level: 3 }]).choose(0);
    const again = gs.took, seeded = Math.random;
    gs.took = null;
    let rolls = 0, frames = 0;
    Math.random = () => (rolls++, seeded());
    try {
      while (drawTaken(ctx, 480, 270, 1 / 60, again, ChestOverlay.prototype.litCell)) frames++;
    } finally {
      Math.random = seeded;
    }
    assert.equal(rolls, 0, 'not one roll of the dice');
    assert.ok(Math.abs(frames / 60 - (TAKEN.fly + SLOT_LIT)) < 0.05, `${frames} frames`);
  }));

test('the pause opening drops it at once', () =>
  run((gs, g) => {
    frame(gs, 3);
    deal(gs, g, [{ type: 'weapon', id: 'sword', level: 2 }]).choose(0);
    frame(gs);
    assert.ok(gs.took);
    gs.pause();
    assert.ok(gs.overlay instanceof PauseOverlay);
    frame(gs);
    assert.equal(gs.took, null);
  }));
