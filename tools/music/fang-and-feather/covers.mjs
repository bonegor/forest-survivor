// Capture the game's title lettering and V2 camp scene in each landscape.
// This keeps the listening page light and independent of game boot and saves.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../../../server.js';

const dir = fileURLToPath(new URL('../../../public/soundtrack/', import.meta.url));
mkdirSync(dir, { recursive: true });
const server = createServer({ secret: 'cover-preview' });
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  const url = 'http://127.0.0.1:' + server.address().port;
  await page.route(url + '/cover', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Cover</title>' }));
  await page.goto(url + '/cover');
  const covers = await page.evaluate(async () => {
    const { buildSprites } = await import('/js/engine/sprites.js');
    const { mulberry32, makeCanvas } = await import('/js/engine/util.js');
    const { MenuScene } = await import('/js/ui/background.js');
    const { logo } = await import('/js/ui/ui.js');
    const { textCanvas } = await import('/js/engine/font.js');
    buildSprites();
    const images = {};
    for (const biome of ['forest', 'desert', 'frozen', 'meadow', 'hell']) {
      const w = 224, h = 192, canvas = makeCanvas(w, h);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      Math.random = mulberry32(4700);
      const scene = new MenuScene();
      for (let i = 0; i < 80; i++) scene.draw(ctx, w, h, 1 / 24, { biome });
      const sky = ctx.createLinearGradient(0, 0, 0, 109);
      sky.addColorStop(0, 'rgba(9,8,21,.78)');
      sky.addColorStop(1, 'rgba(9,8,21,0)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, 109);
      const center = (art, y, offset = 0) => {
        const x = Math.round((w - art.width) / 2) + offset;
        if (x < 6 || x + art.width > w - 6) throw Error('Clipped artwork in ' + biome);
        ctx.drawImage(art, x, y);
      };
      center(textCanvas('F O R E S T   S U R V I V O R', '#fff1c8'), 9);
      center(logo('Fang &', undefined, undefined, 'title'), 21, -13);
      center(logo('Feather', undefined, undefined, 'title'), 51, 10);
      center(textCanvas('Original Soundtrack', '#ffe1a3', '#181425', null, 'gothic'), 91);
      images[biome] = canvas.toDataURL('image/png').split(',')[1];
    }
    return images;
  });
  for (const [name, b64] of Object.entries(covers)) writeFileSync(join(dir, name + '.png'), Buffer.from(b64, 'base64'));
} finally {
  await browser?.close();
  server.close();
}
