// The village between runs (the loot layer's round 2, 28 November 2026): the hero chosen in the hero
// menu walks a small walled town up to Nanni, Kessa and the stash chest, and out by the gate to the
// trial screen. Pinned here as the player meets it: he walks on his own sheet and a standing hero
// never turns; the walls, the buildings and the counters keep him out, and every place is reachable
// from both spawns; Enter talks and Space, E and Q do nothing; the gate sets out by Enter or by
// walking out of town on any side, never while a trade is saving; Esc goes back to the
// hero menu with the flag the village was entered with; I opens and closes the stash; a panel closed
// by Esc, LEAVE or I never also acts on the village, a stop's button tapped twice leaves its panel
// up, and under a panel the hero stands; the mouse's BACK and STASH buttons and its walk to someone;
// the touch buttons and the prompt inside the screen's insets; every place's sign, clear of the
// others and of the stops' buttons; no hero stands twice; the hero is drawn last; nothing rolls a
// die; the menu's music plays on; every panel fits every screen size. The store's calls are stubs
// that never answer: no trade is made.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/headless.mjs';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { SPR } from '../public/js/engine/sprites.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { rollItem } from '../public/js/shared/items.js';
import { musicState, playMusic } from '../public/js/engine/audio.js';
import { UPGRADES, defaultProfile, manageInventory } from '../public/js/shared/profile.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { VILLAGE, VT } from '../public/js/game/village.js';
import { VillageScreen } from '../public/js/ui/village.js';
import { villageLayout } from '../public/js/ui/village-layout.js';
import { UI } from '../public/js/ui/ui.js';

const world = document.createElement('canvas').getContext('2d');
const hud = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx: world, uctx: hud, W: 480, H: 270, S: 1, pxW: 480, pxH: 270, safe: { left: 0, right: 0, bottom: 0 } });
// The first visit's welcome is remembered in the settings, which are saved to the browser.
const saved = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: (key) => saved.delete(key),
} });

const MX = VILLAGE.mx, MY = VILLAGE.my;
const DT = 1 / 60;

// The app as main.js hands it to a screen: a store whose trades never answer (a save still running),
// and a go that writes down where the screen sent the player, and with what.
function villageApp({ heroes = ['knight'], hero = heroes[0], gold = 0, settings = { villageSeen: true } } = {}) {
  const profile = defaultProfile();
  profile.heroes = [...heroes];
  profile.gold = gold;
  return {
    ui: new UI(), audioUnlocked: true, settings, choice: { hero }, screenName: 'village', visits: [],
    store: { profile, villageTrade: () => new Promise(() => {}), manageInventory: () => new Promise(() => {}) },
    go(name, params = {}) {
      this.screenName = name;
      this.visits.push([name, params]);
    },
  };
}

function openVillage(o = {}, params = {}) {
  const app = villageApp(o), s = new VillageScreen();
  s.enter(app, params);
  return { app, s };
}

// Frames of the village, each closed as main.js closes one.
function step(s, n = 1) {
  for (let i = 0; i < n; i++) {
    try {
      s.frame(DT);
    } finally {
      input.endFrame();
    }
  }
}

function press(s, code) {
  input.justDown.add(code);
  step(s);
}

const zone = (s, id) => s.village.zones.find((z) => z.id === id);

// The hero set down on a zone's centre, the camera on him, and a frame for the screen to see where
// he stands.
function standIn(s, id) {
  const z = zone(s, id), p = s.figure.player;
  Object.assign(p, { x: z.x, y: z.y, vx: 0, vy: 0 });
  s.syncCam(0, true);
  step(s);
  assert.equal(s.near?.id, id, `standing in ${id}'s zone`);
}

// Everything the tests change of the input and the view, put back.
function restore() {
  input.bot = null;
  input.device = 'kb';
  input.endFrame();
  Object.assign(input.mouse, { x: -1, y: -1, down: false, clicked: false, moved: false });
  Object.assign(view, { ctx: world, uctx: hud, W: 480, H: 270, pxW: 480, pxH: 270, safe: { left: 0, right: 0, bottom: 0 } });
}

const inCell = (v, p) => v.blocked(Math.floor(p.x / VT), Math.floor(p.y / VT));

test('the village sets the touch stick and Space aside while it is up, and leaving gives them back', () => {
  input.joystickEnabled = false;
  input.touchRegions = null;
  const { app, s } = openVillage();
  try {
    assert.equal(app.ui.noSpace, true, 'Space presses nothing here');
    assert.equal(input.joystickEnabled, true, 'a finger steers');
    assert.equal(typeof input.touchRegions, 'function', 'the touch buttons answer');
    step(s);
  } finally {
    s.leave();
    restore();
  }
  assert.equal(app.ui.noSpace, false);
  assert.equal(input.joystickEnabled, false);
  assert.equal(input.touchRegions, null);
  assert.equal(input.stick.active, false);
});

test('the menu piece plays on in the village, a piece the music manifest ships', () => {
  playMusic('results');
  const { s } = openVillage();
  try {
    assert.equal(musicState().requestedPiece, VILLAGE.music);
    const tracks = JSON.parse(readFileSync(new URL('../public/audio/music/tracks.json', import.meta.url), 'utf8'));
    assert.ok(tracks[VILLAGE.music], `${VILLAGE.music} is in tracks.json`);
  } finally {
    s.leave();
    restore();
  }
});

test('a first visit ever says what the village is for, once, and remembers it in the settings', () => {
  saved.clear();
  const { app, s } = openVillage({ settings: {} });
  try {
    assert.ok(s.welcome > 0, 'the welcome shows');
    assert.equal(app.settings.villageSeen, true);
    assert.ok(saved.size > 0, 'the settings are saved');
    s.leave();
    s.enter(app, {});
    assert.equal(s.welcome, 0, 'not on the next visit');
  } finally {
    s.leave();
    restore();
  }
});

test('a hero not recruited is sent to the hero menu to choose one', () => {
  const app = villageApp({ heroes: ['knight'], hero: 'archer' });
  new VillageScreen().enter(app, {});
  assert.deepEqual(app.visits, [['hero', {}]]);
});

test('the hero starts in the market square or returns along the east road, clear of the service zones', () => {
  for (const atGate of [false, true]) {
    const { s } = openVillage({}, { atGate });
    try {
      const p = s.figure.player, at = atGate ? { x: VILLAGE.w - 76, y: 160, face: -1 } : { x: 248, y: 172, face: 1 };
      assert.deepEqual([p.x, p.y, p.face], [at.x + MX, at.y + MY, at.face]);
      step(s, 30);
      assert.equal(s.near, null, 'nothing opens by itself');
      assert.equal(s.panel, null);
      assert.equal(p.face, at.face, 'standing, he never turns');
    } finally {
      s.leave();
      restore();
    }
  }
});

test('he walks on his own walk sheet, turns only by a sideways press, and a standing hero never turns', () => {
  const { s } = openVillage();
  try {
    const p = s.figure.player, spr = SPR[p.hero.sprite], x0 = p.x;
    input.bot = { x: 1, y: 0 };
    step(s, 30);
    assert.ok(p.x > x0 + 10, 'he walks right');
    assert.equal(p.walking, true);
    assert.equal(p.face, 1);
    assert.ok(spr.walk?.length, 'his sheet has a walk');
    assert.ok(spr.walk.includes(spr.frames.indexOf(p._rect[4])), 'drawn in a frame of his walk');
    input.bot = { x: -1, y: 0 };
    step(s, 12);
    assert.equal(p.face, -1, 'a press left turns him');
    for (const [x, y] of [[0, -1], [0, 1], [0, 0]]) {
      input.bot = { x, y };
      step(s, 20);
      assert.equal(p.face, -1, `still facing left after (${x}, ${y})`);
    }
    assert.equal(p.walking, false, 'he stands');
  } finally {
    s.leave();
    restore();
  }
});

test('ordinary movement and collisions keep feet clear of walls and shops until a departure starts', () => {
  const { app, s } = openVillage();
  const v = s.village;
  try {
    const shut = [[272, 244, 'the firepit'], [128, 90, "Nanni's counter"], [416, 90, "Kessa's table"],
      [64, 210, 'the well'], [220, 92, 'the forge'], [56, 71, 'the pavilion'], [320, 95, 'the chest'],
      [200, 4, 'the north palisade'], [4, 225, 'the west palisade'], [300, VILLAGE.h - 4, 'the south palisade'],
      [VILLAGE.w - 4, 100, 'the east palisade'], [-40, 160, 'the wood'], [VILLAGE.w + 44, 160, 'beyond the gate'],
      [204, -40, 'north wood'], [204, VILLAGE.h + 36, 'south wood']];
    for (const [x, y, what] of shut) assert.equal(v.open(x + MX, y + MY), false, `${what} is shut`);
    for (const z of v.zones) assert.ok(v.open(z.x, z.y), `${z.id}'s zone is open ground`);
    for (const atGate of [false, true]) {
      const sp = v.spawn(atGate);
      assert.ok(v.open(sp.x, sp.y), 'a spawn is open ground');
    }
    const p = s.figure.player;
    for (const [x, y, n] of [[0, -1, 60], [-1, 0, 90], [0, 1, 60], [1, 0, 400], [0, -1, 400], [-1, 0, 400], [0, 1, 200]]) {
      input.bot = { x, y };
      for (let f = 0; f < n; f++) {
        // Exercise collision alone. The departure animation deliberately crosses the fence.
        s.steer(DT, false);
        assert.ok(!inCell(v, p), `never in a blocked cell (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
        assert.ok(p.x > MX && p.x < MX + VILLAGE.w && p.y > MY && p.y < MY + VILLAGE.h, 'never out of the town');
      }
    }
    assert.equal(app.screenName, 'village');
  } finally {
    s.leave();
    restore();
  }
});

// The cells a body of the hero's size can stand on, reached from (x, y) by whole cells; and the zones
// whose circles hold one of them. The hero's body (radius 5) at a cell's centre covers that cell and
// reaches a pixel into each of its four neighbours, its diagonal ones lying 5.7 px off, so he stands
// there only where all five are open, and a step from one such cell to the next crosses no other.
function zonesReached(v, x, y) {
  const free = (cx, cy) => !v.blocked(cx, cy);
  const ok = (cx, cy) => free(cx, cy) && free(cx - 1, cy) && free(cx + 1, cy) && free(cx, cy - 1) && free(cx, cy + 1);
  const start = [Math.floor(x / VT), Math.floor(y / VT)];
  assert.ok(ok(...start), 'the spawn cell is open');
  const seen = new Set([start.join()]), queue = [start], zones = new Set();
  for (let q = 0; q < queue.length; q++) {
    const [cx, cy] = queue[q], z = v.zoneAt(cx * VT + VT / 2, cy * VT + VT / 2);
    if (z) zones.add(z.id);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [cx + dx, cy + dy];
      if (!seen.has(n.join()) && ok(...n)) {
        seen.add(n.join());
        queue.push(n);
      }
    }
  }
  return zones;
}

test('every zone is reachable on foot from both spawns', () => {
  const { s } = openVillage({ heroes: HERO_ORDER }); // companions must never close a route
  try {
    const v = s.village;
    for (const atGate of [false, true]) {
      const sp = v.spawn(atGate), reached = zonesReached(v, sp.x, sp.y);
      for (const z of v.zones) assert.ok(reached.has(z.id), `${z.id} from the ${atGate ? 'gate' : 'lodge'}`);
    }
  } finally {
    s.leave();
    restore();
  }
});

test('the full company leaves every shortcut clear, including starts against walls and at low frame rates', () => {
  const { s } = openVillage({ heroes: HERO_ORDER });
  const v = s.village, p = s.figure.player;
  try {
    const positions = [v.spawn(true), v.spawn(false), ...v.zones];
    for (let y = 13; y < VILLAGE.h - 12; y += 35) {
      for (let x = 13; x < VILLAGE.w - 12; x += 37) {
        if (v.open(x + MX, y + MY, p.r)) positions.push({ x: x + MX, y: y + MY });
      }
    }
    const folk = v.npcs.filter(n => n.id === 'folk');
    assert.equal(folk.length, HERO_ORDER.length - 1);
    for (const [i, n] of folk.entries()) {
      assert.ok(v.open(n.x, n.y, p.r), n.hero + ' does not block the way');
      for (const b of folk.slice(0, i)) {
        assert.ok(Math.hypot(n.x - b.x, n.y - b.y) >= 30, n.hero + ' clear of ' + b.hero);
      }
    }
    for (const hz of [20, 30, 60, 144]) {
      for (const start of positions) for (const z of v.zones) {
        Object.assign(p, { x: start.x, y: start.y, vx: 25, vy: -44 });
        s.arrived = null;
        s.walk(z.x, z.y, z.id);
        for (let f = 0; f < 5 * hz && s.walkTo; f++) {
          s.steer(1 / hz, false);
          assert.ok(v.open(p.x, p.y, p.r - 0.0001), 'the whole step stays in the clearing');
        }
        assert.equal(s.arrived, z, `${start.x - MX},${start.y - MY} to ${z.id} at ${hz} Hz`);
        assert.equal(v.zoneAt(p.x, p.y), z);
        assert.equal(Math.hypot(p.vx, p.vy), 0);
      }
    }
  } finally { s.leave(); restore(); }
});

test('a point inside the firepit stops at its edge, and a manual step takes over any guided walk', () => {
  const { s } = openVillage();
  try {
    const p = s.figure.player, { x, y } = VILLAGE.hearth;
    s.walk(x + MX, y + MY);
    for (let f = 0; f < 240 && s.walkTo; f++) s.steer(DT, false);
    assert.equal(s.walkTo, null);
    assert.ok(s.village.open(p.x, p.y, p.r));
    assert.ok(Math.hypot(p.x - x - MX, p.y - y - MY) < 33);
    s.visit('gate');
    input.bot = { x: -1, y: 0 };
    s.steer(DT, false);
    assert.equal(s.walkTo, null);
    assert.equal(s.arrived, null);
    assert.equal(p.face, -1);
  } finally { s.leave(); restore(); }
});

test('Enter in a zone opens its panel; Space, E and Q do nothing', () => {
  for (const id of ['nanni', 'kessa', 'stash']) {
    const { app, s } = openVillage();
    try {
      standIn(s, id);
      for (const code of ['Space', 'KeyE', 'KeyQ']) {
        press(s, code);
        assert.equal(s.panel, null, `${code} at ${id}`);
      }
      press(s, 'Enter');
      assert.equal(s.panel?.who, id, `Enter opens ${id}'s panel`);
      assert.equal(input.joystickEnabled, false, 'a finger no longer steers');
      assert.equal(input.touchRegions, null);
      assert.equal(app.screenName, 'village');
    } finally {
      s.leave();
      restore();
    }
  }
});

test('the gate accepts Enter or a single outward step and passes on the flag', () => {
  for (const again of [false, true]) {
    const { app, s } = openVillage({}, { again });
    try {
      standIn(s, 'gate');
      press(s, 'Enter');
      assert.deepEqual(app.visits, [['mode', { again }]]);
    } finally {
      s.leave();
      restore();
    }
  }
  const { app, s } = openVillage({}, { again: true, atGate: true });
  try {
    standIn(s, 'gate');
    input.bot = { x: 1, y: 0 };
    step(s);
    assert.ok(s.departure);
    input.bot = null;
    step(s, 25);
    assert.deepEqual(app.visits, [['mode', { again: true }]], 'out without holding the key');
  } finally {
    s.leave();
    restore();
  }
});

// The gap in the palisade's east side where the gate stands, town px (game/village.js GAP).
const GAP = [136, 184];

test('anywhere across the arch the hero is at the gate and can walk out', () => {
  for (let y = GAP[0] + 2; y <= GAP[1] - 2; y++) {
    const { app, s } = openVillage({}, { atGate: true });
    try {
      const p = s.figure.player;
      Object.assign(p, { x: MX + VILLAGE.w - p.r, y: MY + y, vx: 0, vy: 0 });
      s.village.collide(p);
      s.syncCam(0, true);
      step(s);
      assert.equal(s.near?.id, 'gate', `against the east edge at ${y}: at the gate`);
      input.bot = { x: 1, y: 0 };
      for (let f = 0; f < 40 && !app.visits.length; f++) step(s);
      assert.deepEqual(app.visits, [['mode', { again: false }]], `pushed through at ${y}`);
    } finally {
      s.leave();
      restore();
    }
  }
});

test('the hero leaves by walking off any side, even due east or south straight from home', () => {
  for (const [x, y, dx, dy] of [[248, 172, 1, 0], [248, 172, 0, 1], [248, 172, -1, 0], [149, 50, 0, -1],
    [450, 120, 1, 0], [443, 247, 1, 0], [80, 152, -1, 0], [320, 236, 0, 1], [477, 125, 0.71, 0.71]]) {
    const { app, s } = openVillage({}, { again: true });
    try {
      Object.assign(s.figure.player, { x: MX + x, y: MY + y });
      input.bot = { x: dx, y: dy };
      for (let i = 0; i < 250 && !s.departure; i++) step(s);
      assert.ok(s.departure, `departure from ${x},${y} towards ${dx},${dy}`);
      assert.ok(s.lane.dx * dx + s.lane.dy * dy > 0.5);
      input.bot = null;
      step(s, 30);
      assert.deepEqual(app.visits, [['mode', { again: true }]]);
      if (s.lane.road) assert.equal(s.figure.player.y, MY + 160, 'steps onto the road automatically');
    } finally { s.leave(); restore(); }
  }
});

test('idling, moving parallel to a wall, and turning back from the exit cue keep the hero in town', () => {
  const { app, s } = openVillage();
  try {
    Object.assign(s.figure.player, { x: MX + VILLAGE.w - 14, y: MY + 99 });
    step(s, 12);
    input.bot = { x: 0.1, y: 1 };
    step(s, 15);
    assert.equal(s.lane, null);
    Object.assign(s.figure.player, { x: MX + VILLAGE.w - 54, y: MY + 162, vx: 0, vy: 0 });
    input.bot = { x: 1, y: 0 };
    step(s, 3);
    assert.ok(s.lane && !s.departure);
    input.bot = { x: -1, y: 0 };
    step(s, 20);
    assert.equal(s.lane, null);
    assert.equal(s.departure, null);
    assert.deepEqual(app.visits, []);
  } finally { s.leave(); restore(); }
});

test('clicking the forest walks to the chosen edge even when the pointer has already moved', () => {
  const { app, s } = openVillage();
  try {
    input.device = 'mouse';
    step(s);
    input.mouse.release = { x: (MX - 5 - s.cam.x) * s.cam.S, y: (MY + 155 - s.cam.y) * s.cam.S };
    Object.assign(input.mouse, { x: 27, y: 10, clicked: true });
    step(s);
    assert.equal(s.walkTo?.exit?.dx, -1);
    for (let i = 0; i < 230 && !app.visits.length; i++) step(s);
    assert.deepEqual(app.visits, [['mode', { again: false }]]);
  } finally { s.leave(); restore(); }
});

test('the gate never sets out while a trade is saving', () => {
  const { app, s } = openVillage({ gold: 10000 });
  try {
    standIn(s, 'gate');
    s.busy = true; // held by hand, as the developer panel holds it
    press(s, 'Enter');
    input.bot = { x: 1, y: 0 };
    step(s, 60);
    assert.deepEqual(app.visits, [], 'held');
    input.bot = null;
    s.busy = false;
    // A purchase whose store call has not answered.
    assert.deepEqual(s.model.act({ shelf: 0 }, 'stash'), { ok: false, pending: true });
    assert.equal(s.busy, true, 'the village waits on it');
    press(s, 'Enter');
    input.bot = { x: 1, y: 0 };
    step(s, 60);
    assert.deepEqual(app.visits, [], 'still held');
  } finally {
    s.leave();
    restore();
  }
});

test('Esc goes back to the hero menu with the flag the village was entered with, never true of its own', () => {
  for (const [params, again] of [[{ again: false }, false], [{}, false], [{ again: true, atGate: true }, true]]) {
    const { app, s } = openVillage({}, params);
    try {
      press(s, 'Escape');
      assert.deepEqual(app.visits, [['hero', { again }]]);
    } finally {
      s.leave();
      restore();
    }
  }
});

test('the chest shows the equipped hero, changing only when a trade is committed', () => {
  const { app, s } = openVillage();
  try {
    const armor = rollItem(mulberry32(42), { slot: 'armor', maxRarity: 0 });
    app.store.profile.stash = [armor];
    press(s, 'KeyI');
    step(s, 20);
    const base = s.panel.wearer.stats;
    s.panel.sel = 's0';
    step(s);
    assert.equal(s.panel.wearer.stats, base);
    const wear = manageInventory(app.store.profile, { hero: 'knight', source: 'stash', index: 0, expected: armor, expectedGearRev: 0, action: 'equip' });
    assert.ok(wear.ok, wear.error);
    app.store.profile = wear.profile;
    step(s);
    assert.notDeepEqual(s.panel.wearer.stats, base);
    const store = manageInventory(wear.profile, { hero: 'knight', source: 'gear', slot: 'armor', expected: armor, expectedGearRev: 1, action: 'stash' });
    assert.ok(store.ok, store.error);
    app.store.profile = store.profile;
    step(s);
    assert.deepEqual(s.panel.wearer.stats, base);
  } finally { restore(); }
});

test('the chest fits every hero and every starting readout on the smallest and largest portrait frames', () => {
  for (const hero of HERO_ORDER) {
    const { s } = openVillage({ heroes: [hero] });
    try {
      press(s, 'KeyI');
      for (const [w, h] of [[190, 48], [232, 56], [220, 76], [282, 96], [370, 176]]) {
        const check = (x, y, dw, dh) => {
          assert.ok(x >= 0 && x + dw <= w && y >= 0 && y + dh <= h, `${hero} ${w}x${h} at ${[x, y, dw, dh]}`);
        };
        const ctx = { fillRect: check, drawImage(img, ...p) {
          if (p.length === 2) check(...p, img.width, img.height);
          else check(...p.slice(-4));
        } };
        s.panel.drawWearer(ctx, [0, 0, w, h]);
      }
    } finally { restore(); }
  }
});

test('I opens the stash anywhere and I again closes it, and the closing press opens nothing', () => {
  const { app, s } = openVillage();
  try {
    press(s, 'KeyI');
    assert.equal(s.panel?.who, 'stash');
    step(s, 20);
    press(s, 'KeyI');
    assert.equal(s.panel, null, 'closed');
    press(s, 'KeyI');
    assert.equal(s.panel, null, 'a press on its heels is held');
    step(s, 20);
    press(s, 'KeyI');
    assert.equal(s.panel?.who, 'stash', 'and opens again once the hold is over');
    assert.equal(app.screenName, 'village');
  } finally {
    s.leave();
    restore();
  }
});

test('Esc closing a panel stays in the village, and a second Esc on its heels does too', () => {
  const { app, s } = openVillage();
  try {
    standIn(s, 'nanni');
    press(s, 'Enter');
    assert.equal(s.panel?.who, 'nanni');
    step(s, 20);
    press(s, 'Escape');
    assert.equal(s.panel, null, 'one press closes it');
    assert.deepEqual(app.visits, []);
    press(s, 'Escape');
    assert.equal(app.screenName, 'village', 'the hold');
    step(s, 20);
    press(s, 'Escape');
    assert.deepEqual(app.visits, [['hero', { again: false }]]);
  } finally {
    s.leave();
    restore();
  }
});

test("Enter on LEAVE inside Nanni's zone closes his panel and never reopens it", () => {
  const { app, s } = openVillage();
  try {
    standIn(s, 'nanni');
    press(s, 'Enter');
    step(s, 40); // past the moment LEAVE holds a press after the panel opens
    app.ui.focusId = 'vp_leave';
    press(s, 'Enter');
    assert.equal(s.panel, null, 'LEAVE closes it on one press');
    press(s, 'Enter');
    assert.equal(s.panel, null, 'an Enter on its heels is held');
    step(s, 40);
    assert.equal(s.panel, null, 'nothing opens by itself');
    assert.equal(app.screenName, 'village');
  } finally {
    s.leave();
    restore();
  }
});

// On a phone held upright the panel stands at the screen's foot, LEAVE where the stops' buttons
// are: a stop's button tapped twice opens the panel with the first tap and lands the second on LEAVE.
test("a stop's button tapped twice on a phone held upright leaves its panel up; LEAVE answers after a moment", () => {
  Object.assign(view, { W: 293, H: 633, pxW: 293, pxH: 633 });
  const { app, s } = openVillage();
  try {
    input.device = 'touch';
    standIn(s, 'nanni');
    const [x, y, w, h] = s.routeButtons().find((r) => r.id === 'nanni').rect, tx = x + w / 2, ty = y + h / 2;
    // The first tap: the stop's button answers as the finger lands.
    const action = input.touchRegions(tx, ty);
    assert.equal(action, 'visit_nanni', "the first tap lands on Trade, Nanni's stop");
    input.virtual.add(action);
    step(s);
    assert.equal(s.panel?.who, 'nanni', 'the first tap opens the panel');
    // Under a panel a tap is a click where the finger lifts. A frame is 1/60 s: the second tap comes
    // on the panel's 18th frame (0.3 s), the third on its 42nd (0.7 s).
    const tap = () => {
      Object.assign(input.mouse, { x: tx, y: ty, clicked: true });
      step(s);
    };
    step(s, 17);
    tap();
    const leave = app.ui.items.find((it) => it.id === 'vp_leave');
    assert.ok(leave && tx >= leave.x && ty >= leave.y && tx < leave.x + leave.w && ty < leave.y + leave.h, 'LEAVE stands where the button was');
    assert.equal(s.panel?.who, 'nanni', 'a tap on LEAVE 0.3 s after it opened leaves it up');
    step(s, 23);
    tap();
    assert.equal(s.panel, null, 'a tap on LEAVE at 0.7 s closes it');
    assert.equal(app.screenName, 'village');
  } finally {
    s.leave();
    restore();
  }
});

test('under a panel a held stick moves neither the hero nor his walk', () => {
  const { s } = openVillage();
  try {
    standIn(s, 'kessa');
    press(s, 'Enter');
    const p = s.figure.player, at = [p.x, p.y, p.anim];
    input.bot = { x: 1, y: 0 };
    step(s, 30);
    assert.deepEqual([p.x, p.y, p.anim], at);
    assert.equal(p.walking, false);
    assert.equal(s.panel?.who, 'kessa');
  } finally {
    s.leave();
    restore();
  }
});

test("a click on the mouse's BACK goes to the hero menu, and one on STASH opens the stash without walking", () => {
  {
    const { app, s } = openVillage();
    try {
      input.device = 'mouse';
      Object.assign(input.mouse, { x: view.safe.left + 8, y: 8, clicked: true });
      step(s);
      assert.deepEqual(app.visits, [['hero', { again: false }]]);
    } finally {
      s.leave();
      restore();
    }
  }
  const { app, s } = openVillage();
  try {
    input.device = 'mouse';
    const p = s.figure.player, at = [p.x, p.y];
    const [x, y, w, h] = s.routeButtons().find(r => r.id === 'stash').rect;
    Object.assign(input.mouse, { x: x + w / 2, y: y + h / 2, clicked: true });
    step(s);
    assert.equal(s.panel?.who, 'stash');
    assert.equal(s.walkTo, null, 'the click was no walk');
    step(s, 10);
    assert.deepEqual([p.x, p.y], at);
    assert.deepEqual(app.visits, []);
  } finally {
    s.leave();
    restore();
  }
});

test('returning through the gate, the Knight can walk around the well to trade with Nanni', () => {
  const { s } = openVillage({}, { atGate: true, again: true });
  try {
    const nanni = zone(s, 'nanni');
    s.walk(nanni.x, nanni.y, nanni.id);
    for (let frame = 0; frame < 600 && !s.panel; frame++) step(s);
    assert.equal(s.panel?.who, 'nanni');
    assert.equal(s.near?.id, 'nanni');
  } finally {
    s.leave();
    restore();
  }
});

test('destination keys route to trade and gambling, stash opens on the spot, and gate keeps the chosen trial', () => {
  const { app, s } = openVillage({}, { atGate: true, again: true });
  try {
    for (const [key, who] of [['Digit1', 'nanni'], ['Digit2', 'kessa'], ['Digit3', 'stash']]) {
      press(s, key);
      for (let f = 0; f < 240 && !s.panel; f++) step(s);
      assert.equal(s.panel?.who, who);
      step(s, 22);
      press(s, 'Escape');
      step(s, 22);
      assert.equal(s.panel, null);
    }
    press(s, 'Digit5');
    for (let f = 0; f < 240 && app.screenName === 'village'; f++) step(s);
    assert.deepEqual(app.visits.at(-1), ['mode', { again: true }]);
  } finally { s.leave(); restore(); }
});

// The lodge is the Armory's door: the village is where the gold is spent, so the permanent
// upgrades are a stop of its own there, and coming back from them he stands where he went in.
test("the fourth stop walks to the lodge and opens the Armory, which hands him back before its door", () => {
  const { app, s } = openVillage({}, { again: true });
  try {
    press(s, 'Digit4');
    assert.equal(s.walkTo?.zone, 'armory', 'he sets off for the lodge');
    for (let f = 0; f < 600 && app.screenName === 'village'; f++) step(s);
    assert.deepEqual(app.visits, [['armory', { from: 'village', again: true }]]);
  } finally { s.leave(); restore(); }
  const back = openVillage({}, { again: true, at: 'armory' });
  try {
    const z = zone(back.s, 'armory'), p = back.s.figure.player;
    assert.deepEqual([p.x, p.y], [z.x, z.y], 'before the door');
    press(back.s, 'Enter');
    assert.deepEqual(back.app.visits, [], 'the press that left the Armory opens nothing');
    step(back.s, 30);
    assert.equal(back.s.near?.id, 'armory');
    press(back.s, 'Enter');
    assert.deepEqual(back.app.visits, [['armory', { from: 'village', again: true }]], 'Enter at the door goes in again');
  } finally { back.s.leave(); restore(); }
});

test('a stop asked for a second time on the way is reached at once', () => {
  const { app, s } = openVillage();
  try {
    press(s, 'Digit5');
    assert.equal(s.walkTo?.zone, 'gate');
    assert.deepEqual(app.visits, []);
    step(s, 20); // past the lock the village opens with
    press(s, 'Digit5');
    assert.deepEqual(app.visits, [['mode', { again: false }]]);
  } finally { s.leave(); restore(); }
});

test('a second click on a sign or a pad confirmation also skips the walk to that stop', () => {
  for (const device of ['mouse', 'pad']) {
    const { app, s } = openVillage();
    try {
      input.device = device;
      step(s, 20);
      const choose = () => {
        const [x, y] = zone(s, 'gate').signRect;
        Object.assign(input.mouse, { x: x + 3, y: y + 3, clicked: true });
        step(s);
      };
      if (device === 'mouse') choose();
      else { s.routeFocus = 4; press(s, 'Enter'); }
      assert.equal(s.walkTo?.zone, 'gate');
      if (device === 'mouse') choose();
      else press(s, 'Enter');
      assert.deepEqual(app.visits, [['mode', { again: false }]]);
    } finally { s.leave(); restore(); }
  }
});

test('the fire teaches the next recruit and identifies companions without disrupting movement', () => {
  for (const [heroes, match] of [
    [['knight'], /Survive 05:00 in one run to recruit the Ranger/],
    [HERO_ORDER.slice(0, 10), /Survive 04:00 in one run to recruit the Marksman/],
    [HERO_ORDER.slice(0, -1), /Win with all six cursed copper discs/],
    [HERO_ORDER, /All 23 heroes recruited/],
  ]) {
    const { s } = openVillage({ heroes });
    try {
      const p = s.figure.player;
      p.x = VILLAGE.mx + VILLAGE.hearth.x;
      p.y = VILLAGE.my + VILLAGE.hearth.y - 30;
      step(s);
      assert.match(s.campLines()[0], match);
      const n = s.village.npcs.find(n => n.hero === 'archer');
      if (n) {
        const [x, y, w, h] = n._rect;
        assert.match(s.campLines({ x: x + w / 2, y: y + h / 2 })[0], /Lyra · Ranger/);
        p.x = n.x + 8;
        p.y = n.y;
        step(s);
        assert.match(s.campLines()[0], /Lyra · Ranger/);
        assert.equal(s.panel, null);
      }
    } finally { s.leave(); restore(); }
  }
});

test('the returning tip leaves the market signs and Back clear on short touch screens', () => {
  for (const [W, H] of [[320, 240], [480, 270], [390, 844]]) {
    const app = villageApp({ heroes: HERO_ORDER, gold: 155 }), s = new VillageScreen();
    app.store.profile.runs = 3;
    try {
      Object.assign(view, { W, H, pxW: W, pxH: H });
      input.device = 'touch';
      s.enter(app, { atGate: true });
      step(s, 45);
      assert.ok(s.tipRect, 'return tip at ' + W);
      const [x, y, w, h] = s.tipRect;
      assert.ok(x >= 0 && x + w <= W && y >= 0 && y + h <= H);
      assert.equal(s.regions(x + w / 2, y + h / 2), 'visit_armory');
      const controls = [...s.touchButtons().map(b => b.rect), ...s.village.zones.map(z => z.signRect).filter(Boolean)];
      for (const [a, b, u, v] of controls) {
        assert.ok(x + w <= a || a + u <= x || y + h <= b || b + v <= y, 'tip leaves control clear at ' + W);
      }
    } finally { s.leave(); restore(); }
  }
});

test('a returning trader quotes an available ware or the actual fee for a sealed find, and following the tip selects it', () => {
  const app = villageApp({ gold: 80 }), s = new VillageScreen(), p = app.store.profile;
  p.runs = 1;
  try {
    s.enter(app, { atGate: true });
    assert.equal(s.returnTip.id, 'armory');
    assert.match(s.returnTip.text, /Might.*75 gold.*all heroes/);
    s.leave();
    p.up = Object.fromEntries(UPGRADES.map(u => [u.id, u.max]));
    s.enter(app, { atGate: true });
    const tip = s.returnTip, ware = s.model.shelf()[Number(tip.key.slice(1))];
    assert.equal(tip.id, 'nanni');
    assert.match(tip.text, new RegExp(String(ware.price)));
    s.leave();
    p.identifications = 2;
    p.stash = [rollItem(mulberry32(17), { slot: 'ring', minRarity: 2 })];
    s.enter(app, { atGate: true });
    step(s, 45);
    assert.match(s.returnTip.text, /ring in Inventory.*30 gold/);
    assert.ok(s.tipRect);
    press(s, 'Digit3');
    assert.equal(s.panel.sel, 's0');
    assert.equal(s.returnTip, null);
    s.leave();
    p.gold = 6;
    s.enter(app, { atGate: true });
    assert.match(s.returnTip.text, /24 more gold/);
    step(s, 400);
    assert.equal(s.tipRect, null, 'the line fades from the square');
  } finally { s.leave(); restore(); }
});

test('a tap or click on the tabby walks over, pets it once and leaves the route controls free', () => {
  for (const device of ['mouse', 'touch']) {
    const { app, s } = openVillage({ heroes: HERO_ORDER }, { atGate: true });
    const before = JSON.stringify(app.store.profile);
    try {
      input.device = device;
      step(s);
      const x = (MX + s.cat.x - s.cam.x) * s.cam.S / view.S;
      const y = (MY + s.cat.y - 7 - s.cam.y) * s.cam.S / view.S;
      if (device === 'mouse') Object.assign(input.mouse, { x, y, clicked: true });
      else {
        assert.equal(input.touchRegions(x, y), 'pet');
        input.virtual.add('pet');
      }
      step(s);
      assert.equal(s.walkTo?.pet, true);
      for (let i = 0; i < 240 && s.walkTo; i++) step(s);
      assert.ok(s.cat.near && s.pettedAt > 0);
      const first = s.pettedAt;
      step(s, 15);
      assert.ok(s.cat.petAge < 1.5 && s.cat.pose < 4);
      input.device = 'kb';
      press(s, 'Enter');
      assert.equal(s.pettedAt, first, 'no repeat until the hearts fade');
      step(s, 90);
      press(s, 'Enter');
      assert.ok(s.pettedAt > first, 'pet again with the keyboard');
      assert.equal(JSON.stringify(app.store.profile), before);
      assert.deepEqual(app.visits, []);
      assert.equal(s.panel, null);
      press(s, 'Digit1');
      assert.equal(s.walkTo?.zone, 'nanni');
    } finally { s.leave(); restore(); }
  }
});

test('the square and the gate frame the whole arch on desktop and a returning hero can see it on a phone', () => {
  for (const [pxW, pxH, S] of [[960, 540, 2], [854, 480, 2], [1280, 720, 2], [720, 1476, 3]]) {
    const { s } = openVillage({}, { atGate: pxW < pxH });
    try {
      Object.assign(view, { W: Math.round(pxW / S), H: Math.round(pxH / S), pxW, pxH, S });
      s.syncCam(0, true);
      step(s);
      const [x, y, w, h] = s.village.gate._rect;
      assert.ok(x > 0 && x + w <= pxW + S && y >= 0 && y + h < pxH, 'gate at ' + pxW);
      const p = s.figure.player;
      assert.ok(p.x > s.cam.x && p.x < s.cam.x + s.cam.W);
    } finally { s.leave(); restore(); view.S = 1; }
  }
});

test('a click on Kessa walks the hero to her and opens her table on arrival, once', () => {
  const { app, s } = openVillage({}, { atGate: true });
  try {
    input.device = 'mouse';
    step(s);
    const r = zone(s, 'kessa').prop?._rect;
    assert.ok(r, 'Kessa is drawn from the gate');
    Object.assign(input.mouse, { x: Math.round((r[0] + r[2] / 2) / view.S), y: Math.round((r[1] + r[3] / 2) / view.S), clicked: true });
    step(s);
    assert.equal(s.walkTo?.zone, 'kessa', 'he sets off');
    for (let f = 0; f < 300 && !s.panel; f++) step(s);
    assert.equal(s.panel?.who, 'kessa', 'her table opens as he arrives');
    assert.equal(s.near?.id, 'kessa');
    step(s, 20);
    press(s, 'Escape');
    assert.equal(s.panel, null);
    step(s, 60);
    assert.equal(s.panel, null, 'the arrival does not open it again');
    assert.deepEqual(app.visits, []);
  } finally {
    s.leave();
    restore();
  }
});

test("the touch buttons stand inside the screen's insets, and TALK reads SET OUT at the gate", () => {
  const safe = { left: 20, right: 20, bottom: 10 };
  for (const [W, H] of [[240, 210], [427, 240]]) {
    Object.assign(view, { W, H, pxW: W, pxH: H, safe });
    const { s } = openVillage();
    try {
      input.device = 'touch';
      const back = { action: 'back', rect: [safe.left + 4, 4, 36, 16], label: 'BACK' };
      const talk = [W - safe.right - 48, H - safe.bottom - 62, 44, 20];
      step(s);
      assert.deepEqual(s.touchButtons(W, H, safe), [back], `${W} x ${H}: no TALK out of a zone`);
      standIn(s, 'nanni');
      assert.deepEqual(s.touchButtons(W, H, safe), [back, { action: 'select', rect: talk, label: 'TALK' }], `${W} x ${H} at Nanni's`);
      for (const b of [back, { action: 'select', rect: talk }]) assert.equal(input.touchRegions(b.rect[0] + 2, b.rect[1] + 2), b.action, `${b.action}: answers a touch`);
      for (const b of s.routeButtons(W, H, safe)) {
        assert.equal(input.touchRegions(b.rect[0] + 1, b.rect[1] + 1), b.action);
        assert.ok(b.rect[0] >= safe.left && b.rect[1] + b.rect[3] <= H - safe.bottom);
      }
      const roadX = Math.round((MX + 151 - s.cam.x) * s.cam.S / view.S);
      const roadY = Math.round((MY + 155 - s.cam.y) * s.cam.S / view.S);
      assert.ok(roadX > safe.left && roadX < W - safe.right && roadY > 0 && roadY < H - safe.bottom);
      assert.equal(input.touchRegions(roadX, roadY), null, 'the open road steers');
      standIn(s, 'gate');
      assert.deepEqual(s.touchButtons(W, H, safe).at(-1), { action: 'select', rect: talk, label: 'SET OUT' });
    } finally {
      s.leave();
      restore();
    }
  }
});

test("the prompt over whoever he stands by stays inside the screen's insets at 240 x 210", () => {
  for (const safe of [{ left: 0, right: 0, bottom: 0 }, { left: 20, right: 20, bottom: 10 }]) {
    for (const device of ['kb', 'mouse', 'touch']) {
      Object.assign(view, { W: 240, H: 210, pxW: 240, pxH: 210, safe });
      const { s } = openVillage();
      try {
        input.device = device;
        for (const id of ['nanni', 'kessa', 'stash', 'armory', 'gate']) {
          standIn(s, id);
          const r = s.promptRect;
          assert.ok(r, `${id}: a prompt`);
          assert.ok(r[0] >= safe.left + 2 && r[0] + r[2] <= 240 - safe.right - 2, `${id} (${device}): ${r} inside`);
          assert.ok(r[1] >= 2, `${id}: below the top`);
        }
      } finally {
        s.leave();
        restore();
      }
    }
  }
});

test("every place carries its sign at 480 x 270, clear of the other signs and of the stops' buttons", () => {
  for (const safe of [{ left: 0, right: 0, bottom: 0 }, { left: 20, right: 20, bottom: 10 }]) {
    for (const device of ['kb', 'touch']) {
      for (const atGate of [false, true]) {
        Object.assign(view, { safe });
        const { s } = openVillage({}, { atGate });
        try {
          input.device = device;
          step(s);
          const at = `from the ${atGate ? 'gate' : 'square'} (${device}, insets ${safe.bottom})`;
          const signed = s.village.zones.filter((z) => z !== s.near);
          for (const z of signed) assert.ok(z.signRect, `${z.id} ${at}: a sign`);
          const foot = Math.min(...s.routeButtons().map((b) => b.rect[1]));
          for (const z of signed) assert.ok(z.signRect[1] + z.signRect[3] < foot, `${z.id} ${at}: above the stops' buttons`);
          for (const a of signed) {
            for (const b of signed) {
              if (a === b) continue;
              const [ax, ay, aw, ah] = a.signRect, [bx, by, bw, bh] = b.signRect;
              assert.ok(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay, `${a.id} and ${b.id} ${at}: apart`);
            }
          }
        } finally {
          s.leave();
          restore();
        }
      }
    }
  }
});

test('the folk round the fire are the other recruited heroes, never the one walking, at most VILLAGE.folk', () => {
  const folk = (s) => s.village.npcs.filter((n) => n.id === 'folk').map((n) => n.hero);
  const heroes = ['knight', 'archer', 'eanasir', 'mage'];
  for (const [hero, others] of [['eanasir', ['knight', 'archer', 'mage']], ['knight', ['archer', 'eanasir', 'mage']]]) {
    const { s } = openVillage({ heroes, hero });
    try {
      assert.deepEqual(folk(s), others, `${hero} walking`);
    } finally {
      s.leave();
      restore();
    }
  }
  const { s } = openVillage({ heroes: HERO_ORDER, hero: 'knight' });
  try {
    const f = folk(s);
    assert.equal(f.length, VILLAGE.folk);
    assert.ok(!f.includes('knight'));
  } finally {
    s.leave();
    restore();
  }
});

// A 2D context that writes down every drawImage, in order, and does all else as the headless one.
function recorder() {
  const base = document.createElement('canvas').getContext('2d'), draws = [];
  const ctx = new Proxy(base, {
    get: (t, k) => (k === 'drawImage' ? (...a) => void draws.push(a) : t[k]),
    set: (t, k, v) => {
      t[k] = v;
      return true;
    },
  });
  return { ctx, draws };
}

test('the hero is drawn after the ground and after every prop and person, last of the world', () => {
  const { ctx, draws } = recorder();
  view.ctx = ctx;
  const { s } = openVillage();
  try {
    step(s, 2);
    draws.length = 0;
    step(s);
    const p = s.figure.player, hero = draws.findIndex((a) => a[0] === p._rect[6]);
    const ground = draws.findIndex((a) => a[0] === s.village.canvas);
    assert.ok(ground >= 0, 'the ground is drawn');
    assert.ok(hero > ground, 'the hero after it');
    assert.ok(draws.length - 1 - hero <= 1, 'after him at most his own glow');
    assert.ok(s.list.length > 0, 'props in view');
    for (const o of s.list) {
      const [x, y, w, h] = o._rect, i = draws.findIndex((a) => a.length === 5 && a[1] === x && a[2] === y && a[3] === w && a[4] === h);
      assert.ok(i >= 0 && i < hero, `a prop at ${x}, ${y} before the hero`);
    }
  } finally {
    s.leave();
    restore();
  }
});

test('nothing in the village rolls a die: walking, talking, a panel up and closed', () => {
  const { s } = openVillage({ gold: 5000 });
  const random = Math.random;
  Math.random = () => {
    throw new Error('the village rolled a die');
  };
  try {
    input.bot = { x: 1, y: 0 };
    step(s, 30);
    input.bot = null;
    for (const id of ['nanni', 'kessa', 'stash']) {
      standIn(s, id);
      press(s, 'Enter');
      step(s, 20);
      press(s, 'Escape');
      step(s, 20);
      assert.equal(s.panel, null, `${id}'s panel came and went`);
    }
  } finally {
    Math.random = random;
    s.leave();
    restore();
  }
});

test('every panel fits every screen, cells apart and on whole pixels, with keys and with a finger', () => {
  // The smallest screen every panel must fit (228 x 172) and the sizes the run's shop is checked at.
  for (const [W, H] of [[228, 172], [240, 210], [320, 240], [480, 270], [640, 360], [293, 633]]) {
    for (const device of ['kb', 'touch']) {
      for (const [who, tab] of [['nanni', 0], ['nanni', 1], ['nanni', 2], ['kessa', 0], ['stash', 0]]) {
        Object.assign(view, { W, H, pxW: W, pxH: H });
        const { app, s } = openVillage({ gold: 5000 });
        try {
          input.device = device;
          step(s);
          s.open(who);
          step(s, 2);
          if (tab) {
            s.panel.tell('Thanks for the sale.');
            s.panel.setTab(app.ui, tab);
            assert.equal(s.panel.said, null);
          }
          step(s, 20);
          const at = `${who} tab ${tab} at ${W} x ${H} (${device})`;
          const rows = s.model.cells(who, s.panel.tabName);
          const [px, py, pw, ph] = villageLayout(W, H, device === 'touch', view.safe, rows.map((r) => r.length), s.panel.def.tabs.length).panel;
          assert.ok(px >= 0 && py >= 0 && px + pw <= W && py + ph <= H, `${at}: the panel on the screen`);
          const items = app.ui.items;
          assert.ok(items.some((it) => it.id === 'vp_leave'), `${at}: LEAVE`);
          if (who === 'nanni') assert.ok(items.some(it => it.id === 'vp_tab2'), `${at}: UPGRADES`);
          if (tab === 2) {
            assert.equal(s.panel.tabName, 'upgrades');
            assert.ok(s.panel.sel.startsWith('u_'));
            if (Math.max(W, H) >= 400) assert.ok(items.some(it => it.id === 'vp_armory'), `${at}: FULL ARMORY`);
          }
          for (const it of items) {
            assert.ok([it.x, it.y, it.w, it.h].every(Number.isInteger), `${at}: ${it.id} on whole pixels`);
            assert.ok(it.x >= px && it.y >= py && it.x + it.w <= px + pw && it.y + it.h <= py + ph, `${at}: ${it.id} inside the panel`);
          }
          const keys = new Set(rows.flat().map((c) => 'vp_' + c.key)), cells = items.filter((it) => keys.has(it.id));
          assert.equal(cells.length, keys.size, `${at}: every cell drawn`);
          for (let i = 0; i < cells.length; i++) {
            for (let j = i + 1; j < cells.length; j++) {
              const a = cells[i], b = cells[j];
              assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${at}: ${a.id} and ${b.id} apart`);
            }
          }
        } finally {
          s.leave();
          restore();
        }
      }
    }
  }
});
