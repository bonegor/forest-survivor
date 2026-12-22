// Touch in a run. While playing, a finger steers (the virtual stick), a second one strikes, and the
// pause button and the fury orb are buttons; with a screen up over the game (level-up, chest, gear,
// pause, results) a touch is only a tap on it, and fingers already down as it opened let go: the
// steering finger stops steering, and neither its lift nor a striking finger's is a click.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { GameScreen, LevelUpOverlay, PauseOverlay, LEVELUP_DELAY } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input, initInput } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
// The canvas fills a 480×270 page at scale 1: a touch's page position is its UI position.
const rect = () => ({ left: 0, top: 0, width: 480, height: 270 });
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270, canvas: { getBoundingClientRect: rect } });

// The input layer's own touch handlers, on a stand-in canvas (and a window for the keys).
const on = {};
const hadWindow = 'window' in globalThis;
if (!hadWindow) globalThis.window = { addEventListener() {} };
initInput({ addEventListener: (type, fn) => { on[type] = fn; }, focus() {} });
if (!hadWindow) delete globalThis.window;
const touch = (type, id, x, y) => on[type]({ preventDefault() {}, changedTouches: [{ identifier: id, clientX: x, clientY: y }] });

const frame = (gs) => {
  gs.frame(1 / 60);
  input.endFrame();
};
const levelUp = (p) => p.addXp((p.xpNext - p.xp) / p.growth / 1.1 + 0.01);
const centre = (gs, id) => {
  const it = gs.app.ui.items.find((i) => i.id === id);
  assert.ok(it, `${id} is on screen`);
  return [it.x + it.w / 2, it.y + it.h / 2];
};

// A Veteran run on a game screen of its own, as the trial screen starts one.
function run(fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(3);
  input.bot = null;
  const gs = new GameScreen();
  try {
    const store = { profile: defaultProfile(), submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) };
    gs.enter({ ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' }, store });
    gs.game.player.devGod = true;
    frame(gs);
    return fn(gs, gs.game, gs.game.player);
  } finally {
    gs.leave();
    input.releaseTouches();
    input.endFrame();
    input.bot = bot;
    Math.random = random;
  }
}

// Plays until the level-up screen is up (after the beam's lead-in, Game MOMENT.levelup) and, unless
// told not to, past its first moments (LEVELUP_DELAY), when no card can be taken.
function openLevelUp(gs, p, past = true) {
  levelUp(p);
  for (let f = 0; f < 30 && !gs.overlay; f++) frame(gs);
  assert.ok(gs.overlay instanceof LevelUpOverlay);
  while (past && gs.overlay.t < LEVELUP_DELAY + 0.05) frame(gs);
  return gs.overlay;
}

test('in play a finger steers, a second one strikes, and the pause button pauses', () => {
  run((gs, g) => {
    touch('touchstart', 1, 200, 150);
    assert.ok(input.stick.active, 'the finger is the stick');
    touch('touchmove', 1, 230, 150);
    assert.ok(input.axis().x > 0.9, 'dragged right, the hero walks right');
    touch('touchstart', 2, 100, 100);
    assert.ok(input.pressed('strike'), 'a second finger strikes');
    touch('touchend', 2, 100, 100);
    touch('touchend', 1, 230, 150);
    assert.ok(!input.stick.active);
    input.endFrame();
    touch('touchstart', 3, 240, 265);
    touch('touchend', 3, 240, 265);
    frame(gs);
    assert.equal(g.state, 'paused', 'the ⏸ button');
  });
});

test('the crypt MAP touch button opens and closes the map without steering or striking', () => run((gs, g) => {
  g.travel = go => go();
  g.enterCrypt({ key: '1,0', depth: 1 });
  frame(gs);
  assert.equal(g.showMap, false);
  assert.equal(g.inCrypt.mapHintSeen, false);
  for (const open of [true, false]) {
    touch('touchstart', 81, 275, 260);
    assert.equal(input.stick.active, false, 'MAP is a button, not the joystick');
    assert.equal(input.pressed('strike'), false, 'opening the map does not attack');
    touch('touchend', 81, 275, 260);
    frame(gs);
    assert.equal(g.showMap, open);
  }
  assert.equal(g.inCrypt.mapHintSeen, true, 'opening the map dismisses entry instructions for this visit');
  assert.equal(g.hud.mapHint(), null);
}));

test('with the level-up screen up, a tap takes the card tapped, and play has the stick back', () => {
  run((gs, g, p) => {
    const lv = openLevelUp(gs, p);
    assert.ok(!input.joystickEnabled && !input.touchRegions, 'no stick and no touch buttons under it');
    const picked = [], choose = lv.choose;
    lv.choose = function (i, a) {
      picked.push(i);
      return choose.call(this, i, a);
    };
    const [x, y] = centre(gs, 'c1');
    touch('touchstart', 1, x, y);
    assert.ok(!input.stick.active, 'the touch is no stick');
    touch('touchstart', 2, 20, 20);
    assert.ok(!input.pressed('strike'), 'nor is a second finger a strike');
    touch('touchend', 2, 20, 20);
    touch('touchend', 1, x, y);
    frame(gs);
    assert.deepEqual(picked, [1], 'the card tapped is taken');
    assert.ok(gs.overlay === null);
    assert.equal(g.state, 'play');
    assert.ok(input.joystickEnabled && input.touchRegions, 'in play again: the stick and the touch buttons');
    touch('touchstart', 3, x, y);
    assert.ok(input.stick.active, 'the same touch now steers');
    touch('touchend', 3, x, y);
  });
});

test("a tap on a card in the screen's first moments focuses it and takes nothing, now or later", () => {
  run((gs, g, p) => {
    const lv = openLevelUp(gs, p, false);
    frame(gs);
    assert.ok(lv.t < LEVELUP_DELAY);
    const [x, y] = centre(gs, 'c2');
    touch('touchstart', 1, x, y);
    touch('touchend', 1, x, y);
    frame(gs);
    assert.equal(gs.app.ui.focusId, 'c2', 'the card tapped is in focus');
    assert.equal(g.pendingLevels, 1, 'not taken');
    while (lv.t < LEVELUP_DELAY + 0.05) frame(gs);
    assert.equal(g.pendingLevels, 1, 'nor kept for later');
    touch('touchstart', 2, x, y);
    touch('touchend', 2, x, y);
    frame(gs);
    assert.equal(g.pendingLevels, 0, 'a tap after them takes it');
  });
});

test('cancelling a touch or swiping across cards never buys the card under the release', () => {
  run((gs, g, p) => {
    openLevelUp(gs, p);
    const [x0, y0] = centre(gs, 'c0'), [x1, y1] = centre(gs, 'c1');
    touch('touchstart', 1, x0, y0);
    touch('touchcancel', 1, x0, y0);
    frame(gs);
    assert.equal(g.pendingLevels, 1);
    touch('touchstart', 2, x0, y0);
    touch('touchmove', 2, x1, y1);
    touch('touchend', 2, x1, y1);
    frame(gs);
    assert.equal(g.pendingLevels, 1);
    touch('touchstart', 3, x1, y1);
    touch('touchend', 3, x1, y1);
    frame(gs);
    assert.equal(g.pendingLevels, 0);
  });
});

test('REROLL, over the pause button, rerolls under the level-up screen rather than being the pause button', () => {
  run((gs, g, p) => {
    p.rerolls = 2;
    const lv = openLevelUp(gs, p);
    const before = lv.choices;
    const [x, y] = centre(gs, 'reroll');
    touch('touchstart', 1, x, y);
    assert.ok(!input.pressed('pause'));
    touch('touchend', 1, x, y);
    frame(gs);
    assert.equal(p.rerolls, 1, 'rerolled');
    assert.notEqual(lv.choices, before);
    assert.ok(gs.overlay === lv, 'still choosing');
    assert.equal(g.state, 'levelup');
  });
});

test('fingers down as a screen opens let go: no steering on, and their lift is no click', () => {
  run((gs, g, p) => {
    touch('touchstart', 1, 240, 150);
    touch('touchmove', 1, 250, 150);
    touch('touchstart', 2, 100, 100); // and a strike, held
    assert.ok(input.stick.active);
    const lv = openLevelUp(gs, p);
    assert.ok(!input.stick.active, 'the stick let go');
    assert.deepEqual(input.axis(), { x: 0, y: 0 });
    // Both fingers lift on a card, past the screen's lock.
    const [x, y] = centre(gs, 'c0');
    touch('touchmove', 1, x, y);
    touch('touchmove', 2, x, y);
    touch('touchend', 1, x, y);
    touch('touchend', 2, x, y);
    assert.ok(!input.mouse.clicked, 'no click from either');
    frame(gs);
    assert.ok(gs.overlay === lv, 'no card taken');
    assert.equal(g.pendingLevels, 1);
  });
});

test('a steering thumb held through a level-up steers again once play is back, and no other finger is taken (L8-01)', () => {
  run((gs, g, p) => {
    touch('touchstart', 1, 240, 150);
    touch('touchmove', 1, 250, 150);
    openLevelUp(gs, p);
    assert.ok(!input.stick.active, 'the stick let go under the screen');
    // Another finger takes a card; the thumb stays down.
    const [x, y] = centre(gs, 'c0');
    touch('touchstart', 2, x, y);
    touch('touchend', 2, x, y);
    frame(gs);
    assert.ok(gs.overlay === null && g.state === 'play');
    touch('touchmove', 9, 300, 150); // a finger the game never saw down is not adopted
    assert.ok(!input.stick.active);
    touch('touchmove', 1, 230, 150);
    assert.ok(input.stick.active && input.stick.id === 1, 'the held thumb is the stick again');
    touch('touchmove', 1, 200, 150);
    assert.ok(input.axis().x < -0.9, 'and steers');
    touch('touchend', 1, 200, 150);
    assert.equal(input.stick.lost, -1);
  });
});

test('a second finger held in play strikes for as long as it stays down (L8-05)', () => {
  run(() => {
    touch('touchstart', 1, 200, 150);
    touch('touchstart', 2, 100, 100);
    input.endFrame();
    assert.ok(!input.pressed('strike') && input.down('strike'), 'held, it keeps striking');
    touch('touchend', 2, 100, 100);
    assert.ok(!input.down('strike'), 'lifted, it stops');
    touch('touchend', 1, 200, 150);
  });
});

test('a run left behind (focus lost, tab hidden) pauses under the PAUSED panel', () => {
  run((gs, g) => {
    input.away = true;
    frame(gs);
    assert.equal(g.state, 'paused');
    assert.ok(gs.overlay instanceof PauseOverlay);
  });
});

// MX-12 of the 22 November 2026 review: on a phone a 13-high row is some 17 CSS pixels, under a
// thumb. A tap that lands on no widget goes to the nearest small one within TAP_SLOP (ui.js), on
// the next frame, if it still stands where it stood; the pause's four buttons and the oath list
// stand taller on a touch screen.
const tapUI = (ui, items, x, y, device = 'touch') => {
  input.device = device;
  Object.assign(input.mouse, { x, y, clicked: true });
  const fired = [];
  for (let f = 0; f < 3; f++) {
    ui.begin(1 / 60);
    for (const [id, ix, iy, w, h, o] of typeof items === 'function' ? items(f) : items) if (ui.item(id, ix, iy, w, h, o)) fired.push([f, id]);
    ui.end();
    input.mouse.clicked = false;
  }
  return fired;
};

test('a tap just beside a small button presses it on the next frame, once; a mouse click there does nothing', () => {
  const device = input.device;
  try {
    const rows = [['a', 10, 10, 110, 13], ['b', 10, 28, 110, 13]];
    let ui = new UI();
    assert.deepEqual(tapUI(ui, rows, 50, 25), [[1, 'a']], '2 px under A (3 above B): A, on the next frame, once');
    assert.equal(ui.focusId, 'a');
    assert.deepEqual(tapUI(new UI(), rows, 50, 25, 'mouse'), [], 'a mouse click in the gap is nothing');
    assert.deepEqual(tapUI(new UI(), [rows[0]], 50, 10 + 13 + 6), [], 'beyond TAP_SLOP: nothing');
    assert.deepEqual(tapUI(new UI(), [['a', 10, 10, 110, 13, { disabled: true }]], 50, 25), [], 'not a disabled one');
    assert.deepEqual(tapUI(new UI(), [['a', 10, 10, 110, 13, { noMouse: true }]], 50, 25), [], 'nor one the pointer leaves be');
    assert.deepEqual(tapUI(new UI(), [['card', 10, 10, 110, 72]], 50, 84), [], 'nor a finger-sized one (a level-up card)');
    assert.deepEqual(tapUI(new UI(), (f) => [['a', 10, f ? 40 : 10, 110, 13]], 50, 25), [], 'nor one that moved before the next frame');
    ui = new UI();
    ui.lock(1);
    assert.deepEqual(tapUI(ui, rows, 50, 25), [], 'nor while the screen is locked');
  } finally {
    input.device = device;
    Object.assign(input.mouse, { x: -1, y: -1, clicked: false });
  }
});

test('touch pause keeps the controls on screen, enlarges them on tall displays and honors the tap margin on short ones', () => {
  const device = input.device;
  try {
    for (const [W, H, height] of [[480, 270, 17], [293, 633, 31], [633, 293, 17], [252, 480, 23], [390, 740, 31]]) {
      Object.assign(view, { W, H, pxW: W, pxH: H });
      run((gs, g) => {
        input.device = 'touch';
        gs.pause(true);
        for (let f = 0; f < 30; f++) frame(gs);
        const [resume, music, opts, quit] = ['resume', 'music', 'opts', 'quit'].map((id) => gs.app.ui.items.find((i) => i.id === id));
        for (const b of [resume, music, opts, quit]) assert.equal(b.h, height, `${W}x${H}: ${b.id} size`);
        assert.deepEqual([music.y - resume.y, opts.y - music.y, quit.y - opts.y], Array(3).fill(height + 7));
        assert.ok(quit.y + quit.h <= H - 7, `${W}x${H}: QUIT on the screen`);
        Object.assign(input.mouse, { x: resume.x + 20, y: resume.y + resume.h + (height < 24 ? 3 : -1), clicked: true });
        input.device = 'touch';
        frame(gs);
        frame(gs);
        assert.equal(g.state, 'play', `${W}x${H}: the tap near the bottom of RESUME resumed`);
      });
    }
    Object.assign(view, { W: 480, H: 270, pxW: 480, pxH: 270 });
    run((gs) => {
      input.device = 'kb';
      gs.pause(true);
      for (let f = 0; f < 30; f++) frame(gs);
      const [resume, music] = ['resume', 'music'].map((id) => gs.app.ui.items.find((i) => i.id === id));
      assert.deepEqual([resume.h, music.y - resume.y], [13, 18], 'keys and mouse: as they were');
    });
  } finally {
    Object.assign(view, { W: 480, H: 270, pxW: 480, pxH: 270 });
    input.device = device;
    Object.assign(input.mouse, { x: -1, y: -1, clicked: false });
  }
});

test('the oath list on a touch screen: rows 17 high at 19 where the screen has the room, else as they were', async () => {
  const { OathPicker } = await import('../public/js/ui/oath-picker.js');
  const device = input.device;
  try {
    for (const [dev, H, h, pitch] of [['touch', 633, 17, 19], ['touch', 270, 13, 15], ['kb', 633, 13, 15]]) {
      input.device = dev;
      const ui = new UI(), picker = new OathPicker();
      picker.open = true;
      ui.begin(1 / 60);
      picker.drawMenu(ctx, ui, 293, H, [], 0, () => {});
      const rows = ui.items.filter((i) => i.id.startsWith('oath_') && i.id !== 'oath_done'), done = ui.items.find((i) => i.id === 'oath_done');
      assert.ok(rows.every((r) => r.h === h), `${dev} at ${H}: rows ${h} high`);
      assert.equal(rows[1].y - rows[0].y, pitch);
      assert.ok(done.y + done.h <= H - 4, `${dev} at ${H}: DONE inside the panel`);
    }
  } finally {
    input.device = device;
  }
});

// HR-8 (22 November 2026): on touch the pause button is a bigger target, down to the screen's foot,
// between the steering stick's ground and the crypt's MAP button, clear of the plates over it; and a
// small health bar stands at the top left, clear of the thumb on the orb's corner.
test('the pause target on touch: 35 by 25 at the foot, short of MAP and of the plates', () => run((gs, g) => {
  assert.equal(gs.regions(240 - 17, 266), 'pause');
  assert.equal(gs.regions(240 + 17, 266), 'pause');
  assert.equal(gs.regions(240 + 18, 266), null, 'its right edge');
  assert.equal(gs.regions(240, 244), null, "the plates' foot above it");
  assert.equal(gs.regions(240, 247), 'pause');
  g.inCrypt = { key: 'touch-test' };
  assert.equal(gs.regions(240 + 19, 266), 'map', 'MAP right beside it');
  g.inCrypt = null;
}));

test('on touch a small health bar stands at the top left; with keys or a pad none', () => run((gs, g) => {
  const device = input.device;
  const drawn = () => {
    const calls = [];
    const rec = new Proxy({}, { get: (t, k) => (...a) => calls.push([k, ...a]), set: (t, k, v) => (calls.push(['=' + String(k), v]), true) });
    g.hud.draw(rec, 480, 270, 0);
    return calls.some((c) => c[0] === 'fillRect' && c[1] === 3 && c[2] === 9 && c[3] === 68 && c[4] === 10);
  };
  try {
    input.device = 'touch';
    assert.ok(drawn(), 'its frame at the top left');
    input.device = 'keyboard';
    assert.ok(!drawn());
  } finally {
    input.device = device;
  }
}));
