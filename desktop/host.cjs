'use strict';

const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const ORIGIN = 'survivor://game/';
const GAME = ORIGIN + 'index.html';
const LAB = ORIGIN + 'sound-lab/index.html';

// The renderer can only request names present in the release tree. This
// also avoids accepting escaped slashes, drive letters or Windows aliases.
function assetURL(root, names, url) {
  if (!url.startsWith(ORIGIN)) return null;
  // The web player versions replacement mixes without renaming songs in
  // saves. Match the packed recording, still requiring an exact file name.
  const name = url.slice(ORIGIN.length).replace(
    /^(audio\/music\/(?:portable\/)?fang-and-feather\/(?:previews\/|parts\/)?[a-z0-9-]+\.(?:ogg|mp3))\?mix=[a-z0-9-]+$/, '$1').replace(
    /^(audio\/sfx\/field\/(?:[a-z]+\.(?:ogg|mp3)|direct\/[a-zA-Z0-9_-]+\.mp3))\?v=[0-9a-f]{12}$/, '$1');
  return names.has(name) ? pathToFileURL(join(root, name)).href : null;
}

// Electron's own file loader streams the requested range from the packed
// archive. No socket or loopback server and no file:// origin in the game.
function assetHandler(root, names, fetchFile) {
  return async request => {
    const file = assetURL(root, names, request.url);
    if (!file || request.method !== 'GET') return new Response(null, { status: 404 });
    const range = request.headers.get('range');
    const response = await fetchFile(file, { headers: range ? { Range: range } : {} });
    if (!file.endsWith('.html')) return response;
    const headers = new Headers(response.headers);
    headers.set('Content-Security-Policy', [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:", "media-src 'self' data: blob:", "frame-src 'none'",
      "frame-ancestors 'none'", "base-uri 'self'", "form-action 'none'", "object-src 'none'",
    ].join('; '));
    return new Response(response.body, { status: response.status, headers });
  };
}

module.exports = { ORIGIN, GAME, LAB, assetURL, assetHandler };
