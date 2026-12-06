import test from 'node:test';
import assert from 'node:assert/strict';
import { PassageTracks } from '../public/js/game/topology/ambience.js';
import { SURFACE } from '../public/js/game/topology/terrain.js';

const ground = () => SURFACE.GROUND;
const hero = () => ({ x: 0, y: 0, id: 'knight', hero: {}, walking: true });

test('footprints follow distance travelled, alternate feet, and never grow while standing', () => {
  const tracks = new PassageTracks(true), p = hero();
  tracks.update(0, p, ground);
  for (let i = 0; i < 30; i++) { p.x++; tracks.update(1 / 60, p, ground); }
  assert.equal(tracks.marks.length, 3);
  assert.deepEqual(tracks.marks.map(m => m.y), [2, -2, 2]);
  for (let i = 0; i < 60; i++) tracks.update(1 / 60, p, ground);
  assert.equal(tracks.marks.length, 3);
});

test('teleports, sliding, leaping and hovering leave no boot prints', () => {
  for (const change of [{ x: 100 }, { x: 12, walking: false }, { x: 12, slide: true }, { x: 12, leap: {} }, { x: 12, id: 'rogue' }, { x: 12, hero: { floating: true } }]) {
    const tracks = new PassageTracks(false), p = hero();
    tracks.update(0, p, ground);
    Object.assign(p, change);
    tracks.update(1 / 60, p, ground);
    assert.equal(tracks.marks.length, 0, JSON.stringify(change));
  }
});

test('boots leave no marks on ice, quicksand, water or cliff surfaces', () => {
  for (const surface of [SURFACE.ICE, SURFACE.QUICKSAND, SURFACE.WALL, SURFACE.GAP]) {
    const tracks = new PassageTracks(true), p = hero();
    tracks.update(0, p, () => surface);
    p.x = 12;
    tracks.update(1 / 60, p, () => surface);
    assert.equal(tracks.marks.length, 0);
  }
});

test('a short crypt return during travel resets the trail without stamping stale walking state', () => {
  const tracks = new PassageTracks(true), p = hero();
  tracks.update(0, p, ground);
  // 9 px walked: one more and a print is stamped.
  for (let i = 0; i < 9; i++) { p.x++; tracks.update(1 / 60, p, ground); }
  assert.equal(tracks.marks.length, 0);
  // Back from a crypt 12 px away: too short a jump to be taken for a teleport, only the travel tells.
  p.y = 12;
  tracks.update(1 / 60, p, ground, 0, false);
  assert.equal(tracks.marks.length, 0);
  // Neither the walk before it nor the jump counts: 2 px on is no stride yet.
  p.x += 2;
  tracks.update(1 / 60, p, ground);
  assert.equal(tracks.marks.length, 0, 'the walk before the crypt carried over, or the jump was a step');
  // The first print falls a full stride past the return, on its side of the jump.
  for (let i = 0; i < 8; i++) { p.x++; tracks.update(1 / 60, p, ground); }
  assert.deepEqual(tracks.marks.map(m => [m.x, m.y]), [[19, 14]]);
});

test('trails are bounded and the wind erases old tracks', () => {
  const tracks = new PassageTracks(true), p = hero();
  tracks.update(0, p, ground);
  for (let i = 0; i < 500; i++) { p.x += 12; tracks.update(0.01, p, ground); }
  assert.ok(tracks.marks.length <= 96);
  tracks.update(9, p, ground, 1);
  assert.equal(tracks.marks.length, 0);
});

test("a full trail's oldest prints fade out before the cap drops them", () => {
  const tracks = new PassageTracks(true), p = hero();
  tracks.update(0, p, ground);
  for (let i = 0; i < 200; i++) { p.x += 10; tracks.update(1 / 60, p, ground); }
  assert.equal(tracks.marks.length, 96);
  // Each print's boot is its first rectangle; read the alpha it is drawn at.
  const seen = [];
  const ctx = { globalAlpha: 1, fillStyle: '', fillRect() { seen.push(this.globalAlpha); } };
  tracks.draw(ctx, { S: 1, x: -10, y: -10, W: 4000, H: 20 });
  const boots = seen.filter((_, k) => k % 2 === 0);
  assert.equal(boots.length, 96);
  assert.ok(boots[0] < 0.03, `the next to go is all but gone (${boots[0]})`);
  for (let k = 1; k < boots.length; k++) assert.ok(boots[k] >= boots[k - 1], `print ${k} no fainter than the older one`);
  assert.equal(boots[95], 0.35, 'the newest at full strength');
});
