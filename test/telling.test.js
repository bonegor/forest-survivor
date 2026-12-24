// Telling the player, from the 29 November 2026 review: a crypt far off is told when its arrow first
// shows (L6-01); each map hazard the first time it bites (L6-04); each pressure kind the first time it
// acts on the screen (L5-09); a Dungeon Run floor's seal, told once by its own banner and not again
// at the top (J6-01); the relic slots in the pause screen and a card that takes the last slot (J4-02).
// Each new hint has its own id and its own words, none the crypt's.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { HEROES } from '../public/js/data/heroes.js';
import { Hints, HINT_IDS, FAR_CRYPT } from '../public/js/game/hints.js';
import { PauseOverlay, lastSlot } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { textCanvas } from '../public/js/engine/font.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

Object.assign(view, { W: 480, H: 270, S: 1 });

function game(fn, o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(5);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false, hints: {} }, hints: true, ...o });
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.spawner.update = () => {};
    g.update(1 / 60);
    g.snapCam(); // the camera on him, for what is on the screen
    g.warnings.length = 0;
    g.banners.length = 0;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
// The hints' banners up now, by title.
const told = (g) => g.banners.filter((b) => b.hint).map((b) => b.title);

test('one-time hints and every hero’s aim and Fury descriptions survive phone rotation in full', () =>
  game((g, p) => {
    const ctx = document.createElement('canvas').getContext('2d');
    const check = () => {
      for (const [w, h] of [[240, 426], [633, 293], [293, 633], [240, 390]]) {
        const rows = g.hud.layoutBanners(w, h);
        assert.ok(rows.length && g.hud.bannerSpan.bottom <= h / 3);
        for (const row of rows) {
          assert.equal(row.lines.join(' '), row.b.sub, row.b.title);
          assert.ok(row.w <= w - 8);
        }
        g.hud.drawBanners(ctx, w);
      }
      g.banners.length = 0;
      g.hints.out.clear();
    };
    for (const id of HINT_IDS.filter(id => id !== 'levelup')) {
      g.hints.say(id);
      check();
    }
    for (const hero of Object.values(HEROES)) {
      p.hero = hero;
      g.hints.aim = [hero.name, hero.targeting];
      g.hints.say('aim');
      g.hints.say('fury');
      assert.equal(g.banners.length, 2);
      check();
    }
  }, { map: 'desert' }));
// A fresh look: the banners gone, the opening's line said.
function fresh(g) {
  g.banners.length = 0;
  g.hints.out.clear();
  g.hints.mark('move');
}

test('the first Longsword tip follows a second slash gained before or during the banner', () => {
  for (const before of [true, false]) game((g, p) => {
    fresh(g);
    g.time = 5;
    g.addWeapon('sword', before ? 2 : 1);
    const sword = p.weapons[0];
    g.hints.aim = [sword.def.name, p.hero.targeting];
    g.hints.update();
    const tip = g.hints.out.get('aim');
    assert.ok(tip);
    if (!before) {
      assert.equal(tip.sub, p.hero.targeting);
      tip.t = tip.dur - 0.1;
      sword.level++;
      sword.recompute();
      g.hints.update();
    }
    assert.equal(sword.s.amount, 2);
    assert.match(tip.sub, /left or right.*ahead.*behind/i);
    assert.equal(tip.t, 0, 'time to read the new line');
    assert.deepEqual(told(g), ['Longsword']);
    for (const [w, h] of [[240, 426], [433, 240]]) {
      const row = g.hud.layoutBanners(w, h).find(r => r.b === tip);
      assert.equal(row.lines.join(' '), tip.sub);
    }
    tip.t = 1;
    g.hints.update();
    assert.equal(tip.t, 1, 'the changed tip counts down normally');
  }, { map: 'desert' });
});

test('an evolution explains the champion drop, clears on pickup and waits behind pending rewards', () =>
  game((g) => {
    g.spawner.spawnElite(2);
    assert.equal(g.banners.at(-1).sub, 'Champion · Drops a chest');
    g.banners.length = 0;
    g.addWeapon('sword', 8);
    g.addPassive('might');
    g.evoReady = g.evolvable();
    g.pendingLevels = 1;
    g.hints.update();
    assert.ok(!told(g).includes('Evolution ready'));
    g.pendingLevels = 0;
    g.chestQueue.push('elite');
    g.hints.update();
    assert.ok(!told(g).includes('Evolution ready'));
    g.chestQueue.length = 0;
    g.hints.update();
    assert.deepEqual(told(g), ['Evolution ready']);
    g.spawner.spawnElite(2);
    assert.match(g.banners.at(-1).sub, /chest to evolve/);
    g.rollChest();
    g.evoReady = g.evolvable();
    g.hints.update();
    assert.ok(!told(g).includes('Evolution ready'));
    assert.equal(g.hints.out.has('evolution'), false);
  }));

test('a crypt far off is told once its arrow shows, with the walk; one near is not', () => {
  // A new save hears how weapons and gems work first (its first level-up closed): the far crypt is
  // not pointed out among the opening's hints.
  game((g) => {
    g.time = 20;
    fresh(g);
    g.hints.update();
    assert.ok(!told(g).includes('A crypt, far off'), 'not before the first level-up of a new save');
  }, { map: 'desert' });
  game((g, p) => {
    g.time = 20;
    fresh(g);
    g.hints.mark('weapons');
    const d = Math.min(...g.crypts.filter((c) => !c.sealed).map((c) => Math.hypot(c.x - p.x, c.y - p.y)));
    assert.ok(d > FAR_CRYPT, `the Sunscorch's nearest crypt is far (${Math.round(d)} px)`);
    g.hints.update();
    const b = g.banners.find((x) => x.title === 'A crypt, far off');
    assert.ok(b, 'told');
    assert.match(b.sub, /about \d+ s on foot/);
    b.t = b.dur;
    g.hints.update();
    assert.equal(g.settings.hints.farCrypt, 1, 'its own id');
    assert.ok(!g.settings.hints.crypt, "the door's own hint is still to come");
  }, { map: 'desert' });
  game((g) => {
    g.time = 20;
    fresh(g);
    g.hints.update();
    assert.ok(!told(g).includes('A crypt, far off'), 'the Darkwood has a crypt by the start');
  });
});

test('each map hazard is told the first time it bites', () =>
  game((g, p) => {
    g.time = 20;
    const check = (title, set, unset) => {
      fresh(g);
      set();
      g.hints.update();
      assert.ok(told(g).includes(title), title);
      unset();
    };
    check('Quicksand', () => (p.wade = 0.6), () => (p.wade = 0));
    g.hints.mark('quicksand');
    check('Slick ice', () => (p.slide = { x: 1, y: 0 }), () => (p.slide = null));
    g.hints.mark('ice');
    check('A gust gathers', () => (g.hazards = { hazeR: null, list: [{ list: [{ x: p.x + 60, y: p.y, blown: false }] }] }), () => (g.hazards = null));
    g.hints.mark('gust');
    check('A duststorm', () => (g.hazards = { hazeR: 120, list: [] }), () => (g.hazards = null));
    // A gust far off is not one he has met.
    const h = new Hints(g, { hints: {} }, () => {});
    g.hazards = { hazeR: null, list: [{ list: [{ x: p.x + 400, y: p.y, blown: false }] }] };
    h.hazardsMet();
    g.hazards = null;
    assert.ok(!h.seen.includes('gust'));
  }));

test('each pressure kind is told the first time it acts on the screen', () =>
  game((g, p) => {
    g.time = 20;
    fresh(g);
    g.hints.met('bloater', p.x + 5000, p.y);
    g.hints.update();
    assert.ok(!told(g).includes('A Bloater'), 'not where he cannot see it');
    g.hints.met('bloater', p.x + 20, p.y);
    g.hints.update();
    assert.ok(told(g).includes('A Bloater'));
    g.hints.mark('bloater');
    fresh(g);
    g.hints.met('shieldbearer', p.x, p.y);
    g.hints.update();
    assert.ok(told(g).includes('A Shieldbearer'));
    g.hints.mark('shieldbearer');
    // A Shaman with the horde about it rallied; a Gem Eater that has eaten.
    fresh(g);
    g.hints.scanAt = 0;
    g.enemies.length = 0;
    g.enemies.push({ x: p.x + 20, y: p.y, def: { rally: {} }, hasteT: 0 }, { x: p.x + 30, y: p.y, def: {}, hasteT: 2 });
    g.hints.update();
    assert.ok(told(g).includes('A Shaman'));
    g.hints.mark('shaman');
    fresh(g);
    g.enemies.length = 0;
    g.enemies.push({ x: p.x - 20, y: p.y, def: { eats: {} }, ate: 3 });
    g.hints.scanAt = 0;
    g.hints.update();
    assert.ok(told(g).includes('A Gem Eater'));
    g.enemies.length = 0;
  }));

test('every new hint has words of its own, not the crypt door’s', () =>
  game((g) => {
    for (const id of HINT_IDS.slice(HINT_IDS.indexOf('farCrypt'))) {
      g.banners.length = 0;
      g.hints.out.clear();
      g.hints.say(id);
      const b = g.banners[0];
      assert.ok(b && b.title !== 'A crypt' && b.sub, id);
    }
  }));

// The seal is taught by the floor's own banner (SEAL_TELL, test/dungeon.test.js) and its percentage
// stands over the guardian (Hud.drawSeal, test/hud.test.js), as J6-01 asked. A first-run hint and a
// line under the clock, built on main before the polish branch came in, told it twice: on the first
// run the hint and the banner were up together.
test('a Dungeon Run floor tells its seal once, by its own banner, and keeps the top for the clock', () =>
  game((g) => {
    const w = g.world;
    assert.ok(w.sealed && w.guardian, 'the guardian sealed');
    const titles = new Set();
    for (let i = 0; i < 10 * 60; i++) {
      g.update(1 / 60);
      for (const b of g.banners) titles.add(b.title);
    }
    assert.ok(w.sealed, 'still sealed');
    assert.ok(titles.has('The guardian sleeps in ice'), "the floor's banner tells it");
    assert.ok(!titles.has('The guardian is sealed'), 'no hint tells it again');
    const top = g.hud.topLines();
    w.sealed = false;
    assert.equal(g.hud.topLines(), top, 'nor a line under the clock');
  }, { mode: 'dungeon' }));

test('the pause screen heads the relics with their slots, powers under them; a card tells the last slot', () =>
  game((g, p) => {
    g.maxRelics = 3;
    p.passives.set('might', 1);
    g.applyChoice({ type: 'bless' }, true);
    const calls = [];
    const ctx = new Proxy({}, { get: (t, k) => (...a) => calls.push([k, ...a]), set: () => true });
    const pause = new PauseOverlay({ game: g, app: { ui: new UI(), settings: {} } });
    try {
      pause.draw(ctx, 480, 270, 0.1);
    } finally {
      input.endFrame();
    }
    for (const line of ['RELICS 1/3', 'POWERS']) assert.ok(calls.some((c) => c[0] === 'drawImage' && c[1] === textCanvas(line, '#8b9bb4')), line);
    // A new relic into the last free slot, a new weapon into the last free weapon slot.
    assert.equal(lastSlot(g, { type: 'passive', id: 'armor', isNew: true }), null, 'two free: not the last');
    p.passives.set('armor', 1);
    assert.equal(lastSlot(g, { type: 'passive', id: 'cooldown', isNew: true }), 'relic');
    assert.equal(lastSlot(g, { type: 'passive', id: 'armor', isNew: false, level: 2 }), null, 'a rank up takes no slot');
    g.maxWeapons = p.weapons.length + 1;
    assert.equal(lastSlot(g, { type: 'weapon', id: 'axe', isNew: true }), 'weapon');
  }));
