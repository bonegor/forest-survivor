// Render a live practice session through the game mixer. This is a QA recording,
// separate from the isolated, repeatable offline checks in weapon-audio-proof.mjs.
// node tools/combat-mix-check.mjs [--dir=dist/itch] [--mp3] [--warnings]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../server.js';

const portable = process.argv.includes('--mp3');
const warnings = process.argv.includes('--warnings');
const out = resolve('output/weapon-audio/' + (portable ? 'mp3' : 'ogg') + (warnings ? '-warnings' : ''));
const dir = process.argv.find(s => s.startsWith('--dir='))?.slice(6) || 'public';
const server = createServer({ secret: 'session', publicDir: resolve(dir) });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
mkdirSync(out, { recursive: true });

function write(name, rate, pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 4, 28); h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(join(out, name + '.wav'), Buffer.concat([h, pcm]));
}

// Read-only taps after effects and music volume, and at the final output.
// Keep the original connections, audio clock, compressor and panning.
function worklet() {
  class Capture extends AudioWorkletProcessor {
    constructor() {
      super();
      this.peaks = [0, 0, 0];
      this.left = Math.round(processSeconds * sampleRate);
      this.offset = 0;
      this.pcm = new Int16Array(6 * this.left);
    }
    process(inputs) {
      const n = Math.min(this.left, 128);
      for (let f = 0; f < n; f++) {
        for (let i = 0; i < 3; i++) {
          const ch = inputs[i];
          for (let c = 0; c < 2; c++) {
            const v = (ch[c] || ch[0])?.[f] || 0;
            this.peaks[i] = Math.max(this.peaks[i], Math.abs(v));
            this.pcm[this.offset++] = Math.round(32767 * Math.max(-1, Math.min(1, v)));
          }
        }
      }
      this.left -= n;
      if (this.left) return true;
      this.port.postMessage({ pcm: this.pcm, peaks: this.peaks }, [this.pcm.buffer]);
      return false;
    }
  }
  registerProcessor('take', Capture);
}

async function start({ code, seconds, portable, warnings }) {
  const volumes = [];
  let master;
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (node, ...args) {
    if (node instanceof DynamicsCompressorNode) volumes.push(this);
    if (node === this.context.destination) master = this;
    return connect.call(this, node, ...args);
  };
  if (portable) {
    const canPlay = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (mime) {
      return mime.includes('ogg') ? '' : canPlay.call(this, mime);
    };
  }
  const audio = await import('./js/engine/audio.js');
  const { fieldReady } = await import('./js/engine/foley.js');
  const { makeWeaponPreview } = await import('./sound-lab/preview.js');
  const { buildSprites } = await import('./js/engine/sprites.js');
  const { mulberry32 } = await import('./js/engine/util.js');
  Math.random = mulberry32(803);
  buildSprites();
  const schedule = [[0, 'sword'], [4, 'bow'], [8, 'axe'], [12, 'fireball'], [16, 'glaive'], [20, 'chain'], [24, 'stormglaive']];
  const games = schedule.map(([, id]) => makeWeaponPreview(id, 1, { headless: true }).game);
  const crowd = games.at(-1);
  for (const id of ['excalibur', 'hellfire', 'stormstring', 'sanctuary', 'shadowstrike']) crowd.addWeapon(id);
  const signals = warnings ? [
    [1, 'warnswarm', { from: [-1, -1] }], [3, 'warnring'], [5, 'warnpack', { kind: 'wolf', from: [1, 0] }],
    [7, 'champion'], [9, 'hurt'], [10, 'heartbeat', { size: 2 }],
    [11, 'warnpack', { kind: 'hellhound', from: [0, 1] }], [13, 'boss', { kind: 'boneking' }],
    [16, 'lordsting'], [18, 'warnstand'], [20, 'boss', { kind: 'lich' }],
    [23, 'furyready'], [24, 'ult', { kind: 'arrowstorm' }], [26, 'boss', { kind: 'demonlord' }],
    [29, 'bossslain'],
  ] : [[27.5, 'hurt'], [29.5, 'furyready']];
  const cues = {};
  for (const g of games) g.onWeaponCue = (id, name) => {
    const key = id + '/' + name;
    cues[key] = (cues[key] || 0) + 1;
  };
  const button = document.querySelector('button');
  button.onclick = () => {
    window.take = session();
  };
  async function session() {
    await audio.prepareWeaponAudio('current');
    AudioNode.prototype.connect = connect;
    const ctx = master.context;
    if (!fieldReady(ctx) || volumes.length !== 2) throw Error('Missing input');
    const blob = new Blob(['const processSeconds=' + seconds + ';(' + code + ')()'], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const piece = 'combat-outfox';
    audio.setVolumes(.55, .75);
    audio.playMusic(piece, { fade: .08 });
    const wait = ms => new Promise(ok => setTimeout(ok, ms));
    for (let i = 0; i < 150 && !(audio.musicState().tracks.get(piece)?.el.currentTime > .25); i++) await wait(100);
    const { el } = audio.musicState().tracks.get(piece);
    el.currentTime = 34.35;
    for (let i = 0; i < 100 && (el.seeking || el.currentTime < 35); i++) await wait(100);
    const rec = new AudioWorkletNode(ctx, 'take', { numberOfInputs: 3, numberOfOutputs: 1 });
    const done = new Promise(ok => { rec.port.onmessage = e => ok(e.data); });
    rec.connect(ctx.destination);
    [...volumes, master].forEach((node, i) => node.connect(rec, 0, i));
    const begin = ctx.currentTime;
    let last = begin;
    let frame, alert = 0;
    function play() {
      const now = ctx.currentTime;
      const t = now - begin;
      const i = schedule.findLastIndex(([sec]) => t >= sec);
      const g = warnings ? crowd : games[Math.max(i, 0)];
      g.update(Math.min(now - last, 1 / 20));
      audio.scoreFight(g);
      if (alert < signals.length && t >= signals[alert][0]) {
        const [, name, options] = signals[alert++];
        audio.sfx(name, options);
      }
      last = now;
      frame = requestAnimationFrame(play);
    }
    play();
    const { pcm, peaks } = await done;
    cancelAnimationFrame(frame);
    const status = audio.musicState().battle;
    audio.stopMusic();
    audio.setVolumes(0, 0);
    rec.disconnect();
    window.pcm = new Uint8Array(pcm.buffer);
    return { peaks, status, cues, bytes: pcm.length * 2, sampleRate: ctx.sampleRate, signals,
      schedule: warnings ? [[0, 'crowd']] : schedule, source: el.src };
  }
}

let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const errors = [], page = await browser.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  await page.route('**/mix-check', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><button>Play</button>' }));
  await page.goto('http://127.0.0.1:' + server.address().port + '/mix-check');
  await page.evaluate(start, { code: worklet.toString(), seconds: 32, portable, warnings });
  await page.click('button');
  const data = await page.evaluate(() => window.take);
  console.log(data);
  const bytes = Buffer.alloc(data.bytes);
  const block = 512 * 1024;
  for (let at = 0; at < data.bytes; at += block) {
    const pcm = await page.evaluate(([at, n]) => {
      const row = window.pcm.subarray(at, at + n);
      let str = '';
      for (let k = 0; k < row.length; k += 8192) str += String.fromCharCode(...row.subarray(k, k + 8192));
      return btoa(str);
    }, [at, block]);
    bytes.write(pcm, at, 'base64');
  }
  for (const [j, title] of ['effects', 'music', 'mix'].entries()) {
    const stereo = Buffer.alloc(data.bytes / 3);
    for (let i = 0; i < stereo.length; i += 4) stereo.writeUInt32LE(bytes.readUInt32LE(i * 3 + j * 4), i);
    write(title, data.sampleRate, stereo);
  }
  writeFileSync(join(out, 'report.json'), JSON.stringify(data, null, 2));
  assert.deepEqual(errors, []);
  assert.ok(data.peaks.every(v => Number.isFinite(v) && v > .02) && data.peaks[2] < .99);
  assert.ok(data.status?.starts > 2 && data.status.status === 'ready');
  assert.ok(data.source.includes(portable ? 'outfox.mp3?' : 'outfox.ogg?'));
  assert.ok(Object.keys(data.cues).length > 8);
} finally {
  await browser?.close();
  server.close();
}
