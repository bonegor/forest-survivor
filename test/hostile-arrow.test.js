import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { SPR } from '../public/js/engine/sprites.js';
import { rotate } from '../public/js/engine/pixels.js';
import { Game } from '../public/js/game/game.js';
import { SHOT_LOOK } from '../public/js/game/projectiles.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test('a Skeleton Archer and a Ranger trade visibly different arrows with the same drawn dimensions', () => {
  const g = new Game({ hero: 'archer', mode: 's15', diff: 'easy', meta: metaBonuses(defaultProfile()), settings: {} });
  const p = g.player, lord = g.spawner.spawnLord(p.x + 120, p.y, 'skeletonarcher');
  Object.assign(lord, { sleeping: false, cdT: 0 });
  lord.caster(0);
  lord.caster(lord.stateT + .001);
  const bow = p.weapons[0];
  bow.strike(0, 0, lord);
  bow.update(0, true);
  const [outgoing] = g.projectiles, [incoming] = g.eshots;
  assert.equal(outgoing.kind, 'arrow');
  assert.equal(incoming.kind, 'arrow');
  const missile = SPR[incoming.look.sprite];
  assert.notEqual(missile, outgoing.sprite);
  assert.deepEqual(missile.frames[0].box, outgoing.sprite.frames[0].box);
  assert.equal(incoming.size, outgoing.scale);
  assert.equal(incoming.look.cuttable, true);
  assert.equal(incoming.swept, true);
  assert.equal(incoming.r, 3);
  // The halo does not change the dodge margin, or illuminate the dungeon floor.
  incoming.y = p.y;
  incoming.x = p.x + p.r + 3;
  assert.equal(incoming.touches(p), false);
  incoming.x -= .01;
  assert.equal(incoming.touches(p), true);
  const lights = g.lighting.n;
  incoming.drawGlow(document.createElement('canvas').getContext('2d'), g.cam);
  assert.equal(g.lighting.n, lights);
});

test('all 32 hostile arrow headings retain scarlet barbs and a distinct silhouette even without glow', () => {
  const foe = SPR[SHOT_LOOK.arrow.sprite].frames[0].buf, own = SPR.arrow.frames[0].buf;
  for (let turn = 0; turn < 32; turn++) {
    const angle = turn * Math.PI / 16;
    const a = rotate(foe, angle).d, b = rotate(own, angle).d;
    assert.ok(a.filter(c => (c & 255) > 200 && ((c >>> 8) & 255) < 135).length >= 10, 'red pixels at turn ' + turn);
    assert.ok(a.some((c, i) => c && !b[i]), 'barb survives at turn ' + turn);
  }
});
