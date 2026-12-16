// The village between runs (the loot layer's round 2, 28 November 2026): the hero chosen in the hero
// menu walks a small walled town up to Nanni, Kessa and the stash chest, and out through the unlocked gates to the
// trial screen. Pinned here as the player meets it: he walks on his own sheet and a standing hero
// never turns; the walls, the buildings and the counters keep him out, and every place is reachable
// from both spawns; Enter talks and Space, E and Q do nothing; the gate sets out by Enter or by
// walking through the corresponding opening, never while a trade is saving; Esc goes back to the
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
import { UPGRADES, defaultProfile, manageInventory, FEAT } from '../public/js/shared/profile.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { Village, VILLAGE, VT } from '../public/js/game/village.js';
import { exitLane, roadGate } from '../public/js/game/village-exits.js';
import { villagePath } from '../public/js/game/village-path.js';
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
function villageApp({ heroes = ['knight'], hero = heroes[0], gold = 0, settings = { villageSeen: true }, stage = 1, mode = 's15' } = {}) {
  const profile = defaultProfile();
  profile.heroes = [...heroes];
  profile.gold = gold;
  if (stage >= 2) profile.feats.knight = FEAT.survivalHard;
  if (stage === 3) profile.feats.necromancer = FEAT.dungeon;
  return {
    ui: new UI(), audioUnlocked: true, settings, choice: { hero, mode }, screenName: 'village', visits: [],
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
  Object.assign(view, { ctx: world, uctx: hud, W: 480, H: 270, S: 1, pxW: 480, pxH: 270, safe: { left: 0, right: 0, bottom: 0 } });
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
      const p = s.figure.player, at = atGate ? { x: VILLAGE.w - 56, y: 160, face: -1 } : { x: 272, y: 164, face: 1 };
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
        // Exercise collision alone. Only a departure can carry the hero beyond the map.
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

const GATE_IDS = ['east', 'north', 'west'];
const BY_GATE = { east: 's15', north: 'dungeon', west: 'ranked' };

test('each available gate selects its own mode on Enter or an outward step, pass on the flag and depart only once', () => {
  for (const id of GATE_IDS) for (const again of [false, true]) {
    const { app, s } = openVillage({ stage: 3, mode: BY_GATE[id] }, { again });
    try {
      standIn(s, id);
      if (again) {
        const { dx, dy } = s.near;
        input.bot = { x: dx, y: dy };
        step(s);
        assert.equal(s.lane?.gate.id, id);
        assert.ok(s.departure);
        input.bot = null;
        step(s, 30);
      } else press(s, 'Enter');
      assert.deepEqual(app.visits, [['mode', { again, gate: id }]]);
      assert.equal(app.choice.mode, BY_GATE[id]);
    } finally { s.leave(); restore(); }
  }
});

test('only the unlocked roads have clear 48 px entrances with solid fence to both corners', () => {
  for (const stage of [1, 2, 3]) {
    const { s } = openVillage({ stage }), v = s.village;
    try {
      assert.deepEqual(v.gates.map(g => g.id), GATE_IDS.slice(0, stage));
      for (let x = 0; x < VILLAGE.w; x++) for (const y of [0, VILLAGE.h - 1]) {
        assert.equal(v.free(MX + x, MY + y), stage >= 2 && y === 0 && x >= 248 && x < 296, 'north/south ' + x);
      }
      for (let y = 0; y < VILLAGE.h; y++) for (const x of [0, VILLAGE.w - 1]) {
        assert.equal(v.free(MX + x, MY + y), (x > 0 || stage === 3) && y >= 136 && y < 184, 'east/west ' + y);
      }
      const p = s.figure.player;
      for (const g of v.gates) for (let offset = -22; offset <= 22; offset++) {
        Object.assign(p, { x: g.x + g.dx * 11 + g.dy * offset, y: g.y + g.dy * 11 + g.dx * offset, vx: 0, vy: 0 });
        v.collide(p);
        assert.equal(v.zoneAt(p.x, p.y), g, g.id + ' post at ' + offset);
        assert.ok(v.open(p.x, p.y, p.r - 0.0001));
      }
    } finally { s.leave(); restore(); }
  }
});

test('walking into the fence cannot set out, even beside a post, and the player can turn away', () => {
  const { app, s } = openVillage({ stage: 3 });
  try {
    const p = s.figure.player;
    for (const g of s.village.gates) for (const offset of [-70, -25, -24, 24, 25, 70]) {
      Object.assign(p, { x: g.x + g.dy * offset, y: g.y + g.dx * offset, vx: 0, vy: 0 });
      input.bot = { x: g.dx, y: g.dy };
      step(s, 12);
      assert.equal(s.lane, null, g.id + ' offset ' + offset);
      assert.equal(s.departure, null);
      assert.ok(s.village.open(p.x, p.y, p.r - 0.0001));
      const x = p.x, y = p.y;
      input.bot = { x: -g.dx, y: -g.dy };
      step(s, 11);
      assert.ok((x - p.x) * g.dx + (y - p.y) * g.dy > 5, 'clear of ' + g.id + ' wall');
    }
    assert.deepEqual(app.visits, []);
  } finally { s.leave(); restore(); }
});

test('walking up a road, including diagonally, takes the last turn inside the posts', () => {
  for (const id of GATE_IDS) for (const diagonal of [false, true]) {
    const { app, s } = openVillage({ stage: 3, mode: BY_GATE[id] }, { again: true });
    try {
      const g = zone(s, id), p = s.figure.player;
      const d = diagonal ? 0.71 : 1, turn = diagonal ? 0.71 : 0;
      const steps = diagonal ? 14 : 54;
      Object.assign(p, { x: g.x - steps * (g.dx + g.dy * Number(diagonal)),
        y: g.y - steps * (g.dy + g.dx * Number(diagonal)), vx: 0, vy: 0 });
      input.bot = { x: d * g.dx + turn * g.dy, y: d * g.dy + turn * g.dx };
      for (let i = 0; i < 80 && !s.departure; i++) step(s);
      assert.equal(s.lane?.gate, g);
      assert.ok(s.departure, 'leave ' + id);
      input.bot = null;
      for (let i = 0; i < 30; i++) {
        step(s);
        assert.ok(Math.abs((p.x - g.x) * g.dy + (p.y - g.y) * g.dx) <= 19, 'inside posts');
      }
      assert.equal(g.dx ? p.y : p.x, g.dx ? g.y : g.x);
      assert.deepEqual(app.visits, [['mode', { again: true, gate: id }]]);
    } finally { s.leave(); restore(); }
  }
});

test('the circle slides off each inside lip but never drifts along a straight section of fence', () => {
  const { s } = openVillage({ stage: 3 }), v = s.village, p = s.figure.player;
  try {
    for (const g of v.gates) for (const sign of [-1, 1]) for (const hz of [20, 60, 144]) {
      for (const offset of [19, 20, 22, 23.5, 24, 24.5, 41]) {
        const x = g.x + g.dy * sign * offset, y = g.y + g.dx * sign * offset;
        Object.assign(p, { x, y, vx: 0, vy: 0 });
        input.bot = { x: g.dx, y: g.dy };
        let through = false;
        for (let i = 0; i < hz / 2; i++) {
          const axis = s.steer(1 / hz, false);
          assert.ok(v.open(p.x, p.y, p.r - 0.0001), g.id + ' post at ' + offset);
          if (exitLane(v.gates, p, axis)?.open === 1) { through = true; break; }
        }
        assert.equal(through, offset < 24, g.id + ' offset ' + sign * offset + ' at ' + hz + ' Hz');
        if (!through) assert.equal(g.dx ? p.y : p.x, g.dx ? y : x);
      }
    }
    // A diagonal step into the east lintel of the north gate, and a
    // horizontal push against the bottom right corner of the fence.
    for (const [x, y, dx, dy] of [[290, 6, 0.71, -0.71], [527, 354, 1, 0], [17, 13, -1, 0]]) {
      Object.assign(p, { x: x + MX, y: y + MY, vx: 0, vy: 0 });
      input.bot = { x: dx, y: dy };
      for (let f = 0; f < 40; f++) {
        s.steer(1 / 20, false);
        assert.ok(v.open(p.x, p.y, p.r - 0.0001));
      }
      const path = villagePath(v, p, v.spawn(false));
      assert.ok(path.length && path.at(-1).x === v.spawn(false).x, 'can walk back to camp');
    }
  } finally { s.leave(); restore(); }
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

test('clicking the road beyond the west gate uses that gate even when the pointer has already moved', () => {
  const { app, s } = openVillage({ stage: 3 });
  try {
    input.device = 'mouse';
    step(s);
    input.mouse.release = { x: (MX - 5 - s.cam.x) * s.cam.S, y: (MY + 155 - s.cam.y) * s.cam.S };
    Object.assign(input.mouse, { x: 27, y: 10, clicked: true });
    step(s);
    assert.equal(s.walkTo?.zone, 'west');
    for (let i = 0; i < 230 && !app.visits.length; i++) step(s);
    assert.deepEqual(app.visits, [['mode', { again: false, gate: 'west' }]]);
  } finally { s.leave(); restore(); }
});

test('forest and fence clicks outside the mouths stop inside without leaving', () => {
  Object.assign(view, { W: 854, H: 600, pxW: 854, pxH: 600 });
  const { app, s } = openVillage({ heroes: HERO_ORDER, stage: 3 });
  try {
    input.device = 'mouse';
    step(s);
    for (const g of s.village.gates) {
      for (const depth of [15, 60]) for (const offset of [-75, 75]) {
        const x = g.x + g.dx * depth + g.dy * offset;
        const y = g.y + g.dy * depth + g.dx * offset;
        assert.equal(roadGate(s.village.gates, x, y), undefined);
        const mx = (x - s.cam.x) * s.cam.S, my = (y - s.cam.y) * s.cam.S;
        assert.equal(input.touchRegions(mx, my), null, 'the fence is not a touch exit');
        Object.assign(input.mouse, { x: mx, y: my, clicked: true });
        step(s);
        assert.ok(s.walkTo && !s.walkTo.zone);
        for (let i = 0; i < 300 && s.walkTo; i++) s.steer(DT, false);
        assert.equal(s.walkTo, null);
        const p = s.figure.player;
        assert.ok(s.village.open(p.x, p.y, p.r));
        assert.ok(Math.hypot(p.x - x, p.y - y) < depth + 18, 'walked up to the correct fence');
        step(s, 2);
        assert.equal(s.departure, null);
        assert.deepEqual(app.visits, []);
      }
    }
  } finally { s.leave(); restore(); }
});

test('the Gates shortcut walks the chosen road around the fire and a second press skips only that walk', () => {
  for (const id of GATE_IDS) {
    const { app, s } = openVillage({ heroes: HERO_ORDER, stage: 3 });
    try {
      const v = s.village, p = s.figure.player;
      Object.assign(p, { x: MX + 272, y: MY + 317 });
      s.visit('gate');
      step(s, 22);
      assert.equal(s.panel.who, 'gates');
      assert.deepEqual(app.ui.items.map(it => it.id), ['road_east', 'road_north', 'road_west', 'roads_back']);
      app.ui.focusId = 'road_' + id;
      press(s, 'Enter');
      assert.equal(s.walkTo?.zone, id);
      for (let n = 0; n < 300 && s.walkTo; n++) {
        s.steer(DT, false);
        assert.ok(v.open(p.x, p.y, p.r - 0.0001));
      }
      assert.equal(s.arrived?.id, id);
      s.arrived = null;
      s.visit(id);
      press(s, 'Digit5');
      assert.deepEqual(app.visits, [['mode', { again: false, gate: id }]]);
      assert.equal(app.choice.mode, BY_GATE[id]);
    } finally { s.leave(); restore(); }
  }
});

test('every gate sign and opening is a separate touch and click target', () => {
  Object.assign(view, { W: 854, H: 600, pxW: 854, pxH: 600 });
  for (const id of GATE_IDS) for (const device of ['mouse', 'touch']) {
    const { app, s } = openVillage({ heroes: HERO_ORDER, stage: 3 });
    try {
      input.device = device;
      step(s);
      const g = zone(s, id), c = s.cam;
      assert.ok(g.signRect, id + ' is signed');
      const [x, y, w, h] = g.signRect;
      assert.equal(input.touchRegions(x + w / 2, y + h / 2), 'visit_' + id);
      const ax = (g.x + 14 * g.dx - c.x) * c.S, ay = (g.y + 14 * g.dy - c.y) * c.S;
      assert.equal(input.touchRegions(ax, ay), 'visit_' + id);
      if (device === 'touch') input.virtual.add(input.touchRegions(ax, ay));
      else Object.assign(input.mouse, { x: x + w / 2, y: y + h / 2, clicked: true });
      step(s);
      assert.equal(s.walkTo?.zone, id);
      for (let i = 0; i < 240 && s.walkTo?.path.length && s.walkTo.path.length > 1; i++) s.steer(DT, false);
      for (let i = 0; i < 240 && s.walkTo && Math.hypot(g.x - s.figure.player.x, g.y - s.figure.player.y) > 40; i++) s.steer(DT, false);
      for (let i = 0; i < 40 && !app.visits.length; i++) step(s);
      assert.equal(s.lane?.gate.id, id);
      assert.deepEqual(app.visits, [['mode', { again: false, gate: id }]]);
    } finally { s.leave(); }
  }
  restore();
});

test('the gate never sets out while a trade is saving', () => {
  const { app, s } = openVillage({ gold: 10000 });
  try {
    standIn(s, 'east');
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
    assert.deepEqual(app.visits.at(-1), ['mode', { again: true, gate: 'east' }]);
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
    assert.equal(s.walkTo?.zone, 'east');
    assert.deepEqual(app.visits, []);
    step(s, 20); // past the lock the village opens with
    press(s, 'Digit5');
    assert.deepEqual(app.visits, [['mode', { again: false, gate: 'east' }]]);
  } finally { s.leave(); restore(); }
});

test('a second click on a sign or a pad confirmation also skips the walk to that stop', () => {
  for (const device of ['mouse', 'pad']) {
    const { app, s } = openVillage();
    try {
      input.device = device;
      step(s, 20);
      const choose = () => {
        const [x, y] = zone(s, 'east').signRect;
        Object.assign(input.mouse, { x: x + 3, y: y + 3, clicked: true });
        step(s);
      };
      if (device === 'mouse') choose();
      else { s.routeFocus = 4; press(s, 'Enter'); }
      assert.equal(s.walkTo?.zone, 'east');
      if (device === 'mouse') choose();
      else press(s, 'Enter');
      assert.deepEqual(app.visits, [['mode', { again: false, gate: 'east' }]]);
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

test('vertical footfalls cannot shake the square, the marker or a shop sign at rest', () => {
  // At this height the centred camera falls on half a display pixel.
  Object.assign(view, { W: 640, H: 337, S: 3, pxW: 1920, pxH: 1009 });
  const { s } = openVillage({ heroes: HERO_ORDER });
  const p = s.figure.player, ctx = view.ctx, fill = ctx.fillRect;
  let marker;
  try {
    ctx.fillRect = function (x, y, w, h) {
      if (w === 9 * s.cam.S && h === 3 * s.cam.S && this.fillStyle === '#281828') marker = y;
      fill.call(this, x, y, w, h);
    };
    step(s);
    const offset = () => Math.round((p.y - s.cam.y) * s.cam.S) - marker;
    const signs = () => s.village.zones.filter(z => !z.gate).map(z => z.signRect);
    const start = signs(), height = offset(), cameraY = s.cam.y;
    assert.ok(start.every(Boolean) && Number.isFinite(height));
    const poses = new Set();
    for (const y of [-1, 1, -1, 1]) {
      input.bot = { x: 0, y };
      for (let i = 0; i < 21; i++) {
        marker = null;
        step(s);
        poses.add(p._rect[4]);
        assert.equal(s.cam.y, cameraY, 'fixed camera');
        assert.equal(offset(), height, 'marker stays at the same height above the feet');
        assert.deepEqual(signs(), start, 'shops stay on the street throughout a stride');
      }
    }
    assert.ok(poses.size > 1, 'a real walk cycle');
  } finally { ctx.fillRect = fill; s.leave(); restore(); }
});

test('each board scrolls on the same display pixels as the scenery until it reaches the HUD', () => {
  for (const [pxW, pxH, S] of [[1366, 768, 3], [1280, 720, 2], [390, 844, 1]]) {
    Object.assign(view, { W: Math.ceil(pxW / S), H: Math.ceil(pxH / S), S, pxW, pxH });
    const { s } = openVillage({ stage: 3 });
    try {
      let scrolled = 0;
      for (const dy of [-1, 1]) {
        Object.assign(s.figure.player, { x: MX + 306, y: MY + (dy < 0 ? 240 : 124), vx: 0, vy: 0 });
        s.syncCam(0, true);
        input.bot = { x: 0, y: dy };
        step(s);
        const boards = () => s.village.zones.map(z => z.signRect && Math.round(z.signRect[1] * S));
        for (let i = 0; i < 105; i++) {
          const prev = boards(), oldY = s.cam.y;
          step(s);
          const delta = Math.round((s.cam.y - oldY) * s.cam.S);
          assert.ok(dy * delta >= 0, 'camera never backs up during a straight walk');
          boards().forEach((y, j) => {
            if (y === null || prev[j] === null) return;
            const d = y - prev[j];
            assert.ok(d >= Math.min(0, -delta) && d <= Math.max(0, -delta), s.village.zones[j].id + ' never jumps');
            if (Math.min(y, prev[j]) > 26 * S && Math.max(y, prev[j]) < (view.H - 55) * S) {
              assert.equal(d + delta, 0, 'locked to the scenery at ' + pxW);
              if (d) scrolled++;
            }
          });
        }
      }
      assert.ok(scrolled > 10, 'scroll exercised at ' + pxW);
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
      const [x, y, w, h] = zone(s, 'east').prop._rect;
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
      standIn(s, 'east');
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
      const { s } = openVillage({ stage: 3 });
      try {
        input.device = device;
        for (const id of ['nanni', 'kessa', 'stash', 'armory', ...GATE_IDS]) {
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
        const { s } = openVillage({ stage: 3 }, { atGate });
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

test('route tips follow deliberate hover or pad focus without sending the hero anywhere', () => {
  const { app, s } = openVillage();
  try {
    const route = s.routeButtons().find(r => r.id === 'armory');
    const [x, y] = route.rect;
    input.device = 'mouse';
    Object.assign(input.mouse, { x: x + 5, y: y + 5, moved: true });
    step(s);
    assert.equal(s.routeTip(route), null);
    step(s, 30);
    assert.match(s.routeTip(route)[0], /permanent upgrades/);
    app.settings.menuHelp = false;
    step(s);
    assert.equal(s.routeTip(route), null);
    app.settings.menuHelp = true;
    input.device = 'pad';
    s.routeFocus = 4;
    const gate = s.routeButtons()[4];
    step(s, 35);
    assert.equal(s.routeTip(gate), null);
    step(s, 20);
    assert.match(s.routeTip(gate)[0], /east road/);
    assert.equal(s.walkTo, null);
    assert.equal(s.panel, null);
    assert.equal(app.screenName, 'village');
  } finally {
    s.leave();
    restore();
  }
});

test('all 23 idle silhouettes stay separate at both spawns across the full recruitment order', () => {
  // Union each idle loop, so the worst combination of independent clocks
  // is covered, including a swinging pendant or a crest at full height.
  const masks = new Map();
  function mask(s, flip) {
    if (!masks.has(s)) {
      const covered = new Set();
      for (const i of s.idle) {
        const { buf } = s.frames[i];
        buf.d.forEach((c, j) => { if (c) covered.add(j); });
      }
      const offsets = [[], []];
      for (const j of covered) {
        const x = j % s.w - s.w / 2, y = Math.floor(j / s.w) - s.anchorY;
        offsets[0].push([x, y]);
        offsets[1].push([-x - 1, y]);
      }
      masks.set(s, offsets);
    }
    return masks.get(s)[flip ? 1 : 0];
  }
  // A copper victory can bring Ea-nasir to the fire long before the
  // final regular recruit. Check the original order and an early arrival.
  const early = HERO_ORDER.filter(id => id !== 'eanasir');
  early.splice(1, 0, 'eanasir');
  for (const heroes of [HERO_ORDER, early]) for (const hero of heroes) {
    const v = new Village({ heroes, hero });
    const grid = new Uint8Array(v.W * v.H);
    const check = ({ x, y, spr, flip }, name, mark) => {
      for (const [dx, dy] of mask(spr, flip)) {
        const i = (y + dy) * v.W + x + dx;
        if (grid[i]) assert.fail(name + ' overlaps another hero while ' + hero + ' is selected');
        if (mark) grid[i] = 1;
      }
    };
    for (const n of v.npcs) if (n.hero) check(n, n.hero, true);
    for (const atGate of [true, false]) {
      const start = v.spawn(atGate);
      check({ ...start, spr: SPR[hero], flip: start.face < 0 }, hero, false);
    }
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

test('unopened roads and the southern wall never accept exit input or trap the hero', () => {
  for (const stage of [1, 2, 3]) {
    const { app, s } = openVillage({ stage }), v = s.village, p = s.figure.player;
    const walls = [[272, VILLAGE.h - 18, 0, 1, 'south']];
    if (stage < 2) walls.push([272, 18, 0, -1, 'north']);
    if (stage < 3) walls.push([18, 160, -1, 0, 'west']);
    try {
      for (const [x, y, dx, dy, id] of walls) {
        Object.assign(p, { x: MX + x, y: MY + y, vx: 0, vy: 0 });
        const outside = { x: p.x + 45 * dx, y: p.y + 45 * dy };
        assert.equal(roadGate(v.gates, outside.x, outside.y), undefined, id);
        s.visit(id);
        assert.equal(s.walkTo, null);
        input.bot = { x: dx, y: dy };
        step(s, 36);
        assert.equal(s.lane, null);
        assert.equal(s.departure, null);
        assert.ok(v.open(p.x, p.y, p.r - .0001));
        const start = { x: p.x, y: p.y };
        input.bot = { x: -dx, y: -dy };
        step(s, 15);
        assert.ok((start.x - p.x) * dx + (start.y - p.y) * dy > 10, 'turn back from ' + id);
        assert.deepEqual(app.visits, []);
      }
    } finally { s.leave(); restore(); }
  }
});

test('returning to an earlier save restores its fence, paving and footsteps', () => {
  const initial = new Village(), middle = new Village({ modes: ['s15', 'dungeon'] });
  const all = new Village({ modes: ['s15', 'ranked', 'dungeon'] });
  const tones = v => [[VILLAGE.w - 8, 160], [272, 8], [8, 160], [272, VILLAGE.h - 8]]
    .map(([x, y]) => v.footfall(MX + x, MY + y));
  const first = ['stone', 'grass', 'grass', 'grass'], last = ['stone', 'stone', 'stone', 'grass'];
  assert.deepEqual(tones(initial), first);
  assert.deepEqual(tones(middle), ['stone', 'stone', 'grass', 'grass']);
  assert.deepEqual(tones(all), last);
  assert.notEqual(all.canvas, middle.canvas);
  assert.deepEqual(tones(initial), first);
  assert.deepEqual(tones(new Village()), first);
  assert.deepEqual(tones(all), last);
});

test('holding the stick at the Dungeon as an ineligible hero explains the requirement once and lets them turn away', () => {
  const { app, s } = openVillage({ stage: 2, heroes: ['knight', 'archer'], hero: 'archer' });
  try {
    standIn(s, 'north');
    assert.equal(s.near.verb, 'INFO');
    input.bot = { x: 0, y: -1 };
    step(s, 20);
    assert.equal(s.panel?.who, 'gates');
    assert.match(s.panel.dialog.lines.join(' '), /Ranger.*Beat the Dungeon with the Knight/);
    assert.equal(s.departure, null);
    press(s, 'Escape');
    step(s, 35);
    assert.equal(s.panel, null, 'dismissed with stick still held');
    assert.equal(s.departure, null);
    assert.deepEqual(app.visits, []);
    assert.equal(app.choice.mode, 's15');
    input.bot = { x: 0, y: 1 };
    step(s, 32);
    assert.equal(s.refused, null);
    assert.equal(s.near, null);
    input.bot = null;
    s.visit('north');
    step(s, 22);
    assert.equal(app.ui.focusId, 'detail_hero');
    press(s, 'Enter');
    assert.deepEqual(app.visits, [['hero', { again: false }]]);
  } finally { s.leave(); restore(); }
});

test('gates can be cancelled by pad without changing the last mode or walking', () => {
  const { app, s } = openVillage({ stage: 3, mode: 'dungeon' });
  try {
    input.device = 'pad';
    input.virtual.add('tabL');
    step(s);
    input.virtual.add('select');
    step(s, 23);
    assert.equal(s.panel?.who, 'gates');
    assert.equal(app.ui.focusId, 'road_north');
    input.virtual.add('down');
    step(s, 3);
    assert.equal(app.ui.focusId, 'road_west');
    input.virtual.add('back');
    step(s, 27);
    assert.equal(s.panel, null);
    assert.equal(app.choice.mode, 'dungeon');
    assert.equal(s.walkTo, null);
    assert.deepEqual(app.visits, []);
  } finally { s.leave(); restore(); }
});

test('the Dungeon sign stays visible over a returning hero at desktop and mobile zoom levels', () => {
  for (const [pxW, pxH, S] of [[1366, 768, 3], [1440, 810, 3], [1280, 720, 2], [780, 1688, 3], [1688, 780, 3]]) {
    Object.assign(view, { W: Math.ceil(pxW / S), H: Math.ceil(pxH / S), S, pxW, pxH });
    const { s } = openVillage({ stage: 3, heroes: HERO_ORDER, mode: 'dungeon' }, { atGate: true });
    try {
      step(s);
      const north = zone(s, 'north');
      assert.ok(north.signRect, 'north at ' + pxW);
      const [x, y, w, h] = north.signRect;
      assert.equal(input.touchRegions(x + w / 2, y + h / 2), 'visit_north');
    } finally { s.leave(); restore(); }
  }
});

test('a returning player can confirm the same gate, change modes, or step away without an accidental repeat', () => {
  for (const id of GATE_IDS) {
    const { app, s } = openVillage({ stage: 3, mode: BY_GATE[id] }, { atGate: true, again: true });
    try {
      press(s, 'Enter');
      assert.deepEqual(app.visits, [], 'protected on arrival');
      step(s, 22);
      assert.equal(s.near, null);
      press(s, 'Enter');
      assert.deepEqual(app.visits, [['mode', { gate: id, again: true }]]);
    } finally { s.leave(); restore(); }
  }
  const { app, s } = openVillage({ stage: 3, mode: 'dungeon' }, { atGate: true, again: true });
  try {
    input.bot = { x: 0, y: 1 };
    step(s, 30);
    input.bot = null;
    step(s, 6);
    press(s, 'Enter');
    assert.deepEqual(app.visits, []);
    s.visit('east');
    press(s, 'Digit5');
    assert.deepEqual(app.visits, [['mode', { gate: 'east', again: false }]]);
  } finally { s.leave(); restore(); }
});
