import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIELD_HERO_PICKS } from '../public/js/art/field-picks.js';
import { ART, DRAWN, GAME_ART } from '../public/js/art/defs.js';
import { HERO_ART } from '../public/js/art/heroes.js';
import { GAME_HERO_ART, SHEET_HEROES, decodedSheets, pickedLook, sheetOf } from '../public/js/art/field-heroes.js';
import { SHEET_HEADER } from '../public/js/art/approved-heroes.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { buildSprite } from '../public/js/engine/sprites.js';
import { idlePose } from '../public/js/art/idle-pose.js';
import { proposalSprite } from '../public/field-studio/runtime.js';
import sheets from '../public/assets/field-heroes/index.js';
import approved from '../public/assets/heroes-approved/index.js';
import decoded from '../public/assets/heroes-approved/game.js';
import walkingLegs from '../public/assets/hero-legs/index.js';
import { deltaBuffers } from '../public/js/art/baked.js';
import { bakeLook } from '../tools/bake-field-picks.mjs';

const BAKE = 'run node tools/bake-field-picks.mjs';
const legDecisions = JSON.parse(readFileSync(new URL('../tools/leg-offset-review/decisions.json', import.meta.url), 'utf8')).heroes;
const spriteHash = sprite => {
  const hash = createHash('sha256');
  for (const { buf } of sprite.frames) hash.update(Buffer.from(buf.d.buffer, buf.d.byteOffset, buf.d.byteLength));
  return hash.digest('hex');
};

test('the game draws its adopted hero sheets with only the selected travelling leg replacements', () => {
  assert.deepEqual(Object.keys(sheets).sort(), Object.keys(FIELD_HERO_PICKS).sort(), BAKE);
  assert.deepEqual(Object.keys(GAME_HERO_ART).sort(), Object.keys(HERO_ART).sort(), BAKE);
  assert.deepEqual(legDecisions.map(d => d.hero).sort(), HERO_ORDER.filter(id => id !== 'archer').sort(), 'every other hero has an independent leg review');
  assert.deepEqual(Object.keys(walkingLegs).sort(), legDecisions.filter(d => d.changedFrames > 0).map(d => d.hero).sort(), 'every selected change is loaded');
  for (const decision of legDecisions)
    assert.equal(spriteHash(buildSprite(decision.hero, ART[decision.hero])), decision.selectedHash, decision.hero + ': the game draws the recorded review winner');
  for (const id of HERO_ORDER) {
    assert.equal(DRAWN[id + '_pose'], GAME_HERO_ART[id + '_pose'], id + ': the menu pose stays on the game table');
    const legs = walkingLegs[id];
    if (legs) {
      const source = buildSprite(id, GAME_HERO_ART[id]), actual = buildSprite(id, DRAWN[id]);
      assert.equal(spriteHash(source), legs.sourceHash, id + ': the baked leg registration matches its reviewed source');
      const legFrames = deltaBuffers(legs), revised = new Map(legs.indices.map((index, i) => [index, legFrames[i]]));
      for (const [index, frame] of actual.frames.entries())
        assert.deepEqual(frame.buf.d, (revised.get(index) || source.frames[index].buf).d, id + ': selected pixels ' + index);
      for (const index of [...source.idle, ...source.attack])
        assert.deepEqual(actual.frames[index].buf.d, source.frames[index].buf.d, id + ': standing pose ' + index);
      const { gen: sourceGen, ...sourceMeta } = GAME_HERO_ART[id];
      const { gen: actualGen, ...actualMeta } = DRAWN[id];
      assert.deepEqual(actualMeta, sourceMeta, id + ': registration preserves every motion and fall setting');
    } else assert.equal(DRAWN[id], GAME_HERO_ART[id], id + ': the game draws the game table');
    if (FIELD_HERO_PICKS[id]) {
      assert.equal(sheets[id].look, FIELD_HERO_PICKS[id]);
    } else {
      if (!legs) assert.equal(ART[id], HERO_ART[id], id);
      assert.equal(ART[id + '_pose'], HERO_ART[id + '_pose'], id + ' pose');
    }
  }
});

test('only the Footman needs strike registration, and the original boots stay planted', () => {
  const source = buildSprite('footman', ART.footman);
  const result = buildSprite('footman', GAME_ART.footman);
  const planted = new Set(source.attack);
  const travelling = new Set(source.attackWalk.flat());
  for (const [i, frame] of source.frames.entries()) {
    const actual = result.frames[i], { w, d } = frame.buf;
    if (!planted.has(i) && !travelling.has(i)) {
      assert.deepEqual(actual.buf.d, d, 'unchanged guard and gait ' + i);
      continue;
    }
    assert.equal(actual.box[3], source.anchorY, 'foot line ' + i);
    const stride = travelling.has(i);
    const end = stride ? (source.anchorY - 8) * w : d.length;
    const dy = stride ? 3 : source.anchorY - frame.box[3];
    const start = dy * w + 5;
    assert.deepEqual(actual.buf.d.slice(start, end), d.slice(0, end - start), 'original steel ' + i);
    assert.deepEqual(actual.buf.d.slice(end), d.slice(end), 'unchanged stride ' + i);
    assert.ok(!actual.buf.d.subarray(0, start).some(Boolean));
  }
});

test('each baked look carries the header of the approved sheet it was posed from', () => {
  for (const [id, sheet] of Object.entries(sheets)) {
    if (!SHEET_HEROES.includes(id)) {
      assert.equal(sheet.source, undefined, id + ' wears no approved sheet: ' + BAKE);
      continue;
    }
    assert.equal(sheet.source.sheet, sheetOf(id), id);
    const packed = approved[sheetOf(id)];
    for (const key of SHEET_HEADER) assert.deepEqual(sheet.source[key], packed[key], `${id} ${key}: ${BAKE}`);
  }
});

test("the game's hero table loads only the approved sheets it decodes", () => {
  const worn = decodedSheets(sheets);
  assert.deepEqual([...decodedSheets({})].sort(), [...new Set(SHEET_HEROES.map(sheetOf))].sort());
  // A sheet whose every wearer has a baked look is never decoded, the Trailblazer's included.
  assert.equal(decodedSheets(Object.fromEntries(SHEET_HEROES.map(id => [id, 'refined']))).size, 0);
  assert.deepEqual(Object.keys(decoded), Object.keys(approved).filter(id => worn.has(id)), BAKE);
  // The game and the weapon sound auditions that ship with it, and everything they import, statically.
  const root = fileURLToPath(new URL('../public/', import.meta.url));
  const reached = new Set(), queue = [resolve(root, 'js/main.js'), resolve(root, 'sound-lab/audition.js')];
  while (queue.length) {
    const file = queue.pop();
    if (reached.has(file)) continue;
    reached.add(file);
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/^\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s*)?['"](\.{1,2}\/[^'"]+)['"]/gm)) {
      queue.push(resolve(dirname(file), m[1]));
    }
  }
  assert.ok(reached.has(resolve(root, 'js/art/field-heroes.js')));
  assert.ok(reached.has(resolve(root, 'assets/heroes-approved/game.js')));
  for (const file of ['js/art/heroes.js', 'assets/heroes-approved/index.js']) {
    assert.ok(!reached.has(resolve(root, file)), file + ' stays out of the game');
  }
  for (const id of Object.keys(approved)) {
    assert.equal(reached.has(resolve(root, 'assets/heroes-approved/' + id + '.js')), worn.has(id), id + '.js');
  }
});

// The frame a fall or soul shows at each millisecond of its first four seconds.
const timeline = frameAt => Array.from({ length: 4201 }, (_, ms) => frameAt(ms / 1000));

for (const [id, look] of Object.entries(FIELD_HERO_PICKS)) {
  test(id + ' source reproduces its selected Field Studio poses, gear and motion clocks', () => {
    const expected = proposalSprite(id, look, buildSprite(id, HERO_ART[id]));
    const actual = buildSprite(id, GAME_HERO_ART[id]);
    const sameFrames = (a, b, label) => {
      assert.equal(a.frames.length, b.frames.length, label);
      for (let i = 0; i < a.frames.length; i++) {
        assert.deepEqual(a.frames[i].buf, b.frames[i].buf, label + ' frame ' + i);
      }
    };
    sameFrames(actual, expected, 'field');
    sameFrames(actual.fall, expected.fall, 'fall');
    sameFrames(actual.fall.wisp, expected.fall.wisp, 'soul');
    for (const key of ['walk','idle','attack','attackWalk','attackStart','attackRelease','attackFps',
      'motionRate','idleRate','anchorY','hires','selfBob','floating','bashFrames','whipDrawReach','fitW','fitH']) {
      assert.deepEqual(actual[key], expected[key], key);
    }
    assert.equal(actual.fall.anchorY, expected.fall.anchorY, 'fall anchorY');
    assert.deepEqual(actual.fall.cues, expected.fall.cues, 'fall cues');
    assert.deepEqual(timeline(actual.fall.frameAt), timeline(expected.fall.frameAt), 'fall frameAt');
    for (const key of ['frameAt','offsetX','offsetY','release','duration','sinks','walkOff']) {
      assert.equal(actual.fall.wisp[key], expected.fall.wisp[key], 'soul ' + key);
    }
    const poseKey = id + '_pose';
    const expectedPose = idlePose({ idle: expected.idle, idleRate: expected.idleRate, hires: expected.hires,
      gen: () => expected.frames.map(frame => frame.buf) });
    const pose = buildSprite(poseKey, ART[poseKey]);
    assert.equal(pose.fps, expectedPose.fps);
    sameFrames(pose, buildSprite(poseKey, expectedPose), 'menu');
  });
}

test('a look adopted for the Knight or Ea-nasir bakes over their own art, not an approved sheet', () => {
  for (const id of ['knight', 'eanasir']) {
    const sheet = bakeLook(id, 'refined');
    assert.equal(sheet.source, undefined, id);
    const expected = proposalSprite(id, 'refined', buildSprite(id, HERO_ART[id]));
    const actual = buildSprite(id, pickedLook(id, sheet));
    for (const [a, b, label] of [[actual, expected, 'field'], [actual.fall, expected.fall, 'fall'],
      [actual.fall.wisp, expected.fall.wisp, 'soul']]) {
      assert.equal(a.frames.length, b.frames.length, id + ' ' + label);
      for (let i = 0; i < a.frames.length; i++) assert.deepEqual(a.frames[i].buf, b.frames[i].buf, id + ' ' + label + ' frame ' + i);
    }
    for (const key of ['walk', 'idle', 'attack', 'attackWalk', 'attackRelease', 'motionRate', 'idleRate', 'anchorY', 'hires']) {
      assert.deepEqual(actual[key], expected[key], id + ' ' + key);
    }
    assert.deepEqual(timeline(actual.fall.frameAt), timeline(expected.fall.frameAt), id + ' fall frameAt');
    assert.deepEqual(actual.fall.cues, expected.fall.cues, id + ' fall cues');
  }
});
