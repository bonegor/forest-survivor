// A crowd struck at once (enemies.js FLASH_CROWD, the review of 22 November 2026): with more foes
// flashing on the screen than FLASH_CROWD.full, only so many of them, spread evenly by id, turn
// white; the rest take the white faintly over their own look, so a thick pack stays so many
// monsters. A small fight looks as it did; champions, bosses and boxes always flash whole; FLASHES:
// SOFT as ever. Game.draw counts the flashing foes on the screen as it gathers them.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { FLASH_CROWD, FLASH_HIT_SOFT } from '../public/js/game/enemies.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(fn, settings = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(3);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false, ...settings }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

const ctx = () => {
  const c = document.createElement('canvas').getContext('2d');
  c.drawImage = () => {};
  return c;
};

function pack(g, n, o = {}) {
  const p = g.player, out = [];
  for (let i = 0; i < n; i++) {
    const e = g.spawnEnemy('skeleton', p.x + 20 + (i % 30) * 3, p.y - 40 + Math.floor(i / 30) * 3, { instant: true, ...o });
    e.flash = 0.09;
    out.push(e);
  }
  return out;
}

test('up to the crowd\'s count every struck foe turns white, as it always did', () =>
  game((g) => {
    const foes = pack(g, FLASH_CROWD.full), c = ctx();
    g.flashCrowd = FLASH_CROWD.full;
    for (const e of foes) {
      e.draw(c, g.cam);
      assert.equal(e._flashA, 1);
      assert.notEqual(e._img, e.spr.frames[e._fi].get(e.face < 0), 'white, not its own look');
    }
  }));

test('a thick crowd struck at once: about the count white, the rest a pale wash over their look; champions whole', () =>
  game((g) => {
    const foes = pack(g, 400), c = ctx(), champ = pack(g, 1, { elite: true })[0];
    g.flashCrowd = 401;
    let full = 0;
    for (const e of foes) {
      e.draw(c, g.cam);
      if (e._flashA === 1) full++;
      else {
        assert.equal(e._flashA, FLASH_CROWD.alpha);
        assert.equal(e._img, e.spr.frames[e._fi].get(e.face < 0), 'its own look under the wash');
      }
    }
    assert.ok(full >= 30 && full <= 50, `about ${FLASH_CROWD.full} white (${full})`);
    champ.draw(c, g.cam);
    assert.equal(champ._flashA, 1, 'a champion flashes whole');
  }));

test('FLASHES: SOFT lays its faint white over every one, crowd or not', () =>
  game((g) => {
    const foes = pack(g, 100), c = ctx();
    g.flashCrowd = 100;
    for (const e of foes) {
      e.draw(c, g.cam);
      assert.equal(e._flashA, FLASH_HIT_SOFT);
    }
  }, { softFlash: true }));

test('the frame counts the flashing foes on the screen, before any is drawn', () =>
  game((g, p) => {
    pack(g, 12);
    const far = g.spawnEnemy('skeleton', p.x + 4000, p.y, { instant: true });
    far.flash = 0.09;
    const still = g.spawnEnemy('skeleton', p.x - 30, p.y, { instant: true });
    still.flash = 0;
    g.draw(document.createElement('canvas').getContext('2d'));
    assert.equal(g.flashCrowd, 12);
  }));
