// Regenerate the store cover and social card from the actual title scene.
// Use --frames=... to also render the trailer's 200-frame ending at 60 fps.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../server.js';
import { guideRoster } from './guide-roster.mjs';

const out = 'dist/press-kit';
const frames = process.argv.find(s => s.startsWith('--frames='))?.slice(9);
const server = createServer({ secret: 'cover-preview' });
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  const url = 'http://127.0.0.1:' + server.address().port;
  await page.route(url + '/cover', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Cover</title>' }));
  await page.goto(url + '/cover');
  await page.evaluate(async () => {
    const { buildSprites } = await import('/js/engine/sprites.js');
    const { mulberry32, makeCanvas } = await import('/js/engine/util.js');
    const { MenuScene } = await import('/js/ui/background.js');
    const { logo } = await import('/js/ui/ui.js');
    const { textCanvas } = await import('/js/engine/font.js');
    buildSprites();
    const title = text => logo(text, undefined, undefined, 'title');
    const subtitle = textCanvas('gamevibe.si', '#ffe8b6', '#181425', null, 'gothic');
    window.setScene = (w, h, width, height, caption) => {
      const canvas = makeCanvas(w, h), output = makeCanvas(width, height);
      const ctx = canvas.getContext('2d'), target = output.getContext('2d');
      ctx.imageSmoothingEnabled = target.imageSmoothingEnabled = false;
      Math.random = mulberry32(4700);
      const scene = new MenuScene();
      for (let i = 0; i < 80; i++) scene.draw(ctx, w, h, 1 / 24);
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, 'rgba(9,8,21,.58)');
      sky.addColorStop(1, 'rgba(9,8,21,0)');
      const full = title('Forest Survivor'), top = title('Forest'), bottom = title('Survivor');
      const center = (art, y) => ctx.drawImage(art, Math.round((w - art.width) / 2), y);
      window.capture = () => {
        scene.draw(ctx, w, h, 1 / 60);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        if (w < full.width + 12) {
          center(top, 23);
          center(bottom, 21 + top.height);
        } else center(full, caption ? 22 : 25);
        if (caption) center(subtitle, 28 + full.height);
        target.drawImage(canvas, 0, 0, width, Math.round(h * width / w));
        return output.toDataURL('image/png').split(',')[1];
      };
    };
  });
  const render = async (name, ...args) => {
    await page.evaluate(cfg => window.setScene(...cfg), args);
    const data = await page.evaluate(() => window.capture());
    writeFileSync(join(out, name + '.png'), Buffer.from(data, 'base64'));
  };
  mkdirSync(out, { recursive: true });
  await render('cover', 252, 200, 1260, 1000);
  await render('share', 300, 158, 1200, 630);
  await render('trailer-poster', 320, 180, 960, 540);
  await render('end-card', 320, 180, 1920, 1080, true);
  // Use one small sheet for both the roster buttons and the large hero.
  // Source pixels are copied at native resolution, including floating figures.
  const roster = guideRoster();
  const sheet = await page.evaluate(async ids => {
    const { SPR } = await import('/js/engine/sprites.js');
    const { HEROES } = await import('/js/data/heroes.js');
    const { heroCrop, trialScene } = await import('/js/ui/scenes.js');
    const { makeCanvas } = await import('/js/engine/util.js');
    const edge = 56, canvas = makeCanvas(edge * 6, edge * 4);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ids.forEach((id, i) => {
      const hero = HEROES[id];
      const { list, x, y, w, h } = heroCrop(SPR[hero.sprite]);
      if (w > edge || h > edge) throw new Error('Portrait too large for ' + id);
      const dx = (i % 6) * edge + Math.round((edge - w) / 2);
      const dy = Math.floor(i / 6) * edge + Math.round((edge - h) / 2);
      ctx.drawImage(list[0].c, x, y, w, h, dx, dy, w, h);
    });
    const pictures = { heroes: canvas.toDataURL().split(',')[1] };
    for (const [mode, side] of [['s15', 'east'], ['dungeon', 'north'], ['ranked', 'west']]) {
      pictures[side] = trialScene(mode, true, 'desert').toDataURL().split(',')[1];
    }
    return pictures;
  }, roster.map(h => h.id));
  const guide = 'public/guide';
  mkdirSync(guide, { recursive: true });
  copyFileSync(join(out, 'trailer-poster.png'), join(guide, 'poster.png'));
  copyFileSync(join(out, 'share.png'), 'public/camp.png');
  for (const [key, data] of Object.entries(sheet)) writeFileSync(join(guide, key + '.png'), Buffer.from(data, 'base64'));
  writeFileSync(join(guide, 'heroes.json'), JSON.stringify(roster, null, 2) + '\n');
  if (frames) {
    mkdirSync(frames, { recursive: true });
    for (let i = 0; i < 200; i++) {
      const data = await page.evaluate(() => window.capture());
      writeFileSync(join(frames, String(i).padStart(4, '0') + '.png'), Buffer.from(data, 'base64'));
    }
  }
} finally {
  await browser?.close();
  server.close();
}
