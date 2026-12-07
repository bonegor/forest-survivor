#!/usr/bin/env node
// Forest Survivor — a tiny, zero-dependency game server.
//
// It serves the static game from ./public and exposes a small JSON API for
// the player profile. The server keeps no database: the profile lives in an
// encrypted (AES-256-GCM) cookie on the player's browser. The only thing the
// server persists is its key (.data/cookie-secret, or COOKIE_SECRET).

import http from 'node:http';
import { createHash, createHmac, createCipheriv, createDecipheriv, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import * as P from './public/js/shared/profile.js';
import { TRADE_REPORT_VERSION } from './public/js/shared/trade.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PROFILE_COOKIE = 'fs_profile';
// A run in progress is never saved: progress is kept only when a run ends. A browser may still hold
// this cookie from a build that kept one; the state request deletes it.
const STALE_RUN_COOKIE = 'fs_run';
const DEV_COOKIE = 'fs_dev';
const DEV_SESSION = 12 * 60 * 60 * 1000; // a developer login lasts 12 hours
const COOKIE_MAX_AGE = 60 * 60 * 24 * 400; // browsers cap cookie lifetime at ~400 days
const MAX_BODY = 96 * 1024;
// A save written by a newer build of the game (shared/profile.js fromNewerBuild) is never read in nor
// written over: this server would write it back without what it could not read.
const NEWER_SAVE = 'This save is from a newer version of the game. Update the game server to keep playing.';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.webmanifest']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; " +
    "script-src 'self'; connect-src 'self'; media-src 'self' blob: data:; object-src 'none'; frame-ancestors 'self'",
};

function loadSecret(root) {
  if (process.env.COOKIE_SECRET) return process.env.COOKIE_SECRET;
  const file = path.join(root, '.data', 'cookie-secret');
  try {
    const s = readFileSync(file, 'utf8').trim();
    if (s.length >= 32) return s;
  } catch {}
  const secret = randomBytes(32).toString('hex');
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, secret, { mode: 0o600 });
  } catch {
    console.warn('[forest-survivor] Could not persist the cookie secret; saves reset on restart. Set COOKIE_SECRET.');
  }
  return secret;
}

// ---------------------------------------------------------------- cookies --

// Cookies are sealed with AES-256-GCM: unreadable and tamper-proof. The cookie
// name is bound in as associated data, so one can't pose as another (a profile
// as a developer session).
// A profile cookie in the unencrypted format (base64 JSON + HMAC signature)
// is accepted and re-issued encrypted.
const SEALED = 'e1.';
const COMPRESSED_SEAL = 'e2.';
const IV_LEN = 12;
const TAG_LEN = 16;
const MAX_COOKIE = 4096;

function sealer(secret) {
  const key = Buffer.from(hkdfSync('sha256', secret, 'forest-survivor', 'cookie-encryption-v1', 32));
  const legacyMac = (data) => createHmac('sha256', secret).update(data).digest('base64url');
  const bad = { status: 'bad', data: null };
  return {
    seal(name, obj) {
      const json = Buffer.from(JSON.stringify(obj), 'utf8');
      const compressed = json.length > 2800;
      const format = compressed ? COMPRESSED_SEAL : SEALED;
      const payload = compressed ? zlib.deflateRawSync(json) : json;
      const iv = randomBytes(IV_LEN);
      const c = createCipheriv('aes-256-gcm', key, iv);
      c.setAAD(Buffer.from(compressed ? name + format : name));
      const ct = Buffer.concat([c.update(payload), c.final()]);
      return format + Buffer.concat([iv, ct, c.getAuthTag()]).toString('base64url');
    },
    // status: 'none' (no cookie), 'ok', 'legacy' (the unencrypted signed format, valid) or 'bad'.
    open(name, value) {
      if (!value) return { status: 'none', data: null };
      if (value.length > MAX_COOKIE) return bad;
      const compressed = value.startsWith(COMPRESSED_SEAL);
      if (compressed || value.startsWith(SEALED)) {
        const buf = Buffer.from(value.slice(SEALED.length), 'base64url');
        if (buf.length <= IV_LEN + TAG_LEN) return bad;
        try {
          const d = createDecipheriv('aes-256-gcm', key, buf.subarray(0, IV_LEN));
          d.setAAD(Buffer.from(compressed ? name + COMPRESSED_SEAL : name));
          d.setAuthTag(buf.subarray(buf.length - TAG_LEN));
          const payload = Buffer.concat([d.update(buf.subarray(IV_LEN, buf.length - TAG_LEN)), d.final()]);
          const json = compressed ? zlib.inflateRawSync(payload, { maxOutputLength: MAX_BODY }) : payload;
          return { status: 'ok', data: JSON.parse(json.toString('utf8')) };
        } catch {
          return bad;
        }
      }
      const dot = value.lastIndexOf('.');
      if (dot < 1) return bad;
      const body = value.slice(0, dot);
      const sig = Buffer.from(value.slice(dot + 1));
      const expected = Buffer.from(legacyMac(body));
      if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) return bad;
      const data = P.decodeState(body);
      return data ? { status: 'legacy', data } : bad;
    },
  };
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (k) out[k] = part.slice(i + 1).trim();
  }
  return out;
}

function isHttps(req) {
  return req.socket.encrypted || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function cookieHeader(req, name, value, maxAge = COOKIE_MAX_AGE) {
  const parts = [`${name}=${value ?? ''}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  parts.push(value == null ? 'Max-Age=0' : `Max-Age=${maxAge}`);
  if (isHttps(req)) parts.push('Secure');
  return parts.join('; ');
}

// ------------------------------------------------------------------- http --

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}

function sendJson(res, status, obj, cookies = []) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (cookies.length) headers['Set-Cookie'] = cookies;
  send(res, status, JSON.stringify(obj), headers);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Body too large'), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
      // Every endpoint takes an object: null, a number or a list is the client's mistake, not ours.
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reject(Object.assign(new Error('Expected a JSON object'), { status: 400 }));
      resolve(body);
    });
    req.on('error', reject);
  });
}

// ----------------------------------------------------------------- static --

function createStatic(publicDir) {
  const gzCache = new Map(); // path -> { mtime, buf }

  return async function serveStatic(req, res, pathname, search = '') {
    let rel;
    try {
      rel = decodeURIComponent(pathname);
    } catch {
      return send(res, 400, 'Bad request');
    }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(publicDir, rel));
    if (!file.startsWith(publicDir + path.sep)) return send(res, 403, 'Forbidden');

    let info;
    try {
      info = await stat(file);
      // A folder asked for without its slash (/cm2mqvquqkf): on to its index, as GitHub Pages
      // does, query and all. Always this site's own path: one slash first, never two (//evil.com
      // would send the browser to another site).
      if (info.isDirectory() && !rel.endsWith('/')) {
        return send(res, 301, null, { Location: '/' + pathname.replace(/^\/+/, '') + '/' + search });
      }
      if (!info.isFile()) throw new Error('not a file');
    } catch {
      return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    }

    const ext = path.extname(file).toLowerCase();
    const etag = `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      ETag: etag,
    };
    if (req.headers['if-none-match'] === etag) return send(res, 304, null, headers);

    // Media (music, pictures) streams from disk, whole or in byte ranges (seeking, looping):
    // a browser asks for many ranges of a track, and each read only the bytes it wants.
    if (!COMPRESSIBLE.has(ext)) {
      headers['Accept-Ranges'] = 'bytes';
      const size = info.size;
      let start = 0, end = size - 1, status = 200;
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (range && (range[1] || range[2])) {
        start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
        end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
        if (start > end || start >= size) return send(res, 416, null, { ...headers, 'Content-Range': `bytes */${size}` });
        headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
        status = 206;
      }
      headers['Content-Length'] = size ? end - start + 1 : 0;
      res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
      if (req.method === 'HEAD' || !size) return res.end();
      const stream = createReadStream(file, { start, end });
      stream.on('error', () => res.destroy());
      return stream.pipe(res);
    }
    let body = await readFile(file);
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && body.length > 512) {
      const hit = gzCache.get(file);
      if (hit && hit.mtime === info.mtimeMs) body = hit.buf;
      else {
        const buf = zlib.gzipSync(body);
        gzCache.set(file, { mtime: info.mtimeMs, buf });
        body = buf;
      }
      headers['Content-Encoding'] = 'gzip';
      headers.Vary = 'Accept-Encoding';
    }
    headers['Content-Length'] = body.length;
    send(res, 200, req.method === 'HEAD' ? null : body, headers);
  };
}

// -------------------------------------------------------------------- api --

// Developer mode (edit any profile from the in-game panel) is off unless the
// server is started with --dev (open to anyone who can reach it: local use
// only) or with DEV_KEY set (the panel asks for the key, then keeps a
// 12-hour session cookie).
export function createServer({ secret = loadSecret(ROOT), publicDir = PUBLIC, devKey = process.env.DEV_KEY || '', devOpen = false } = {}) {
  const box = sealer(secret);
  const digest = (s) => createHash('sha256').update(String(s)).digest();
  const isDev = (req) => {
    if (devOpen) return true;
    if (!devKey) return false;
    const s = box.open(DEV_COOKIE, parseCookies(req.headers.cookie)[DEV_COOKIE]);
    return s.status === 'ok' && typeof s.data?.exp === 'number' && s.data.exp > Date.now();
  };
  const serveStatic = createStatic(publicDir);

  const openCookie = (req, name) => box.open(name, parseCookies(req.headers.cookie)[name]);
  const profileCookie = (req, p) => {
    const packed = P.packProfile(p);
    let header = cookieHeader(req, PROFILE_COOKIE, box.seal(PROFILE_COOKIE, packed));
    if (header.length > MAX_COOKIE && packed.lastRun?.spoils) {
      const { lastRun } = packed;
      packed.lastRun = { ...lastRun, truncated: true, spoils: lastRun.spoils.split('|').slice(-6).join('|') };
      header = cookieHeader(req, PROFILE_COOKIE, box.seal(PROFILE_COOKIE, packed));
    }
    // A 4xx, not a 500: the same save fails the same way every time, and the game keeps
    // retrying a run the server answered with a 5xx, so a 500 here would never let the player go.
    if (header.length > MAX_COOKIE) throw Object.assign(Error('The save no longer fits in its cookie'), { status: 413 });
    return header;
  };

  async function api(req, res, route) {
    if (req.method === 'GET' && route === 'state') {
      const prof = openCookie(req, PROFILE_COOKIE);
      const newer = P.fromNewerBuild(prof.data);
      const profile = newer ? P.defaultProfile() : P.sanitizeProfile(prof.data);
      const out = { profile, server: true, tradeReportVersion: TRADE_REPORT_VERSION, ...(newer && { newerSave: true }) };
      // A save that can't be decrypted (wrong key, corruption, tampering) is
      // reported, not silently replaced: the player is offered a fresh start,
      // and the cookie stays untouched until they accept it.
      if (prof.status === 'bad') out.unreadable = { profile: true };
      const cookies = [];
      if (prof.status === 'legacy' && !newer) cookies.push(profileCookie(req, profile));
      if (parseCookies(req.headers.cookie)[STALE_RUN_COOKIE] !== undefined) cookies.push(cookieHeader(req, STALE_RUN_COOKIE, null));
      return sendJson(res, 200, out, cookies);
    }
    if (req.method === 'GET' && route === 'dev') {
      return sendJson(res, 200, { enabled: devOpen || !!devKey, open: devOpen, authed: isDev(req) });
    }
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
    // JSON-only POSTs cannot be forged by a plain cross-site form.
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) {
      return sendJson(res, 415, { error: 'Expected application/json' });
    }
    const body = await readJson(req);
    const saved = openCookie(req, PROFILE_COOKIE).data;

    if (route.startsWith('dev/')) {
      if (!devOpen && !devKey) return sendJson(res, 404, { error: 'Developer mode is off' });
      if (route === 'dev/login') {
        if (devOpen) return sendJson(res, 200, { authed: true });
        if (!body || !timingSafeEqual(digest(body.key), digest(devKey))) {
          await new Promise((r) => setTimeout(r, 600)); // slow down guessing
          return sendJson(res, 403, { error: 'Wrong key' });
        }
        const session = box.seal(DEV_COOKIE, { exp: Date.now() + DEV_SESSION });
        return sendJson(res, 200, { authed: true }, [cookieHeader(req, DEV_COOKIE, session, DEV_SESSION / 1000)]);
      }
      if (route === 'dev/logout') return sendJson(res, 200, { authed: devOpen }, [cookieHeader(req, DEV_COOKIE, null)]);
      if (!isDev(req)) return sendJson(res, 403, { error: 'Developer login required' });
      if (route === 'dev/profile') {
        const p = P.sanitizeProfile(body && body.profile);
        return sendJson(res, 200, { profile: p }, [profileCookie(req, p)]);
      }
      return sendJson(res, 404, { error: 'Unknown endpoint' });
    }

    if (P.fromNewerBuild(saved)) return sendJson(res, 409, { error: NEWER_SAVE, newerSave: true });
    const profile = P.sanitizeProfile(saved);
    switch (route) {
      // A run that carries a stall trade comes to run/trades (engine/storage.js), so a server
      // process running code without trade settlement answers 404 and the browser keeps the run to
      // send again; on run, that server would bank the gold and drop the trade.
      case 'run/trades':
      case 'run': {
        const r = P.applyRun(profile, body);
        if (r.tradeUpdate) return sendJson(res, 409, { error: r.error, tradeUpdate: true });
        // Another run's spoils wait to be revealed: the client keeps this one to save after them.
        if (r.wait) return sendJson(res, 409, { error: r.error, wait: true });
        if (!r.ok) return sendJson(res, 400, { error: r.error });
        return sendJson(res, 200, { profile: r.profile, reward: r.reward }, [profileCookie(req, r.profile)]);
      }
      case 'spoils': {
        const r = body.action === undefined ? P.acknowledgeReveal(profile, body.id) : P.resolveSpoil(profile, body);
        if (!r.ok) return sendJson(res, 400, { error: r.error, profile: r.profile });
        return sendJson(res, 200, { profile: r.profile }, [profileCookie(req, r.profile)]);
      }
      case 'inventory': {
        const r = P.manageInventory(profile, body);
        if (!r.ok) return sendJson(res, 400, { error: r.error, profile: r.profile });
        return sendJson(res, 200, { profile: r.profile }, [profileCookie(req, r.profile)]);
      }
      // A purchase from Nanni's shelf or one of Kessa's gambles in the village (shared/profile.js
      // villageTrade): the goods are rolled here, and the item is sent back for the reveal.
      case 'village': {
        const r = P.villageTrade(profile, body);
        if (!r.ok) return sendJson(res, 400, { error: r.error, profile: r.profile });
        return sendJson(res, 200, { profile: r.profile, item: r.item }, [profileCookie(req, r.profile)]);
      }
      case 'buy': {
        const r = P.buyUpgrade(profile, body.id);
        if (!r.ok) return sendJson(res, 400, { error: r.error, profile: r.profile });
        return sendJson(res, 200, { profile: r.profile }, [profileCookie(req, r.profile)]);
      }
      case 'transfer': {
        const r = P.transferItem(profile, body);
        if (!r.ok) return sendJson(res, 400, { error: r.error, profile: r.profile });
        return sendJson(res, 200, { profile: r.profile, cost: r.cost }, [profileCookie(req, r.profile)]);
      }
      case 'home': {
        const r = P.setHome(profile, body.id, body.on === true);
        if (!r.ok) return sendJson(res, 400, { error: r.error, profile: r.profile });
        return sendJson(res, 200, { profile: r.profile }, [profileCookie(req, r.profile)]);
      }
      case 'refund': {
        const r = P.refundUpgrades(profile);
        return sendJson(res, 200, { profile: r.profile, refunded: r.refunded }, [profileCookie(req, r.profile)]);
      }
      case 'reset': {
        const p = P.defaultProfile();
        return sendJson(res, 200, { profile: p }, [profileCookie(req, p)]);
      }
      default:
        return sendJson(res, 404, { error: 'Unknown endpoint' });
    }
  }

  return http.createServer(async (req, res) => {
    try {
      const { pathname, search } = new URL(req.url, 'http://localhost');
      if (pathname.startsWith('/api/')) return await api(req, res, pathname.slice(5));
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
      return await serveStatic(req, res, pathname, search);
    } catch (err) {
      const status = err.status || 500;
      if (status === 500) console.error(err);
      if (!res.headersSent) sendJson(res, status, { error: status === 500 ? 'Server error' : err.message });
      else res.end();
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  const devOpen = process.argv.includes('--dev');
  // Open developer mode stays on this machine unless HOST says otherwise.
  const host = process.env.HOST || (devOpen ? '127.0.0.1' : '0.0.0.0');
  createServer({ devOpen }).listen(port, host, () => {
    console.log(`Forest Survivor is running at http://localhost:${port}`);
    if (devOpen) console.warn('[forest-survivor] Developer mode is OPEN: anyone who can reach this server can edit saves. Press ` in the game.');
    else if (process.env.DEV_KEY) console.log('[forest-survivor] Developer mode needs the DEV_KEY. Press ` in the game to log in.');
  });
}
