// Real media + Web Audio on a disposable, offline save. Run with
// node tools/music-battle-check.mjs [--dir=dist/itch-demo] [--engine=webkit|firefox] [--mp3]
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { createServer } from '../server.js';
import { FANG_AND_FEATHER } from '../public/js/engine/combat-music.js';
import { SCORE_VERSION } from '../public/js/engine/music-output.js';

const opt = (key, fallback) => process.argv.find(arg => arg.startsWith('--' + key + '='))?.split('=')[1] || fallback;
const engine = { chromium, firefox, webkit }[opt('engine', 'chromium')];
assert.ok(engine?.launch, 'expected --engine=chromium, firefox or webkit');
const server = createServer({ secret: 'local-fight-test', publicDir: resolve(opt('dir', 'public')) });
const files = [], errors = [];
server.on('request', req => {
  if (req.url.includes('/fang-and-feather/parts/')) files.push(req.url);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = 'http://127.0.0.1:' + server.address().port;
let browser, page;
try {
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  page = await browser.newPage({ viewport: { width: 1080, height: 680 } });
  page.setDefaultTimeout(12500);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  if (process.argv.includes('--mp3')) await page.addInitScript(() => {
    const can = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (mime) {
      return mime.includes('ogg') ? '' : can.call(this, mime);
    };
  });

  await page.goto(url);
  await page.waitForFunction(() => window.__fs?.app?.screenName === 'title');
  await page.keyboard.press('Enter');
  const { mp3, adaptive, demo } = await page.evaluate(async () => {
    const { DEMO } = await import('/js/engine/build.js');
    window.music = await import('/js/engine/audio.js');
    window.state = music.musicState;
    const { app } = window.__fs;
    app.store.mode = 'local';
    app.store.profile.runs = 50;
    app.choice = { hero: 'archer', mode: 's15', diff: 'easy', map: 'desert' };
    app.settings.music = 0;
    app.settings.sfx = .5;
    app.applySettings();
    app.startRun();
    // Hold the positions still. The normal game screen, combat audio and
    // player clocks keep running while the same crowd meets every song.
    const g = app.screen.game;
    g.update = () => {};
    for (let i = 0; i < 20; i++) {
      g.spawnEnemy('bat', g.player.x + Math.cos(i * .314) * 92, g.player.y + Math.sin(i * .314) * 92, { instant: true, aware: true });
    }
    return { demo: DEMO, mp3: !new Audio().canPlayType('audio/ogg; codecs="vorbis"'),
      adaptive: !!(window.AudioContext || window.webkitAudioContext) };
  });
  const ext = mp3 ? 'mp3' : 'ogg';
  await page.waitForFunction(() => state().tracks.get(state().piece)?.el.currentTime > .4);
  assert.deepEqual(files, [], 'menus and silent fights do not download instruments');
  await page.evaluate(() => music.setVolumes(.6, 0));
  const live = previous => page.waitForFunction(n => {
    const { battle, piece, tracks } = state(), track = tracks.get(piece);
    return battle?.status === 'ready' && battle.starts > n && battle.voices > 0 &&
      battle.intensity > .5 && track?.playing && !track.el.paused && !track.el.error && track.gain.gain.value > 0;
  }, previous);
  if (adaptive) await exerciseBattle();
  else {
    // Some WebKit builds play MP3s but have no Web Audio context.
    await page.waitForFunction(() => {
      const current = state().tracks.get(state().piece);
      return current.el.volume > 0 && current.el.currentTime > 1 && !current.el.error;
    });
    assert.equal(files.length, 0);
    assert.deepEqual(errors, []);
    console.log('No Web Audio. Verified playback of the full mix without parts.');
  }

  async function exerciseBattle() {
    await live(0);
    const starts = () => page.evaluate(() => state().battle.starts);
    const paused = () => page.waitForFunction(() => state().battle.voices === 0 && state().battle.intensity === 0);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__fs.app.screen.game.state === 'paused');
    await paused();
    await page.waitForFunction(() => window.__fs.app.ui.lockT <= 0);
    const prior = await starts();
    await page.keyboard.press('Escape');
    await live(prior);
    await page.evaluate(() => music.previewMusicTrack('diamond-dust', 'desert'));
    await page.waitForFunction(() => !!state().preview);
    await paused();
    const preview = await starts();
    await page.evaluate(() => music.stopMusicPreview());
    await live(preview);
    await page.evaluate(() => music.setVolumes(0, .7));
    await paused();
    const muted = await starts();
    await page.evaluate(() => music.setVolumes(.6, 0));
    await live(muted);
    assert.equal(files.length, 1, 'pause, preview and mute retain the current parts');

    for (const { id, cue, piece } of FANG_AND_FEATHER.filter(t => t.role !== 'menu')) {
      if (cue !== 'desert') {
        const count = await starts();
        await page.evaluate(cue => music.playMusic(cue), cue);
        await page.waitForFunction(id => state().piece === id && !state().tracks.get(id)?.pendingStart, piece);
        await live(count);
      }
      const delivered = new URL(files.at(-1), url);
      assert.ok(delivered.pathname.endsWith('/fang-and-feather/parts/' + id + '.' + ext), delivered.href);
      assert.equal(delivered.searchParams.get('mix'), SCORE_VERSION);
      console.log(id, ext, 'playing with active parts');
    }
    assert.equal(files.length, 11);
    const previous = await starts();
    await page.evaluate(() => {
      music.setMusicTrack('battle', 'briarbound');
      music.playMusic('forest');
    });
    if (demo) {
      // A returning player's old selection may name a song outside this edition.
      // Keep playing the new forest theme, including the adaptive instruments.
      const forest = FANG_AND_FEATHER.find(t => t.cue === 'forest');
      await page.waitForFunction(id => state().piece === id && state().tracks.get(id)?.el.currentTime > .25, forest.piece);
      await live(previous);
      assert.deepEqual(errors, []);
      console.log('Demo battle playback passed. Legacy selection resolved to', forest.id);
      return;
    }
    await page.waitForFunction(() => {
      const { piece, tracks, battle } = state();
      return battle.status === 'idle' && !battle.voices && tracks.get(piece)?.el.currentTime > .25;
    });
    assert.equal(files.length, 11, 'legacy songs play without extra parts');
    assert.deepEqual(errors, []);
    console.log('Battle playback passed, including pause, mute, preview and older songs.');
  }
} catch (error) {
  console.error(errors, files, await page?.evaluate(() => ({
    screen: window.__fs?.app.screenName, game: window.__fs?.app.screen.game?.state,
    battle: window.state?.().battle, piece: window.state?.().piece,
  })).catch(() => null));
  throw error;
} finally {
  await browser?.close();
  server.close();
}
