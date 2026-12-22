import test, { describe, before, after } from 'node:test';
import { POLISHED_HERO_ART } from '../public/js/art/heroes-v1/index.js';
import { V2_HERO_ART } from '../public/js/art/heroes-v2/index.js';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { ART } from '../public/js/art/defs.js';
import { buildSprite, SPR, buildSprites } from '../public/js/engine/sprites.js';
import { Game } from '../public/js/game/game.js';
import { heroAttackPose, strikeClip } from '../public/js/game/hero-animation.js';
import { releaseProjectile, spawnProjectile } from '../public/js/game/projectiles.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

for (const wild of [false, true]) describe(wild ? 'Archived V2' : 'Archived redraw', () => {
  before(() => buildSprites(wild ? V2_HERO_ART : POLISHED_HERO_ART));
  after(() => buildSprites());

  // Original collision height, drawn height in the field and during a hand strike.
  const releases = {
    trailblazer: ['waylineArrow', 14, wild ? 20 : 16, 19],
    marksman: ['splitpin', 11, wild ? 19 : 16, 18],
    witchhunter: ['bolt', 7, 14, 17],
    boltguard: ['ratchetBolt', 12, wild ? 17 : 15, 18],
    mage: ['fireball', 8, 17, 20],
    rogue: ['dagger', 7, 15, 16],
  };

  test('manual shots follow the aim while keeping the foot phase, facing and original strike clock', () => {
    for (const id of ['archer', ...Object.keys(releases)]) {
      const spr = SPR[id], clip = strikeClip(spr);
      const old = buildSprite(id, ART[id]);
      assert.deepEqual(clip, strikeClip(old));
      assert.ok(!old.aimFrames);
      for (const face of [1, -1]) for (let step = -1; step < 16; step++) {
        const player = { face, moving: step >= 0, walking: step >= 0, strikeAt: 0 };
        const g = { player, inCrypt: {}, clock: clip.delay };
        const level = step < 0 ? spr.attack[clip.hit] : spr.attackWalk[clip.hit][step];
        const [up, rise, fall, down] = spr.aimFrames[level];
        const distinct = new Set();
        for (const [i, frame] of [up, rise, level, fall, down].entries()) {
          const angle = (i - 2) * Math.PI / 4;
          player.strikeAng = face < 0 ? Math.PI - angle : angle;
          const { frame: drawn, flip } = heroAttackPose(g, spr, step);
          assert.equal(drawn, spr.frames[frame], id);
          assert.equal(flip, face < 0);
          distinct.add(drawn);
        }
        assert.equal(distinct.size, 5);
        assert.equal(player.face, face);
        assert.equal(heroAttackPose({ ...g, inCrypt: null }, spr, step), null, 'no field pose substitution');
        player.strikeAng = face < 0 ? Math.PI / 4 : Math.PI * .75;
        assert.equal(heroAttackPose(g, spr, step), null, 'a backward shot never reverses movement');
      }
    }
  });

  function launch(hero, crypt, angle = 0, face = 1, moving = false) {
    const g = new Game({ hero, mode: 's15', settings: {}, meta: metaBonuses(defaultProfile()), crypts: false });
    g.enemies.length = 0;
    g.world.solid = () => false;
    const p = g.player, w = g.mainWeapon();
    const foe = g.spawnEnemy('skeleton', p.x + 92 * Math.cos(angle), p.y + 92 * Math.sin(angle), {
      instant: true, always: true, hpMul: 100,
    });
    g.grid.rebuild(g.enemies, p.x, p.y);
    w.cd = 0;
    if (crypt) {
      g.inCrypt = {};
      Object.assign(p, { face, walking: moving, moving });
      p.strike(angle, g.clock);
      w.strike(angle, 0, foe);
      w.update(0, true);
    } else w.update(0);
    const shot = [...g.projectiles, ...g.effects].find(s => s.kind === SPR[hero].shotOrigin.kind);
    assert.ok(shot, hero + ' released its own weapon');
    return shot;
  }

  for (const [id, [, z, ready, strike]] of Object.entries(releases)) {
    test(id + ' releases from the hand, retaining the original collision height', () => {
      for (const crypt of [false, true]) {
        const shot = launch(id, crypt), hand = crypt ? strike : ready;
        assert.equal(shot.z, z);
        assert.equal(shot.drawHeight, hand);
        const calls = [], ctx = { drawImage(img, x, y, w, h) { calls.push([x + w / 2, y + h / 2]); } };
        const cam = { x: shot.x - 100, y: shot.y - 100, pxW: 400, pxH: 400, S: 2 };
        for (let turn = 0; turn < 8; turn++) {
          shot.ang = turn * Math.PI / 4;
          shot.draw(ctx, cam);
          assert.deepEqual(calls.at(-1), [200, 200 - hand * 2]);
        }
        if (id === 'mage') {
          const n = calls.length;
          shot.drawGlow(ctx, cam);
          assert.equal(calls.length, n + 1);
          assert.deepEqual(calls.at(-1), calls.at(-2), 'the glow follows the fireball');
        }
        let height = hand;
        for (let distance = 1; distance <= 80; distance++) {
          shot.t = distance / shot.v0;
          assert.ok(shot.drawHeight <= height && shot.drawHeight >= z);
          if (distance <= 20) assert.equal(shot.drawHeight, hand, 'level through the grip');
          height = shot.drawHeight;
          assert.equal(shot.z, z);
        }
        assert.equal(height, z, 'back on the normal flight path');
      }
    });
  }

  test('up and down, each shot leaves the correct hand even if the hero turns the next frame', () => {
    for (const id of ['archer', ...Object.keys(releases)]) {
      const origin = SPR[id].shotOrigin;
      for (const face of [-1, 1]) for (const move of [true, false]) for (const side of [-1, 1]) {
        const shot = launch(id, true, side * Math.PI / 2, face, move);
        const p = shot.g.player;
        const key = (side === -1 ? 'up' : 'down') + (move ? 'Walk' : '');
        const [x, y] = origin[key];
        assert.ok(Math.abs(x) >= 6, id + ' has a visible grip offset');
        assert.ok(Math.abs(shot.x - p.x) < 1e-6);
        assert.ok(Math.abs(shot.vx) < 1e-6);
        assert.equal(Math.sign(shot.vy), side);
        p.face = -face;
        for (const distance of [0, 22, 44, 66, 88]) {
          shot.t = distance / shot.v0;
          const weight = distance <= 22 ? 1 : distance === 44 ? .5 : 0;
          assert.equal(shot.drawX, shot.x + face * x * weight, id + ' ' + key);
          const height = id === 'archer' ? 19 : -y;
          assert.equal(shot.drawHeight, shot.z + (height - shot.z) * weight);
        }
      }
    }
  });

  test('returning a vertical shot to the pool clears the offset for a radial volley', () => {
    const shot = launch('archer', true, Math.PI / 2), { g, w, kind, z, x, y } = shot;
    assert.notEqual(shot.drawX, shot.x);
    g.projectiles.length = 0;
    releaseProjectile(shot);
    const next = spawnProjectile(g, { w, kind, z, x, y, ang: Math.PI / 2, speed: 300, life: 1, radial: true });
    assert.equal(shot, next);
    assert.equal(next.drawX, x);
    assert.equal(next.drawHeight, z);
  });

  test('a spell keeps its speed and collision path while its sparks leave the casting hand', () => {
    const fire = launch('mage', false), g = fire.g;
    const particles = [];
    g.particles.emit = (x, y, z) => particles.push(z);
    const dt = 1 / 60, x = fire.x, y = fire.y, z = fire.z;
    assert.ok(fire.update(dt));
    assert.equal(fire.x, x + fire.vx * dt);
    assert.equal(fire.y, y + fire.vy * dt);
    assert.equal(fire.z, z);
    assert.equal(particles[0], fire.drawHeight);
    assert.ok(fire.drawHeight > fire.z);
  });

  test('a pooled projectile forgets the grip for V1, secondary weapons and unaffiliated shots', t => {
    const shot = launch('witchhunter', false), g = shot.g, w = shot.w;
    const opts = { kind: 'bolt', sprite: 'silverbolt', x: shot.x, y: shot.y, ang: 0, speed: 300, life: 1, z: 7 };
    const original = SPR.witchhunter;
    t.after(() => { SPR.witchhunter = original; });
    for (const weapon of [null, {}, w]) {
      if (weapon === w) SPR.witchhunter = buildSprite('witchhunter', ART.witchhunter);
      g.projectiles.length = 0;
      releaseProjectile(shot);
      const reused = spawnProjectile(g, { ...opts, w: weapon });
      assert.equal(reused, shot);
      assert.equal(reused.drawHeight, reused.z);
    }
  });
});
