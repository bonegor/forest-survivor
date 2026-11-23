// Bosses as events (arrival.js): something stirs before a night's boss; at its coming the horde
// recoils and the hero never moves; its name card holds the banners back; under a tenth of its
// health its heart beats. Its fall leaves the horde and the night as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { ARRIVAL, LOW_HP, stirWords, stirY } from '../public/js/game/arrival.js';
import { Ring } from '../public/js/game/effects.js';
import { BIOMES } from '../public/js/game/biomes.js';
import { MAPS } from '../public/js/data/maps.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(fn, o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(o.seed ?? 11);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: o.mode || 's15', map: o.map, meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.update(1 / 60);
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const run = (g, secs) => {
  for (let i = 0; i < Math.round(secs * 60); i++) g.update(1 / 60);
};
const clearHorde = (g) => {
  for (const e of g.enemies) e.dead = true;
  run(g, 1 / 60);
};

test('something stirs before a night’s boss, then it comes with its name card and letterbox', () =>
  game((g) => {
    clearHorde(g);
    g.setTime(270 - ARRIVAL.stir * g.pace - 0.2);
    run(g, 0.1);
    assert.equal(g.stir, null, 'not yet');
    run(g, 0.2);
    assert.ok(g.stir && !g.stir.done, 'the stir has begun');
    assert.equal(g.stir.last, false, "the night's first boss is not its final one");
    assert.equal(g.stir.words, 'Something stirs in the dark…');
    assert.ok(!g.enemies.some((e) => e.boss && !e.dead), 'and no boss yet');
    run(g, ARRIVAL.stir + 0.1);
    const boss = g.enemies.find((e) => e.boss && !e.dead);
    assert.ok(boss, 'the Bone King has come');
    assert.equal(boss.type, 'boneking');
    assert.ok(g.card && g.card.letterbox && g.card.name === boss.def.name, 'its name card, letterboxed');
    assert.ok(boss.slamAt >= ARRIVAL.letterbox * 0.9, 'its bar slams in after the card');
  }));

test('Ranked’s returning boss comes lighter: no letterbox, its bar sooner', () =>
  game((g, p) => {
    const b = g.spawnBoss('boneking', p.x + 150, p.y);
    assert.ok(g.card && !g.card.letterbox);
    assert.equal(b.slamAt, ARRIVAL.lightSlamAt);
  }, { mode: 'ranked' }));

test('at a boss’s coming the horde near it recoils outward, and the hero is never moved', () =>
  game((g, p) => {
    clearHorde(g);
    const near = g.spawnEnemy('skeleton', p.x + 70, p.y, { instant: true });
    const far = g.spawnEnemy('skeleton', p.x + 400, p.y, { instant: true });
    run(g, 1 / 60);
    const hx = p.x, hy = p.y, kx = near.kx;
    g.spawnBoss('butcher', p.x + 40, p.y);
    assert.equal(p.x, hx);
    assert.equal(p.y, hy);
    assert.ok(near.kx > kx + 20, `the skeleton beside it is thrown out (${near.kx.toFixed(1)})`);
    assert.equal(far.kx, 0, 'one well away is not');
    run(g, 0.5);
    assert.ok(Math.hypot(p.x - hx, p.y - hy) < 1e-9, 'nor after, standing still');
  }));


test('under a tenth of its health a boss’s heart beats, and banners wait under its name card', () =>
  game((g, p) => {
    const king = g.spawnBoss('boneking', p.x + 120, p.y);
    g.banner('A word', 'that waits', '#ffffff', 1);
    const b = g.banners[g.banners.length - 1];
    run(g, 1);
    assert.ok(g.card, 'the name card is up');
    assert.equal(b.t, 0, 'the banner has not started under it');
    run(g, ARRIVAL.card);
    assert.equal(g.card, null, 'the card has gone');
    assert.ok(b.t > 0, 'and the banner goes on');
    assert.equal(g.bossBeatT, 0, 'no heartbeat at full health');
    king.hp = king.maxHp * (LOW_HP * 0.5);
    run(g, 0.1);
    assert.ok(g.bossBeatT > 0, 'nearly done: its heart beats');
  }));

// The side version's purge of the small fry at a boss's fall and its 8 s lull were not taken: the
// fall leaves the horde and the night as they were.
test('a boss’s fall fells no small fry, and the night goes on', () =>
  game((g, p) => {
    run(g, 20);
    const king = g.spawnBoss('boneking', p.x + 60, p.y);
    const fry = g.spawnEnemy('skeleton', p.x - 60, p.y, { instant: true });
    run(g, 0.5);
    let spawned = 0;
    const spawn = g.spawnEnemy.bind(g);
    g.spawnEnemy = (...a) => {
      spawned++;
      return spawn(...a);
    };
    g.killEnemy(king);
    run(g, 1);
    assert.ok(!fry.dead, 'the skeleton on the screen still stands');
    run(g, 3);
    assert.ok(spawned > 0, `the horde keeps coming (${spawned})`);
  }));

// No level-up, chest or trophy screen opens over a boss's coming (Game.arriving): it holds until
// his bar has landed, and lets go at once should he be slain under his card.
test('the arrival holds the screens until the bar has landed, not past the card', () => {
  assert.ok(ARRIVAL.hold >= ARRIVAL.slamAt + ARRIVAL.slam, 'a night boss: past the slam');
  assert.ok(ARRIVAL.hold < ARRIVAL.card, 'and let go before the card is done');
  assert.ok(ARRIVAL.lightHold >= ARRIVAL.lightSlamAt + ARRIVAL.slam, "Ranked's lighter return: past its slam");
  assert.ok(ARRIVAL.stirMost > ARRIVAL.stir, 'a stir is never cut short by its own limit');
});

for (const [mode, hold] of [['s15', 'hold'], ['ranked', 'lightHold']]) {
  test(`a boss's coming is a moment until ${hold} into its card (${mode}), and a pause spends none of it`, () =>
    game((g, p) => {
      const king = g.spawnBoss('boneking', p.x + 200, p.y);
      assert.ok(g.arriving && g.momentRunning);
      g.state = 'paused';
      for (let i = 0; i < 120; i++) g.fadeReal(1 / 60);
      assert.ok(g.card.t === 0 && king.introT === 0 && !king.slammed, 'paused, the card and the slam wait');
      g.state = 'play';
      for (let i = 0; i < Math.floor(ARRIVAL[hold] * 60) - 2; i++) g.fadeReal(1 / 60);
      assert.ok(g.momentRunning, 'held while the bar comes in');
      for (let i = 0; i < 4; i++) g.fadeReal(1 / 60);
      assert.ok(king.slammed, 'the bar has landed');
      assert.ok(!g.momentRunning, 'then the screens may open');
    }, { mode }));
}

test('a boss slain under his card is no longer arriving', () =>
  game((g, p) => {
    const king = g.spawnBoss('boneking', p.x + 200, p.y);
    g.killEnemy(king);
    assert.ok(!g.arriving, 'his fall has its own beat (MOMENT.boss)');
  }));

// BS-6 and BS-7 (22 November 2026): the stir before the night's last boss says he is the final one,
// and by day it comes from beyond the map's side; its line keeps clear of the banners; a boss's fall
// says what is left of the night.
test('the stir before the last boss names him the final one; by day it comes from beyond the dunes or the snows', () => {
  game((g) => {
    clearHorde(g);
    g.setTime(780 - ARRIVAL.stir * g.pace - 0.2);
    run(g, 0.3);
    assert.ok(g.stir && g.stir.last, 'the final boss stirs');
    assert.equal(g.stir.words, 'The final boss stirs…');
  });
  const words = (id) => stirWords(BIOMES[MAPS[id].look], MAPS[id]);
  assert.equal(words('desert'), 'Something stirs beyond the dunes…');
  assert.equal(words('frozen'), 'Something stirs beyond the snows…');
  for (const id of ['meadow', 'forest', 'hell']) assert.equal(words(id), 'Something stirs in the dark…', id);
  assert.equal(stirWords(null, null), 'Something stirs in the dark…');
});

test("the stir's line keeps clear of the banners: under them, or over them where under would reach the hero", () => {
  assert.equal(stirY(81, 7, null, 21, 119), 81, 'no banners');
  assert.equal(stirY(81, 7, { top: 40, bottom: 70 }, 21, 119), 81, 'banners above it');
  assert.equal(stirY(81, 7, { top: 59, bottom: 90 }, 21, 119), 93, 'under them');
  assert.equal(stirY(81, 7, { top: 59, bottom: 112 }, 21, 119), 49, 'over them, where under would reach the hero');
});

test("a boss's fall says what is left: how many of the night's are down, or the time still to hold after the final one", () => {
  const slain = (g) => g.banners.find((b) => b.title.endsWith('is slain!'));
  game((g, p) => {
    const first = g.spawnBoss(g.map.bosses[0].id, p.x + 120, p.y);
    g.hitEnemy(first, 1e9);
    assert.equal(slain(g).sub, `1 of ${g.map.bosses.length} bosses slain`);
  });
  game((g, p) => {
    g.setTime(800);
    const last = g.spawnBoss(g.map.bosses.at(-1).id, p.x + 120, p.y);
    g.hitEnemy(last, 1e9);
    assert.ok(g.finalBossDefeated);
    assert.equal(slain(g).sub, 'The final boss is down. Dawn in 01:40');
  });
  game((g, p) => {
    g.setTime(800);
    const last = g.spawnBoss(g.map.bosses.at(-1).id, p.x + 120, p.y);
    g.hitEnemy(last, 1e9);
    assert.ok(slain(g).sub.startsWith('The final boss is down. Hold out '), 'by day: held out, not dawn');
  }, { map: 'desert' });
  game((g, p) => {
    g.setTime(g.duration + 5);
    const last = g.spawnBoss(g.map.bosses.at(-1).id, p.x + 120, p.y);
    g.hitEnemy(last, 1e9);
    assert.equal(slain(g).sub, '', 'time up: the dawn says the rest');
  });
});

// BS-11 (22 November 2026): a boss comes in beyond the screen's edge, so a second ring stands where he
// will step on, inside the letterbox bars, with a blink of light; and that edge glows while his card
// is up. Nothing moves the hero.
test('a boss coming in off the screen gets a ring at its edge and a blink; one on it, and Ranked\'s, do not', () => {
  game((g, p) => {
    const rings = g.effects.filter((e) => e instanceof Ring).length, hx = p.x, hy = p.y;
    g.spawnBoss('boneking', p.x + g.cam.W / 2 + 30, p.y);
    const added = g.effects.filter((e) => e instanceof Ring).slice(rings);
    assert.equal(added.length, 2, 'his ring, and one at the edge');
    const edge = added.find((r) => r.r1 === ARRIVAL.edgeRing.r);
    assert.ok(edge, 'the edge ring');
    assert.ok(edge.x >= g.cam.x && edge.x <= g.cam.x + g.cam.W, 'on the screen');
    assert.ok(g.whiteFlash >= ARRIVAL.flash);
    assert.ok(p.x === hx && p.y === hy, 'the hero never moved');
  });
  game((g, p) => {
    const rings = g.effects.filter((e) => e instanceof Ring).length;
    g.spawnBoss('boneking', p.x + 40, p.y);
    assert.equal(g.effects.filter((e) => e instanceof Ring).length - rings, 1, 'on the screen: his ring alone');
  });
  game((g, p) => {
    g.spawnBoss('boneking', p.x + g.cam.W / 2 + 30, p.y);
    assert.equal(g.whiteFlash, 0, "Ranked's lighter return: no blink");
  }, { mode: 'ranked' });
});

test('while his card is up the edge he comes in by glows in his colour, in whole-pixel bands; none once he is on the screen', () =>
  game((g, p) => {
    const W = 480, H = 270, E = ARRIVAL.edge;
    const king = g.spawnBoss('boneking', p.x + g.cam.W / 2 + 30, p.y);
    g.card.t = 0.5;
    const draw = () => {
      const calls = [];
      const ctx = new Proxy({}, { get: (t, k) => (...a) => calls.push([k, ...a]), set: (t, k, v) => (calls.push(['=' + String(k), v]), true) });
      g.hud.drawArrivalEdge(ctx, W, H);
      return calls;
    };
    const calls = draw(), rects = calls.filter((c) => c[0] === 'fillRect');
    assert.equal(rects.length, E.bands);
    assert.ok(rects.every((r) => r[1] >= W - E.bands * E.step), 'at the right edge');
    assert.ok(calls.some((c) => c[0] === '=fillStyle' && c[1] === g.card.color), "in his colour");
    king.x = p.x + 20;
    assert.equal(draw().filter((c) => c[0] === 'fillRect').length, 0, 'on the screen: none');
    g.card = null;
    assert.equal(draw().filter((c) => c[0] === 'fillRect').length, 0, 'no card: none');
  }));
