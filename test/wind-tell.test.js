// A foe winding up to charge or shoot (the 22 November 2026 review): the burn's orange tint alone
// hardly showed on a red Cultist or an orange Hellhound. Now it is paled on the tint's beat
// (WIND_FLASH), a caster with no drawing frame of its own gathers its bolt at its hand (MOTE), and a
// charger rears back from its line (WIND_LEAN). All drawn only: its body stays on its feet.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { WIND_FLASH, WIND_LEAN, FLASH_HIT_SOFT } from '../public/js/game/enemies.js';
import { glow } from '../public/js/game/fxsprites.js';
import { SHOT_LOOK } from '../public/js/game/projectiles.js';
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
function foe(g, id, o = {}) {
  const p = g.player, e = g.spawnEnemy(id, p.x + 50, p.y, { instant: true, always: true, ...o });
  e.spawnT = 0;
  e.shake = 0;
  return e;
}
// Its life on the tint's on-beat (Enemy.draw: floor(life * 20) odd) or off it.
const ON = 0.075, OFF = 0.125;

test('a winding foe is paled on its tint’s beat, steadily with FLASHES: SOFT, never while frozen', () => {
  const g = game(), c = ctx(), e = foe(g, 'cultist');
  e.state = 'wind';
  e.stateT = 0.3;
  e.life = ON;
  e.draw(c, g.cam);
  assert.equal(e._flashA, WIND_FLASH.a, 'on the beat');
  assert.equal(e._look, 2, 'its burning look by night');
  e.life = OFF;
  e.draw(c, g.cam);
  assert.equal(e._flashA, 0, 'off the beat');
  e.life = ON;
  e.freezeT = 1;
  e.draw(c, g.cam);
  assert.equal(e._flashA, 0, 'frozen: no wind-up shows');
  e.freezeT = 0;
  // A blow's flash wins.
  e.flash = 0.09;
  e.draw(c, g.cam);
  assert.equal(e._flashA, 1);
  e.flash = 0;
  const soft = game({ softFlash: true }), s = foe(soft, 'hellhound');
  s.state = 'wind';
  s.stateT = 0.2;
  s.lockX = 1;
  for (const life of [ON, OFF]) {
    s.life = life;
    s.draw(c, soft.cam);
    assert.equal(s._flashA, WIND_FLASH.soft, 'held steady with FLASHES: SOFT');
  }
  s.flash = 0.09;
  s.draw(c, soft.cam);
  assert.equal(s._flashA, FLASH_HIT_SOFT);
  // A crypt lord winding up has his own light and rim: no pale pulse.
  const lord = foe(g, 'skeletonarcher', { lord: true });
  lord.state = 'wind';
  lord.stateT = 0.3;
  lord.life = ON;
  lord.draw(c, g.cam);
  assert.equal(lord._flashA, 0);
});

test('a frameless caster gathers its bolt at its hand as it winds up; one with a drawing frame does not', () => {
  const g = game(), c = ctx();
  const sizes = (e, color) => {
    const out = [];
    const draw = c.drawImage.bind(c);
    c.drawImage = (img, x, y, w, h, ...a) => {
      if (img === glow(color)) out.push(w);
      return draw(img, x, y, w, h, ...a);
    };
    e.draw(c, g.cam);
    e.drawEmissive(c, g.cam);
    c.drawImage = draw;
    return out;
  };
  const cultist = foe(g, 'cultist'), wind = cultist.def.shot.wind;
  const tint = SHOT_LOOK[cultist.def.shot.kind].glow;
  assert.ok(tint, 'windup uses the light of the incoming bolt');
  cultist.state = 'move';
  assert.deepEqual(sizes(cultist, tint), [], 'none while it walks');
  cultist.state = 'wind';
  cultist.stateT = wind * 0.9;
  const early = sizes(cultist, tint);
  cultist.stateT = wind * 0.1;
  const late = sizes(cultist, tint);
  assert.equal(early.length, 1);
  assert.equal(late.length, 1);
  cultist.freezeT = 1;
  assert.deepEqual(sizes(cultist, tint), [], 'freeze interrupts the warning');
  assert.ok(late[0] > early[0], `it swells as the shot nears (${early[0].toFixed(1)} -> ${late[0].toFixed(1)})`);
  // Each in its own bolt's colour.
  const witch = foe(g, 'frostwitch');
  witch.state = 'wind';
  witch.stateT = 0.2;
  assert.equal(sizes(witch, '#2ce8f5').length, 1, 'the Frost Witch’s is ice');
  const mage = foe(g, 'skeletonmage');
  mage.state = 'wind';
  mage.stateT = 0.2;
  assert.equal(sizes(mage, '#f77622').length, 0, 'the Skeleton Mage raises his own casting hand instead');
});

test('a charger rears back from its line as it winds up, its body left on its feet', () => {
  const g = game(), c = ctx(), e = foe(g, 'hellhound'), S = g.cam.S;
  e.state = 'wind';
  e.lockX = 1;
  e.lockY = 0;
  e.life = OFF;
  e.stateT = e.def.charge.wind;
  e.draw(c, g.cam);
  const start = [...e._rect], body = [...e.body()];
  e.stateT = 0;
  e.draw(c, g.cam);
  assert.ok(Math.abs(start[0] - e._rect[0] - WIND_LEAN * S) < 1e-9, `drawn ${((start[0] - e._rect[0]) / S).toFixed(2)} px back from the line`);
  assert.equal(e._rect[1], start[1]);
  assert.deepEqual([...e.body()], body, 'the same body');
});
