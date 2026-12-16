// Late-game builds can light the hero's whole neighbourhood even with
// only a few enemies left. Exercise the same renderers the fight uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seededGame } from './helpers/game.js';
import { SceneDraw } from '../public/js/game/scene-draw.js';
import { Lantern } from '../public/js/game/weapons-light.js';
import { Slash } from '../public/js/game/effects.js';
import { spawnProjectile } from '../public/js/game/projectiles.js';

function sample(effect) {
  const calls = [];
  const ctx = { globalAlpha: 1, drawImage(...args) { calls.push({ alpha: this.globalAlpha, width: args.at(-2) }); } };
  effect.drawGlow(ctx, { x: 0, y: 0, S: 3 });
  assert.equal(ctx.globalAlpha, 1, 'the next effect keeps its own brightness');
  assert.equal(calls.length, 1);
  return calls[0];
}

test('overlapping Beacon beams keep their reach and rotation while sharing the available light', () => seededGame(g => {
  const w = g.addWeapon('beacon'), lamp = new Lantern(g, w);
  Object.assign(w.s, { amount: 2, area: 1.5 });
  const start = sample(lamp);
  assert.equal(start.alpha, 1, 'two ordinary cones keep their full light');
  Object.assign(w.s, { amount: 6, area: 2.8125 });
  const before = [lamp.reach, lamp.half, lamp.ang, w.s.dmg];
  const wide = sample(lamp);
  assert.ok(wide.alpha > .2 && wide.alpha < .45);
  assert.ok(wide.width > start.width);
  g.settings.softFlash = true;
  const soft = sample(lamp);
  assert.equal(soft.width, wide.width);
  assert.ok(soft.alpha > 0 && soft.alpha < wide.alpha);
  assert.deepEqual([lamp.reach, lamp.half, lamp.ang, w.s.dmg], before);
}, { seed: 3111 }));

test('Excalibur keeps the full-sized strike and fades out its halo with the last crescent', () => seededGame((g, p) => {
  const w = g.addWeapon('excalibur');
  const slash = new Slash(g, w, 0, 89, Math.PI / 2, 60, true);
  const wave = spawnProjectile(g, { kind: 'wave', x: p.x, y: p.y, z: 7, ang: 0,
    speed: 200, life: .6, r: 33, dmg: 36, pierce: 999, w, type: 'holy' });
  const blade = sample(slash), glow = sample(wave);
  assert.ok(blade.alpha > 0 && blade.alpha < .3);
  assert.ok(glow.alpha > 0 && glow.alpha < .45);
  g.settings.softFlash = true;
  assert.ok(sample(slash).alpha < blade.alpha);
  const soft = sample(wave);
  assert.ok(soft.alpha < glow.alpha);
  wave.life = .075;
  assert.equal(sample(wave).alpha, soft.alpha / 2);
  assert.deepEqual([slash.R, slash.dmg, wave.r, wave.dmg, wave.pierce], [89, 60, 33, 36, 999]);
}, { seed: 3112 }));

test('only sustained slow drawing switches a field of drops or effects to art resolution', t => {
  let now = 0, cost = 18, drawn = 0;
  t.mock.method(performance, 'now', () => now);
  const ctx = { drawImage() {} };
  const cam = { x: 0, y: 0, S: 3, W: 640, H: 360, pxW: 1920, pxH: 1080 };
  const g = {
    cam, syncCam() {}, enemies: { length: 95 }, pickups: { length: 300 },
    projectiles: { length: 0 }, effects: { length: 0 },
    drawField() { drawn = cam.S; now += cost; },
  };
  function frame() {
    SceneDraw.draw.call(g, ctx);
    assert.equal(cam.S, 3, 'restore the camera for the next pass');
    return drawn;
  }
  for (let i = 0; i < 5; i++) assert.equal(frame(), 3);
  cost = 5;
  for (let i = 0; i < 10; i++) assert.equal(frame(), 3, 'a brief slowdown passes');
  cost = 18;
  for (let i = 0; i < 6; i++) assert.equal(frame(), 3);
  assert.equal(frame(), 1);
  g.pickups.length = 180;
  assert.equal(frame(), 1, 'collecting a few drops should not flip the scale back and forth');
  g.pickups.length = 30;
  assert.equal(frame(), 3);
  g.effects.length = 44;
  g.projectiles.length = 39;
  for (let i = 0; i < 6; i++) assert.equal(frame(), 3);
  assert.equal(frame(), 1, 'a flurry of projectiles can also need help');
  g.effects.length = g.projectiles.length = 0;
  assert.equal(frame(), 3);
  g.player = { weapons: Array(6) };
  g.particles = { n: 620 };
  cost = 8;
  for (let i = 0; i < 10; i++) assert.equal(frame(), 3, 'a fast full build keeps full resolution');
  cost = 20;
  for (let i = 0; i < 6; i++) assert.equal(frame(), 3);
  assert.equal(frame(), 1);
  g.particles.n = 30;
  assert.equal(frame(), 1, 'stay steady between salvos');
  g.inCrypt = {};
  assert.equal(frame(), 3, 'reset on entering a quiet crypt');
});
