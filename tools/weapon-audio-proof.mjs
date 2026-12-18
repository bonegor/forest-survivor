// Render the real practice Game through the production sound graph in
// disposable Chromium tabs. No account, profile endpoint or real saves.
import { createServer } from '../server.js';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const out = resolve('output/weapon-audio');
mkdirSync(out, { recursive: true });
const sr = 44100;
const write = (name, data) => writeFileSync(resolve(out, name), data);
function wav(name, pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  write(name + '.wav', Buffer.concat([h, pcm]));
}

// Each edit begins just before the first sound. Fade only the final 50 ms.
const reel = [
  ['glaive/1', 3.08], ['glaive/lodestar', 1.28], ['sword/1', 0.84], ['twinaxes/1', 0.89],
  ['merchantwhip/lionslash', 0.76], ['bow/1', 0.87], ['boltguard_ratchet/1', 0.81],
  ['fireball/1', 1.07], ['frost/1', 0.89], ['chain/1', 0.76], ['lightning/1', 0.99],
  ['roots/worldroot', 0.86], ['scythe/harvest', 0.98], ['hollow/1', 1.46],
  ['pqc3/copper_return', 1.43], ['stormglaive/stormglaive', 1.43], ['bell/knell', 1.45],
];
const clips = new Map(), stats = [];
const server = createServer({ secret: 'offline-weapon-proof', publicDir: resolve('public') });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = 'http://127.0.0.1:' + server.address().port + '/audio-check';
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // OfflineAudioContext has no media element input. Keep music out of this effects check.
  await page.route('**/audio/music/tracks.json', route => route.fulfill({ json: {} }));
  await page.route('**/audio-check', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Sound check</title>' }));
  await page.goto(url);
  const stages = await page.evaluate(async () => {
    const { PREVIEW_WEAPONS } = await import('/sound-lab/preview.js');
    const { MAX_WEAPON_LEVEL } = await import('/js/data/weapons.js');
    return PREVIEW_WEAPONS.flatMap(({ id, forms, group }) =>
      (group === 'Fusions' ? forms : [1, MAX_WEAPON_LEVEL, ...forms]).map(stage => ({ id, stage, key: id + '/' + stage })));
  });
  const performance = await page.evaluate(async () => {
    const { weaponBuffer } = await import('/js/engine/weapon-voices.js');
    const { WEAPONS } = await import('/js/data/weapons.js');
    const ctx = new OfflineAudioContext(1, 44100, 44100);
    const keys = Object.keys(WEAPONS).filter(id => !WEAPONS[id].fusion);
    const calls = [], elapsed = () => window.performance.now();
    let bytes = 0;
    for (const id of keys) {
      const start = elapsed(), buffer = weaponBuffer(ctx, id, id, 'release');
      calls.push(elapsed() - start);
      bytes += buffer.length * 4;
    }
    calls.sort((a, b) => a - b);
    const start = elapsed(), loops = 100;
    for (let i = 0; i < loops; i++) for (const id of keys) weaponBuffer(ctx, id, id, 'release');
    return { voices: keys.length, bytes, coldMedianMs: calls[Math.floor(calls.length / 2)],
      coldP95Ms: calls[Math.floor(calls.length * 0.95)], cachedMeanMs: (elapsed() - start) / keys.length / loops };
  });
  console.log('Isolated render cost', performance);
  write('timing.json', JSON.stringify(performance, null, 2));
  const checks = [
    ...['current', 'heavy', 'tempered', 'arcade', 'clip:weapons-melee/lugaru/knifedraw.ogg'].map(saved =>
      ({ id: 'glaive', stage: 1, saved, key: 'saved/' + saved })),
    { key: 'muted', id: 'glaive', stage: 1, volume: 0 },
    { key: 'crowd', id: 'stormglaive', stage: 'stormglaive', volume: 1 },
  ];
  const selected = stages.filter(s => reel.some(([k]) => k === s.key));
  const rest = stages.filter(s => !selected.includes(s));
  const batches = [selected, checks];
  if (!process.argv.includes('--short')) while (rest.length) batches.push(rest.splice(0, 20));
  for (const batch of batches) {
    await page.goto(url);
    const rows = await page.evaluate(async ({ sr, batch, excerpts }) => {
      const interval = 6.5;
      const ctx = new OfflineAudioContext(2, batch.length * interval * sr, sr);
      let clock = 0, events;
      // Only advance the scheduling clock manually. Chrome renders every
      // buffer, panner, volume ramp and compressor at native sample rate.
      window.AudioContext = class {
        constructor() {
          return new Proxy(ctx, {
            get(target, key) {
              if (key === 'currentTime') return clock;
              const value = target[key];
              return typeof value === 'function' ? value.bind(target) : value;
            },
          });
        }
      };
      const { FIELD_CUES } = await import('/js/engine/foley-map.js');
      const labels = new Map();
      for (const [id, [, , ...cuts]] of Object.entries(FIELD_CUES))
        for (let i = 0; i < cuts.length; i += 2) labels.set(cuts[i] + '/' + cuts[i + 1], id);
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const result = start.apply(this, args);
        events.push({ time: args[0], id: labels.get(Math.round(args[1] * 44100) + '/' + Math.round(args[2] * 44100)), type: args.length === 3 ? 'field' : args.length > 1 ? 'clip' : this.buffer.sampleRate === 24000 ? 'voice' : 'other' });
        return result;
      };
      const { mulberry32 } = await import('/js/engine/util.js');
      const { buildSprites } = await import('/js/engine/sprites.js');
      const { makeWeaponPreview } = await import('/sound-lab/preview.js');
      const audio = await import('/js/engine/audio.js');
      const { AXE_RECORDINGS, applyWeaponSoundChoice } = await import('/js/engine/weapon-sounds.js');
      const { loadWeaponRecording } = await import('/js/engine/weapon-recordings.js');
      buildSprites();
      await audio.prepareWeaponAudio('current');
      await Promise.all(Object.values(AXE_RECORDINGS).map(id => loadWeaponRecording(ctx, id)));
      const rows = [];
      for (const { id, stage, key, saved, volume = 0.75 } of batch) {
        const offset = rows.length * interval;
        events = [];
        clock = offset;
        Math.random = mulberry32(89723);
        if (saved && !applyWeaponSoundChoice(id, saved)) throw Error('Could not write a disposable preference');
        audio.setWeaponSoundAudition(saved || key === 'crowd' ? null : 'current');
        audio.setVolumes(0, volume);
        const { game } = makeWeaponPreview(id, stage, { headless: true });
        if (key === 'crowd') for (const extra of ['stormstring', 'excalibur', 'hellfire', 'sanctuary', 'shadowstrike']) game.addWeapon(extra);
        let cues = 0;
        game.onWeaponCue = () => cues++;
        for (let frame = 0; frame < 5 * 60; frame++) {
          clock = offset + frame / 60;
          game.update(1 / 60);
        }
        const layers = {};
        for (const event of events) if (event.id) layers[event.id] = (layers[event.id] || 0) + 1;
        rows.push({ key, offset, cues, layers, first: events.length ? events[0].time - offset : null,
          recorded: events.filter(e => e.type === 'field').length,
          voices: events.filter(e => e.type === 'voice').length, clips: events.filter(e => e.type === 'clip').length });
      }
      const rendered = await ctx.startRendering(), channels = [0, 1].map(i => rendered.getChannelData(i));
      for (const row of rows) {
        let peak = 0, sum = 0, loudest = 0, window = 0;
        const offset = row.offset * sr, n = interval * sr;
        for (let i = 0; i < n; i++) {
          for (const channel of channels) {
            const s = channel[offset + i];
            sum += s * s;
            window += s * s;
            if (i >= 1764) window -= channel[offset + i - 1764] ** 2;
            peak = Math.max(peak, Math.abs(s));
          }
          loudest = Math.max(loudest, window);
        }
        row.peak = peak;
        row.rms = Math.sqrt(sum / (2 * n));
        row.max40 = Math.sqrt(loudest / (2 * 1764));
        const duration = excerpts[row.key] || (row.key === 'crowd' ? 5.85 : row.key.startsWith('saved/') ? 1.51 : 0);
        if (duration) {
          const begin = offset + Math.floor(Math.max(0, row.first - 0.036) * sr);
          const frames = Math.round(duration * sr), pcm = new Int16Array(frames * 2);
          for (let i = 0; i < frames; i++) for (let c = 0; c < 2; c++) {
            pcm[i * 2 + c] = Math.round(32767 * channels[c][begin + i] * Math.min(1, (frames - i) / (sr * 0.05)));
          }
          let s = '';
          const bytes = new Uint8Array(pcm.buffer);
          for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
          row.pcm = btoa(s);
        }
      }
      return rows;
    }, { sr, batch, excerpts: Object.fromEntries(reel) });
    for (const { pcm, ...row } of rows) {
      if (pcm) clips.set(row.key, Buffer.from(pcm, 'base64'));
      stats.push(row);
    }
    console.log('Rendered', stats.length, 'cases');
    if (batch === selected) {
      wav('boomerang', clips.get('glaive/1'));
      wav('weapon-reel', Buffer.concat(reel.map(([key]) => clips.get(key))));
      write('timeline.txt', reel.map(([k], i) => reel.slice(0, i).reduce((sum, [, d]) => sum + d, 0).toFixed(2) + '  ' + k).join('\n'));
    }
    if (batch === checks) {
      wav('crowd', clips.get('crowd'));
      wav('saved', Buffer.concat(checks.filter(c => c.saved).map(c => clips.get(c.key))));
    }
  }
  write('levels.json', JSON.stringify(stats, null, 2));
  assert.deepEqual(errors, []);
  for (const row of stats) {
    const { key, voices, clips, recorded, peak, max40, cues } = row;
    assert.ok(cues && Number.isFinite(peak) && peak < 1, key);
    if (key === 'muted') assert.equal(peak, 0);
    else if (key.startsWith('saved/clip:')) assert.ok(clips > 0 && !voices, key);
    else if (/^saved\/(heavy|tempered|arcade)$/.test(key)) assert.ok(voices > 0 && max40 > 0.003, key);
    else assert.ok(recorded > 0 && !clips && !voices && max40 > 0.003, key);
  }
  console.log('Checked', stats.length, 'cases. Highest peak', Math.max(...stats.map(row => row.peak)));
} finally {
  await browser?.close();
  server.close();
}
