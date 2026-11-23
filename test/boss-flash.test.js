// A boss or crypt lord under fire (the 22 November 2026 review): with every blow his whole picture
// went flat white for 0.09 s, so under steady fire he was a blank cut-out a fifth to a half of the
// time, his eyes, rim and wind-up poses out with it. Now his white silhouette comes at most once in
// BOSS_FLASH.every s and any other moment of a blow's flash lays that white over his own picture
// (BOSS_FLASH.wash). Draw only: e.flash, his hit stretch and his body are as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { BOSS_FLASH, FLASH_HIT_SOFT } from '../public/js/game/enemies.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(settings = {}) {
  const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false, ...settings } });
  g.spawner.update = () => {};
  g.enemies = [];
  g.player.weapons = [];
  g.player.devGod = true;
  return g;
}
const ctx = () => document.createElement('canvas').getContext('2d');
const frameOf = (e) => e.drawSprite.frames[e.frameIndex()];

test('a struck boss goes white once, then the white is laid over his own picture, eyes and rim lit', () => {
  const g = game(), c = ctx(), p = g.player;
  const king = g.spawnEnemy('boneking', p.x + 60, p.y, { instant: true, always: true });
  king.spawnT = 0;
  king.flash = 0.09;
  king.draw(c, g.cam);
  const fr = frameOf(king), flip = king.face < 0;
  assert.equal(king._img, fr.white(flip), 'the first blow: his white silhouette');
  assert.equal(king._flashA, 1);
  // A blow a little later, inside BOSS_FLASH.every: his picture, the white over it.
  king.life += BOSS_FLASH.full + 0.02;
  king.flash = 0.09;
  const drawn = [];
  const draw = c.drawImage.bind(c);
  c.drawImage = (img, ...a) => {
    drawn.push([img, c.globalAlpha]);
    return draw(img, ...a);
  };
  king.draw(c, g.cam);
  assert.equal(king._img, fr.get(flip), 'his own picture');
  assert.equal(king._flashA, BOSS_FLASH.wash);
  assert.ok(drawn.some(([img, a]) => img === fr.white(flip) && Math.abs(a - BOSS_FLASH.wash) < 1e-9), 'the white laid over it');
  drawn.length = 0;
  let rim = 0;
  king.drawRim = () => rim++;
  king.drawEmissive(c, g.cam);
  assert.ok(drawn.some(([img]) => img === (flip ? fr.emf : fr.em)), 'his eyes stay lit');
  assert.ok(rim > 0, 'and his burning rim');
});

test('under steady fire his white silhouette shows at most once in BOSS_FLASH.every s, briefly', () => {
  for (const [id, o] of [['butcher', {}], ['skeletonarcher', { lord: true }]]) {
    const g = game(), c = ctx(), p = g.player;
    const e = g.spawnEnemy(id, p.x + 60, p.y, { instant: true, always: true, ...o });
    e.spawnT = 0;
    let white = 0, draws = 0, run = 0, longest = 0, since = 0, gap = 0;
    for (let i = 0; i < 120; i++) {
      e.flash = 0.09; // struck every frame
      e.draw(c, g.cam);
      draws++;
      if (e._flashA === 1) {
        white++;
        run += 1 / 60;
        longest = Math.max(longest, run);
        since = 0;
      } else {
        run = 0;
        since += 1 / 60;
        gap = Math.max(gap, since);
        assert.equal(e._flashA, BOSS_FLASH.wash, `${id}: washed between`);
      }
      e.life += 1 / 60;
    }
    assert.ok(white / draws <= BOSS_FLASH.full / BOSS_FLASH.every + 0.05, `${id}: white on ${white} of ${draws} draws`);
    assert.ok(longest <= BOSS_FLASH.full + 1 / 60 + 1e-9, `${id}: white at most ${longest.toFixed(3)} s at a stretch`);
    assert.ok(gap <= BOSS_FLASH.every + 1e-9, `${id}: but a white pop every ${BOSS_FLASH.every} s`);
  }
});

test('the boss flash is drawn only: his flash, hit stretch and body are as they were', () => {
  const g = game(), c = ctx(), p = g.player;
  const e = g.spawnEnemy('butcher', p.x + 60, p.y, { instant: true, always: true });
  e.spawnT = 0;
  e.flash = 0.09;
  e.draw(c, g.cam);
  const body = [...e.body()];
  e.life += 0.1;
  e.draw(c, g.cam);
  e.life -= 0.1;
  assert.equal(e.flash, 0.09);
  assert.deepEqual([...e.body()], body, 'the same body, stretched as struck');
});

test('the horde and champions still flash white with their ink kept; FLASHES: SOFT stays faint on a boss', () => {
  const g = game(), c = ctx(), p = g.player;
  const z = g.spawnEnemy('zombie', p.x + 40, p.y, { instant: true, always: true });
  z.spawnT = 0;
  for (let i = 0; i < 3; i++) {
    z.flash = 0.09;
    z.draw(c, g.cam);
    assert.equal(z._img, frameOf(z).variant('white-ink', null, z.face < 0), 'a plain foe: the white-ink frame');
    assert.equal(z._flashA, 1);
    z.life += 0.1;
  }
  const soft = game({ softFlash: true }), b = soft.spawnEnemy('boneking', soft.player.x + 60, soft.player.y, { instant: true, always: true });
  b.spawnT = 0;
  for (let i = 0; i < 3; i++) {
    b.flash = 0.09;
    b.draw(c, soft.cam);
    assert.equal(b._flashA, FLASH_HIT_SOFT);
    assert.equal(b._img, frameOf(b).get(b.face < 0));
    b.life += 0.1;
  }
});

test('a body back from the pool brings no white frame’s stamp', () => {
  const g = game(), c = ctx(), p = g.player;
  const king = g.spawnEnemy('boneking', p.x + 60, p.y, { instant: true, always: true });
  king.spawnT = 0;
  king.flash = 0.09;
  king.draw(c, g.cam);
  assert.equal(king._flashA, 1);
  g.killEnemy(king);
  g.update(1 / 60);
  const fresh = g.spawnEnemy('boneking', p.x + 60, p.y, { instant: true, always: true });
  assert.ok(fresh === king, 'the pool handed his body on');
  fresh.spawnT = 0;
  fresh.life = 0.1;
  fresh.flash = 0.09;
  fresh.draw(c, g.cam);
  assert.equal(fresh._flashA, 1, 'a new boss’s first blow is white');
});
