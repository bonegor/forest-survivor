// How the hero is found in play (game.js HERO_MARK): a ring on the ground in his colour, drawn
// again over the scene when something stands in front of him, and he himself drawn last, over
// everything of the world: the owner's (27 October 2026) "Some attacks, like lighthouse seem to
// cover the hero. Hero must always be on top of everything". No line round him: the owner's
// (20 October 2026) "hero has an outline that is too bright. Undo that bright outline, we dont
// need it because the hero is visible since its always in center", for every hero, covered or not.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, HERO_MARK, HERO_BLINK } from '../public/js/game/game.js';
import { Lantern } from '../public/js/game/weapons-light.js';
import { HEROES } from '../public/js/data/heroes.js';
import { SPR, TINTS } from '../public/js/engine/sprites.js';
import { groundRing } from '../public/js/game/fxsprites.js';
import { OUTLINE } from '../public/js/art/palette.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// An unkillable hero standing still, unarmed, with no spawner, in the middle of the night.
function game(hero, fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.setTime(420);
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// One frame, every picture drawn written down with the alpha it was drawn at, and every shape
// filled or stroked or written among them ({ shape }), in the order drawn.
function frame(g) {
  const ctx = document.createElement('canvas').getContext('2d'), drawn = [];
  ctx.globalAlpha = 1;
  ctx.drawImage = (img, ...a) => drawn.push({ img, a, alpha: ctx.globalAlpha });
  for (const k of ['fill', 'fillRect', 'stroke', 'strokeRect', 'fillText', 'strokeText']) ctx[k] = () => drawn.push({ shape: k });
  g.draw(ctx);
  return drawn;
}

// Whether anything was drawn round the hero's sprite: a picture over his rectangle grown on every
// side (an outline's), or a line built from his frames.
function lined(g, p, drawn) {
  const [X, Y, w, h] = p._rect;
  const round = drawn.some(({ a }) => a && a.length === 4 && a[0] < X && a[1] < Y && a[0] + a[2] > X + w && a[1] + a[3] > Y + h && a[2] - w < 6 * g.cam.S);
  const built = SPR[p.hero.sprite].frames.some((fr) => [...fr.variants.keys()].some((k) => k.startsWith('heroline')));
  return round || built;
}

// What is drawn after the hero's own picture, but for his glowing parts: nothing should be.
function overHim(p, drawn) {
  const [, , , , fr, flip, img] = p._rect;
  const i = drawn.findLastIndex((d) => d.img === img);
  assert.ok(i >= 0, `${p.hero.id}: drawn`);
  assert.equal(drawn[i].alpha, 1, `${p.hero.id}: drawn whole`);
  return drawn.slice(i + 1).filter((d) => !(fr.em && d.img === (flip ? fr.emf : fr.em)));
}

test('the mark is a ring; no line', () => {
  assert.deepEqual(Object.keys(HERO_MARK).sort(), ['hurt', 'low', 'rx', 'ry', 'w']);
  assert.equal(Game.prototype.drawHeroLine, undefined, 'no outline left to draw');
});

// The ring wide enough to show past his boots and the bar under him (the review of 22 November
// 2026): drawn once in the open, again at full strength over a foe in front of him, before him.
test('the ring is wider than his boots and bar, seen in the open and again over a crowd', () => {
  game('knight', (g, p) => {
    const ring = groundRing(HERO_MARK.rx, HERO_MARK.ry, p.hero.color, HERO_MARK.w);
    assert.ok(ring.width >= 27 && HERO_MARK.w === 2, 'wider than the 18 px bar, 2 px thick');
    const open = frame(g).filter((d) => d.img === ring);
    assert.equal(open.length, 1, 'once in the open');
    assert.ok(open[0].alpha >= 0.5 - 1e-9 && open[0].alpha <= 0.9 + 1e-9, `seen: alpha ${open[0].alpha}`);
    const foe = g.spawnEnemy('skeleton', p.x + 2, p.y + 5, { instant: true, aware: true });
    foe.ai = () => [0, 0, 0];
    const drawn = frame(g), at = drawn.flatMap((d, i) => (d.img === ring ? [i] : []));
    assert.equal(at.length, 2, 'again over the foe in front of him');
    assert.equal(drawn[at[1]].alpha, drawn[at[0]].alpha, 'as strongly as under him');
    const foeAt = drawn.findLastIndex((d) => d.img === foe._img), him = drawn.findLastIndex((d) => d.img === p._rect[6]);
    assert.ok(foeAt < at[1] && at[1] < him, 'over the foe, under him');
  });
});

// Struck, he keeps his shape and colours in a red cast, whole; the white is a blow of his. He
// blinks only through a long grace (HERO_BLINK), never the 0.22 s after a blow.
test('a struck hero turns red, not white, and blinks only through a long grace', () => {
  game('knight', (g, p) => {
    p.flash = 0.12;
    for (let inv = 0.3; inv >= 0; inv -= 1 / 60) {
      p.invuln = inv;
      g.placePlayer(g.cam);
      const [, , , , fr, flip, img, alpha] = p._rect;
      assert.equal(img, fr.variant('hurt', TINTS.hurt, flip), 'his red frame');
      assert.notEqual(img, fr.white(flip), 'not a white silhouette');
      assert.equal(alpha, 1, `whole at ${inv.toFixed(3)} s of grace`);
    }
    p.flash = 0;
    const seen = new Set();
    for (let inv = 2.5; inv > HERO_BLINK; inv -= 1 / 60) {
      p.invuln = inv;
      g.placePlayer(g.cam);
      seen.add(p._rect[7]);
    }
    assert.deepEqual([...seen].sort(), [0.45, 1], 'a revive\'s grace blinks');
    p.invuln = HERO_BLINK;
    g.placePlayer(g.cam);
    assert.equal(p._rect[7], 1, 'never at a dodge\'s grace or under');
    // The tint keeps every pixel's alpha and his ink, and changes his colours.
    const fr = p._rect[4], b = fr.buf, t = TINTS.hurt(b), ink = b.ink ?? OUTLINE;
    let changed = 0;
    for (let i = 0; i < b.d.length; i++) {
      assert.equal(t.d[i] >>> 24, b.d[i] >>> 24, 'alpha kept');
      if (b.d[i] === ink) assert.equal(t.d[i], ink, 'ink kept');
      else if (t.d[i] !== b.d[i]) changed++;
    }
    assert.ok(changed > 0, 'his colours turn red');
  });
});

// His ultimate ready: a burst at his feet when the orb fills, and a second ring round his own until
// it is fired (FURY_READY); none while it is locked or running.
test('a full fury orb bursts from the hero and rings him until fired', () => {
  game('knight', (g, p) => {
    const ready = groundRing(HERO_MARK.rx + 2, HERO_MARK.ry + 2, '#f6757a');
    const has = () => frame(g).some((d) => d.img === ready);
    p.fury = 99;
    assert.ok(!has(), 'not at 99');
    const before = g.effects.length;
    p.addFury(5);
    const rings = g.effects.slice(before).filter((e) => e.constructor.name === 'Ring');
    assert.equal(rings.length, 2, 'a burst of two rings at him');
    assert.ok(rings.every((r) => r.follow), 'which follow him');
    p.addFury(5);
    assert.equal(g.effects.length, before + 2, 'none when full again');
    assert.ok(has(), 'the ready ring round his');
    assert.deepEqual(overHim(p, frame(g)), [], 'nothing over him');
    p.ultLocked = true;
    assert.ok(!has(), 'none while locked');
    p.ultLocked = false;
    p.ult = { type: 'whirlwind', t: 1, max: 3.5, k: 0 };
    assert.ok(!has(), 'none while it runs');
    p.ult = null;
    p.hp = p.maxHp * 0.1;
    assert.ok(has(), 'at low health too');
  });
});

test('every hero is drawn over everything, with no line round him: in the open, with a foe in front of him, in the Lantern\'s beam', () => {
  for (const hero of Object.keys(HEROES)) {
    game(hero, (g, p) => {
      const open = frame(g);
      assert.ok(!g.heroCovered, `${hero}: nothing in front of him`);
      assert.ok(!lined(g, p, open), `${hero}: no line round him`);
      assert.deepEqual(overHim(p, open), [], `${hero}: nothing over him in the open`);
      // A skeleton just in front of him: his ring goes over it, and he over all, with no line.
      const foe = g.spawnEnemy('skeleton', p.x + 2, p.y + 5, { instant: true, aware: true });
      foe.ai = () => [0, 0, 0];
      const covered = frame(g);
      assert.ok(g.heroCovered, `${hero}: covered`);
      assert.ok(!lined(g, p, covered), `${hero}: no line round him, covered`);
      assert.deepEqual(overHim(p, covered), [], `${hero}: nothing over him, the foe in front of him neither`);
      // The Lantern's beam, drawn in the glow over the scene, turning across him.
      g.effects.push(new Lantern(g, g.addWeapon('lantern')));
      assert.deepEqual(overHim(p, frame(g)), [], `${hero}: nothing over him, the Lantern's beam neither`);
    });
  }
});
