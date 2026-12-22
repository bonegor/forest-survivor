import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HeroScreen, heroSelectionLayout } from '../public/js/ui/hero-selection.js';
import { HeroShowcase, showcaseAction } from '../public/js/ui/hero-showcase.js';
import { SPR } from '../public/js/engine/sprites.js';
import { bounds } from '../public/js/engine/pixels.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { UI } from '../public/js/ui/ui.js';
import { HEROES, HERO_ORDER } from '../public/js/data/heroes.js';
import { defaultProfile, heroUnlockTime } from '../public/js/shared/profile.js';
import { heroCrop } from '../public/js/ui/scenes.js';
import { codexIcon } from '../public/js/ui/ladder.js';
import { textCanvas, wrapText } from '../public/js/engine/font.js';

const ctx = document.createElement('canvas').getContext('2d');

function openRoster(heroes = ['knight'], selected = heroes[0]) {
  const profile = defaultProfile();
  profile.heroes = [...heroes];
  const app = { ui: new UI(), store: { profile }, settings: {}, choice: { hero: selected }, scene: { draw() {} } };
  const screen = new HeroScreen();
  screen.enter(app);
  return { screen, ui: app.ui };
}

const rosterRows = ui => ui.items.filter(item => item.id.startsWith('h_'));

test('every idle keeps both eyes at native resolution in narrow and wide rosters and the Codex', () => {
  const { screen } = openRoster(HERO_ORDER);
  for (const id of HERO_ORDER) {
    const spr = SPR[HEROES[id].sprite], { cx, eyes } = spr.portrait, crop = heroCrop(spr);
    const rec = Object.create(ctx), cells = new Set(crop.list.map(f => f.c));
    let image;
    rec.drawImage = (source, ...args) => { if (cells.has(source)) image = args; };
    for (const w of [68, 128]) {
      let first;
      for (let i = 0; i < crop.list.length; i++) {
        screen.t = (i + .1) / SPR[id + '_pose'].fps;
        image = null;
        screen.rosterRow(rec, 10, 5, w, id, !!(i % 2));
        assert.ok(image, id);
        const [sx, sy, sw, sh, dx, dy, dw, dh] = image;
        assert.deepEqual([sw, sh], [dw, dh], id);
        assert.ok(sx <= cx - 7 && sx + sw >= cx + 7, id);
        assert.ok(sy <= eyes - 6 && sy + sh > eyes + 5, id);
        assert.ok(dx >= 12 && dx + dw < 10 + w * .36 + 2 && dy > 5 && dy + dh < 39, id);
        assert.ok(image.every(Number.isInteger), id);
        first ??= image;
        assert.deepEqual(image, first, id + ' palette frame should stay still');
      }
    }
    image = null;
    codexIcon(rec, { id, type: 'ult', open: true }, 50, 20);
    assert.deepEqual(image, [cx - 8, eyes - 9, 16, 16, 50, 20, 16, 16], id);
  }
});

test('each recruit fits below the name and above the unlock time for the full idle', () => {
  const { screen } = openRoster();
  const layout = { roster: { x: 15, y: 8, w: 108, h: 142 }, info: { y: 8, h: 260 } };
  const top = 155, center = 69;
  for (const id of HERO_ORDER.filter(id => heroUnlockTime(id) > 0)) {
    const spr = SPR[HEROES[id].sprite], crop = heroCrop(spr);
    const rec = Object.create(ctx), targets = new Set(crop.list.map(f => f.c));
    const poses = [];
    rec.drawImage = (source, ...args) => { if (targets.has(source)) poses.push(args); };
    for (let i = 0; i < crop.list.length; i++) {
      screen.t = (i + .1) / SPR[id + '_pose'].fps;
      screen.drawRecruit(rec, layout, id);
    }
    assert.equal(poses.length, crop.list.length, id);
    const [sx, sy, sw, sh, x, y, w, h] = poses[0];
    assert.deepEqual([sx, sy, sw, sh], [crop.x, crop.y, crop.w, crop.h], id);
    assert.equal(x + Math.floor(w / 2), center, id);
    assert.ok(y >= top + 14 && y + h <= top + 63, id);
    assert.ok(w > 0 && w <= sw && h > 0 && h <= sh, id);
    for (const pose of poses) assert.deepEqual(pose, poses[0], id);
  }
});

test('swiping the stats panel scrolls to the hero details and lifting over the stage never triggers an attack', () => {
  const { screen } = openRoster(), oldMouse = { ...input.mouse }, oldDevice = input.device;
  const draw = () => screen.draw(ctx, 240, 460, 0.1);
  try {
    input.device = 'touch';
    draw(); draw();
    const { info, stage } = screen.layout;
    Object.assign(input.mouse, { x: info.x + 30, y: info.y + info.h - 20, down: true });
    draw();
    input.mouse.y -= 30;
    draw();
    assert.equal(screen.infoScroll, 30);
    Object.assign(input.mouse, { y: stage.y + 20, down: false, clicked: true });
    draw();
    assert.equal(screen.infoScroll, screen.infoContentHeight - (info.h - 12));
    assert.equal(screen.preview.manualAt, null);
    assert.equal(screen.infoDrag, null);
  } finally {
    input.endFrame(); input.device = oldDevice; Object.assign(input.mouse, oldMouse);
  }
});

test('the scrollable roster stays on the left and the preview, stats and footer fit the screen', () => {
  for (const [W, H] of [[640,360], [480,270], [844,390], [320,240], [293,633], [390,844], [240,210], [228,172]]) {
    const layout = heroSelectionLayout(W, H);
    const { roster, stage, info, play } = layout;
    for (const box of [roster, stage, info, play]) {
      assert.ok(box.x >= 0 && box.y >= 0 && box.w > 0 && box.h > 0);
      assert.ok(box.x + box.w <= W && box.y + box.h <= H, `${W} × ${H}`);
    }
    assert.ok(roster.x + roster.w <= stage.x);
    assert.ok(roster.x + roster.w <= info.x);
    assert.ok(stage.y + stage.h <= info.y);
    assert.ok(info.h >= 49, `${W} × ${H} leaves room for a whole stat row`);
    assert.ok(info.y + info.h <= play.y);
  }
});

test('a short hero screen shows the first stats and keeps both scroll controls usable', () => {
  const { screen, ui } = openRoster(HERO_ORDER);
  const images = [];
  const rec = new Proxy(ctx, { get: (t, key) => key === 'drawImage' ? image => images.push(image) : t[key] });
  screen.draw(rec, 228, 172, 0.3);
  assert.ok(images.includes(textCanvas('HEALTH', '#afbdd2')));
  const up = ui.items.find(it => it.id === 'hero_info_up'), down = ui.items.find(it => it.id === 'hero_info_down');
  assert.ok(up.y + up.h < down.y);
  ui.focus('hero_info_down');
  input.justDown.add('Enter');
  try { screen.draw(rec, 228, 172, 0.3); } finally { input.endFrame(); }
  assert.ok(screen.infoScroll > 0);
});

test('a fresh roster shows Knight above the next recruit and a sparse save keeps its earned heroes', () => {
  for (const heroes of [['knight'], ['knight', 'eanasir']]) {
    const { screen, ui } = openRoster(heroes);
    screen.draw(ctx, 640, 360, .3);
    const rows = rosterRows(ui);
    assert.deepEqual(rows.map(row => row.id), [...heroes, 'archer'].map(id => 'h_' + id));
    for (let i = 1; i < rows.length; i++) {
      assert.equal(rows[i].x, rows[0].x);
      assert.ok(rows[i].y >= rows[i - 1].y + rows[i - 1].h);
    }
    ui.focusId = 'h_archer';
    screen.draw(ctx, 640, 360, .01);
    assert.equal(screen.preview.game.player.id, 'archer');
    assert.equal(ui.items.find(item => item.id === 'hero_continue').disabled, true);
  }
});

test('the wheel reveals the end of a full roster and Up and Down follow the selected row across pages', () => {
  const { screen, ui } = openRoster(HERO_ORDER);
  const draw = () => { screen.draw(ctx, 480, 270, .1); input.endFrame(); };
  const previousMouse = { ...input.mouse };
  try {
    input.mouse.x = input.mouse.y = -1;
    draw();
    const firstRows = rosterRows(ui);
    assert.ok(firstRows.length > 1 && firstRows.length < HERO_ORDER.length);
    const roster = screen.layout.roster;
    input.mouse.x = roster.x + roster.w / 2;
    input.mouse.y = roster.y + roster.h / 2;
    for (let i = 0; i < HERO_ORDER.length * 2; i++) {
      input.mouse.wheel = 1;
      draw();
      assert.equal(screen.preview.game.player.id, 'knight', 'browsing later rows keeps the selected preview');
    }
    assert.equal(rosterRows(ui).at(-1).id, 'h_' + HERO_ORDER.at(-1));
    for (let i = 0; i < HERO_ORDER.length * 2; i++) {
      input.mouse.wheel = -1;
      draw();
    }
    assert.equal(rosterRows(ui)[0].id, 'h_knight');

    input.mouse.x = input.mouse.y = -1;
    ui.focusId = 'h_knight';
    for (const [key, heroes] of [['ArrowDown', HERO_ORDER.slice(1)], ['ArrowUp', HERO_ORDER.slice(0, -1).reverse()]]) {
      for (const hero of heroes) {
        input.justDown.add(key);
        draw();
        draw();
        assert.equal(ui.focusId, 'h_' + hero, hero);
        assert.equal(screen.preview.game.player.id, hero);
        assert.ok(rosterRows(ui).some(row => row.id === ui.focusId), 'the focused row is visible');
      }
    }
  } finally {
    input.endFrame();
    Object.assign(input.mouse, previousMouse);
  }
});

test('the merchant can be previewed when his special unlock is the last remaining one', () => {
  const earned = HERO_ORDER.filter(id => id !== 'eanasir');
  const { screen, ui } = openRoster(earned, earned.at(-1));
  const draw = () => { screen.draw(ctx, 480, 270, .3); input.endFrame(); };
  draw();
  assert.equal(ui.focusId, 'h_' + earned.at(-1));
  input.justDown.add('ArrowDown');
  draw();
  draw();
  assert.equal(ui.focusId, 'h_eanasir');
  assert.equal(screen.preview.game.player.id, 'eanasir');
  assert.equal(ui.items.find(item => item.id === 'hero_continue').disabled, true);
});

test('the showcase draws the selected hero one menu pixel per art pixel on phone and desktop displays', () => {
  const { S, zoom } = view;
  try {
    for (const [uiScale, worldZoom] of [[1, .8], [2, .8], [4, .8]]) {
      Object.assign(view, { S: uiScale, zoom: worldZoom });
      const preview = new HeroShowcase('knight', defaultProfile(), {});
      preview.update(.1);
      preview.draw(ctx, { x: 20, y: 20, w: 240, h: 160 }, false, {});
      const [, , menuW, menuH] = preview.game.player._rect;
      preview.game.cam = {};
      preview.game.syncCam();
      preview.game.placePlayer({ ...preview.game.cam, x: 0, y: 0 });
      const [, , fieldW, fieldH] = preview.game.player._rect;
      // One menu pixel per art pixel, so none of the art is dropped: the field draws the
      // same art at the camera's scale.
      const camS = preview.game.cam.S;
      assert.ok(Math.abs(menuW * camS - fieldW) <= camS);
      assert.ok(Math.abs(menuH * camS - fieldH) <= camS);
    }
  } finally {
    Object.assign(view, { S, zoom });
  }
});

test('portrait stages enlarge the complete animation in whole pixels, clear of the tap hint and cooldown', () => {
  for (const id of HERO_ORDER) {
    const preview = new HeroShowcase(id, defaultProfile(), {});
    preview.update(.1);
    for (const [w, h] of [[240, 490], [320, 500], [320, 640], [390, 844], [430, 932]]) {
      const { stage } = heroSelectionLayout(w, h);
      preview.draw(ctx, stage, false);
      // These bounds include both directions of every idle, walking and attacking frame.
      const { scale, foot, center, radius, top, bottom } = preview.geometry;
      const label = `${id} on ${w}×${h}`;
      assert.ok(Number.isInteger(scale) && scale >= (w < 320 ? 1 : w < 390 ? 2 : 3), label);
      assert.ok(foot + top * scale >= stage.y + 13, label);
      assert.ok(foot + bottom * scale <= stage.y + stage.h - 14, label);
      assert.ok(center - radius * scale >= stage.x, label);
      assert.ok(center + radius * scale <= stage.x + stage.w, label);
    }
  }
});

test('every hero cycles through rest, both walking directions and its actual attack poses, without clipping', () => {
  for (const id of HERO_ORDER) {
    const profile=defaultProfile(),before=JSON.stringify(profile);
    const preview=new HeroShowcase(id,profile,{diff:'medium'}),p=preview.game.player,spr=SPR[p.hero.sprite];
    const poses=new Set(),actions=new Set(),faces=new Set();
    const box={x:12,y:75,w:173,h:141};
    for(let frame=0;frame<720;frame++) {
      preview.update(1/60);preview.draw(ctx,box,false,{});
      actions.add(preview.action.kind);faces.add(p.face);
      poses.add(spr.frames.indexOf(p._rect[4]));
      const [x,y,,,art,flip]=p._rect,b=bounds(art.buf),S=preview.geometry.scale/(spr.hires||1);
      const left=flip ? art.w-1-b.x1 : b.x0;
      const right=flip ? art.w-b.x0 : b.x1+1;
      assert.ok(x+left*S>=box.x && x+right*S<=box.x+box.w,`${id}: full width at ${frame}`);
      assert.ok(y+b.y0*S>=box.y && y+(b.y1+1)*S<=box.y+box.h,`${id}: full height at ${frame}`);
    }
    assert.deepEqual([...actions].sort(),['attack','idle','walk']);
    assert.equal(faces.size,2);
    for(const index of spr.walk) assert.ok(poses.has(index),`${id}: walk pose ${index}`);
    for(const index of spr.attack||[]) assert.ok(poses.has(index),`${id}: attack pose ${index}`);
    assert.equal(JSON.stringify(profile),before);
  }
});

test('stats include permanent upgrades and equipped gear and remain inline', () => {
  const profile=defaultProfile();profile.up={vitality:2,might:2,armor:2};
  profile.gear.knight={armor:{slot:'armor',rarity:0,stats:{maxHp:10},power:null,seed:1}};
  const app={ui:new UI(),store:{profile},settings:{},choice:{hero:'knight'},scene:{draw(){}},go(name){this.went=name;}};
  const screen=new HeroScreen();screen.enter(app);screen.draw(ctx,640,360,0.3);
  assert.equal(screen.preview.game.player.maxHp,Math.round(HEROES.knight.stats.maxHp*1.2*1.1));
  assert.equal(screen.preview.game.player.armor,3);
  assert.equal(screen.preview.game.player.might,1.1);
  assert.ok(!app.ui.items.some(i=>i.id==='abilities'));
  assert.ok(app.ui.items.some(i=>i.id==='hero_continue'));
  input.justDown.clear();input.mouse.x=input.mouse.y=-1;
  app.ui.focusId='h_archer';screen.draw(ctx,640,360,0.3);
  assert.ok(app.ui.items.find(i=>i.id==='hero_continue').disabled);
});

test('manual preview attacks are visual only and the loop rests before changing direction', () => {
  const preview=new HeroShowcase('archer',defaultProfile(),{});
  preview.attack();preview.update(.1);assert.equal(preview.action.kind,'attack');
  assert.equal(preview.game.player.weapons.length,0);
  assert.equal(showcaseAction(11.99).kind,'idle');
  assert.equal(showcaseAction(12).kind,'idle');
  assert.equal(showcaseAction(11.99).face,showcaseAction(12).face);
});

// Every run passes the hero menu, then the village (the loot layer's round 2, 28 November 2026):
// PLAY chooses the hero shown and goes to the village, its again true only for the hero the menu
// was entered back with, so the trial screen's BEGIN is focused for the same hero alone.
test('ENTER VILLAGE chooses the hero shown and goes to the village, with again only for the hero back from his run', () => {
  const previousMouse = { ...input.mouse };
  try {
    input.mouse.x = input.mouse.y = -1;
    for (const [params, again] of [[{ again: true }, true], [{}, false]]) {
      const profile = defaultProfile();
      profile.heroes = ['knight', 'archer'];
      const app = { ui: new UI(), store: { profile }, settings: {}, choice: { hero: 'archer' }, scene: { draw() {} }, visits: [], go(name, p) { this.visits.push([name, p]); } };
      const screen = new HeroScreen();
      screen.enter(app, params);
      screen.draw(ctx, 640, 360, 0.3);
      input.endFrame();
      app.choice.hero = 'knight'; // whatever the choice says, PLAY takes the hero shown
      app.ui.focusId = 'hero_continue';
      input.justDown.add('Enter');
      screen.draw(ctx, 640, 360, 0.3);
      input.endFrame();
      assert.deepEqual(app.visits, [['village', { again }]], JSON.stringify(params));
      assert.equal(app.choice.hero, 'archer');
    }
  } finally {
    input.endFrame();
    Object.assign(input.mouse, previousMouse);
  }
});

test('the roster shows each archer in her current look with an old Ranger hood preference', () => {
  const profile = defaultProfile();
  profile.heroes.push('archer', 'trailblazer');
  const app = {
    ui: new UI(), store: { profile }, settings: { skins: { archer: 'hooded' } },
    choice: { hero: 'archer' }, scene: { draw() {} },
  };
  const screen = new HeroScreen();
  screen.enter(app);
  for (const id of ['archer', 'trailblazer']) {
    app.ui.focusId = 'h_' + id;
    screen.draw(ctx, 480, 270, 0.3);
    assert.equal(screen.preview.game.player.hero.sprite, id);
    assert.ok(!app.ui.items.some(item => item.id === 'ranger_hood'));
    input.endFrame();
  }
});

test("every hero's card tells his perk as data/heroes.js words it, the one source of its numbers", () => {
  const drawn = new Set(), rec = document.createElement('canvas').getContext('2d');
  rec.drawImage = img => drawn.add(img);
  const previousMouse = { ...input.mouse };
  try {
    input.mouse.x = input.mouse.y = -1;
    for (const id of HERO_ORDER) {
      const { screen } = openRoster(HERO_ORDER, id);
      drawn.clear();
      // Tall enough that the whole info panel shows, unscrolled.
      screen.draw(rec, 640, 1000, 0.1);
      input.endFrame();
      assert.equal(screen.preview.game.player.id, id);
      for (const line of wrapText(HEROES[id].perk, screen.layout.info.w - 24)) {
        assert.ok(drawn.has(textCanvas(line, '#c0cbdc')), `${id}: "${line}"`);
      }
    }
  } finally {
    input.endFrame();
    Object.assign(input.mouse, previousMouse);
  }
});

test("every hero's card tells how his weapon aims, as his data/heroes.js targeting words it", () => {
  const drawn = new Set(), rec = document.createElement('canvas').getContext('2d');
  rec.drawImage = img => drawn.add(img);
  const previousMouse = { ...input.mouse };
  try {
    input.mouse.x = input.mouse.y = -1;
    for (const id of HERO_ORDER) {
      assert.ok(HEROES[id].targeting, `${id}: a targeting line`);
      const { screen } = openRoster(HERO_ORDER, id);
      drawn.clear();
      screen.draw(rec, 640, 1000, 0.1);
      input.endFrame();
      for (const line of wrapText(`Auto · ${HEROES[id].targeting}`, screen.layout.info.w - 24)) {
        assert.ok(drawn.has(textCanvas(line, '#ead4aa')), `${id}: "${line}"`);
      }
    }
  } finally {
    input.endFrame();
    Object.assign(input.mouse, previousMouse);
  }
});

test('Journey offers the selected hero’s web guide without changing roster, gear or progress', () => {
  const { screen } = openRoster(HERO_ORDER, 'necromancer');
  const before = JSON.stringify(screen.app.store.profile), original = globalThis.window;
  const opened = [];
  try {
    globalThis.window = { open: (...args) => opened.push(args) };
    screen.journey();
    assert.ok(screen.dialog.actions.some(a => a.id === 'guide'));
    screen.dialogAction('close');
    assert.equal(opened.length, 0);
    screen.dialogAction('guide');
    assert.deepEqual(opened, [['guide/#necromancer', '_blank', 'noopener,noreferrer']]);
    assert.equal(JSON.stringify(screen.app.store.profile), before);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

test('on a phone the hero actions clear the scroll areas and use the width under the stage', () => {
  const { S, dpr } = view, device = input.device;
  input.device = 'touch';
  try {
    const { screen, ui } = openRoster(HERO_ORDER);
    for (const [w, h, scale, ratio] of [[293, 633, 4, 3], [320, 568, 2, 2], [240, 494, 3, 2],
      [568, 320, 2, 2], [633, 293, 4, 3], [480, 240, 3, 2]]) {
      Object.assign(view, { S: scale, dpr: ratio });
      screen.draw(ctx, w, h, .3);
      const L = screen.layout;
      const bottom = Math.max(L.info.y + L.info.h, L.roster.y + L.roster.h);
      const actions = ['back', 'equipment', 'journey', 'hero_continue'].map(id => ui.items.find(i => i.id === id));
      for (const [i, a] of actions.entries()) {
        assert.ok(a && a.h * scale / ratio >= 38, `${w}×${h} ${a?.id}`);
        assert.ok(a.y > bottom && a.x >= 0 && a.x + a.w <= w && a.y + a.h <= h);
        for (const b of actions.slice(0, i)) {
          assert.ok(a.x > b.x + b.w || b.y > a.y + a.h, 'separate targets');
        }
      }
      if (L.portrait) {
        assert.deepEqual(L.stage, heroSelectionLayout(w, h).stage);
        assert.equal(actions[2].x + actions[2].w, L.x + L.width);
      }
    }
  } finally { Object.assign(view, { S, dpr }); input.device = device; }
});

test('the hero buttons stay out of the side notch and home bar, and health recovery keeps its units', () => {
  for (const [w, h, safe] of [[633, 293, { left: 44, right: 33, bottom: 16 }], [293, 633, { bottom: 26 }]]) {
    const L = heroSelectionLayout(w, h, 23, 30, safe);
    assert.ok(L.back[0] >= (safe.left || 0));
    assert.ok(L.play.x + L.play.w <= w - (safe.right || 0));
    assert.ok(L.journey[1] + L.journey[3] <= h - safe.bottom);
    assert.ok(L.play.y + L.play.h <= h - safe.bottom);
  }
  const { screen } = openRoster(HERO_ORDER);
  const images = [];
  const rec = new Proxy(ctx, { get: (t, key) => key === 'drawImage' ? image => images.push(image) : t[key] });
  screen.draw(rec, 293, 633, .1);
  assert.ok(images.includes(textCanvas('Regen 0.3 HP/s', '#c0cbdc')));
});
