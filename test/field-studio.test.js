import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES, HERO_ORDER } from '../public/js/data/heroes.js';
import { FIELD_HERO_PICKS } from '../public/js/art/field-picks.js';
import { SPR } from '../public/js/engine/sprites.js';
import { heroVariants } from '../public/field-studio/art/hero-variants.js';
import { refineFrame } from '../public/field-studio/art/refinement.js';
import { makeBuf, hexPack } from '../public/js/engine/pixels.js';
import { GEM_FAMILIES } from '../public/field-studio/art/crystals.js';
import { collectionForLink, collectionOptions } from '../public/field-studio/collections.js';
import { prepareSprites, proposalSource, proposalSprite } from '../public/field-studio/runtime.js';
import { FieldScene } from '../public/field-studio/field-scene.js';
import { BASE_SPEED, Player } from '../public/js/game/player.js';
import { heroAttackPose, strikeClip } from '../public/js/game/hero-animation.js';

const aldricTimingLooks = ['strike-skip-1', 'strike-skip-2'];

test('paused facing changes retain the selected gait and clips restart on their first pose', () => {
  const player = { moveSpeed: 70, anim: 0, idleAnim: 0, advanceAnimation: Player.prototype.advanceAnimation,
    strike(angle, time) { this.strikeAng = angle; this.strikeAt = time; } };
  const scene = Object.create(FieldScene.prototype);
  scene.game = { time: 12, player, pickups: [], deathTiming: { end: 4 } };
  scene.original = { attack: [3, 4, 5], attackFps: 10, motionRate: 1, idleRate: 4 };
  scene.advance(0, 'walk-strike', 1);
  assert.equal(player.walking, true);
  assert.equal(player.strikeAt, 12);
  scene.advance(scene.stepDuration(), 'walk-strike', 1);
  const gait = player.anim;
  assert.ok(gait > 0);
  scene.advance(0, 'walk-strike', -1);
  assert.equal(player.anim, gait);
  assert.equal(player.strikeAng, Math.PI);
  scene.advance(0, 'walk', -1);
  scene.advance(0, 'walk-strike', -1);
  assert.equal(player.anim, gait);
  scene.advance(0, 'walk-strike', -1, true);
  assert.equal(player.anim, 0);
  assert.equal(player.strikeAt, scene.game.time);
  scene.advance(0, 'strike', -1);
  assert.equal(player.walking, false);
  assert.equal(player.anim, 0);
  assert.equal(player.strikeAt, scene.game.time);
  scene.advance(0, 'fall', -1);
  assert.equal(scene.game.deathT, 0);
  assert.equal(player.dead, true);
  scene.advance(.2, 'fall', -1);
  assert.equal(player.idleAnim, 0);
  scene.advance(0, 'idle', 1);
  assert.equal(player.dead, false);
});

function strikePreviewScene() {
  const scene = Object.create(FieldScene.prototype), seen = [];
  const player = { moveSpeed: 70, anim: 0, idleAnim: 0, advanceAnimation: Player.prototype.advanceAnimation,
    strike(angle, time) { this.strikeAng = angle; this.strikeAt = time; } };
  const target = { width: 196, height: 80, getContext: () => ({ drawImage() {} }) };
  scene.game = { time: 100, get clock() { return this.time; }, pickups: [], player,
    hud: { drawNames() {} },
    draw() {
      const sprite = SPR[player.hero.sprite];
      const step = Math.floor(player.anim * 1.4 * sprite.motionRate) % sprite.walk.length;
      const pose = heroAttackPose({ inCrypt: { preview: !scene.playableStrike }, clock: this.clock, player }, sprite, step);
      seen.push({ pose, step });
    },
  };
  return { scene, seen, player, target };
}

test('First refinement previews begin and repeat on the playable strike in each facing', () => {
  prepareSprites();
  const { scene, seen, player, target } = strikePreviewScene();
  for (const id of HERO_ORDER) {
    scene.hero = id;
    player.hero = HEROES[id];
    scene.original = SPR[player.hero.sprite];
    const sprite = proposalSprite(id, 'refined'), clip = strikeClip(sprite);
    scene.variants = new Map([['refined', sprite], ['original', scene.original]]);
    const guardTick = sprite.attack.length - 1 - clip.from;
    assert.equal(guardTick / sprite.attackFps, .25, id + ' strike to standing or moving guard');
    // A long-held release can look frozen even when the clip ends on time.
    // Compare the pixels, since two different cells can hold the same art.
    let previous, heldTicks = 0;
    for (const index of sprite.attack.slice(clip.from, -1)) {
      const ink = sprite.frames[index].buf.d;
      heldTicks = previous && ink.every((c, i) => c === previous[i]) ? heldTicks + 1 : 1;
      assert.ok(heldTicks / sprite.attackFps <= 1 / 12, id + ' holds one strike drawing past 83 ms');
      previous = ink;
    }
    const repeatTick = sprite.attackFps / 2;
    for (const kind of ['strike', 'walk-strike']) for (const facing of [-1, 1]) {
      scene.advance(0, kind, facing, true);
      for (let k = 0; k <= repeatTick; k++) {
        if (k) scene.advance(1 / sprite.attackFps, kind, facing);
        const sharedAt = player.strikeAt;
        scene.paint(target, 'refined');
        const { pose, step } = seen.pop();
        const phase = k === repeatTick ? clip.from : k + clip.from;
        const index = kind === 'walk-strike' && sprite.attackWalk
          ? sprite.attackWalk[phase]?.[step] : sprite.attack[phase];
        assert.equal(pose?.frame, index == null ? undefined : sprite.frames[index], id + ' ' + kind + ' tick ' + k);
        if (pose) assert.equal(pose.flip, facing < 0);
        assert.equal(player.strikeAt, sharedAt);
      }
      scene.advance(0, kind, facing, true);
      scene.paint(target, 'original');
      const { pose } = seen.pop();
      const opening = FIELD_HERO_PICKS[id] === 'refined' ? strikeClip(scene.original).from : 0;
      assert.equal(pose.frame, scene.original.frames[kind === 'strike' || !scene.original.attackWalk
        ? scene.original.attack[opening] : scene.original.attackWalk[opening][0]]);
    }
  }
});

test('Aldric’s timing cards trim original gameplay frames from each synchronized click', () => {
  prepareSprites();
  const { scene, seen, player, target } = strikePreviewScene();
  scene.hero = 'knight';
  player.hero = HEROES.knight;
  const original = scene.original = SPR.knight;
  scene.variants = new Map();
  const looks = ['original', ...aldricTimingLooks];
  assert.equal(original.attackFps, 24);
  const opening = strikeClip(original).from;
  const duration = original.attack.length - opening;
  const repeat = duration + 6; // The original swing, followed by 250 ms in guard.
  for (const motion of ['strike', 'walk-strike']) for (const face of [-1, 1]) {
    scene.advance(0, motion, face, true);
    for (let tick = 0; tick <= repeat; tick++) {
      if (tick) scene.advance(1 / 24, motion, face);
      const sharedAt = player.strikeAt;
      const click = scene.gameplayStrikeAt();
      assert.ok(Math.abs(scene.game.clock - click - (tick % repeat) / 24) < 1e-8);
      for (const [skip, look] of looks.entries()) {
        scene.paint(target, look, false, click);
        const sprite = scene.variants.get(look), { pose, step } = seen.pop();
        const phase = opening + skip + tick % repeat;
        const key = motion === 'strike' ? original.attack[phase] : original.attackWalk[phase]?.[step];
        assert.equal(pose?.frame, key == null ? undefined : original.frames[key], look + ' tick ' + tick);
        if (pose) assert.equal(pose.flip, face < 0);
        assert.equal(strikeClip(sprite).delay, skip ? 0 : 1 / 24, look + ' hit delay');
        assert.equal(sprite.attackFps, original.attackFps);
        assert.equal(player.strikeAt, sharedAt);
        assert.equal(SPR.knight, original);
      }
    }
  }
  scene.advance(0, 'idle', 1);
  assert.equal(scene.gameplayStrikeAt(), undefined);
  assert.equal(strikeClip(original).from, 6);
  assert.equal(strikeClip(original).hit, 7);
});

test('a paused moving strike visits both weapon and gait boundaries through the replay', () => {
  prepareSprites();
  for (const [id,motion] of [['archer','walk-strike'], ['sentinel','walk-bash']]) {
    const scene = Object.create(FieldScene.prototype);
    const player = { moveSpeed:76, anim:0, idleAnim:0, advanceAnimation:Player.prototype.advanceAnimation,
      strike(angle,time) { this.strikeAng=angle; this.strikeAt=time; } };
    const sprite = proposalSprite(id,'refined');
    scene.game = {time:10, player, pickups:[]};
    scene.original = SPR[id];
    scene.variants = new Map([['refined', sprite]]);
    scene.advance(0,motion,1,true);
    scene.advance(.009,motion,1);
    const gaitRate = 7 * player.moveSpeed / BASE_SPEED * 1.4 * sprite.motionRate;
    let time = .009;
    // Sample one complete repeat plus the start of the next swing.
    while (time < .55) {
      const foot = (Math.floor(time * gaitRate + 1e-6) + 1) / gaitRate;
      const blade = (Math.floor(time * sprite.attackFps + 1e-6) + 1) / sprite.attackFps;
      const next = Math.min(foot,blade);
      const dt = scene.stepDuration('refined');
      assert.ok(Math.abs(time + dt - next) < 1e-7, id + ' steps to the first changing track');
      scene.advance(dt,motion,1);
      time = scene.game.time - scene.motionStart;
    }
  }
});

test('stepping a First refinement walk or breath visits every phase including the wrap', () => {
  prepareSprites();
  const scene = Object.create(FieldScene.prototype);
  const player = { anim: 0, idleAnim: 0, advanceAnimation: Player.prototype.advanceAnimation };
  scene.game = { time: 17, player, pickups: [] };
  for (const id of HERO_ORDER) {
    const s = proposalSprite(id, 'refined');
    scene.original = SPR[HEROES[id].sprite];
    scene.variants = new Map([['refined', s]]);
    player.moveSpeed = 76 * (HEROES[id].stats.speed || 1);
    for (const motion of ['walk', 'idle']) {
      scene.advance(0, motion, 1, true);
      scene.advance(scene.stepDuration('refined') * .6, motion, 1);
      for (let i = 1; i <= s[motion].length * 2; i++) {
        scene.advance(scene.stepDuration('refined'), motion, 1);
        const phase = motion === 'walk' ? player.anim * 1.4 * s.motionRate : player.idleAnim * s.idleRate;
        assert.equal(Math.floor(phase), i, id + ' ' + motion);
      }
    }
  }
});

test('the First refinement fall replay brings back the guard after the soul and before the next hit', () => {
  prepareSprites();
  const scene = Object.create(FieldScene.prototype), draws = [], fades = [];
  const ctx = { drawImage() {}, fillRect() { fades.push(this.fillStyle); } };
  const target = { width: 196, height: 80, getContext: () => ctx };
  const original = SPR.knight, player = { dead: true, hero: HEROES.knight, face: 1 };
  scene.original = original;
  scene.variants = new Map([['refined', original]]);
  scene.motion = 'fall';
  scene.motionStart = 0;
  scene.game = { time: 0, deathT: 0, deathTiming: { end: 4 }, player, cam: {},
    placePlayer() {}, draw() { draws.push(player.dead); }, hud: { drawDepartingSoul() {}, drawNames() {} } };
  for (const [time, dying] of [[4.1, true], [4.39, true], [4.41, false], [4.9, false], [5, true]]) {
    scene.game.time = time;
    scene.paint(target, 'refined');
    assert.equal(draws.at(-1), dying);
    assert.equal(player.dead, true, 'retain the field state for the next card');
  }
  assert.equal(fades.length, 2);
});

test('refined stitching follows moving cloth and stays behind a crossing blade', () => {
  const cloth = hexPack('#34445a'), seam = hexPack('#927f69'), blade = hexPack('#d7e2ef');
  const piece = x => {
    const frame = makeBuf(16, 12);
    for (let y = 3; y < 8; y++) frame.d.fill(cloth, y * frame.w + x, y * frame.w + x + 5);
    return frame;
  };
  const idle = piece(3), moved = piece(6);
  const spec = { palette: { s: '927f69' }, patches: [{ x: 3, y: 3, rows: ['s....','.s...','..s..','...s.','....s'] }] };
  moved.d[5 * moved.w + 8] = blade;
  const dressed = refineFrame(spec, moved, idle);
  assert.equal(dressed.d[3 * moved.w + 6], seam);
  assert.equal(dressed.d[5 * moved.w + 8], blade);
  assert.equal(moved.d[3 * moved.w + 6], cloth);
  assert.deepEqual(dressed.d.map(c => c >>> 24), moved.d.map(c => c >>> 24));
});

test('cloth dyes preserve nearby shading, alpha, explicit colours and distant hues', () => {
  const frame = makeBuf(4, 1);
  frame.d.set([0x80606060, hexPack('#706060'), hexPack('#626060'), hexPack('#f0d090')]);
  const spec = { palette: {}, patches: [], dyes: { '626060': '788888' },
    materialDyes: [{ from: '606060', to: '406060', tolerance: 32 }] };
  const expected = [0x80606040, hexPack('#606060'), hexPack('#788888'), hexPack('#f0d090')];
  assert.deepEqual([...refineFrame(spec, frame, frame).d], expected);
  assert.deepEqual([...refineFrame(spec, frame, frame).d], expected);
});

test('studio and trial links open the right collection for heroes and crystals', () => {
  for (const id of ['mage', 'knight', 'crystals']) {
    const crystals = id === 'crystals';
    const options = crystals ? GEM_FAMILIES.filter(f => f.id !== 'original') : heroVariants(id);
    const route = params => collectionForLink(new URLSearchParams(params), options, crystals);
    assert.equal(route({}), crystals ? 'new' : 'refined');
    assert.equal(route({ look: 'original' }), crystals ? 'new' : 'refined');
    assert.equal(route({ set: 'refined' }), crystals ? 'new' : 'refined');
    const refined = crystals ? [] : ['refined', 'reforged', 'homm'];
    if (id === 'knight') refined.unshift(...aldricTimingLooks);
    assert.deepEqual(collectionOptions(options, 'refined').map(look => look.id), refined);
    for (const [index, option] of options.entries()) {
      const set = index >= 8 ? 'refined' : index < 4 ? 'first' : 'new';
      assert.equal(route({ look: option.id }), set);
      assert.equal(route({ set, look: option.id }), set);
      assert.ok(collectionOptions(options, set).includes(option));
    }
    assert.equal(route({ set: 'first', look: options[7].id }), 'first');
    assert.equal(route({ set: 'new', look: options[0].id }), 'new');
  }
});

test('each hero offers its named proposals at game size and timing', () => {
  prepareSprites();
  const ids = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'refined', 'reforged', 'homm'];
  const mendedGuardPixels = {
    wraith: [[33,36], [32,44], [35,48]],
    berserker: [[23,20], [24,20]],
    praetorian: [[32,33]],
    eanasir: [[49,37], [45,54]],
  };
  for (const hero of HERO_ORDER) {
    const looks = heroVariants(hero);
    const expected = hero === 'knight'
      ? [...ids.slice(0, 8), ...aldricTimingLooks, ...ids.slice(8)] : ids;
    assert.deepEqual(looks.map(look => look.id), expected, hero);
    assert.equal(new Set(looks.map(look => look.name)).size, expected.length, hero);
    const gameplay = SPR[HEROES[hero].sprite], base = proposalSource(hero), idle = base.idle?.[0] ?? 0;
    const original = base.frames[idle], height = original.box[3] - original.box[1];
    const mask = frame => frame.buf.d.map(color => color >>> 24 > 63 ? 1 : 0).join('');
    const silhouettes = new Set([mask(original)]);
    for (const look of looks.filter(look => ids.includes(look.id))) {
      const proposal = proposalSprite(hero, look.id), posed = proposal.frames[idle];
      assert.equal(proposal.anchorY, base.anchorY);
      assert.equal(proposal.walk, base.walk);
      if (look.id === 'refined') {
        // The row decoder marks an undefined ink with opaque magenta. A missing
        // blade shade can first appear halfway through a swing or after a drop.
        for (const layer of [proposal, proposal.fall, proposal.fall.wisp]) {
          assert.ok(layer.frames.every(frame => !frame.buf.d.includes(0xffff00ff)),
            hero + ' contains an undefined pixel colour');
        }
        assert.equal(proposal.attack.at(-1), proposal.idle[0], hero + ' returns to its standing guard');
        assert.deepEqual(proposal.attackWalk.at(-1), proposal.walk, hero + ' returns to the current carry');
        assert.equal(strikeClip(proposal).delay, strikeClip(base).delay);
        if (hero === 'knight') {
          const from = strikeClip(proposal).from;
          assert.equal(new Set(proposal.attack.slice(from)).size, 8, 'Knight keeps every cut and recovery drawing');
          for (let step = 0; step < base.walk.length; step++) {
            assert.equal(new Set(proposal.attackWalk.slice(from).map(row => row[step])).size, 8);
          }
        }
      } else assert.equal(proposal.attack, base.attack);
      assert.equal(posed.w, original.w);
      assert.equal(posed.h, original.h);
      const rigged = look.id === 'reforged' || look.id === 'homm';
      const tolerance = rigged ? Math.max(2, Math.round(height * 0.12)) : 2;
      assert.ok(Math.abs(posed.box[3] - posed.box[1] - height) <= tolerance, hero + '/' + look.id + ' idle height');
      const fallen = proposal.fall, fallenSource = base.fall;
      const gear = fallen.frames[fallen.frameAt(5)].buf.d;
      const jointedRefinement = look.id === 'refined' && ['footman', 'seraph', 'sentinel'].includes(hero);
      if (look.id === 'refined' || ids.indexOf(look.id) < 4) {
        const sourceGear = fallenSource.frames[fallenSource.frameAt(5)].buf.d;
        const redrawnGear = ['paladin', 'necromancer', 'praetorian', 'footman', 'trailblazer', 'templar',
          'thornkeeper', 'swordbearer', 'mage', 'druid', 'arcanist', 'gravebinder', 'boltguard', 'wraith'];
        if (jointedRefinement || look.id === 'refined' && redrawnGear.includes(hero)) {
          assert.ok(gear.some(c => c >>> 24), hero + ' drops its guard equipment');
          assert.deepEqual(gear, fallen.frames.at(-1).buf.d, hero + ' equipment stays put after landing');
        } else {
          const expectedAlpha = sourceGear.map(color => color >>> 24);
          if (look.id === 'refined' && hero === 'eanasir') {
            // A restored copper texel rotates with the ingot into its landed pose.
            expectedAlpha[56 * fallen.frames[fallen.frameAt(5)].buf.w + 85] = 255;
          }
          assert.deepEqual(gear.map(color => color >>> 24), expectedAlpha);
        }
        if (look.id === 'refined') {
          const [x0, y0, x1, y1] = original.box;
          const [px, py, right, bottom] = posed.box;
          if (jointedRefinement) {
            assert.ok(Math.abs((bottom - py) - (y1 - y0)) <= 2, hero + ' keeps the native height');
            assert.notEqual(mask(posed), mask(original), hero + ' has an authored guard silhouette');
          } else {
            const blade = {knight:[37,36,55,44],praetorian:[31,43,57,54]}[hero];
            const width = right-px;
            if (blade) {
              assert.deepEqual([px,py,bottom],[x0,y0,y1],hero+' keeps his head and soles registered');
              assert.ok(right > x1+3 && right <= x1+8,hero+' carries his blade past the shield');
            } else {
              assert.deepEqual([width,bottom-py], [x1-x0,y1-y0],hero+' main dimensions');
            }
            for (let y = 0; y < y1 - y0; y++) {
              const a = (y0 + y) * original.w + x0, b = (py + y) * posed.w + px;
              const alpha = colour => colour >>> 24;
              const expectedAlpha = original.buf.d.subarray(a, a + width).map(alpha);
              const actualAlpha = posed.buf.d.subarray(b,b+width).map(alpha);
              for (const [x, row] of mendedGuardPixels[hero] ?? []) {
                if (row === y0 + y) expectedAlpha[x - x0] = 255;
              }
              if (blade && y0+y >= blade[1] && y0+y < blade[3]) {
                for (let x=blade[0]; x<blade[2]; x++) {
                  expectedAlpha[x-x0] = Math.max(expectedAlpha[x-x0],actualAlpha[x-x0]);
                }
              }
              assert.deepEqual(actualAlpha,expectedAlpha,hero+' main silhouette row '+y);
            }
          }
          for (const [oldIndex, newIndex] of [[base.walk[0], proposal.walk[0]],
            [base.attack[base.attackRelease], proposal.attack[proposal.attackRelease]]]) {
            const before = base.frames[oldIndex].buf.d, after = proposal.frames[newIndex].buf.d;
            assert.equal(after.length, before.length);
            // A planted stride and an extended weapon may occupy different
            // pixels. Keep the drawn character at the same native scale.
            const ink = data => data.reduce((count, c) => count + Number((c >>> 24) > 96), 0);
            const ratio = ink(after) / ink(before);
            assert.ok(ratio >= .7 && ratio <= 1.4, hero + ' pose ink ratio ' + ratio);
          }
          assert.notDeepEqual(posed.buf.d, original.buf.d, hero + ' has authored paint');
        }
      } else {
        const shape = mask(posed);
        assert.ok(!silhouettes.has(shape), hero + '/' + look.id + ' needs a distinct silhouette');
        silhouettes.add(shape);
        assert.ok(gear.some(color => color >>> 24), hero + '/' + look.id + ' retains fallen equipment');
        if (rigged) {
          assert.equal(proposal.idle, base.idle);
          assert.equal(proposal.attackWalk, base.attackWalk);
          assert.equal(proposal.attackRelease, base.attackRelease);
          assert.equal(fallen.frameAt, fallenSource.frameAt);
          assert.equal(fallen.wisp.frameAt, fallenSource.wisp.frameAt);
        }
      }
    }
    assert.equal(SPR[HEROES[hero].sprite], gameplay);
  }
});

for (const look of ['reforged', 'homm']) {
  test(look + ' retains foot contact or a hovering gap throughout each stationary strike', () => {
    prepareSprites();
    for (const id of HERO_ORDER) verifyStrike(id, look);
  });
}

test('First refinement keeps feet or a hovering gap through rested and moving strikes', () => {
  prepareSprites();
  for (const id of ['footman', 'trailblazer', 'rogue', 'wraith']) {
    const sprite = proposalSprite(id, 'refined');
    for (const key of [...sprite.idle, ...sprite.walk, ...sprite.attack, ...(sprite.attackWalk || []).flat()]) {
      const f = sprite.frames[key].buf;
      let lowest = -1;
      for (let p = 0; p < f.d.length; p++) if (f.d[p] >>> 24 > 96) lowest = Math.floor(p / f.w);
      if (sprite.floating) assert.ok(lowest <= sprite.anchorY - 2, id + ' grounded in frame ' + key);
      else assert.ok(Math.abs(lowest - (sprite.anchorY - 1)) <= 1, id + ' lost contact in frame ' + key);
    }
  }
});

test('First refinement enters each death on its painted standing pose in world coordinates', () => {
  prepareSprites();
  for (const id of HERO_ORDER) {
    const sprite = proposalSprite(id, 'refined'), idle = sprite.frames[sprite.idle[0]].buf;
    const fall = sprite.fall.frames[sprite.fall.frameAt(0)].buf;
    const left = (fall.w - idle.w) / 2, top = sprite.fall.anchorY - sprite.anchorY;
    for (let y = 0; y < idle.h; y++) {
      const offset = (y + top) * fall.w + left;
      assert.deepEqual(fall.d.subarray(offset, offset + idle.w), idle.d.subarray(y * idle.w, (y + 1) * idle.w),
        id + ' death entry row ' + y);
    }
  }
});

test('the falling Paladin blade and Necromancer book keep their guard textures at the first wrist pose', () => {
  prepareSprites();
  for (const [id, x, y, width, height] of [['paladin',21,45,7,7], ['necromancer',45,35,6,4]]) {
    const s = proposalSprite(id, 'refined'), rest = s.frames[s.idle[0]].buf, next = s.fall.frames[1].buf;
    for (let row = y; row < y + height; row++) {
      const offset = row * rest.w + x;
      assert.deepEqual(next.d.subarray(offset, offset + width), rest.d.subarray(offset, offset + width));
    }
  }
});

function centreOfInk(frame, matches) {
  let sx = 0, sy = 0, count = 0;
  for (let i = 0; i < frame.d.length; i++) {
    const colour = frame.d[i], x = i % frame.w, y = Math.floor(i / frame.w);
    if ((colour >>> 24) > 96 && matches(colour, x, y)) {
      sx += x;
      sy += y;
      count++;
    }
  }
  assert.ok(count >= 3, 'visible weapon ink');
  return [sx / count, sy / count];
}

test('paired weapons travel on both arms inside the playable part of the strike', () => {
  prepareSprites();
  const bladeEdges = {
    berserker: ['#d0d3be', '#8d9e9e', '#9daaa4'],
    rogue: ['#a7bbc3', '#c8d5d3', '#dddeda', '#939ca9', '#b2bac0'],
    wraith: ['#a6aec3', '#d6d7de', '#ede7df'],
  };
  const leadStarts = { berserker: 31, rogue: 55, wraith: 52 };
  const leadAxe = new Set(['#a4afac', '#b4bdb6', '#d7d8c4'].map(hex => hexPack(hex)));
  for (const id of ['berserker', 'rogue', 'wraith']) {
    const sprite = proposalSprite(id, 'refined'), clip = strikeClip(sprite);
    const edges = new Set(bladeEdges[id].map(hex => hexPack(hex)));
    const game = { inCrypt: {}, player: { strikeAt: 0, strikeAng: 0, face: 1 } };
    const twinAxes = id === 'berserker';
    for (const step of [null, ...sprite.walk.keys()]) {
      const off = [], lead = [];
      game.player.walking = step !== null;
      for (let phase = clip.from; phase < sprite.attack.length; phase++) {
        game.clock = (phase - clip.from + .25) / sprite.attackFps;
        const { frame, flip } = heroAttackPose(game, sprite, step || 0);
        assert.equal(flip, false);
        if (phase === sprite.attack.length - 1) {
          assert.equal(frame, sprite.frames[step == null ? sprite.idle[0] : sprite.walk[step]]);
          continue;
        }
        off.push(centreOfInk(frame.buf, c => edges.has(c)));
        lead.push(centreOfInk(frame.buf, twinAxes ? c => leadAxe.has(c)
          : (c, x) => x >= leadStarts[id] && (c & 255) > 110 && !edges.has(c)));
      }
      const span = points => Math.max(...points.flatMap(a => points.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))));
      assert.ok(span(off) > (twinAxes ? 20 : 9), id + ' second hand needs a distinct strike');
      assert.ok(span(lead) > (twinAxes ? 9 : 3), id + ' lead-hand strike');
      if (twinAxes) {
        const [opening,,, crossing, contact] = off;
        // The second axe crosses below Ylva's chin after the main chop.
        // A backward spin also had a large span, but missed this direction.
        assert.ok(contact[0] - opening[0] >= 19 && contact[1] - opening[1] >= 6);
        assert.ok(lead[2][1] > lead[0][1]+10 && crossing[1] < lead[3][1]-6);
      } else {
        // Only the hooked offhand edge uses these steel colours. At 100 ms it
        // has passed below the lead knife, and at 150 ms it folds toward the hip.
        const [opening, , contact, withdrawal] = off;
        assert.ok(contact[0] >= opening[0] + 8 && contact[1] >= opening[1] + 7,
          id + ' offhand must cut forward and down');
        assert.ok(withdrawal[0] <= contact[0] - 2 && withdrawal[1] >= contact[1] - 2,
          id + ' withdrawing knife must stay low');
      }
    }
  }
});

function verifyStrike(id, look) {
  const sprite = proposalSprite(id, look);
  const poses = [...new Set([sprite.idle[0], ...sprite.attack])].map(index => sprite.frames[index].buf);
  const floor = sprite.anchorY - 1;
  const fixed = Array.from({ length: poses[0].w }, (_, x) => x)
    .filter(x => poses.every(pose => pose.d[floor * pose.w + x] >>> 24));
  if (sprite.floating) {
    assert.equal(fixed.length, 0, id + ' hovers');
  } else {
    assert.ok(fixed.length >= 2, id + ' needs a planted foot throughout its standing strike');
  }
}
