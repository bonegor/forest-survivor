import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { V2_HERO_ART } from '../public/js/art/heroes-v2/index.js';
import { POLISHED_HERO_ART } from '../public/js/art/heroes-v1/index.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { buildSprite, SPR } from '../public/js/engine/sprites.js';
import { Game } from '../public/js/game/game.js';
import { QUICKSAND } from '../public/js/game/player.js';
import { HERO_MARK } from '../public/js/game/tuning.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const meta = metaBonuses(defaultProfile());

function checkStatus(g, s, S) {
  const ctx = document.createElement('canvas').getContext('2d'), draws = [];
  ctx.drawImage = (...args) => draws.push(args);
  const p = g.player, { id } = p, center = Math.round(100 * S);
  const cam = { x: p.x - 100, y: p.y - 100, S };
  p.sink = 0;
  p.walking = false;
  g.placePlayer(cam);
  const dry = p._rect;
  const sand = Math.max(center, dry[1] + Math.round(dry[4].box[3] * S / s.hires));
  p.walking = true;
  for (const side of [-1, 1]) {
    p.guardSide = side;
    let offset;
    for (const face of [-1, 1]) for (let step = 0; step < s.walk.length; step++) {
      p.face = face;
      p.anim = (step + .1) / (1.4 * s.motionRate);
      p.sink = 1 + step % QUICKSAND.sink;
      cam.x = p.x - 100 - step * .13;
      g.placePlayer(cam);
      draws.length = 0;
      g.drawHero(ctx, cam);

      const [, , , , frame, flipped, image] = p._rect;
      const cut = draws.find(d => d[0] === image);
      assert.equal(cut[6] + cut[8], sand, id + ' level sand line');
      assert.ok(Math.abs(cut[8] / cut[4] - S / s.hires) < 1e-8, id + ' no stretching');
      const glow = flipped ? frame.emf : frame.em;
      if (glow) {
        const light = draws.find(d => d[0] === glow);
        assert.deepEqual(light.slice(1), cut.slice(1), id + ' glow stops at the sand');
      }

      const [icon, x, y, w] = draws.at(-1);
      assert.ok(icon !== image && icon !== glow, id + ' guard over equipment');
      const dx = x + w / 2 - Math.round((p.x - cam.x) * S);
      assert.ok(side * dx > HERO_MARK.rx * S, id + ' side of impact');
      offset ??= [dx, y];
      assert.deepEqual([dx, y], offset, id + ' steady through turns and subpixel pans');
    }
  }
}

for (const version of ['original', 'restored', 'v2']) test(version + ' keeps the guard and sand aligned across the roster', () => {
  for (const id of HERO_ORDER) {
    const original = SPR[id];
    try {
      if (version === 'restored') SPR[id] = buildSprite(id, POLISHED_HERO_ART[id]);
      if (version === 'v2') SPR[id] = buildSprite(id, V2_HERO_ART[id]);
      const g = new Game({ hero: id, mode: 's15', meta, headless: true, settings: { softFlash: true }, crypts: false });
      const p = g.player, body = [p.x, p.y, p.r];
      p.flash = p.invuln = 0;
      p.guardAt = g.clock;
      for (const S of [1, 2.67]) checkStatus(g, SPR[id], S);
      assert.deepEqual([p.x, p.y, p.r], body, id + ' unchanged body');
    } finally { SPR[id] = original; }
  }
});

test('a leap clears the sand before the wading animation has finished', () => {
  const g = new Game({ hero: 'berserker', mode: 's15', meta, headless: true, settings: {}, crypts: false });
  const p = g.player, cam = { x: p.x - 50, y: p.y - 50, S: 2 };
  p.sink = QUICKSAND.sink;
  p.leap = { t: .5, dur: 1 };
  let draw;
  g.drawPlayer({ drawImage: (...args) => { draw = args; } }, cam);
  assert.ok(p.hop > p.sink);
  assert.ok(draw[4] >= p._rect[4].box[3], 'both boots visible above the sand');
});
