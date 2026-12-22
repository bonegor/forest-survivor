// Run from the repository root. This uses a fresh browser context, the real
// field pickup, the gameplay clock and the complete HUD. No profile writes.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright-core';
import { previewServer } from './serve.mjs';

const target = process.argv[2] || 'chromium';
const engine = { chromium, firefox, webkit }[target];
if (!engine) throw new Error('Choose chromium, firefox or webkit');
const server = previewServer();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await engine.launch(target === 'chromium' ? { channel: 'chrome' } : {});
const folder = 'output/hero-versions/mushroom-' + target + '-' + Date.now() + '/';
mkdirSync(folder, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + '/?hero=knight&action=idle&area=forest');
  await page.waitForFunction(() => window.review);
  const runs = await page.evaluate(async () => {
    review.pause(true);
    const { SPR, heroSprite, heroPose } = await import('/js/engine/sprites.js');
    const { Pickup } = await import('/js/game/pickups.js');
    const { POWER_UPS } = await import('/js/game/tuning.js');
    const { loadoutItems } = await import('/js/game/loadout.js');
    const result = {};
    for (const [id, motion, area] of [
      ['knight', 'idle', 'forest'],
      ['archer', 'left', 'desert'],
      ['mage', 'right', 'frozen'],
      ['sentinel', 'striking', 'crypt'],
    ]) {
      review.pick(id, motion, area);
      const g = review.game,
        p = g.player;
      const base = SPR[id],
        portrait = heroPose(p),
        w = g.mainWeapon();
      const poses = [];
      function capture(name) {
        const s = heroSprite(p);
        const buff = loadoutItems(g).powers.find((b) => b.buff === 'wildcap');
        poses.push({
          name,
          changed: s !== base,
          portrait: heroPose(p) !== portrait,
          seconds: buff?.seconds || 0,
          sameWeapon: w === g.mainWeapon(),
          sameRoster: base === SPR[id] && portrait === SPR[id + '_pose'],
          rendered: s.frames.includes(p._rect[4]),
          image: document.getElementById('current').toDataURL(),
          detail: document.getElementById('currentDetail').toDataURL(),
        });
      }
      review.advance(18);
      capture('before');
      const mushroom = new Pickup(g, 'wildcap', p.x, p.y, 1, { pop: false });
      g.pickups.push(mushroom);
      for (let i = 0; i < 60 && !p.buff('wildcap'); i++) review.advance();
      if (!mushroom.dead || !p.buff('wildcap')) throw new Error(id + ' failed to eat the mushroom');
      review.advance(21);
      capture('active');
      const t0 = p.buffs.get('wildcap').t;
      g.state = 'paused';
      for (let i = 0; i < 30; i++) g.update(1 / 30);
      if (p.buffs.get('wildcap').t !== t0) throw new Error(id + ' lost the buff while paused');
      g.state = 'play';
      // Leave the field clear of interruptions for the duration test.
      // Crypt strikes are checked through the transition as well.
      for (let i = 0; i < 1600 && p.buffs.get('wildcap')?.t > 0.4; i++) g.update(1 / 60);
      review.advance();
      capture('last');
      for (let i = 0; i < 120 && p.buff('wildcap'); i++) g.update(1 / 60);
      review.advance(10);
      capture('returned');
      result[id] = { poses, duration: POWER_UPS.wildcap[3] };
    }
    return result;
  });
  assert.deepEqual(errors, []);
  for (const [id, run] of Object.entries(runs)) {
    assert.equal(run.duration, 20);
    for (const pose of run.poses) {
      const file = folder + id + '-' + pose.name;
      for (const key of ['image', 'detail']) {
        writeFileSync(file + '-' + key + '.png', Buffer.from(pose[key].split(',')[1], 'base64'));
        delete pose[key];
      }
      const active = ['active', 'last'].includes(pose.name);
      assert.equal(pose.changed, false, id + ' ' + pose.name);
      assert.equal(pose.portrait, false);
      assert.equal(pose.seconds, active ? (pose.name === 'last' ? 1 : 20) : 0);
      assert.ok(pose.sameWeapon && pose.sameRoster && pose.rendered);
    }
    console.log(target, id, run.poses.map((p) => p.name + ' ' + p.seconds + 's').join(' / '));
  }
  writeFileSync(folder + 'results.json', JSON.stringify(runs, null, 2));
} finally {
  await browser.close();
  server.close();
}
