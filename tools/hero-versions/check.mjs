// Run from the repository root with Chrome installed. Constrain paths to
// output/, keeping the game's data and all checked-in art read-only.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { HERO_ORDER } from '../../public/js/data/heroes.js';
import { previewServer } from './serve.mjs';

const root = 'output/hero-versions/' + Date.now();
mkdirSync(root, { recursive: true });
console.log('Preview files in ' + root);
const server = previewServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ channel: 'chrome' });
const failures = [], results = [];
const write = (file, url) => writeFileSync(root + '/' + file + '.png', Buffer.from(url.split(',')[1], 'base64'));
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });
  page.on('pageerror', e => failures.push(e.stack));
  await page.goto('http://127.0.0.1:' + server.address().port + (process.argv.includes('--wild') ? '/?compare=wild' : '/'));
  await page.waitForFunction(() => window.review);
  await page.evaluate(() => review.pause(true));
  for (const id of HERO_ORDER) {
    const { report, images, issues } = await page.evaluate(async id => {
      const { SPR } = await import('/js/engine/sprites.js');
      const report = { id }, issues = [], images = {};
      const canvas = document.getElementById('current'), detail = document.getElementById('currentDetail');
      const strip = document.createElement('canvas');
      strip.width = 16 * 140; strip.height = 120;
      const ctx = strip.getContext('2d');
      const rest = strip.cloneNode();
      const quiet = rest.getContext('2d');
      for (const [mode, area, ticks] of [
        ['idle', 'forest', 255], ['right', 'desert', 96], ['left', 'desert', 75], ['diagonal', 'forest', 75],
        ['combat', 'forest', 60], ['combat', 'crypt', 85], ['striking', 'crypt', 100],
      ]) {
        review.pick(id, mode, area);
        const s = SPR[id], p = review.game.player;
        const idle = s.idle.map(i => s.frames[i]), walk = s.walk.map(i => s.frames[i]);
        const seen = new Set(), attacks = new Set(), facing = new Set();
        const original = review.shown[0].sheet;
        const expected = mode === 'idle' ? idle.length : walk.length;
        const cycle = (mode === 'idle' ? original.idle : original.walk).map(i => original.frames[i]);
        const before = new Set();
        for (let t = 0; t < ticks; t++) {
          review.advance();
          const [, , , , frame, flipped] = p._rect;
          const old = review.shown[0];
          if (cycle.includes(old.frame)) before.add(old.frame);
          if (mode === 'idle' && t === 0) {
            images.before = document.getElementById('oldDetail').toDataURL();
            images.after = detail.toDataURL();
          }
          const i = idle.indexOf(frame), w = walk.indexOf(frame);
          if (w !== -1) facing.add(flipped);
          if (i === -1 && w === -1) attacks.add(frame);
          const index = mode === 'idle' ? i : w;
          if (index >= 0 && !seen.has(index)) {
            if (mode === 'idle') quiet.drawImage(detail, 10, 24, 140, 120, index * 140, 0, 140, 120);
            if (mode === 'right') ctx.drawImage(detail, 10, 24, 140, 120, index * 140, 0, 140, 120);
            seen.add(index);
          }
          if (t === 24 || (area === 'crypt' && attacks.size === 1)) images[mode + '-' + area] = canvas.toDataURL();
          if (mode === 'right' && t % 2 === 0) images['motion-' + t / 2] = detail.toDataURL();
          if (!['right', 'combat', 'striking'].includes(mode) && seen.size === expected && before.size === cycle.length) break;
        }
        const label = mode + '-' + area;
        report[label] = [seen.size, attacks.size];
        if (mode === 'combat' || mode === 'striking') {
          if (!!attacks.size !== (area === 'crypt')) issues.push(id + ' ' + label + ' strike selection');
        } else {
          report['reference-' + label] = [before.size, cycle.length];
          if (before.size !== cycle.length || original === s) issues.push(id + ' reference ' + label + ' saw ' + before.size + ' of ' + cycle.length);
          if (seen.size !== expected) issues.push(id + ' ' + label + ' saw ' + seen.size + ' of ' + expected + ' poses');
          if (mode !== 'idle' && (facing.size !== 1 || !facing.has(mode === 'left'))) issues.push(id + ' ' + mode + ' facing');
        }
      }
      images.walk = strip.toDataURL();
      images.idle = rest.toDataURL();
      review.pick(id, 'menu', 'forest');
      review.advance(36);
      if (review.screens[1].preview.game.player.id !== id) issues.push(id + ' selection');
      images.selection = canvas.toDataURL();
      review.pick(id, 'fall', 'desert');
      const drawn = new Set(), fallen = review.game.drawFallen;
      review.game.drawFallen = function (ctx, cam) {
        const sheet = SPR[id];
        if (ctx.canvas === canvas && this.deathT >= this.deathTiming.flash) drawn.add(sheet.fall.frameAt(this.deathT));
        return fallen.call(this, ctx, cam);
      };
      review.advance(51);
      review.advance(29);
      images.fall = canvas.toDataURL();
      if (review.game.state !== 'dying' || !review.game.player.dead || review.game.player.hp || drawn.size < 2)
        issues.push(id + ' defeat did not draw the fall');
      return { report, images, issues };
    }, id);
    mkdirSync(root + '/' + id);
    for (const [name, url] of Object.entries(images)) write(id + '/' + name, url);
    results.push(report);
    failures.push(...issues);
    console.log(id, issues.length ? issues : 'ok');
  }
  writeFileSync(root + '/results.json', JSON.stringify({ results, failures }, null, 2));
  if (failures.length) throw Error(failures.join('\n'));
} finally {
  await browser.close();
  server.close();
}
