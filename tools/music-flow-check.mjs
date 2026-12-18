// Browser proof for the local game and its packaged full release. No player saves are used.
// node tools/music-flow-check.mjs [--dir=public] [--channel=chrome]
// --engine=firefox or --engine=webkit uses the corresponding Playwright browser.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { createServer } from '../server.js';
import { FANG_AND_FEATHER, WATCHFIRE_MUSIC, DEFAULT_MUSIC, CLASSIC_MUSIC } from '../public/js/engine/combat-music.js';

const opt = (key, fallback) => process.argv.find(arg => arg.startsWith('--' + key + '='))?.split('=')[1] || fallback;
const engine = { chromium, firefox, webkit }[opt('engine', 'chromium')];
assert.ok(engine?.launch, 'expected --engine=chromium, firefox or webkit');
const out = opt('out', 'tools/out/music-flow');
mkdirSync(out, { recursive: true });
const server = createServer({ secret: 'local-score-test', publicDir: resolve(opt('dir', 'public')) });
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = 'http://127.0.0.1:' + server.address().port;
const errors = [];
let browser;

async function profile(width, height, touch) {
  // Reproduce a returning player on the desktop and a phone. Keep a fresh
  // profile too. The game must read the old settings before its first song.
  const returning = !touch || height > width;
  const old = encodeURIComponent(JSON.stringify(touch ? { musicTracks: CLASSIC_MUSIC, music: .37 }
    : { musicTracks: WATCHFIRE_MUSIC, musicDefaults: 'watchfire', music: .37 }));
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch && engine !== firefox,
    storageState: returning ? { cookies: [], origins: [{ origin: url, localStorage: [{ name: 'fs_settings', value: old }] }] } : undefined,
    deviceScaleFactor: touch ? 2 : 1 });
  // A busy renderer can delay a round trip to the test process by several
  // seconds. Measure the downbeat when the player confirms playback.
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    window.bossStarts = [];
    HTMLMediaElement.prototype.play = function (...args) {
      if (!/\/(bull-rush|wingclap|sky-hunt)\.(ogg|mp3)$/.test(new URL(this.src).pathname)) return play.apply(this, args);
      // A second boss inside the previous fade can reuse a player that is
      // already playing. Its play promise resolves without another event.
      const requested = this.currentTime, reused = !this.paused;
      const result = play.apply(this, args);
      result.then(() => {
        window.bossStarts.push({ requested, heard: this.currentTime, reused, file: new URL(this.src).pathname.split('/').pop() });
      }, () => {});
      return result;
    };
  });
  const fetched = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  // Some ports fetch audio in a separate process outside the page's network log.
  const logRequest = req => { if (req.url.startsWith('/audio/music/')) fetched.push(new URL(req.url, url).pathname); };
  server.on('request', logRequest);
  await page.goto(url);
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  if (touch) await page.touchscreen.tap(width/2, height/2);
  else await page.keyboard.press('Enter');
  await page.evaluate(async () => {
    window.music = await import('/js/engine/audio.js');
    const { app } = window.__fs;
    // The test jumps to late maps and skips whole fights. Use a disposable
    // release-style save so these staged results never go to the server.
    app.store.mode = 'local';
    (await import('/js/shared/profile.js')).openEverything(app.store.profile);
    app.store.profile.runs = 50;
    app.store.profile.wins.s15[0] = 2;
    app.store.profile.feats.knight = (await import('/js/shared/profile.js')).FEAT.survivalHard;
  });
  const portable = await page.evaluate(() => {
    const probe = new Audio();
    return !probe.canPlayType('audio/ogg; codecs="vorbis"') && !!probe.canPlayType('audio/mpeg');
  });
  const grab = name => page.screenshot({ path: `${out}/${width}-${name}.png` });
  const item = async id => {
    await page.waitForFunction(id => {
      const ui = window.__fs.app.ui;
      return ui.lockT === 0 && ui.items.some(it => it.id === id && !it.disabled);
    }, id, { timeout: 8000 });
    return page.evaluate(id => {
      const { app, view } = window.__fs, it = app.ui.items.find(i => i.id === id);
      const box = view.canvas.getBoundingClientRect();
      return { x: box.left + (it.x + it.w/2) * view.S * box.width/view.canvas.width,
        y: box.top + (it.y + it.h/2) * view.S * box.height/view.canvas.height };
    }, id);
  };
  const click = async id => {
    const { x, y } = await item(id);
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await page.waitForTimeout(140);
  };
  const audible = async piece => {
    await page.waitForFunction(piece => {
      const state = window.music.musicState(), track = state.tracks.get(piece);
      return state.piece === piece && !state.preview && track?.playing && !track.el.paused &&
        !track.el.error && track.el.currentTime > .18 && track.gain.gain.value > 0;
    }, piece, { timeout: 10000 });
  };
  const entrance = async id => {
    await audible('combat-' + id);
    const first = await page.evaluate(() => window.bossStarts.shift());
    console.log(width, id, first);
    assert.ok(first && first.file.startsWith(id + '.') && first.requested === 0 && first.heard < 2,
      'expected ' + id + ' from the downbeat, got ' + JSON.stringify(first));
  };
  const previewBehindBoss = async (role, track, boss) => {
    await audible('combat-' + boss);
    // Entering another floor can sweep up a chest. Finish its reward
    // normally before pausing, exactly as the player has to.
    // Check and pause in one frame. A pickup can happen between two
    // evaluate calls, especially with a touch profile on a busy GPU.
    for (let n = 0; ; n++) {
      const state = await page.evaluate(() => {
        const { screen } = window.__fs.app;
        return screen.pause() ? 'paused' : screen.game.state;
      });
      if (state === 'paused') break;
      assert.equal(state, 'chest');
      assert.ok(n < 4, 'could not collect the chest before pausing');
      await click('take');
    }
    await click('music');
    await item('soundtrack_by-boss');
    await page.waitForFunction(boss => window.music.musicPreview()?.recording === boss, boss);
    await click('music_role_' + role);
    await click(role === 'crypt' ? 'soundtrack_by-floor' : 'soundtrack_by-map');
    await page.waitForFunction(() => window.music.musicPreview()?.playing, null, { timeout: 6500 });
    assert.equal(await page.evaluate(() => window.music.musicPreview().recording), track);
    await click('music_done');
    await click('resume');
    await audible('combat-' + boss);
  };
  try {
    await audible('music-through-the-gate');
    const saved = () => page.evaluate(async () => (await import('/js/engine/storage.js')).loadSettings().musicTracks);
    assert.deepEqual(await saved(), DEFAULT_MUSIC);
    if (returning) assert.equal(await page.evaluate(() => window.__fs.app.settings.music), .37);
    await grab('title');
    await click('title_music');
    await item('soundtrack_by-place');
    await grab('title-music');
    await click('soundtrack_fox-and-firkin');
    await click('music_done');
    await audible('music-fox-and-firkin');
    await click('title_music');
    await click('soundtrack_by-place');
    await click('music_done');
    await audible('music-through-the-gate');
    const requests = fetched.length;
    for (const { id } of FANG_AND_FEATHER) {
      await page.evaluate(id => window.music.previewMusicTrack(id), id);
      await page.waitForFunction(id => {
        const p = window.music.musicPreview();
        return p?.id === id && p.recording === id && p.playing;
      }, id, { timeout: 6500 });
    }
    await page.evaluate(() => window.music.stopMusicPreview());
    assert.ok(fetched.slice(requests).every(path => path.includes('/previews/') || /through-the-gate\.(ogg|mp3)$/.test(path)));
    await audible('music-through-the-gate');
    const formats = () => [...new Set(fetched.filter(p => p.includes('/fang-and-feather/')).map(p => p.split('.').at(-1)))];
    assert.deepEqual(formats(), [portable ? 'mp3' : 'ogg']);
    console.log(width, formats()[0], 'all song previews played without fetching full battle recordings');
    await page.evaluate(() => window.__fs.app.go('options'));
    await click('o_tracks');
    await grab('fang-and-feather');
    await click('music_score');
    await click('music_done');
    await audible('music-menu-harp');
    assert.deepEqual(await saved(), CLASSIC_MUSIC);
    await click('o_tracks');
    await item('music_score');
    await grab('existing');
    await click('music_score');
    await item('soundtrack_by-map');
    await grab('score');
    assert.deepEqual(await saved(), DEFAULT_MUSIC);
    await click('music_score');
    assert.deepEqual(await saved(), CLASSIC_MUSIC);
    await click('music_score');
    assert.deepEqual(await saved(), DEFAULT_MUSIC);
    await click('music_done');
    await audible('music-through-the-gate');

    for (const [map, id] of Object.entries({ desert: 'saltwind', frozen: 'diamond-dust', meadow: 'bramble-jam',
      forest: 'outfox', hell: 'all-teeth', dungeon: 'bellwether' })) {
      await page.evaluate(map => {
        const { app } = window.__fs;
        app.choice = { hero: 'knight', mode: map === 'dungeon' ? 'dungeon' : 's15', diff: 'easy', map };
        app.go('mode', { again: true });
      }, map);
      const auto = map === 'dungeon' ? 'by-floor' : 'by-map';
      await item('combat_music');
      await grab(map + '-ready');
      await click('combat_music');
      await item('music_' + auto);
      if (!touch) await page.waitForFunction(auto => window.music.musicPreview()?.id === auto, auto);
      await grab(map + '-open');
      await click('music_' + auto);
      await page.waitForFunction(auto => window.music.musicPreview()?.id === auto && window.music.musicPreview().playing, auto);
      assert.equal(await page.evaluate(() => window.music.musicPreview().recording), id);
      await click('begin');
      await audible('combat-' + id);
      assert.deepEqual(await saved(), DEFAULT_MUSIC);
      await grab(map + '-start');
      if (map === 'dungeon') {
        for (const [index, track] of ['underfoot', 'sulphur-road'].entries()) {
          await page.evaluate(floor => window.__fs.app.screen.game.enterFloor(floor), index + 2);
          await audible('combat-' + track);
          await grab(track);
        }
        await page.evaluate(() => {
          const g = window.__fs.app.screen.game;
          g.world.sealed = g.world.guardian.sealed = false;
          g.bossIntro(g.world.guardian);
        });
        await entrance('sky-hunt');
        await previewBehindBoss('crypt', 'sulphur-road', 'sky-hunt');
      } else if (map === 'forest') {
        await page.evaluate(() => { window.music.musicState().tracks.get('combat-outfox').el.currentTime = 23; });
        for (const [index, boss] of ['bull-rush', 'wingclap', 'sky-hunt'].entries()) {
          await page.evaluate(i => {
            const g = window.__fs.app.screen.game;
            g.spawnBoss(g.map.bosses[i].id, g.player.x + 120, g.player.y);
          }, index);
          await entrance(boss);
          await grab(index ? 'boss-' + (index + 1) : 'boss');
          if (!index) await previewBehindBoss('battle', 'outfox', boss);
          await page.evaluate(() => {
            const g = window.__fs.app.screen.game;
            g.boss.dead = true;
            g.bossDefeated(g.boss);
          });
          await audible('combat-outfox');
          assert.ok(await page.evaluate(() => window.music.musicState().tracks.get('combat-outfox').el.currentTime >= 23));
        }
      }
      if (map === 'desert' || map === 'hell') {
        const win = map === 'hell';
        await page.evaluate(win => {
          const g = window.__fs.app.screen.game;
          if (win) {
            g.time = g.duration;
            g.finalBossDefeated = true;
            if (!g.victory('survival')) throw new Error('Dawn failed');
          } else {
            g.player.dead = true;
            g.player.hp = 0;
            g.onPlayerDeath();
          }
        }, win);
        if (win) {
          await audible('victory');
          await page.evaluate(() => window.__fs.app.screen.game.finish(true));
        }
        // Death animation advances at most 50 ms per frame. Windows WebKit
        // draws the unaccelerated portrait canvas slowly at 2x density.
        const fall = Date.now();
        await page.waitForFunction(() => window.__fs.app.screen.overlay?.res, null, {
          timeout: engine === webkit && !win ? 45000 : 12500,
        });
        if (!win) console.log(width, 'full fall to results in', Date.now() - fall, 'ms');
        await audible(win ? 'victory' : 'results');
        await grab(win ? 'win' : 'fall');
      }
      console.log(width, map, 'preview and playback passed');
    }
    await page.evaluate(() => window.__fs.app.go('village'));
    await audible('music-fox-and-firkin');
    await page.waitForTimeout(1400);
    const tracks = await page.evaluate(() => [...window.music.musicState().tracks]
      .filter(([, t]) => !t.el.paused).map(([id]) => id));
    assert.deepEqual(tracks, ['music-fox-and-firkin']);

    // Test the loop points in camp so no encounter can interrupt the music.
    if (!touch) {
      for (const { piece, seconds } of FANG_AND_FEATHER) {
        await page.evaluate(id => window.music.playMusic(id, { fade: .08 }), piece);
        await audible(piece);
        const duration = await page.evaluate(id => {
          const { el } = window.music.musicState().tracks.get(id);
          if (!el.loop) throw new Error(id + ' has looping disabled');
          el.currentTime = el.duration - .9;
          return el.duration;
        }, piece);
        // Some players include encoder delay and the last padded MP3 frame
        // in duration. The asset checks require the exact decoded length.
        assert.ok(Math.abs(duration - seconds) < (portable ? .065 : .003), piece + ' duration ' + duration + ', expected ' + seconds);
        await page.waitForFunction(id => {
          const { el } = window.music.musicState().tracks.get(id);
          return !el.seeking && el.readyState >= 2 && el.currentTime > el.duration - 1;
        }, piece, { timeout: 10000 });
        await page.waitForFunction(id => {
          const { tracks } = window.music.musicState(), { el, playing } = tracks.get(id);
          return playing && !el.paused && !el.ended && !el.error && el.currentTime > .2 && el.currentTime < 3 &&
            [...tracks.values()].filter(t => !t.el.paused).length === 1;
        }, piece, { timeout: 10000 });
      }
      console.log(width, 'all fifteen recordings crossed their loop boundary');
    }
    assert.deepEqual(formats(), [portable ? 'mp3' : 'ogg']);
  } catch (error) {
    if (page.isClosed()) throw error;
    await grab('failure').catch(() => {});
    console.error(await page.evaluate(() => {
      const { app } = window.__fs, state = window.music?.musicState();
      return { screen: app.screenName, state: app.screen.game?.state, fall: app.screen.game?.deathT, focus: app.ui.focusId, items: app.ui.items.map(it => it.id),
        piece: state?.piece, preview: state?.preview, starts: window.bossStarts,
        players: [...(state?.tracks || [])].map(([id, t]) => ({ id, active: t.playing, waiting: !!t.pendingStart,
          gain: t.gain.gain.value, paused: t.el.paused, ready: t.el.readyState, time: t.el.currentTime,
          error: t.el.error?.message })).filter(t => t.active || !t.paused || t.id === state.piece) };
    }).catch(() => null), errors);
    throw error;
  } finally {
    server.off('request', logRequest);
    await page.context().close();
  }
}

try {
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  for (const args of [[1440, 810, false], [390, 844, true], [844, 390, true]]) await profile(...args);
  assert.deepEqual(errors, []);
  console.log('Music flow passed, no page or media errors.');
} finally {
  await browser?.close();
  server.close();
}
