import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { CAMP_PROPS, ROOM_PROPS, HEARTH_PROPS } from '../public/js/art/ground-props.js';
import { stairPixels } from '../public/js/art/crypt-stairs.js';
import { CAMP_DETAILS, ROOM_DETAILS } from '../public/js/art/trail-details.js';
import { layCamp, layRoom } from '../public/js/art/inlays.js';
import { buildSprite, SPR } from '../public/js/engine/sprites.js';
import { ART } from '../public/js/art/defs.js';
import { HERO_ORDER, heroLook } from '../public/js/data/heroes.js';
import { Village, VILLAGE } from '../public/js/game/village.js';
import { TILE } from '../public/js/game/dungeon.js';
import { TCHUNK } from '../public/js/game/topology/terrain.js';

const key = (x, y) => y * 1024 + x;
function mask(set, { w, d }, x, y, flip = false, minAlpha = 1) {
  d.forEach((c, i) => {
    if ((c >>> 24) >= minAlpha)
      set.add(key(x + (flip ? w - 1 - i % w : i % w), y + Math.floor(i / w)));
  });
}

// The baked clearings are shared by both hero sets. Test the union of
// the two silhouettes at every spawn and seat, including idle motion.
const sheets = HERO_ORDER.flatMap(id => {
  const sprite = heroLook(id).sprite;
  return [SPR[sprite], buildSprite(sprite, ART[sprite])];
});
function idle(set, x, y, flip) {
  for (const spr of sheets) {
    for (const k of spr.idle)
      mask(set, spr.frames[k].buf, x - Math.round(spr.w / 2), y - spr.anchorY, flip);
  }
}

function checkClear(label, items, avoid) {
  for (const [x, y, art] of items) {
    const pixels = new Set();
    mask(pixels, art, x, y, false, 255); // Translucent shadows can touch.
    assert.ok(pixels.size && !art.d.includes(0xffff00ff), label + ' has complete palette data');
    for (const point of pixels)
      assert.ok(!avoid.has(point), label + ' object at ' + [x, y] + ' obscured');
  }
}

test('the starting gear clears idle poses, the first upgrade prompt and the crypt steps', () => {
  const camp = new Set(), room = new Set();
  for (const flip of [false, true]) {
    idle(camp, 4, 18, flip);
    idle(room, 0, 0, flip);
  }
  for (const [id, items] of Object.entries(CAMP_PROPS)) checkClear(id, items, camp);
  // The hero starts at (4, 18). The first strongbox and its label lie to the east.
  assert.ok(CAMP_PROPS.desert.every(([x, , art]) => x + art.w <= 4), 'caravan supplies stay west of the prompt');
  for (const [id, items] of Object.entries(ROOM_PROPS)) {
    const landing = new Set(room);
    for (const down of [false, true]) {
      const steps = stairPixels(id, down, 0);
      mask(landing, steps, -steps.w / 2, -10);
    }
    checkClear(id, items, landing);
    // Rooms only guarantee a clear 5 x 5 patch around the centre tile.
    for (const [x, y, art] of items)
      assert.ok(Math.max(-x, -y, x + art.w, y + art.h) <= 2.5 * TILE, id);
  }
});

test('supplies around the hearth fit between the flames and the company in any recruitment order', () => {
  const v = new Village({ hero: HERO_ORDER[0], heroes: HERO_ORDER });
  const x = VILLAGE.hearth.x + VILLAGE.mx, y = VILLAGE.hearth.y + VILLAGE.my;
  const occupied = new Set();
  for (const { buf } of SPR.v_hearth.frames) mask(occupied, buf, -buf.w / 2, 13 - buf.h);
  for (const flip of [false, true]) {
    const poses = new Set();
    idle(poses, 0, 0, flip);
    for (const p of v.npcs) {
      if (!p.hero || p.flip !== flip) continue;
      for (const point of poses) occupied.add(point + key(p.x - x, p.y - y));
    }
  }
  checkClear('hearth', HEARTH_PROPS, occupied);
});

test('the tracks underfoot reach the middle of every clearing and stay below the hero', () => {
  for (const [id, group] of Object.entries(CAMP_DETAILS)) {
    const near = new Set();
    for (const [x, y, art] of group) {
      mask(near, art, x, y);
      assert.ok(art.d.every(c => (c >>> 24) < 255), id + ' is painted into the ground');
    }
    let centre = 0;
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) centre += near.has(key(x, y));
    assert.ok(centre > 12, id + ' has visible surface detail when the hero moves');
  }
  for (const [id, [x, y, art]] of Object.entries(ROOM_DETAILS)) {
    assert.ok(art.d.some(Boolean) && !art.d.includes(0xffff00ff), id);
    assert.ok(Math.max(-x, -y, x + art.w, y + art.h) <= 2.5 * TILE, id);
  }
});

test('camp objects are continuous across four chunks, even when generated in reverse order', () => {
  function paint(id, chunks) {
    const pixels = new Map();
    for (const [cx, cy] of chunks) {
      layCamp({ drawImage(img, x, y) {
        for (let j = Math.max(y, 0); j < Math.min(y + img.height, TCHUNK); j++)
          for (let i = Math.max(x, 0); i < Math.min(x + img.width, TCHUNK); i++)
            pixels.set(key(i - cx, j - cy), [img, i - x, j - y]);
      } }, id, cx, cy, TCHUNK);
    }
    return pixels;
  }
  for (const id of Object.keys(CAMP_PROPS)) {
    const whole = paint(id, [[128, 128]]);
    assert.ok(whole.size > 0);
    // Pass both seams through the largest prop and the surface beneath it.
    for (const [x, y, art] of [CAMP_PROPS[id][0], CAMP_DETAILS[id][0]]) {
      const a = -x - Math.floor(art.w / 2), b = -y - Math.floor(art.h / 2);
      const corners = [[a, b], [a + TCHUNK, b], [a, b + TCHUNK], [a + TCHUNK, b + TCHUNK]];
      assert.deepEqual(paint(id, corners.reverse()), whole, id);
    }
  }
});

test('landings get the full scene, other rooms vary by hash and the tiled Undercroft stays clean', () => {
  const calls = [], ctx = { globalAlpha: 0.75, drawImage: (...args) => calls.push(args) };
  layRoom(ctx, 'undercroft', 0, 0, true, 0);
  assert.equal(calls.length, 0);
  for (const [id, items] of Object.entries(ROOM_PROPS)) {
    layRoom(ctx, id, 0, 0, true, 0);
    const [floor, ...all] = calls.splice(0);
    assert.equal(all.length, items.length);
    for (const i of items.keys()) {
      layRoom(ctx, id, 0, 0, false, (i + .5) / items.length);
      assert.deepEqual(calls.splice(0), i === 0 ? [floor, all[0]] : [all[i]]);
    }
    assert.equal(ctx.globalAlpha, .75);
  }
});
