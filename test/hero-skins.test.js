import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import '../tools/headless.mjs';
import { HEROES, heroLook } from '../public/js/data/heroes.js';
import { ART } from '../public/js/art/defs.js';
import { HERO_ART } from '../public/js/art/heroes.js';
import { APPROVED_HERO_ART } from '../public/js/art/approved-heroes.js';
import { buildSprite, SPR } from '../public/js/engine/sprites.js';
import { bounds, snapAlpha } from '../public/js/engine/pixels.js';
import { releaseFiles } from '../tools/build-itch.mjs';
import approved from '../public/assets/heroes-approved/index.js';
import plumed from '../public/assets/knight-plumed/recoloured.js';
import walkingLegs from '../public/assets/hero-legs/index.js';
import { deltaBuffers } from '../public/js/art/baked.js';
import { APPROVED_DESIGNS } from '../public/js/expansion/roster.js';

test('registered hero art contains one look and matching pose per hero', () => {
  const models = Object.keys(HEROES);
  assert.deepEqual(Object.keys(HERO_ART).sort(), models.flatMap(id => [id, id+'_pose']).sort());
  for (const h of Object.values(HEROES)) {
    assert.equal(h.sprite,h.id); assert.equal(h.pose,h.id+'_pose'); assert.equal(h.skins,undefined);
    assert.equal(heroLook(h.id),h,h.id+': drawn as its roster entry');
  }
});

test('packed sheets reconstruct the native art underlying every registered sprite', () => {
  for (const [id, data] of Object.entries(approved)) {
    assert.equal(data.design, APPROVED_DESIGNS[id]);
    assert.match(data.sha256, /^[a-f0-9]{64}$/);
    const hero = id === 'knight' ? 'sentinel' : id;
    const spr = buildSprite(hero, HERO_ART[hero]);
    assert.equal(spr.frames.length,data.frames.length,id);
    // Trail wears her hood over this native sheet. The hood art test checks
    // the final silhouette, registration and weapon pixels of every pose.
    const frames = id === 'trailblazer' ? APPROVED_HERO_ART[id].gen() : spr.frames.map(frame => frame.buf);
    for (const [index,[x,y,w,h,encoded]] of data.frames.entries()) {
      const bytes=Buffer.from(encoded,'base64'), expected=new Uint32Array(data.w*data.h);
      assert.equal(bytes.length, w * h * data.indexBytes);
      for (let p = 0; p < w * h; p++) {
        const color = bytes.readUIntLE(p * data.indexBytes, data.indexBytes);
        expected[(y + Math.floor(p / w)) * data.w + x + p % w] = data.palette[color];
      }
      // The game snaps a sheet's near-clear dust to clear and its near-solid body to solid (snapAlpha).
      assert.deepEqual(frames[index].d,id === 'trailblazer' ? expected : snapAlpha({ d: expected }).d,`${id}: approved frame ${index}`);
    }
  }
});

test('the V1 starter keeps its plumed poses and selected walking legs, with the same knight on the menu', () => {
  const knight = buildSprite('knight', ART.knight), pose = buildSprite('knight_pose', ART.knight_pose);
  assert.deepEqual(knight.idle, plumed.animations.idle);
  assert.deepEqual(knight.walk, plumed.animations.walk);
  assert.deepEqual([...new Set(knight.attack)], plumed.animations.attack);
  const legs = walkingLegs.knight, revised = legs ? deltaBuffers(legs) : [];
  const selected = new Map((legs?.indices || []).map((index, i) => [index, revised[i]]));
  for (const [i, encoded] of plumed.frames.entries()) {
    const bytes = Buffer.from(encoded, 'base64');
    const expected = Uint32Array.from({ length: plumed.w * plumed.h }, (_, p) =>
      plumed.palette[bytes.readUIntLE(p * plumed.indexBytes, plumed.indexBytes)]);
    assert.deepEqual(knight.frames[i].buf.d, selected.get(i)?.d || snapAlpha({ d: expected }).d, 'selected pose ' + i);
  }
  const idle = knight.idle.map(i => knight.frames[i].buf);
  const boxes = idle.map(bounds);
  const left = Math.min(...boxes.map(b => b.x0)), top = Math.min(...boxes.map(b => b.y0));
  assert.equal(pose.frames.length, idle.length);
  for (const [i, frame] of idle.entries()) {
    const menu = pose.frames[i].buf;
    for (let y = 0; y < menu.h; y++) {
      const start = (top + y) * frame.w + left;
      assert.deepEqual(menu.d.subarray(y * menu.w, (y + 1) * menu.w), frame.d.subarray(start, start + menu.w));
    }
  }
});

test('discarded sprite files, loaders and selection controls are absent from the shipped game', () => {
  assert.deepEqual(readdirSync(new URL('../public/assets/heroes-approved/',import.meta.url)).sort(), ['index.js', 'game.js', ...Object.keys(approved).map(id=>id+'.js')].sort());
  assert.ok(!Object.values(approved).some(data => data.design === 'heroes7-brute'));
  for(const path of ['assets/heroes','assets/heroes-v3','assets/heroes-v4','assets/knight-plumed/data.js','js/art/hero-review.js','js/data/hero-review.js','js/art/hero-skins.js','js/art/hero-v3.js','js/art/hero-sheets.js','js/art/portraits.js','js/art/knight-portrait-v2.js','js/game/ranger-animation.js','97sjbk94u6md/heroes']) {
    assert.equal(existsSync(new URL('../public/'+path,import.meta.url)),false,path);
    assert.ok(!releaseFiles().some(f=>f===path||f.startsWith(path+'/')),path+': absent from release');
  }
  assert.doesNotMatch(readFileSync(new URL('../public/js/ui/hero-selection.js',import.meta.url),'utf8'),/stepper\([^\n]*'look'/);
});
