// A read-only loopback preview of the same art shipped by main.js.
// The review page has no save endpoint and never opens a game profile.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../../public');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.ogg': 'audio/ogg', '.json': 'application/json' };

export function previewServer() {
  return createServer(async (req, res) => {
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = url === '/' ? resolve(here, 'index.html') : url === '/compare.js' ? resolve(here, 'compare.js')
        : resolve(root, '.' + url);
      if (req.method !== 'GET' || (url !== '/' && url !== '/compare.js' && !file.startsWith(root + sep))) {
        res.writeHead(403).end(); return;
      }
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || 3019);
  previewServer().listen(port, '127.0.0.1', () => console.log('Hero comparison at http://127.0.0.1:' + port));
}
