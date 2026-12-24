// The HUD keeps out of its own way. The markers at the screen's edge stand clear of a boss's bar
// and name, a dungeon's lines at the top, the orbs in the bottom corners and what is over them,
// wherever the thing they point at is; each shows an icon of what it points at. The ultimate's
// name stays on the screen, over the fury orb. The pause screen shows the clock the HUD showed.
// Only the three elites nearest the hero are named, and a boss's words come after the names and
// the markers, below its own name at the top. Levels gained at once run the experience bar to its
// end, flash it and start it again, one by one. A boss off the screen carries his health on his
// marker, an event about to come its arrow from its side, banners stack upward from their line, gear
// on the ground is named in its rarity's colour, a trophy left lying has its own marker, and a
// Dungeon Run's seal shows over its frozen guardian.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, FLASH_SOFT } from '../public/js/game/game.js';
import { XP_WRAP, heldBuild, revealOn } from '../public/js/game/hud.js';
import { loadoutItems, loadoutLayout } from '../public/js/game/loadout.js';
import { FILLERS, PASSIVES } from '../public/js/data/passives.js';
import { GameScreen, PauseOverlay, STRONGBOX } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { HEROES } from '../public/js/data/heroes.js';
import { textCanvas, textWidth, GLYPH_H } from '../public/js/engine/font.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { SPR } from '../public/js/engine/sprites.js';
import { mulberry32, fmtTime, fmtNum } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { RARITIES, itemName, itemBaseName, rollItem } from '../public/js/shared/items.js';

// A 1080p screen, as in the other tests of what is drawn.
view.pxW = 1920;
view.pxH = 1080;

// A seeded run of an unkillable hero, standing still, with no spawner and no weapons.
function game(fn, { hero = 'knight', mode = 's15', seed = 7 } = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(seed);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero, mode, meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    g.player.devGod = true;
    g.spawner.update = () => {};
    g.player.weapons.length = 0;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A 2D context that writes down every call (and every setting), in order, and does nothing.
function recorder() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (...a) => calls.push([k, ...a]),
    set: (t, k, v) => (calls.push(['=' + String(k), v]), true),
  });
  return { ctx, calls };
}

const hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
// What a line of text drawn at (x, y) covers, outline and all, by its alignment.
function textBox(str, x, y, align = 'left') {
  const w = textWidth(str);
  const x0 = align === 'center' ? Math.round(x - w / 2) : align === 'right' ? x - w : x;
  return [x0 - 1, y - 1, w + 2, GLYPH_H + 2];
}

// The edge markers drawn in one frame: what each covers, arrow and icon, and the icons.
function markers(g, W, H, t = 0.3) {
  const { ctx, calls } = recorder();
  g.hud.drawIndicators(ctx, W, H, t);
  const boxes = [], icons = [];
  for (const c of calls) {
    // The arrow: a triangle at most 6.4 px from where it is put.
    if (c[0] === 'translate') boxes.push([c[1] - 7, c[2] - 7, 14, 14]);
    else if (c[0] === 'drawImage') {
      boxes.push([c[2], c[3], c[1].width, c[1].height]);
      icons.push(c[1]);
    } else if (c[0] === 'fillRect' && c[3] === 18 && c[4] === 4) boxes.push([c[1], c[2], 18, 4]); // a boss's health on his marker
  }
  return { boxes, icons, arrows: calls.filter((c) => c[0] === 'translate').length, calls };
}

// Chests all round the screen, off it: a sweep of every direction, far and just off the edge,
// and many at random.
function chestsAround(g, W, H, n = 1500) {
  const cam = g.cam, z = cam.S / view.S, rnd = mulberry32(99);
  const at = (sx, sy) => g.pickups.push({ kind: 'chest', x: cam.x + sx / z, y: cam.y + sy / z });
  for (let d = 0; d < 360; d += 0.5) {
    const a = (d * Math.PI) / 180;
    for (const r of [0.55, 0.62, 3]) at(W / 2 + Math.cos(a) * W * r, H / 2 + Math.sin(a) * W * r);
  }
  for (let i = 0; i < n; i++) {
    const sx = -600 + rnd() * (W + 1200), sy = -400 + rnd() * (H + 800);
    if (sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8) continue;
    at(sx, sy);
  }
}

// What the markers keep off, as the HUD draws it.
function keepOff(g, W, H) {
  const belt = g.hud.loadout(W, H);
  const out = {
    'the loadout': [belt.x, belt.y, belt.w, belt.h],
    'the health orb': [0, H - 52, 52, 52],
    'the fury orb': [W - 52, H - 52, 52, 52],
  };
  const p = g.player;
  if (p.ult || p.fury >= 100) out["the ultimate's name"] = textBox(p.hero.ultName.toUpperCase(), W - 4, g.hud.ultLabelY(W, H, belt), 'right');
  const hint = g.hud.mapHint();
  if (hint) out['the map reminder'] = [(W - textWidth(hint) - 12) / 2, Math.min(H - 39, belt.y - 15), textWidth(hint) + 12, 13];
  return out;
}

function assertClear(g, W, H, what) {
  const { boxes, icons, arrows } = markers(g, W, H);
  assert.ok(arrows > 500, `${what}: many markers (${arrows})`);
  assert.equal(icons.length, arrows, `${what}: each marker has its icon`);
  for (const [name, r] of Object.entries(keepOff(g, W, H))) {
    const bad = boxes.find((b) => hit(b, r));
    assert.ok(!bad, `${what}: a marker at ${bad} is on ${name} (${r})`);
  }
}

test('warning marker placement keeps clear of the orbs, wherever a threat approaches', () => {
  for (const W of [480, 427]) {
    const H = 270;
    game((g, p) => {
      g.shrines.length = 0;
      g.crypts.length = 0;
      g.spawnBoss('butcher', p.x + 900, p.y + 40);
      p.fury = 100;
      p.buffs.set('fury', { t: 20, max: 30 });
      p.buffs.set('haste', { t: 10, max: 30 });
      chestsAround(g, W, H);
      assertClear(g, W, H, `a boss in the forest, ${W} wide`);
    });
  }
});

test('dungeon warning marker placement keeps clear of the orbs', () =>
  game((g, p) => {
    const W = 480, H = 270;
    g.spawnBoss('butcher', p.x + 900, p.y + 40);
    p.ult = { t: 1 };
    g.pickups.length = 0;
    chestsAround(g, W, H);
    assertClear(g, W, H, 'a boss in the dungeon');
  }, { mode: 'dungeon' }));

// An event about to come (events.js) shows an arrow at the edge it comes from, among the other
// markers (drawIndicators); a warning with no side shows none.
test('an event about to come points an arrow from its side', () =>
  game((g) => {
    const W = 480, H = 270;
    g.shrines.length = 0;
    g.crypts.length = 0;
    g.pickups.length = 0;
    for (const e of g.enemies) e.dead = true;
    assert.equal(markers(g, W, H).arrows, 0, 'nothing to point at');
    g.warnings.push({ ev: { type: 'ring' }, t: 0 });
    assert.equal(markers(g, W, H).arrows, 0, 'a warning with no side');
    g.warnings.push({ ev: { type: 'swarm', enemy: 'bat' }, from: [900, 0], t: 0 });
    const { arrows, icons, calls } = markers(g, W, H);
    assert.equal(arrows, 1, 'one arrow');
    assert.equal(icons.length, 1, 'with its icon');
    const at = calls.find((c) => c[0] === 'translate');
    assert.ok(at[1] > W - 30, `at the right edge (${at[1]})`);
  }));

test('with no boss up they still keep off the orbs', () =>
  game((g) => {
    const W = 480, H = 270;
    g.shrines.length = 0;
    g.crypts.length = 0;
    chestsAround(g, W, H);
    assertClear(g, W, H, 'no boss');
  }));

test('crypt arrows avoid the six weapon slots and entry reminder on narrow screens', () => {
  for (const W of [320, 240]) game((g) => {
    g.maxWeapons = 6;
    g.evoReady = [g.addWeapon('sword', 8)];
    g.travel = go => go();
    g.enterCrypt({ key: '1,0', depth: 1 });
    chestsAround(g, W, 210);
    assertClear(g, W, 210, `crypt entry at ${W} wide`);
  });
});

// 28 October 2026 (the 27 October review's C3): the bar no longer snaps down at a level gained.
test('levels gained at once run the experience bar to its end, flash it white and start it again, one by one', () =>
  game((g, p) => {
    const { ctx } = recorder();
    g.hud.drawXp(ctx, 480, p, 1 / 60);
    const before = g.hud.xpShown, from = p.level;
    const gainLevel = () => p.addXp((p.xpNext - p.xp) / p.growth / 1.1 + 0.01);
    gainLevel();
    gainLevel();
    assert.equal(p.level, from + 2);
    let flashes = 0;
    const frame = () => {
      const was = g.hud.xpFlash;
      g.hud.drawXp(ctx, 480, p, 1 / 60);
      if (was <= 0 && g.hud.xpFlash > 0) flashes++;
    };
    frame();
    assert.ok(g.hud.xpShown >= before, 'no snap down');
    assert.equal(g.hud.xpLevel, from, 'it runs on to the end of the level it was at');
    for (let f = 0; f < 120 && g.hud.xpLevel < p.level; f++) frame();
    assert.equal(flashes, 2, 'a flash for each level');
    assert.equal(g.hud.xpLevel, p.level);
    // The flash: white, held to FLASH_SOFT with FLASHES: SOFT.
    const flashAlpha = () => {
      g.hud.xpFlash = XP_WRAP.flash;
      const { ctx, calls } = recorder();
      g.hud.drawXp(ctx, 480, p, 1 / 60);
      const i = calls.findIndex((c, j) => c[0] === 'fillRect' && c.slice(1).join() === '1,1,478,5' && calls.slice(0, j).findLast((d) => d[0] === '=fillStyle')?.[1] === '#ffffff');
      assert.ok(i > 0, 'the bar flashes white');
      return calls.slice(0, i).findLast((c) => c[0] === '=globalAlpha')[1];
    };
    assert.ok(flashAlpha() > FLASH_SOFT, 'a bright flash');
    g.settings.softFlash = true;
    assert.ok(flashAlpha() <= FLASH_SOFT, 'a soft one with FLASHES: SOFT');
  }));

test('each kind of marker has its own icon, so that colour is not all that tells them apart', () =>
  game((g, p) => {
    const W = 480, H = 270;
    g.shrines.length = 0;
    g.crypts.length = 0;
    g.spawnBoss('butcher', p.x + 900, p.y);
    // A Shrine of Fury is the boss's red; a Shrine of Fortune, a chest's gold; the thief, nearly.
    g.shrines.push({ x: p.x - 900, y: p.y, type: 'fury', used: false }, { x: p.x, y: p.y - 700, type: 'fortune', used: false });
    g.addPickup('chest', p.x, p.y + 700);
    g.spawnEnemy('thief', p.x + 900, p.y + 500, { instant: true });
    const { icons, arrows } = markers(g, W, H);
    assert.equal(arrows, 5);
    assert.equal(new Set(icons).size, 5, 'five icons, all different');
  }));

test("the ultimate's name stays on the screen, over the fury orb and flush with its right edge", () => {
  for (const hero of Object.keys(HEROES)) {
    for (const W of [480, 400]) {
      game((g, p) => {
        const H = 270, label = p.hero.ultName.toUpperCase();
        for (const [state, color] of [[() => (p.ult = { t: 1 }), '#f6757a'], [() => ((p.ult = null), (p.fury = 100)), null]]) {
          state();
          const { ctx, calls } = recorder();
          g.hud.drawOrbs(ctx, W, H, p, 0.1);
          // Full and waiting, the name blinks between two colours.
          const shown = color ? [textCanvas(label, color)] : [textCanvas(label, '#fee761'), textCanvas(label, '#f6757a')];
          const call = calls.find((c) => c[0] === 'drawImage' && shown.includes(c[1]));
          assert.ok(call, `${hero}: the name is drawn`);
          const right = call[2] + call[1].width - 1, bottom = call[3] + call[1].height - 1;
          assert.equal(right, W - 4, `${hero} ${W} wide: the name ends where the orb does`);
          assert.ok(call[2] >= 0, `${hero}: and starts on the screen`);
          assert.ok(bottom <= H - 52, `${hero}: above the orb`);
        }
      }, { hero });
    }
  }
});

test('the pause screen shows the clock the HUD shows: time left in a timed run, time so far else', () => {
  const ctx = document.createElement('canvas').getContext('2d');
  Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1 });
  for (const [mode, line] of [['s15', 'TIME LEFT 07:18'], ['ranked', 'TIME 07:42'], ['dungeon', 'TIME 07:42']]) {
    game((g, p) => {
      g.time = 7 * 60 + 42;
      // The HUD's clock.
      const hud = recorder();
      g.hud.drawTop(hud.ctx, 480, 0);
      const clock = line.slice(-5), big = textCanvas(clock, ['#ffffff', '#ffffff', '#c0cbdc'], '#181425'), small = textCanvas(clock, '#8b9bb4');
      assert.ok(hud.calls.some((c) => c[0] === 'drawImage' && (c[1] === big || c[1] === small)), `${mode}: the HUD shows ${clock}`);
      // The pause screen's line under the build.
      const gs = new GameScreen();
      gs.app = { ui: new UI(), settings: {}, devHold: false, store: {} };
      gs.game = g;
      g.state = 'paused';
      const pause = new PauseOverlay(gs);
      const rec = recorder();
      pause.draw(rec.ctx, 480, 270, 0.1);
      const stats = textCanvas(`${line} · LV ${p.level} · KILLS ${fmtNum(g.kills)} · GOLD ${fmtNum(g.gold)}`, '#feae34');
      assert.ok(rec.calls.some((c) => c[0] === 'drawImage' && c[1] === stats), `${mode}: the pause screen says ${line}`);
    }, { mode });
  }
});

test('only the three elites nearest the hero are named; a boss speaks above them and clear of the clock', () =>
  game((g, p) => {
    const W = 480, H = 270;
    const elites = [];
    for (let i = 0; i < 6; i++) {
      const e = g.spawnEnemy('skeleton', p.x - 100 + i * 40, p.y + 30 + (i % 2) * 20, { instant: true });
      e.elite = true;
      e.mod = null;
      e.name = `ELITE NUMBER ${i}`;
      elites.push(e);
    }
    // The boss right at the top of the screen, saying something.
    const cam = g.cam, z = cam.S / view.S;
    const b = g.spawnBoss('butcher', p.x, cam.y + 30 / z);
    b.y += b.h + 6; // his head, not his feet, 30 HUD px down: he is as tall as the Bone King
    b.speech = { text: 'YOU WILL FEED THE FOREST!', t: 2 };
    // And a chest off the top of the screen: its marker stands where the words may.
    g.addPickup('chest', p.x, p.y - 700);
    const { ctx, calls } = recorder();
    g.hud.draw(ctx, W, H, 0.3);
    const near = elites.slice().sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y));
    const named = (e) => calls.findIndex((c) => c[0] === 'drawImage' && c[1] === textCanvas(e.name, '#feae34'));
    for (const e of near.slice(0, 3)) assert.ok(named(e) >= 0, `${e.name} (near) is named`);
    for (const e of near.slice(3)) assert.equal(named(e), -1, `${e.name} (further) is not`);
    // Each still shows its health: six full bars of red.
    assert.equal(calls.filter((c, i) => c[0] === 'fillRect' && c[3] === 26 && calls[i - 1][1] === '#e43b44').length, 6);
    // The bubble: its dark frame, after every name, and below the boss's name.
    const tw = textWidth(b.speech.text);
    const frame = calls.findIndex((c) => c[0] === 'fillRect' && c[3] === tw + 8 && c[4] === 13);
    assert.ok(frame > 0, 'the boss speaks');
    assert.ok(near.slice(0, 3).every((e) => named(e) < frame), 'after the names');
    const marker = calls.findLastIndex((c) => c[0] === 'translate');
    assert.ok(marker >= 0 && marker < frame, 'the chest arrow is drawn before the speech bubble');
    assert.ok(calls[frame][2] >= g.hud.topLines(), 'speech stays below the clock');
  }));


test('the clock stays small in every mode, without extra counters', () => {
  for (const mode of ['s15', 'ranked', 'dungeon']) game((g) => {
    g.time = 42;
    g.nightmare = true;
    g.kills = 123;
    g.gold = 99;
    const { ctx, calls } = recorder();
    g.hud.drawTop(ctx, 480, 0);
    const images = calls.filter((c) => c[0] === 'drawImage');
    assert.equal(images.length, 1, `${mode}: the clock alone`);
    assert.ok(images[0].length < 6 || (images[0][4] === images[0][1].width && images[0][5] === images[0][1].height), 'clock uses its native pixel size');
    const side = Math.ceil((images[0][1].width - 2) / 2) + 6;
    const plate = calls.filter((c) => c[0] === 'fillRect');
    assert.equal(plate.length, 7, 'five rows of stepped backing and two brass pins');
    assert.ok(plate.every(([, x, y, w, h]) => x >= 240 - side && x + w <= 240 + side && y >= 7 && y + h <= 20), 'no progress indicators outside the clock');
  }, { mode });
});

test('actual play draws XP, bottom weapon and relic slots, and exploration arrows', () => game((g, p) => {
  const { ctx, calls } = recorder();
  g.maxWeapons = 4;
  const weapon = g.addWeapon('sword', 2);
  p.passives.set('might', 1);
  p.xp = p.xpNext / 2;
  g.shrines.length = g.crypts.length = g.pickups.length = 0;
  g.addPickup('chest', p.x + 10000, p.y);
  g.shrines.push({ x: p.x - 10000, y: p.y, type: 'fury' });
  g.crypts.push({ x: p.x, y: p.y - 10000 });
  g.hud.draw(ctx, 480, 270, 0);
  assert.ok(calls.some(c => c[0] === 'fillRect' && c.slice(1).join() === '1,1,239,5'), 'the actual HUD paints the half-full XP bar');
  assert.ok(calls.some(c => c[0] === 'drawImage' && c[1] === SPR[weapon.def.icon].frames[0].c), 'the owned weapon icon is visible');
  assert.equal(calls.filter(c => c[0] === 'fillRect' && c[2] > 220 && c[3] === 18 && c[4] === 18).length, 5, 'four unlocked weapon slots plus the selected relic');
  assert.ok(calls.some(c => c[0] === 'drawImage' && c[1] === SPR[PASSIVES.might.icon].frames[0].c && c[3] > 220));
  assert.equal(calls.filter(c => c[0] === 'translate').length, 3, 'chest, shrine and crypt arrows are actually drawn');
  calls.length = 0;
  g.addWeapon('bow'); g.addWeapon('fireball');
  g.maxWeapons = 2;
  g.hud.draw(ctx, 480, 270, 0);
  assert.equal(loadoutItems(g).weapons.length, 3, 'all owned weapons still show when copper has expanded the build');
}));

test('the loadout follows level-ups, evolutions, blessings, worn ranks and timed pickups', () => game((g, p) => {
  const sword = g.addWeapon('sword', 1);
  g.applyChoice({ type:'weapon', id:'sword' });
  assert.equal(loadoutItems(g).weapons[0].rank, 2);
  const held = heldBuild(g);
  for (const type of ['bless','haste','reach']) {
    g.applyChoice({ type }); g.applyChoice({ type });
    assert.ok(loadoutItems(g).powers.some(item => item.icon === FILLERS[type].icon && item.rank === 2));
  }
  assert.equal(loadoutItems(g,held).powers.length, 0, 'a chest reveals its snapshot in order');
  revealOn(held,{ type:'bless' },g);
  assert.equal(loadoutItems(g,held).powers[0].rank, 1);
  assert.ok(sword.evolve());
  assert.equal(loadoutItems(g).weapons[0].icon, sword.def.icon);
  assert.equal(loadoutItems(g).weapons[0].evolved, true);
  p.passives.set('might', 2); p.gearRanks.passives.add('might'); p.gearRanks.passives.add('armor');
  const powers = loadoutItems(g).powers;
  assert.ok(powers.some(i => i.icon === PASSIVES.might.icon && i.rank === 3));
  assert.ok(powers.some(i => i.icon === PASSIVES.armor.icon && i.rank === 1));
  p.addBuff('mirror', 4); p.addBuff('wisdom', 20);
  assert.ok(loadoutItems(g).powers.some(i => i.icon === 'i_mirror' && i.seconds === 4));
  assert.ok(loadoutItems(g).powers.some(i => i.icon === 'i_growth' && i.seconds === 20));
  p.buffs.delete('mirror');
  assert.ok(!loadoutItems(g).powers.some(i => i.icon === 'i_mirror'));
}));

test('the pause menu identifies every power in belt order, including shared icons', () => game((g, p) => {
  p.passives.set('might', 2);
  for (const type of ['bless', 'haste', 'reach']) g.applyChoice({ type }, true);
  g.cursedSkull();
  p.addBuff('mirror', 4);
  p.addBuff('wisdom', 20);
  const ui = new UI(), pause = new PauseOverlay({ game:g, app:{ ui, settings:{} } });
  const ctx = document.createElement('canvas').getContext('2d');
  try {
    pause.draw(ctx, 260, 500, 0.3);
    const entry = ui.items.find(it => it.id === 'pause_powers');
    Object.assign(input.mouse, { x:entry.x + 3, y:entry.y + 3, clicked:true });
    pause.draw(ctx, 260, 500, 0.3);
    const details = pause.powerDetails.lines.map(line => line.text);
    assert.ok(details.some(line => line.startsWith(`Health ${Math.ceil(p.hp)}/${p.maxHp} · Armor `)));
    assert.deepEqual(details.slice(-7), [
      `${PASSIVES.might.name} · 2`, 'Blessing of Valor · ×1', 'Blessing of Haste · ×1', 'Blessing of Reach · ×1',
      'Cursed Skull · 1', 'Mirror Shard · 4s', 'Shrine of Wisdom · 20s',
    ]);
  } finally { input.endFrame(); }
}));

test('the full bottom loadout fits both orbs, side insets and the touch-button strip', () => {
  const items = { weapons:Array(6).fill(null), powers:Array(12).fill(null) };
  for (const [W,H,touch,safe] of [
    [480,270,false,{left:0,right:0,bottom:0}], [320,568,true,{left:0,right:0,bottom:14}],
    [240,210,true,{left:0,right:0,bottom:0}], [570,265,true,{left:23,right:12,bottom:9}],
  ]) {
    const belt = loadoutLayout(W,H,touch,items,safe);
    for (const group of belt.groups) {
      assert.ok(group.x >= safe.left + 52 && group.x + group.w <= W - safe.right - 52);
      assert.ok(group.y > 0 && group.y + group.h <= H - safe.bottom - (touch ? 22 : 0));
      assert.ok(group.cols > 0 && group.cols <= group.slots.length);
    }
    const [a,b] = belt.groups;
    assert.ok(!hit([a.x,a.y,a.w,a.h],[b.x,b.y,b.w,b.h]));
  }
});

test('the full map remains available on request', () => game((g) => {
  const { ctx } = recorder();
  let maps = 0;
  g.world.drawMap = () => { maps++; };
  g.hud.draw(ctx, 480, 270, 0);
  assert.equal(maps, 0);
  g.showMap = true;
  g.hud.draw(ctx, 480, 270, 0);
  assert.equal(maps, 1);
}));

test('crypt strike instructions end after ten accepted gestures and reset on another visit', () => {
  for (const id of ['sword', 'goodcopper']) game((g) => {
    const w = g.addWeapon(id), visit = key => {
      g.travel = go => go();
      g.enterCrypt({ key, depth: 1 });
      g.banners.length = 0;
    };
    const shown = () => {
      const { ctx, calls } = recorder();
      g.hud.draw(ctx, 480, 270, g.clock);
      return calls.some(c => c[0] === 'drawImage' && ['X / SHIFT · READY', 'X / SHIFT · RECOVERING', 'X / SHIFT · STEP BESIDE IT', 'COPPER · AUTO'].some(label =>
        ['#fee761', '#c0cbdc'].some(color => c[1] === textCanvas(label, color))));
    };
    const oldDevice = input.device;
    input.device = 'keyboard';
    try {
      visit('1,0');
      assert.equal(g.inCrypt.strikes, 0);
      assert.equal(shown(), true, `${id}: instructions on entry`);
      if (id === 'sword') {
        // A lone foe straight over his head, which his sideways swing can't land on: told so.
        const p = g.player, foe = g.spawnEnemy('skeleton', p.x, p.y - 20, { instant: true });
        foe.dormant = true;
        const los = g.world.lineOfSight;
        g.world.lineOfSight = () => true;
        g.grid.rebuild(g.enemies, p.x, p.y);
        w.cd = 0;
        const { ctx, calls } = recorder();
        g.hud.drawCryptStrike(ctx, 480, 270);
        assert.ok(calls.some(c => c[0] === 'drawImage' && c[1] === textCanvas('X / SHIFT · STEP BESIDE IT', '#fee761')), 'STEP BESIDE IT');
        g.world.lineOfSight = los;
        foe.dead = true;
        g.grid.rebuild(g.enemies, p.x, p.y);
      }
      for (let count = 1; count <= 10; count++) {
        w.cd = 0; w.handAt = null;
        g.cryptTime += 1;
        assert.equal(g.strike(), true);
        assert.equal(g.inCrypt.strikes, count);
        assert.equal(g.strike(), false, 'a repeated gesture during cooldown is rejected');
        assert.equal(g.inCrypt.strikes, count, 'a rejected gesture cannot dismiss instructions');
        assert.equal(shown(), count < 10, `${id}: label after gesture ${count}`);
      }
      g.leaveCrypt();
      visit('2,0');
      assert.equal(g.inCrypt.strikes, 0, 'new visit starts the count again');
      assert.equal(shown(), true, 'instructions return in the next crypt');
    } finally { input.device = oldDevice; }
  });
});

test('crypt entry map instructions match keyboard, controller and touch, then expire', () => game((g) => {
  const oldDevice = input.device, oldPS = input.pad.ps;
  g.travel = go => go();
  g.enterCrypt({ key: '1,0', depth: 1 });
  g.banners.length = 0;
  try {
    for (const [device, ps, label] of [['keyboard', false, 'PRESS M FOR MAP'], ['pad', false, 'PRESS VIEW FOR MAP'], ['pad', true, 'PRESS SHARE FOR MAP'], ['touch', false, 'TAP MAP TO EXPLORE']]) {
      input.device = device; input.pad.ps = ps;
      const { ctx, calls } = recorder();
      g.hud.draw(ctx, 480, 270, g.clock);
      assert.ok(calls.some(c => c[0] === 'drawImage' && c[1] === textCanvas(label, '#c0cbdc')), `${device}: real frame contains correct map instruction`);
    }
    g.cryptTime += 12;
    assert.equal(g.hud.mapHint(), null, 'entry reminder expires after twelve crypt seconds');
  } finally { input.device = oldDevice; input.pad.ps = oldPS; }
}));

test('boss health and plain name follow the visible boss instead of the top of the screen', () => game((g, p) => {
  const b = g.spawnBoss('boneking', p.x + 30, p.y + 60);
  b.introT = 10;
  b.slamAt = 0;
  const { ctx, calls } = recorder();
  g.hud.drawBoss(ctx, 480, 1 / 60, 270);
  const first = { ...g.hud.barPoint };
  assert.equal(g.hud.barLabel, b.def.name.toUpperCase());
  assert.ok(first.y > g.hud.topLines() + 16);
  b.x += 25;
  calls.length = 0;
  g.hud.drawBoss(ctx, 480, 1 / 60, 270);
  assert.ok(g.hud.barPoint.x > first.x, 'the bar moves with the boss');
  b.x += 10000;
  calls.length = 0;
  g.hud.drawBoss(ctx, 480, 1 / 60, 270);
  assert.equal(calls.length, 0, 'offscreen bosses have no persistent screen bar');
}));

test('the boss bar, including wide speech, leaves the hero clear in close combat', () => game((g, p) => {
  const b = g.spawnBoss('boneking', p.x, p.y);
  b.introT = 10;
  b.slamAt = 0;
  const { ctx } = recorder();
  const z = g.cam.S / view.S, hx = (p.x - g.cam.x) * z, hy = (p.y - g.cam.y) * z;
  for (const [dx, dy] of [[5, 58], [12, 77], [70, 68], [-70, 68]]) {
    b.x = p.x + dx;
    b.y = p.y + dy;
    for (const speech of [null, { text: 'THE CROWN DOES NOT FALL!' }]) {
      b.speech = speech;
      for (const banner of [null, { x0: 80, x1: 400, top: 42, bottom: 95 }]) {
        g.hud.bannerSpan = banner;
        g.hud.drawBoss(ctx, 480, 1 / 60, 270);
        g.hud.drawSpeech(ctx, 480, 270);
        assert.equal(g.hud.barE, b);
        const [x, y, w, h] = g.hud.barBox;
        assert.ok(y >= g.hud.topLines() && y + h < 270);
        assert.ok(x + w <= hx - 20 * z || x >= hx + 20 * z ||
          y + h <= hy - 36 * z || y >= hy + 12 * z, 'plume to HP bar stays visible');
        if (banner) assert.ok(y + h <= banner.top || y >= banner.bottom);
        if (b.speech) assert.ok(w >= textWidth(b.speech.text) + 8);
      }
    }
  }
}));

// The 22 November 2026 likeability review (BS-4): a gold mark through a boss's bar where his change
// of phase lies, gone once it has come; none for a lord.
test("a boss's bar marks where his phase changes in gold, until it has", () => game((g, p) => {
  const b = g.spawnBoss('boneking', p.x + 30, p.y + 60);
  b.introT = 10;
  b.slamAt = 0;
  const gold = (calls) => calls.filter((c, i) => c[0] === 'fillRect' && c[3] === 1 && c[4] === 10 && calls.slice(0, i).findLast((d) => d[0] === '=fillStyle')?.[1] === '#fee761');
  let { ctx, calls } = recorder();
  g.hud.drawBoss(ctx, 480, 1 / 60, 270);
  const marks = gold(calls), x = g.hud.barPoint.x, w = g.hud.barPoint.cx * 2 - 2 * x;
  assert.equal(marks.length, 1, 'one mark');
  assert.equal(marks[0][1], x + Math.round(w * 0.5), 'at half his health');
  b.phase = 1;
  ({ ctx, calls } = recorder());
  g.hud.drawBoss(ctx, 480, 1 / 60, 270);
  assert.equal(gold(calls).length, 0, 'gone once he has turned');
}));

// The 22 November 2026 review (HR-9): a tall boss coming down from the top had neither bar (his head
// off the screen) nor marker (his middle on it). The bar shows, held under the clock.
test("a boss whose head is off the top but whose middle is on the screen shows his bar under the clock, and no marker", () => game((g) => {
  const W = 480, H = 270, cam = g.cam, z = cam.S / view.S;
  const before = markers(g, W, H).arrows;
  const b = g.spawnBoss('boneking', cam.x + W / 2 / z, cam.y + 20 / z + 10);
  b.introT = 10;
  b.slamAt = 0;
  assert.ok((b.y - b.h - 6 - cam.y) * z < 0, 'his head is off the top');
  const { ctx } = recorder();
  g.hud.drawBoss(ctx, W, 1 / 60, H);
  assert.equal(g.hud.barE, b, 'his bar is up');
  assert.ok(g.hud.barPoint.y >= g.hud.topLines() + 16, 'under the clock');
  assert.equal(markers(g, W, H).arrows, before, 'and no marker for him');
}));

// HR-9: off the screen, the boss's marker carries a small bar of his health (his own bar is not up).
test("a boss off the screen shows his health on his marker, pulsing when nearly done; nothing else's marker does", () => game((g, p) => {
  const W = 480, H = 270;
  g.shrines.length = 0;
  g.crypts.length = 0;
  g.pickups.length = 0;
  const b = g.spawnBoss('butcher', p.x + 900, p.y);
  const bars = (t = 0.3) => {
    const { calls } = markers(g, W, H, t), out = [];
    for (let i = 0; i < calls.length; i++) {
      const c = calls[i];
      if (c[0] !== 'fillRect') continue;
      const fill = calls.slice(0, i).findLast((d) => d[0] === '=fillStyle')?.[1], alpha = calls.slice(0, i).findLast((d) => d[0] === '=globalAlpha')?.[1] ?? 1;
      out.push({ w: c[3], h: c[4], fill, alpha });
    }
    return out;
  };
  const frame = (r) => r.find((c) => c.w === 18 && c.h === 4 && c.fill === '#181425');
  assert.equal(frame(bars()), undefined, 'none before his bar has slammed in after his name card');
  b.introT = 10;
  b.slamAt = 0;
  b.hp = b.maxHp * 0.5;
  let r = bars();
  assert.ok(frame(r), 'his marker carries a bar');
  assert.ok(r.some((c) => c.fill === '#a22633' && c.w === 8 && c.h === 2), 'half full');
  assert.ok(!r.some((c) => c.fill === '#ffffff'), 'no pulse at half health');
  b.hp = b.maxHp * 0.05;
  r = bars(0);
  assert.ok(r.some((c) => c.fill === '#ffffff' && c.w === 18 && c.alpha > 0.15), 'it pulses white nearly done');
  g.settings.softFlash = true;
  assert.ok(!bars(0).some((c) => c.fill === '#ffffff'), 'but not with FLASHES: SOFT');
  g.settings.softFlash = false;
  g.hud.barE = b;
  assert.equal(frame(bars()), undefined, 'none in a frame his own bar is up');
  g.hud.barE = null;
  b.x = p.x + 20;
  assert.equal(frame(bars()), undefined, 'none with him on the screen');
  b.x = p.x + 900;
  g.boss = null;
  g.addPickup('chest', p.x - 900, p.y);
  assert.equal(frame(bars()), undefined, "a chest's marker has none");
}));

test("a boss's health on his marker keeps off the orbs and the loadout too", () => {
  for (const W of [480, 320]) game((g, p) => {
    const H = 270;
    g.shrines.length = 0;
    g.crypts.length = 0;
    const b = g.spawnBoss('butcher', p.x + 900, p.y + 40);
    b.introT = 10;
    b.slamAt = 0;
    p.fury = 100;
    chestsAround(g, W, H);
    assertClear(g, W, H, `a boss's bar on his marker, ${W} wide`);
  });
});

// HR-5: a crypt's marker stood in the middle of a lord's name and on his bar.
test("edge markers keep off a boss's bar and his name over it, as it stands and as it falls", () => game((g, p) => {
  const W = 480, H = 270, cam = g.cam, z = cam.S / view.S;
  g.shrines.length = 0;
  g.crypts.length = 0;
  // His head just under the top-left corner: his bar and name stand in the band the markers use.
  const b = g.spawnBoss('butcher', cam.x + 30 / z, cam.y + 36 / z);
  b.y += b.h + 6;
  b.introT = 10;
  b.slamAt = 0;
  const { ctx } = recorder();
  g.hud.drawBoss(ctx, W, 1 / 60, H);
  assert.ok(g.hud.barUp, 'his bar is up');
  const box = g.hud.barBox, label = textBox(b.def.name.toUpperCase(), g.hud.barPoint.cx, g.hud.barPoint.y - 11, 'center');
  assert.ok(box[0] <= label[0] && box[1] <= label[1] && box[0] + box[2] >= label[0] + label[2], 'the box holds his name');
  chestsAround(g, W, H);
  const clear = (what) => {
    const { boxes, arrows } = markers(g, W, H);
    assert.ok(arrows > 500, `${what}: many markers`);
    const bad = boxes.find((m) => hit(m, box));
    assert.ok(!bad, `${what}: a marker at ${bad} is on the bar or its name (${box})`);
  };
  clear('his bar up');
  // He falls: the bar stays, drains, flashes and breaks up where it stood, its name over it.
  b.dead = true;
  g.hud.drawBoss(ctx, W, 1 / 60, H);
  assert.ok(g.hud.fall && g.hud.barUp, 'his bar falling');
  clear('his bar falling');
  // Gone: the band is the markers' again.
  for (let i = 0; i < 200 && g.hud.fall; i++) g.hud.drawBoss(ctx, W, 1 / 60, H);
  assert.ok(!g.hud.barUp, 'nothing kept once it has gone');
}));

// HR-5: the hero's own bar, drawn after the names, cut a letter out of a champion's name. At the
// world's usual scale under the HUD's (a 1080p screen's: the pause screen's test above leaves view.S
// at 1), where his bar reaches past his body.
test('the gold line under health measures the actual automatic attack cycle and yields to crypt controls', () => game((g, p) => {
  const w = g.addWeapon('sword');
  const width = () => {
    const { ctx, calls } = recorder();
    g.hud.drawNames(ctx, 480, 270);
    const i = calls.findIndex(c => c[0] === '=fillStyle' && c[1] === '#ffd286');
    return i < 0 ? null : calls[i + 1][3];
  };
  assert.equal(width(), 0);
  w.update(w.cd / 2);
  assert.equal(width(), 8);
  w.update(w.cd);
  assert.equal(width(), 0, 'a real swing resets the meter');
  w.update(w.s.cd * 0.75);
  assert.equal(width(), 12);
  g.inCrypt = {};
  assert.equal(width(), null);
  g.inCrypt = null;
  p.dead = true;
  assert.equal(width(), null);
}));

test('a weapon waiting for a target stays charged through its short retries', () => game((g) => {
  const w = g.addWeapon('smite');
  g.enemies.length = 0;
  g.grid.rebuild(g.enemies, g.player.x, g.player.y);
  for (let i = 0; i < 3; i++) {
    w.update(w.cd);
    assert.ok(w.cd > 0);
    assert.equal(w.attackCharge, 1);
  }
}, { hero: 'paladin' }));

test("a champion's name keeps off the hero's bar where a line beside him is free, and dead he keeps no bar", () => {
  const S = view.S;
  view.S = 4;
  try {
    nameOffHeroBar();
  } finally {
    view.S = S;
  }
});
const nameOffHeroBar = () => game((g, p) => {
  const W = 480, H = 270, cam = g.cam, z = cam.S / view.S;
  assert.ok(9 * z < 9, `his bar reaches past his body (${z})`);
  const X0 = Math.round((p.x - cam.x) * z), Y0 = Math.round((p.y - cam.y + 3) * z), bar = [X0 - 9, Y0, 18, 4];
  const e = g.spawnEnemy('skeleton', p.x, p.y, { instant: true });
  e.elite = true;
  e.mod = null;
  e.name = 'Blackhide';
  // Its name's right end over the left of his bar, clear of his body; its own line across the bar.
  const half = textWidth(e.name) / 2 + 2, sx = X0 - 8 - half + 1;
  e.x = cam.x + sx / z;
  e.y = cam.y + (Y0 + 7) / z + e.h + 6;
  const drawn = () => {
    const { ctx, calls } = recorder();
    g.hud.drawNames(ctx, W, H);
    const c = calls.find((c) => c[0] === 'drawImage' && c[1] === textCanvas(e.name, '#feae34'));
    return c && [c[2], c[3], c[1].width, c[1].height];
  };
  const at = drawn();
  assert.ok(at, 'it is named');
  const own = Math.round((e.y - e.h - 6 - cam.y) * z - 9);
  assert.ok(hit(textBox(e.name, Math.round(sx), own, 'center'), bar), 'its own line crosses his bar');
  assert.ok(!hit(at, bar), `the name ${at} keeps off his bar ${bar}`);
  p.dead = true;
  assert.equal(drawn()[1], own - 1, 'fallen, he has no bar to keep off');
  p.dead = false;
});

// HR-6: the newest banner holds the line at 22% of the height and an older one stands above it;
// laid downward, a second one's sub-line came down on the hero's head.
test('banners stack upward from the line at 22% of the height, the newest on it, never over the clock', () => game((g) => {
  g.banners.length = 0;
  g.banner('A merchant sets up shop', 'Gold buys what he carries', '#feae34', 5);
  let rows = g.hud.layoutBanners(480, 270);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].y, Math.round(270 * 0.22), 'one banner where it always stood');
  g.banner("Pilgrim's Cord", 'Relic · yours when this run ends', '#63c74d', 5);
  rows = g.hud.layoutBanners(480, 270);
  assert.equal(rows[1].b.title, "Pilgrim's Cord");
  assert.equal(rows[1].y, Math.round(270 * 0.22), 'the newest holds the line');
  assert.ok(rows[0].y + rows[0].h <= rows[1].y, 'the older stands above it');
  assert.ok(rows[0].y >= g.hud.topLines() + 4, 'clear of the clock');
  assert.equal(g.hud.bannerSpan.top, rows[0].y);
  assert.ok(g.hud.bannerSpan.bottom <= 270 / 3, `the block ends in the top third (${g.hud.bannerSpan.bottom})`);
  // The older runs out: the newest does not move.
  g.banners.shift();
  assert.equal(g.hud.layoutBanners(480, 270)[0].y, Math.round(270 * 0.22));
  // A screen too short for room above: from under the clock, down.
  g.banner('A second line', 'and its sub-line', '#ffffff', 5);
  rows = g.hud.layoutBanners(480, 100);
  assert.equal(rows[0].y, g.hud.topLines() + 4);
  assert.ok(rows[1].y >= rows[0].y + rows[0].h);
}));

test('combat notices fit the upper third, even mid-fade with another notice and a boss warning', () => game((g) => {
  g.banners.length = 0;
  g.stir = { t: 0.6, words: 'Something stirs beneath the snows...' };
  for (const [title, sub] of [['Goreeye', 'Champion defeated'], ['Nanni sets up his stall', 'Gold buys what he carries']]) {
    g.banner(title, sub, '#feae34', 5).t = 0.05;
  }
  for (const [W, H] of [[480, 270], [427, 240], [240, 492], [240, 210]]) {
    const rows = g.hud.layoutBanners(W, H);
    assert.equal(rows.length, 2);
    if (W >= 427) assert.ok(rows.every(r => r.inline));
    assert.ok(rows[0].y + rows[0].h + 4 <= rows[1].y, 'separate plates');
    assert.ok(g.hud.bannerSpan.bottom <= H / 3, `${W}×${H} leaves the hero clear`);
    const { ctx, calls } = recorder();
    g.hud.drawBanners(ctx, W);
    for (const r of rows) {
      const [, , x, y, w = r.c.width, h = r.c.height] = calls.find(c => c[0] === 'drawImage' && c[1] === r.c);
      assert.equal(y, r.y);
      assert.ok(x >= 0 && x + w <= W && h <= r.h, 'no enlarged first frame');
    }
    g.hud.drawArrival({ createRadialGradient: () => ({ addColorStop() {} }), fillRect: ctx.fillRect, drawImage: ctx.drawImage }, W, H);
    const warning = calls.find(c => c[0] === 'drawImage' && c[1] === textCanvas(g.stir.words, '#c0cbdc'));
    assert.ok(warning[3] >= g.hud.bannerSpan.bottom + 2, 'the warning clears the lower plate');
    assert.ok(warning[3] + GLYPH_H + 2 < H * 0.42, 'the warning stops above the hero');
  }
}));

test('the first upgrade tip fits beside the hero on phones and desktops, then yields the last step', () => game((g, p) => {
  g.time = 1;
  g.guideChest = { x: p.x + STRONGBOX.dx, y: p.y + STRONGBOX.dy };
  for (const [W, H, z] of [[260, 563, 2 / 3], [240, 492, 1], [320, 568, 1], [563, 260, 2 / 3], [480, 270, .75]]) {
    g.cam.S = view.S * z;
    g.cam.x = p.x - W / (2 * z);
    g.cam.y = p.y - H / (2 * z);
    const plate = (dx) => {
      g.guideChest.x = p.x + dx;
      const { ctx, calls } = recorder();
      g.hud.drawNames(ctx, W, H);
      return calls.find(c => c[0] === 'fillRect' && c[4] === 13)?.slice(1);
    };
    for (const dx of [STRONGBOX.dx, -STRONGBOX.dx]) {
      const r = plate(dx);
      assert.ok(r, 'upgrade tip visible at ' + W + '×' + H);
      const [x, y, w, h] = r;
      assert.ok(x >= 4 && x + w <= W - 4 && y + h < H / 2);
      const reach = Math.ceil(36 * z);
      assert.ok(!hit(r, [Math.round(W / 2) - reach, H / 2 - 50 * z, 2 * reach, 56 * z]), 'clear of extended gear');
      assert.ok(x <= W / 2 + dx * z && x + w >= W / 2 + dx * z, 'over the chest');
    }
    assert.equal(plate(36), undefined, 'the forward staff passes the label on approach');
    assert.equal(plate(5), undefined, 'walking over the lid');
  }
}));

test('the crypt prompt clears the scaled entrance, its steps and the hero on the approach', () => game((g, p) => {
  for (const [W, H, z] of [[640, 360, 2], [480, 270, 1.5], [427, 240, 1], [240, 492, 1.5]]) {
    g.cam.S = view.S * z;
    g.cam.x = p.x - W / (2 * z);
    g.cam.y = p.y - H / (2 * z);
    for (const [dx, dy] of [[0, 0], [22, -9], [-49, 18], [0, 60]]) {
      const door = { x: p.x + dx, y: p.y + dy }, w = Math.min(224, W - 6), h = 60;
      const [x, y] = g.hud.cryptSignPosition(W, H, door, w, h, true), box = [x, y, w, h];
      assert.ok(x >= 0 && x + w <= W && y >= g.hud.topLines() && y + h <= H);
      assert.ok(!hit(box, [W / 2 - 12, H / 2 - 20, 24, 28]), 'hero');
      const arch = [W / 2 + (dx - 27) * z, H / 2 + (dy - 46) * z, 54 * z, 54 * z];
      assert.ok(!hit(box, arch), `${W}×${H} at ${z}×, entrance offset ${dx},${dy}`);
    }
  }
}));

// drawBanners draws the rows Hud.draw laid out for the boss's bar, not a second layout of its own.
test('a HUD frame lays its banners out once and draws them as laid out', () => game((g) => {
  g.banners.length = 0;
  g.banner('A merchant sets up shop', 'Gold buys what he carries', '#feae34', 5);
  g.banners[0].t = 1; // past its fade in
  const hud = g.hud, layout = hud.layoutBanners;
  let n = 0;
  hud.layoutBanners = function (...a) {
    n++;
    return layout.apply(this, a);
  };
  const { ctx, calls } = recorder();
  hud.draw(ctx, 480, 270, 0.3);
  assert.equal(n, 1, 'laid out once');
  const r = hud.bannerRows[0];
  assert.ok(calls.some((c) => c[0] === 'drawImage' && c[1] === r.c && c[3] === r.y), 'its title where it was laid out');
}));

// Gear on the ground says what it is, by its inventory name, in its rarity's colour.
test("gear on the ground shows its name in its rarity's colour once landed, never on the hero", () => game((g, p) => {
  const W = 480, H = 270, cam = g.cam, z = cam.S / view.S;
  const it = rollItem(mulberry32(11), { minute: 14, depth: 3, hero: 'knight' });
  const name = textCanvas(itemName(it), RARITIES[it.rarity].color);
  g.itemsFound = 1;
  const pk = g.addPickup('item', p.x + 60, p.y - 30, 0, { item: it, pop: false });
  const label = () => {
    const { ctx, calls } = recorder();
    g.hud.drawNames(ctx, W, H);
    const i = calls.findIndex((c) => c[0] === 'drawImage' && c[1] === name);
    if (i < 0) return null;
    const plate = calls.slice(0, i).findLast((c) => c[0] === 'fillRect' && c[4] === GLYPH_H + 4);
    return { at: [calls[i][2], calls[i][3], name.width, name.height], plate: plate && plate.slice(1) };
  };
  assert.equal(label(), null, 'not while it is in the air');
  pk.landed = true;
  const shown = label();
  assert.ok(shown && shown.plate, 'landed: its name on its plate');
  assert.ok(shown.at[1] + shown.at[3] <= (pk.y - cam.y) * z - 6, 'over it');
  // Wherever it lies by him, its name is never on his head or body.
  const hero = [(p.x - 9 - cam.x) * z, (p.y - 34 - cam.y) * z, 18 * z, 24 * z];
  for (let dy = -60; dy <= 40; dy += 4) {
    for (let dx = -30; dx <= 30; dx += 6) {
      pk.x = p.x + dx;
      pk.y = p.y + dy;
      const s = label();
      if (s) assert.ok(!hit(s.plate, hero), `gear at ${dx},${dy}: its name ${s.plate} on the hero`);
    }
  }
  pk.x = p.x;
  pk.y = p.y + 20;
  assert.equal(label(), null, 'just below him its name would be on him: left out');
  g.itemsFound = 0;
  pk.y = p.y - 30;
  assert.equal(label(), null, 'a run with no gear found never looks');
}));

// A pile's names do not bury the fight: only the four pieces nearest the hero are named.
test('only the four pieces of gear nearest the hero are named, nearest first', () => game((g, p) => {
  const W = 480, H = 270;
  g.pickups.length = 0;
  g.itemsFound = 6;
  // A column right of him, a plate's height and more apart: none of their names is in another's way.
  const slots = ['helm', 'armor', 'gloves', 'boots', 'amulet', 'ring'];
  const pieces = slots.map((slot, i) => {
    const it = rollItem(mulberry32(30 + i), { slot, minute: 5, hero: 'knight' });
    const pk = g.addPickup('item', p.x + 80, p.y - 60 + i * 24, 0, { item: it, pop: false });
    pk.landed = true;
    return pk;
  });
  const { ctx, calls } = recorder();
  g.hud.drawNames(ctx, W, H);
  const at = (pk) => calls.findIndex((c) => c[0] === 'drawImage' && c[1] === textCanvas(itemName(pk.opts.item), RARITIES[pk.opts.item.rarity].color));
  const near = pieces.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  for (const pk of near.slice(0, 4)) assert.ok(at(pk) >= 0, `${pk.opts.item.slot} (near) is named`);
  for (const pk of near.slice(4)) assert.equal(at(pk), -1, `${pk.opts.item.slot} (further) is not`);
  assert.equal(calls.filter((c) => c[0] === 'fillRect' && c[4] === GLYPH_H + 4).length, 4, 'four plates');
  assert.ok(at(near[0]) < at(near[3]), 'the nearest first');
}));

// One pass names gear on the ground: a whole HUD frame prints a landed piece's name once.
test("a whole HUD frame names a landed piece of gear once, and Nanni's stall once", () => game((g, p) => {
  g.pickups.length = 0;
  g.banners.length = 0; // the start-of-run notices would sit directly on Nanni's label
  g.itemsFound = 1;
  // A common piece: its inventory name and its base name are one, so a second pass would print it again.
  const it = rollItem(mulberry32(5), { slot: 'helm', minute: 1, hero: 'knight' });
  it.rarity = 0;
  it.identified = true;
  assert.equal(itemName(it), itemBaseName(it));
  const pk = g.addPickup('item', p.x + 60, p.y - 30, 0, { item: it, pop: false });
  pk.landed = true;
  g.addPickup('stall', p.x - 80, p.y - 30, 0, { pop: false, t: 0 });
  const { ctx, calls } = recorder();
  g.hud.draw(ctx, 480, 270, 0.3);
  const gear = textCanvas(itemName(it), RARITIES[0].color);
  assert.equal(calls.filter((c) => c[0] === 'drawImage' && c[1] === gear).length, 1, 'its name once');
  assert.equal(calls.filter((c) => c[0] === 'drawImage' && c[1] === textCanvas("Nanni's stall", '#feae34')).length, 1, "Nanni's once");
}));

// DF-2, BG-3, BS-8: a boss's trophy left lying gets a marker of its own once its chest is gone; loot
// still held before it pops out gets none.
test("a boss's trophy has its own marker once no chest lies beside it; held loot has none yet", () => game((g, p) => {
  const W = 480, H = 270;
  g.shrines.length = 0;
  g.crypts.length = 0;
  g.pickups.length = 0;
  const chest = g.addPickup('chest', p.x + 900, p.y, 0, { kind: 'boss', pop: false });
  const trophy = g.addPickup('trophy', p.x + 916, p.y + 4, 0, { pop: false });
  const icon = (m) => m.icons[0];
  let m = markers(g, W, H);
  assert.equal(m.arrows, 1, "beside its chest, the chest's marker leads to both");
  const chestIcon = icon(m);
  chest.dead = true;
  m = markers(g, W, H);
  assert.equal(m.arrows, 1, 'the chest opened: the trophy has its own');
  assert.notEqual(icon(m), chestIcon, 'its own icon');
  trophy.hold = 0.4;
  assert.equal(markers(g, W, H).arrows, 0, 'none while it is held before it pops out');
  trophy.hold = 0;
  chest.dead = false;
  chest.hold = 0.3;
  assert.equal(markers(g, W, H).arrows, 0, 'nor for a held chest (and the trophy by it waits for it)');
}));

// MO-1: a Dungeon Run floor's seal shows over its frozen guardian; the top stays the clock's.
test('the seal shows over the frozen guardian on the screen, its thaw as a bar, and nowhere else', () => game((g, p) => {
  const W = 480, H = 270, w = g.world, gd = w.guardian;
  assert.ok(gd && gd.sealed && w.sealed, 'a sealed guardian');
  gd.x = p.x + 60;
  gd.y = p.y;
  w.reveal(p.x, p.y, 10);
  w.sealPct = 42;
  w.sealAsk = 'slay foes, strike it';
  gd.thaw = 0.42;
  const seal = () => {
    const { ctx, calls } = recorder();
    g.hud.drawSeal(ctx, W, H);
    return calls;
  };
  let calls = seal();
  assert.equal(calls.filter((c) => c[0] === 'fillRect').length, 2, 'a bar and its frame');
  assert.ok(calls.some((c) => c[0] === 'fillRect' && c[3] === Math.round(26 * 0.42)), 'thawed 42%');
  assert.ok(calls.some((c) => c[0] === 'drawImage' && c[1] === textCanvas('SEAL 42% · STRIKE IT', '#2ce8f5')), 'its percentage, and to strike it');
  w.sealAsk = 'slay foes';
  assert.ok(seal().some((c) => c[0] === 'drawImage' && c[1] === textCanvas('SEAL 42%', '#2ce8f5')), 'no more to strike once its thaw is whole');
  gd.x = p.x + 10000;
  assert.equal(seal().length, 0, 'off the screen: nothing (his marker points the way)');
  gd.x = p.x + 60;
  w.sealed = false;
  assert.equal(seal().length, 0, 'the seal broken: nothing');
  w.sealed = true;
  // The clock alone at the top, still.
  calls = recorder();
  g.hud.drawTop(calls.ctx, W, 0);
  assert.equal(calls.calls.filter((c) => c[0] === 'drawImage').length, 1);
}, { mode: 'dungeon' }));

// BS-3 (22 November 2026): a night won's banner in the big logo's letters where it fits, its own
// row as tall as the logo; on a narrow screen the plain letters as ever.
test("a night won's banner is laid out in the logo's letters where it fits, else in the plain ones", () => game((g) => {
  const b = g.banner('Dawn breaks!', 'You survived the night', '#fee761', 4);
  b.logo = true;
  const wide = g.hud.layoutBanners(480, 270).find((r) => r.b === b);
  assert.equal(wide.c, b.art, 'the logo');
  assert.equal(wide.s, 1);
  assert.equal(wide.h, b.art.height + GLYPH_H);
  const narrow = g.hud.layoutBanners(b.art.width - 20, 270).find((r) => r.b === b);
  assert.notEqual(narrow.c, b.art, 'too narrow: the plain letters');
}));

// BS-10 (22 November 2026): a won night's last ten seconds open each on a white clock, at its own
// size, once its last boss is slain; never otherwise, and never in Ranked or the Dungeon.
test("a won night's last seconds open on a white clock, at its own size", () => {
  const clock = (mode, slain, left) => game((g) => {
    g.finalBossDefeated = slain;
    if (mode === 's15') g.time = g.duration - left;
    else g.time = 100 + left;
    const { ctx, calls } = recorder();
    g.hud.drawTop(ctx, 480, 0);
    const images = calls.filter((c) => c[0] === 'drawImage');
    assert.equal(images.length, 1, 'the clock alone');
    return images[0][1];
  }, { mode });
  // The clock shows whole seconds left, rounded up as a countdown is read (clockShown: 4.95 is 00:05,
  // and 00:00 only once the time is up), and turns white as each comes.
  assert.equal(clock('s15', true, 4.95), textCanvas('00:05', '#ffffff'), 'white as the second opens');
  assert.equal(clock('s15', true, 4.5), textCanvas('00:05', ['#ffffff', '#fee761', '#feae34']), 'then gold');
  assert.equal(clock('s15', false, 4.95), textCanvas('00:05', ['#ffffff', '#fee761', '#feae34']), 'the boss still to come');
  assert.notEqual(clock('ranked', true, 0.95), textCanvas(fmtTime(100.95), '#ffffff'), 'never in Ranked');
});
