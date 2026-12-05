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
  p.y = 12;
  tracks.update(1 / 60, p, ground, 0, false);
  assert.equal(tracks.marks.length, 0);
  p.y++;
  tracks.update(1 / 60, p, ground);
  assert.equal(tracks.marks.length, 0);
});

test('trails are bounded and the wind erases old tracks', () => {
  const tracks = new PassageTracks(true), p = hero();
  tracks.update(0, p, ground);
  for (let i = 0; i < 500; i++) { p.x += 12; tracks.update(0.01, p, ground); }
  assert.ok(tracks.marks.length <= 96);
  tracks.update(9, p, ground, 1);
  assert.equal(tracks.marks.length, 0);
});
