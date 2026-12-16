// What the game's draw passes ask of the horde's GPU batch (engine/glbatch.js). Where WebGL2
// draws, Game.draw hands the pickups and shadows, the y-sorted figures and props, the particles, the night
// edge, the unlit layer and the particles' glow to one GLBatch, which answers only the few 2D calls
// those passes make: a call it lacks throws only where the GPU draws (each frame stopped part-way),
// and a colour, a blend or a setting it can't honour is dropped only there. Node has no WebGL2, so
// every other test draws these passes the 2D way. Here a game full of what those passes draw (a
// horde in every state that changes how a foe is drawn, a lord winding a volley, raised dead,
// pickups, shrines, crypt doors, the map's props, particles plain and glowing) draws a few frames
// through a GLBatch over a recording stand-in for WebGL2, on every Survival map, a Dungeon Run
// floor and in a crypt: no pass may read or set what the batch has not, nor leave anything out
// (GLBatch.unsupported), and each pass puts its quads on the batch.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GLBatch, useBatch } from '../public/js/engine/glbatch.js';
import { Minion } from '../public/js/game/minions.js';
import { Ring } from '../public/js/game/effects.js';
import { P, PC } from '../public/js/game/particles.js';
import { SPR } from '../public/js/engine/sprites.js';
import { CHAMPION_MODS } from '../public/js/data/enemies.js';
import { MAPS } from '../public/js/data/maps.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { fakeGL } from './helpers/fake-gl.js';

view.pxW = 1280;
view.pxH = 720;

// Game.draw's passes on the batch, in the order it begins them each frame.
const PASSES = ['shadows', 'figures', 'particles', 'night edge', 'unlit', 'glow'];
const FRAMES = 3;
const SWIFT = CHAMPION_MODS.find((m) => m.id === 'swift');

// The batch behind a stand-in that writes down whatever is read or set on it that a GLBatch has
// not (its own fields and its methods), and how many quads each pass begun on it queues.
function watched(b) {
  const has = new Set();
  for (let o = b; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) for (const k of Reflect.ownKeys(o)) has.add(k);
  const strange = new Set(), quads = [];
  const proxy = new Proxy(b, {
    get(t, k, r) {
      if (typeof k === 'string' && !has.has(k)) strange.add('reads ' + k);
      if (k === 'begin') return (...a) => (quads.push(0), t.begin.apply(r, a));
      if (k === 'quad') return (...a) => (quads[quads.length - 1]++, t.quad.apply(r, a));
      return Reflect.get(t, k, r);
    },
    set(t, k, v, r) {
      if (typeof k === 'string' && !has.has(k)) strange.add('sets ' + k);
      return Reflect.set(t, k, v, r);
    },
  });
  return { proxy, strange, quads };
}

// Everything the batched passes draw, about the hero: put there anew each frame, as the frame's
// update may have moved it on (a foe's wind-up spent, a mark worn off).
function populate(g, p) {
  const at = (dx, dy) => [p.x + dx, p.y + dy];
  const foe = (type, dx, dy, o = { instant: true }) => g.spawnEnemy(type, ...at(dx, dy), { hpMul: 1000, ...o });
  foe('skeleton', 40, 0);
  foe('bat', 0, -70);
  const rising = foe('zombie', -40, 10, {}); // not instant: it comes up out of the ground
  const champion = foe('skeleton', 60, -30, { instant: true, elite: true, mod: SWIFT });
  const frozen = foe('zombie', -60, -20);
  const struck = foe('skeleton', 20, 40);
  const caster = foe('cultist', -20, -50);
  const marked = foe('skeleton', 80, 30);
  const eater = foe('skeleton', -80, 30);
  const lord = foe('skeletonarcher', 100, -60, { instant: true, lord: true });
  const states = () => {
    rising.spawnT = rising.spawnMax * 0.5;
    Object.assign(champion, { _trailX: champion.x - 8, _trailY: champion.y, _trailT: champion.life });
    frozen.freezeT = 2;
    struck.flash = 0.1;
    Object.assign(caster, { state: 'wind', stateT: caster.def.shot.wind / 2 });
    Object.assign(marked, { brandT: 2, curseT: 2, confuseT: 2 });
    eater.ate = 5;
    Object.assign(lord, { sleeping: false, state: 'wind', stateT: 0.2, volleyWind: 0.4, volleyCount: 3, volleyAim: 0.5 });
  };
  for (const [dx, rise] of [[30, 0], [-30, 0.2]]) {
    const m = new Minion(g, ...at(dx, 20), { dmg: 1, dur: 99 });
    m.rise = rise;
    g.minions.push(m);
  }
  g.addPickup('gem', ...at(16, 8), 5, { pop: false });
  g.addPickup('coin', ...at(-16, 8), 1, { pop: false });
  g.addPickup('gem', ...at(36, 33), 100, { pop: false, t: 0.1 });
  g.addPickup('item', ...at(53, 12), 0, { pop: false, item: { slot: 'shield', rarity: 4 } });
  g.addPickup('chest', ...at(-38, 21), 0, { pop: false, kind: 'boss' });
  g.addPickup('skull', ...at(-47, 28), 1, { pop: false });
  g.addPickup('stall', ...at(-65, 12), 0, { pop: false });
  g.shrines.push({ x: p.x + 50, y: p.y + 60, type: 'fury', used: false, t: 0, shrine: true });
  g.shrines.push({ x: p.x - 50, y: p.y + 60, type: 'fortune', used: true, t: 0, shrine: true });
  const door = SPR[g.look.crypt.door] || SPR.crypt;
  g.crypts.push({ key: 'open', x: p.x + 120, y: p.y + 20, depth: 1, t: 0, sealed: false, spr: door, crypt: true });
  g.crypts.push({ key: 'shut', x: p.x - 120, y: p.y + 20, depth: 1, t: 0, sealed: true, spr: door, crypt: true });
  g.effects.push(new Ring(g, p.x, p.y, 4, 40, 99, '#feae34')); // a weapon's blast: the mask is replayed from the batch
  const sparks = () => {
    for (let i = 0; i < 12; i++) {
      const [x, y] = at(i * 8 - 48, -10);
      g.particles.emit(x, y, 4, 0, 0, 0, 5, 1 + (i % 3), PC.w, 0);
      g.particles.emit(x, y + 6, 4, 0, 0, 0, 5, 2, PC.w, P.GLOW | P.FADE);
      g.particles.emit(x, y + 12, 4, 0, 0, 0, 5, 1, PC.w, P.GLOW | P.STAR);
    }
  };
  return () => {
    states();
    sparks();
  };
}

// A game on a world, populated, drawn FRAMES frames through a watched GLBatch: what each pass
// queued and whatever it asked that the batch has not.
function drawn(o, enter) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(11);
  const b = new GLBatch({ width: 1, height: 1, addEventListener() {} }, fakeGL().gl);
  const { proxy, strange, quads } = watched(b);
  useBatch(proxy);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    if (enter) enter(g);
    const again = populate(g, g.player);
    const ctx = document.createElement('canvas').getContext('2d');
    const asked = [];
    for (let f = 0; f < FRAMES; f++) {
      again();
      try {
        g.draw(ctx);
      } catch (e) {
        asked.push(`frame ${f} threw: ${e.message}`);
        break;
      }
      g.update(1 / 30);
    }
    return { g, asked: [...asked, ...strange, ...b.unsupported], quads };
  } finally {
    useBatch(null);
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

const WORLDS = [
  ...Object.keys(MAPS).map((map) => [map, { map }]),
  ['a Dungeon Run floor', { mode: 'dungeon' }],
  ['a crypt', { map: 'forest' }, (g) => {
    g.enterCrypt({ key: '1,0', depth: 1, x: g.player.x, y: g.player.y });
    for (let i = 0; i < 600 && !(g.inCrypt && g.state === 'play'); i++) g.update(1 / 60);
    assert.ok(g.inCrypt && g.state === 'play', 'down in the crypt');
  }],
];

for (const [label, o, enter] of WORLDS) {
  test(`${label}: every pass drawn on the GPU's batch asks only what it answers, and leaves nothing out`, () => {
    const { g, asked, quads } = drawn(o, enter);
    assert.deepEqual(asked, [], 'asked of the batch and not answered');
    assert.equal(quads.length, PASSES.length * FRAMES, 'six passes a frame begun on the batch');
    const props = g.drawList.filter((x) => x !== g.player && !x.def && !x.minion && !x.shrine && !x.crypt);
    assert.ok(props.length > 0, 'the world\'s props are among the figures');
    for (let f = 0; f < FRAMES; f++) {
      PASSES.forEach((pass, i) => {
        if (pass === 'night edge' && g.world.daylight) return;
        assert.ok(quads[f * PASSES.length + i] > 0, `frame ${f}: the ${pass} pass drew on the batch`);
      });
    }
  });
}
