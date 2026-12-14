import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { mulberry32 } from '../public/js/engine/util.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { stairArt, stairPixels, brazier } from '../public/js/art/crypt-stairs.js';
import { TILE } from '../public/js/game/dungeon.js';
import { Game } from '../public/js/game/game.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function inRoom(fn, map = 'hell', softFlash = false) {
  const { bot, device } = input, random = Math.random;
  Math.random = mulberry32(609);
  input.device = 'touch';
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', map, diff: 'easy', seed: 609,
      meta: metaBonuses(defaultProfile()), settings: { softFlash } });
    g.banners.length = 0;
    g.enterCrypt({ key: '1,0', depth: 1, x: g.player.x, y: g.player.y });
    for (let i = 0; i < 95; i++) g.update(1 / 60);
    assert.ok(g.inCrypt);
    return fn(g, g.world);
  } finally {
    Math.random = random;
    Object.assign(input, { bot, device });
  }
}

test('six crypt palettes keep the stonework steady and the directions distinct in motion and with soft flashes', () => {
  const paints = new Set();
  for (const look of ['crypt', 'catacombs', 'undercroft', 'icecave', 'tomb', 'inferno']) {
    assert.equal(brazier(look).frames.length, 4);
    for (const down of [true, false]) {
      const first = stairPixels(look, down, 0), poses = new Set();
      assert.equal(first.w, 38);
      assert.equal(first.h, 26);
      paints.add(first.d.join(','));
      for (let k = 0; k < 6; k++) {
        const { d } = stairPixels(look, down, k);
        poses.add(d.join(','));
        assert.ok(d.every((p, i) => !!p === !!first.d[i]), look + ' footprint');
        assert.equal(stairArt(look, down, k * 0.21, true), stairArt(look, down, 0, false));
      }
      assert.equal(poses.size, 6);
      assert.equal(stairArt(look, down, 1.21, false), stairArt(look, down, 0, false));
    }
  }
  assert.equal(paints.size, 12);
});

test('the return lights leave the central path open and honour soft flashes', () => {
  for (const [map, soft] of [['forest', true], ['hell', false], ['frozen', false], ['desert', true], ['meadow', false]]) {
    inRoom((g, w) => {
      const lights = w.props.filter(p => p.spr === brazier(w.look));
      assert.equal(lights.length, 2, map);
      const [a, b] = lights;
      assert.equal((a.x + b.x) / 2, (w.startRoom.cx + 0.5) * TILE);
      assert.equal(a.y, b.y);
      assert.ok(b.x - a.x >= 4 * TILE);
      assert.ok(lights.every(p => w.seenAt(p.x, p.y)));
      const ctx = document.createElement('canvas').getContext('2d');
      const frame = time => { w.drawProp(ctx, g.cam, a, time); return a._rect[4]; };
      assert.equal(frame(0) === frame(0.16), soft);
      g.settings.softFlash = !soft;
      assert.equal(frame(0) === frame(0.16), !soft, 'toggling in the pause menu takes effect on this floor');
    }, map, soft);
  }
});

test('unseen enemies, their bright eyes and torch sprites stay behind the crypt fog', () => inRoom((g, w) => {
  const ctx = document.createElement('canvas').getContext('2d');
  const lamp = w.props.find(p => p.spr === brazier(w.look));
  const foe = g.spawnEnemy('skeleton', lamp.x, lamp.y, { instant: true });
  const tile = Math.floor(lamp.y / TILE) * w.W + Math.floor(lamp.x / TILE);
  const old = w.seen[tile];
  const draw = w.drawFog.bind(w);
  let fog = 0;
  w.drawFog = (...args) => { fog++; return draw(...args); };
  for (const visible of [true, false, true]) {
    w.seen[tile] = visible ? old : 0;
    w.fogDirty = true;
    g.draw(ctx);
    assert.equal(g.drawList.includes(lamp), visible);
    assert.equal(g.drawList.includes(foe), visible);
    assert.ok(g.drawList.every(p => !w.torches.includes(p) || w.seenAt(p.x, p.y)));
    assert.ok(g.enemies.includes(foe));
    let lit = false;
    w.addLights({ cam: g.cam, clock: g.clock, light(x, y) { if (x === lamp.x && y === lamp.y - 10) lit = true; } });
    assert.equal(lit, visible);
  }
  assert.equal(fog, 3);
}));

test('narrow touch banners keep the keeper warning and the manual strike instruction', () => inRoom((g, w) => {
  const rows = g.hud.layoutBanners(240, 426);
  assert.equal(rows.length, 2);
  assert.match(rows[0].sub, /Clock paused/);
  if (w.keeper) assert.match(rows[0].sub, /hoard keeper/);
  assert.match(rows[1].sub, /finger to strike/);
  assert.ok(rows.every(r => r.w <= 232 && !r.sub.includes('...')));
  const text = g.hud.layoutBanners(720, 400)[0].sub;
  assert.match(text, /stand[s]? still/);
}));

test('the sign clears the hero, the stair and the strike prompt even when approaching from above', () => inRoom((g, w) => {
  g.banners.length = 0;
  const { player: p, cam, hud } = g;
  const z = cam.S / view.S;
  hud.strikeBox = 55;
  for (const [W, H] of [[480, 270], [240, 426], [420, 195]]) {
    hud.layoutBanners(W, H);
    for (const off of [-28, 0, 14]) {
      p.x = w.entrance.x;
      p.y = w.entrance.y + off;
      cam.x = p.x - W / (2 * z);
      cam.y = p.y - H / (2 * z);
      const width = 151, height = 27;
      const [x, y] = hud.cryptSignPosition(W, H, w.entrance, width, height, true);
      assert.ok(x >= 3 && x + width <= W - 3 && y >= 0 && y + height < H);
      assert.ok(x + width <= W / 2 - 54 || x >= W / 2 + 54 ||
        y + height <= H / 2 - 29 || y >= H / 2 + 28);
    }
  }
}));
