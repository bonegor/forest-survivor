// The loot layer on the HUD (game/loot/potion-hud.js): the belt's row over the health orb from the
// run's first potion on, the key that drinks after it, the edge markers kept off it, the touch
// flask left of pause while a potion is held, and Nanni's name over his stall (the names over gear
// on the ground are Hud.drawNames', test/hud.test.js). A run that never holds a potion draws
// nothing new, and nothing of it rolls a die.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { drawPotions, potionBox, drawPotionButton, potionRegion, drawStallLabel, tradeButton } from '../public/js/game/loot/potion-hud.js';
import { LOOT } from '../public/js/data/loot.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { textCanvas } from '../public/js/engine/font.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { SPR } from '../public/js/engine/sprites.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { rollItem } from '../public/js/shared/items.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A 1080p screen, as in the other tests of what is drawn (test/hud.test.js).
view.pxW = 1920;
view.pxH = 1080;

// A seeded run of an unkillable hero, standing still, with no spawner and no weapons, as
// test/hud.test.js plays one.
function game(fn, { hero = 'knight', mode = 's15', seed = 7 } = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(seed);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero, mode, meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    g.player.devGod = true;
    g.spawner.update = () => {};
    g.player.weapons.length = 0;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
    input.device = 'kb';
    input.pad.ps = false;
  }
}

// A 2D context that writes down every call (and every setting), in order, and does nothing.
function recorder() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (...a) => calls.push([k, ...a]),
    set: (t, k, v) => (calls.push(['=' + String(k), v]), true),
  });
  return { ctx, calls };
}

const hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
const flask = () => SPR.potion.frames[0].c;
// The belt as the run has it: seen, its places and the potions on it.
const belt = (g, held, cap = LOOT.potion.base) => Object.assign(g.loot, { seen: true, potionCap: cap, potions: held });

// The edge markers drawn in one frame: what each covers, arrow and icon (test/hud.test.js).
function markers(g, W, H, t = 0.3) {
  const { ctx, calls } = recorder();
  g.hud.drawIndicators(ctx, W, H, t);
  const boxes = [];
  for (const c of calls) {
    if (c[0] === 'translate') boxes.push([c[1] - 7, c[2] - 7, 14, 14]);
    else if (c[0] === 'drawImage') boxes.push([c[2], c[3], c[1].width, c[1].height]);
  }
  return { boxes, arrows: calls.filter((c) => c[0] === 'translate').length };
}

// Chests all round the screen, off it: a sweep of every direction, and many at random.
function chestsAround(g, W, H, n = 1500) {
  const cam = g.cam, z = cam.S / view.S, rnd = mulberry32(99);
  const at = (sx, sy) => g.pickups.push({ kind: 'chest', x: cam.x + sx / z, y: cam.y + sy / z });
  for (let d = 0; d < 360; d += 0.5) {
    const a = (d * Math.PI) / 180;
    for (const r of [0.55, 0.62, 3]) at(W / 2 + Math.cos(a) * W * r, H / 2 + Math.sin(a) * W * r);
  }
  for (let i = 0; i < n; i++) {
    const sx = -600 + rnd() * (W + 1200), sy = -400 + rnd() * (H + 800);
    if (sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8) continue;
    at(sx, sy);
  }
}

test('until the run has had a potion the HUD draws no belt and keeps no place for it', () =>
  game((g) => {
    assert.equal(g.loot.seen, false);
    const rec = recorder();
    drawPotions(rec.ctx, g.hud, 480, 270, 0);
    assert.equal(rec.calls.length, 0, 'not a call');
    assert.equal(potionBox(g, 270), null);
    const { ctx, calls } = recorder();
    g.hud.draw(ctx, 480, 270, 0);
    assert.ok(!calls.some((c) => c[0] === 'drawImage' && c[1] === flask() && c[3] === 270 - 65), 'no flask over the health orb');
  }));

test('two potions of three: a flask in each place over the health orb, the empty one at a quarter, the key after them', () =>
  game((g) => {
    belt(g, 2, LOOT.potion.most);
    const { ctx, calls } = recorder();
    drawPotions(ctx, g.hud, 480, 270, 0);
    const places = [];
    calls.forEach((c, i) => {
      if (c[0] === 'drawImage' && c[1] === flask()) places.push([c[2], c[3], calls[i - 1]?.[0] === '=globalAlpha' ? calls[i - 1][1] : null]);
    });
    assert.deepEqual(places, [[5, 205, 1], [15, 205, 1], [25, 205, 0.25]]);
    assert.ok(calls.some((c) => c[0] === 'drawImage' && c[1] === textCanvas('C', '#c0cbdc')), 'C drinks, on a keyboard');
    assert.ok(!calls.some((c) => c[0] === 'fillRect' || c[0] === 'translate'), 'images and text alone');
    assert.deepEqual(potionBox(g, 270), [4, 195, 10 * 3 + 14, 22]);
  }));

test('with the belt shown the pinned scene is as it was: five 18 x 18 cells, three arrows, and the clock alone at the top', () =>
  game((g, p) => {
    belt(g, 2, LOOT.potion.most);
    const { ctx, calls } = recorder();
    g.maxWeapons = 4;
    g.addWeapon('sword', 2);
    p.passives.set('might', 1);
    p.xp = p.xpNext / 2;
    g.shrines.length = g.crypts.length = g.pickups.length = 0;
    g.addPickup('chest', p.x + 10000, p.y);
    g.shrines.push({ x: p.x - 10000, y: p.y, type: 'fury' });
    g.crypts.push({ x: p.x, y: p.y - 10000 });
    g.hud.draw(ctx, 480, 270, 0);
    assert.equal(calls.filter((c) => c[0] === 'fillRect' && c[2] > 220 && c[3] === 18 && c[4] === 18).length, 5, 'four weapon slots and the relic');
    assert.equal(calls.filter((c) => c[0] === 'translate').length, 3, 'the chest, shrine and crypt arrows');
    assert.ok(calls.some((c) => c[0] === 'drawImage' && c[1] === flask() && c[3] === 205), 'and the belt is there');
    assert.ok(calls.some((c) => c[0] === 'drawImage' && c[1] === SPR[PASSIVES.might.icon].frames[0].c && c[3] > 220));
    const top = recorder();
    g.hud.drawTop(top.ctx, 480, 0);
    assert.equal(top.calls.filter((c) => c[0] === 'drawImage').length, 1, 'the clock alone');
    const plate = top.calls.filter((c) => c[0] === 'fillRect');
    assert.equal(plate.length, 7, 'clock backing and its pins alone');
    assert.ok(plate.every(([, x, y, w, h]) => x >= 216 && x + w <= 264 && y >= 7 && y + h <= 20), 'no counter');
  }));

test('the edge markers keep off the belt at 480, 427, 320 and 240 wide', () => {
  for (const [W, H] of [[480, 270], [427, 270], [320, 210], [240, 210]]) {
    game((g) => {
      belt(g, 2, LOOT.potion.most);
      g.shrines.length = 0;
      g.crypts.length = 0;
      chestsAround(g, W, H);
      const box = potionBox(g, H);
      const { boxes, arrows } = markers(g, W, H);
      assert.ok(arrows > 200, `${W} wide: many markers (${arrows})`);
      const bad = boxes.find((b) => hit(b, box));
      assert.ok(!bad, `${W} wide: a marker at ${bad} is on the belt (${box})`);
    });
  }
});

test('on a pad the key is the right stick pressed, RS, or R3 on a PlayStation pad; on touch none', () =>
  game((g) => {
    belt(g, 1);
    const keyDrawn = (str) => {
      const { ctx, calls } = recorder();
      drawPotions(ctx, g.hud, 480, 270, 0);
      return calls.some((c) => c[0] === 'drawImage' && c[1] === textCanvas(str, '#c0cbdc'));
    };
    input.device = 'pad';
    input.pad.ps = false;
    assert.ok(keyDrawn('RS'), 'RS');
    input.pad.ps = true;
    assert.ok(keyDrawn('R3'), 'R3');
    input.pad.ps = false;
    input.device = 'touch';
    for (const k of ['C', 'RS', 'R3']) assert.ok(!keyDrawn(k), `no ${k} on touch`);
  }));

test('the touch flask is a button only while a potion is held; pause and the map are where they were with a full belt', () => {
  const random = Math.random, bot = input.bot, ctx = document.createElement('canvas').getContext('2d');
  const was = { ctx: view.ctx, uctx: view.uctx, W: view.W, H: view.H, S: view.S };
  Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1 });
  Math.random = mulberry32(3);
  input.bot = { x: 0, y: 0 };
  const gs = new GameScreen();
  try {
    gs.enter({
      ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
      store: { profile: defaultProfile(), submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
      go() {},
    });
    const g = gs.game, p = g.player;
    p.devGod = true;
    g.loot.potions = 0;
    assert.notEqual(gs.regions(200, 260), 'potion', 'none held: no button');
    assert.equal(potionRegion(g, 200, 260, 480, 270), false);
    const none = recorder();
    drawPotionButton(none.ctx, g, 480, 270);
    assert.equal(none.calls.length, 0, 'and none drawn');
    belt(g, 1);
    assert.equal(gs.regions(200, 260), 'potion', 'one held: the flask left of pause');
    const one = recorder();
    drawPotionButton(one.ctx, g, 480, 270);
    const plates = one.calls.filter((c) => c[0] === 'fillRect');
    assert.deepEqual(plates, [['fillRect', 240 - 51, 270 - 20, 32, 18]], 'one ink plate, 32 x 18');
    belt(g, LOOT.potion.base);
    assert.equal(gs.regions(240, 265), 'pause', 'the pause button is still pause');
    g.travel = (go) => go();
    g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y });
    assert.ok(g.inCrypt, 'below ground');
    assert.equal(gs.regions(275, 260), 'map', 'the map is still the map');
    assert.equal(gs.regions(240, 265), 'pause');
  } finally {
    gs.leave();
    Math.random = random;
    input.bot = bot;
    Object.assign(view, was);
  }
});

test("Nanni's name: none without his stall in view, never a piece of gear's, his over his stall", () =>
  game((g, p) => {
    g.pickups.length = 0;
    g.pickups.push({ kind: 'chest', x: p.x + 20, y: p.y, dead: false, hold: 0 });
    for (let i = 0; i < 6; i++) {
      const item = rollItem(mulberry32(40 + i), { minute: 5 });
      g.pickups.push({ kind: 'item', x: p.x - 30 + i * 12, y: p.y + 10, z: 0, landed: true, dead: false, hold: 0, opts: { item } });
    }
    const empty = recorder();
    drawStallLabel(empty.ctx, g.hud, 480, 270);
    assert.equal(empty.calls.length, 0, 'no stall: not a call');
    g.pickups.push({ kind: 'stall', x: p.x, y: p.y - 30, dead: false, hold: 0 });
    const stall = recorder();
    drawStallLabel(stall.ctx, g.hud, 480, 270);
    assert.ok(stall.calls.some((c) => c[0] === 'drawImage' && c[1] === textCanvas("Nanni's stall", '#feae34')), 'Nanni over his stall');
    assert.equal(stall.calls.length, 1, 'his name alone');
  }));

test('standing on the merchant never puts his bare name over the hero', () =>
  game((g, p) => {
    const pk = { kind: 'stall', x: p.x, y: p.y, tradeAt: g.clock };
    g.pickups = [pk];
    g.stall = { pk, until: g.time + 30 };
    g.banners.length = 0;
    for (const device of ['touch', 'kb', 'mouse', 'pad']) {
      input.device = device;
      const { ctx, calls } = recorder();
      drawStallLabel(ctx, g.hud, 480, 270);
      const button = tradeButton(g, 480, 270);
      assert.match(button.text, /trade/i, device);
      // The touch action sits away from the stall. Everywhere else the
      // action itself names the trader, with no second label underneath.
      if (device === 'touch') {
        assert.equal(calls.length, 1);
        assert.equal(calls[0][1], textCanvas("Nanni's stall", '#feae34'));
      } else {
        assert.match(button.text, /Nanni/);
        assert.equal(calls.length, 0, device);
      }
    }
  }));

test('Nanni’s name yields to notices at the stall and returns as soon as the space clears', () =>
  game((g) => {
    const W = 480, H = 270, z = g.cam.S / view.S;
    g.pickups.length = g.banners.length = 0;
    const pk = { kind: 'stall', x: g.cam.x + W / (2 * z), y: 0 };
    g.pickups.push(pk);
    const visible = (y) => {
      pk.y = g.cam.y + y / z + 31 + 9 / z;
      const { ctx, calls } = recorder();
      drawStallLabel(ctx, g.hud, W, H);
      return calls.some(c => c[0] === 'drawImage' && c[1] === textCanvas("Nanni's stall", '#feae34'));
    };
    g.banner('A merchant', 'Gold buys what he carries', '#feae34', 5);
    const notice = g.hud.layoutBanners(W, H)[0].y;
    assert.ok(!visible(notice));
    g.stir = { t: .6, words: 'Something stirs beneath the snows...' };
    const warning = g.hud.stirLineY(H);
    assert.ok(!visible(warning));
    pk.x += W / (3 * z);
    assert.ok(visible(warning), 'away from the words');
    pk.x -= W / (3 * z);
    g.stir = null;
    g.banners.length = 0;
    g.hud.layoutBanners(W, H);
    assert.ok(visible(notice) && visible(warning));
  }));

test('none of the five draws or asks a die', () =>
  game((g, p) => {
    belt(g, 1, LOOT.potion.most);
    g.loot.drinkAt = g.clock;
    g.loot.healed = 30;
    g.pickups.length = 0;
    for (let i = 0; i < 3; i++) {
      g.pickups.push({ kind: 'item', x: p.x + i * 10, y: p.y + 10, z: 0, dead: false, hold: 0, opts: { item: rollItem(mulberry32(60 + i), { minute: 3 }) } });
    }
    g.pickups.push({ kind: 'stall', x: p.x, y: p.y - 30, dead: false, hold: 0 });
    const { ctx } = recorder();
    const random = Math.random;
    Math.random = () => { throw new Error('the HUD must not roll the run\'s dice'); };
    try {
      drawPotions(ctx, g.hud, 480, 270, 0.2);
      potionBox(g, 270);
      drawPotionButton(ctx, g, 480, 270);
      potionRegion(g, 200, 260, 480, 270);
      drawStallLabel(ctx, g.hud, 480, 270);
    } finally {
      Math.random = random;
    }
  }));
