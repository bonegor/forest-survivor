// A save's Journey (ME-12 of the 22 November 2026 review, shared/journey.js): one number for how far
// it has come, the mean of seven parts (heroes, lands won, weapons, relics, ultimates, evolutions
// made, win stars), each counted from the profile alone, none of which a save ever loses: the
// Armory's ranks are left out, and a relic for sale counts once its milestone is reached.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { journey, journeyRows } from '../public/js/shared/journey.js';
import { defaultProfile, openEverything, progressList, refundUpgrades, applyRun, HERO_ORDER, FEAT } from '../public/js/shared/profile.js';
import { PROGRESS } from '../public/js/shared/progress.js';
import { featStars } from '../public/js/ui/ladder.js';

const ALL_STARS = FEAT.survivalHard | FEAT.nightVeteran | FEAT.nightElite | FEAT.nightNightmare | FEAT.dungeon | FEAT.dungeonVeteran | FEAT.dungeonElite | FEAT.dungeonNightmare;
const part = (j, id) => j.parts.find((q) => q.id === id);

test("a fresh save's Journey counts each part from its own source", () => {
  const p = defaultProfile(), j = journey(p), list = progressList(p);
  const of = (type) => list.filter((e) => e.type === type).length;
  assert.deepEqual(j.parts.map((q) => q.id), ['heroes', 'lands', 'weapons', 'relics', 'ults', 'evos', 'stars']);
  assert.deepEqual(j.parts.map((q) => q.of), [HERO_ORDER.length, PROGRESS.maps.length, of('weapon'), of('relic'), of('ult'), PROGRESS.evolutions.length, HERO_ORDER.length * 8]);
  assert.equal(part(j, 'heroes').have, 1, 'the Knight');
  assert.equal(part(j, 'weapons').have, PROGRESS.openWeapons.length);
  assert.equal(part(j, 'relics').have, PROGRESS.openRelics.length);
  for (const id of ['lands', 'ults', 'evos', 'stars']) assert.equal(part(j, id).have, 0, id);
  assert.ok(j.pct > 0 && j.pct < 10, `${j.pct}`);
  const rows = journeyRows(j);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[0], ['Heroes', `1/${HERO_ORDER.length}`, 'Lands won', `0/${PROGRESS.maps.length}`]);
  assert.deepEqual(rows[3].slice(2), ['', ''], 'the seventh part alone on its row');
});

test('win stars are the ladder\'s stars; everything done reads 100, one star short 99', () => {
  const p = defaultProfile();
  p.heroes = ['knight', 'archer'];
  p.feats = { knight: FEAT.survivalHard | FEAT.nightVeteran, archer: FEAT.dungeon };
  const stars = HERO_ORDER.reduce((n, h) => n + featStars(p, h).filter((s) => s[2]).length, 0);
  assert.equal(part(journey(p), 'stars').have, stars);
  assert.equal(stars, 3);
  const all = openEverything(defaultProfile());
  all.heroes = [...HERO_ORDER];
  all.feats = Object.fromEntries(HERO_ORDER.map((h) => [h, ALL_STARS]));
  all.mw = 2 ** 15 - 1;
  const j = journey(all);
  assert.ok(j.parts.every((q) => q.have === q.of), JSON.stringify(j.parts));
  assert.equal(j.pct, 100);
  all.feats.knight &= ~FEAT.nightNightmare;
  assert.equal(journey(all).pct, 99, 'floored: 100 only once all of it is done');
});

test('the Journey never falls: not for a refund, nor for a night lost; it reads any profile and changes none', () => {
  // openEverything buys the Phoenix Heart: refunded, its relic is for sale again, and still counted.
  const p = openEverything(defaultProfile());
  p.up.might = 2;
  const before = journey(p).pct, refunded = refundUpgrades(p).profile;
  assert.equal(refunded.up.phoenix, undefined);
  assert.equal(journey(refunded).pct, before, 'Refund All leaves it');
  const lost = applyRun(defaultProfile(), { mode: 's15', diff: 'easy', hero: 'knight', victory: false, time: 60, gold: 10 });
  assert.ok(journey(lost.profile).pct >= journey(defaultProfile()).pct, 'a lost night takes nothing');
  for (const raw of [{}, undefined, defaultProfile()]) {
    const copy = structuredClone(raw), j = journey(raw);
    assert.ok(Number.isFinite(j.pct), JSON.stringify(raw));
    assert.deepEqual(raw, copy, 'not changed');
  }
});
