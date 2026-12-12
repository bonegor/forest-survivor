// A save's Journey (ME-12 of the 22 November 2026 review, shared/journey.js): one number for how far
// it has come, the mean of seven parts (heroes, lands won, weapons, relics, ultimates, evolutions
// made, win stars), each counted from the profile alone, none of which a save ever loses: the
// Armory's ranks are left out, and a relic for sale counts once its milestone is reached.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { journey, journeyRows } from '../public/js/shared/journey.js';
import { defaultProfile, openEverything, progressList, refundUpgrades, applyRun, canPlay, mapOpen, HERO_ORDER, FEAT } from '../public/js/shared/profile.js';
import { PROGRESS } from '../public/js/shared/progress.js';
import { featStars } from '../public/js/ui/ladder.js';
import { RunJourney, adventures } from '../public/js/ui/run-journey.js';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';

const ALL_STARS = FEAT.survivalHard | FEAT.nightVeteran | FEAT.nightElite | FEAT.nightNightmare | FEAT.dungeon | FEAT.dungeonVeteran | FEAT.dungeonElite | FEAT.dungeonNightmare;
const part = (j, id) => j.parts.find((q) => q.id === id);
const firstWin = { mode: 's15', map: 'desert', diff: 'easy', hero: 'knight', victory: true, time: 900 };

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

test('the run Journey measures progress and offers only adventures already playable on this save', () => {
  const p = defaultProfile(), won = applyRun(p, firstWin), copy = structuredClone(won.profile);
  const fresh = adventures(p, { ...firstWin, victory: false, time: 35 }, {});
  assert.equal(fresh.length, 1, 'one destination, one actionable goal');
  assert.match(fresh[0].goal, /5:00.*Ranger/);
  const planner = new RunJourney(journey(p), won.profile, firstWin, won.reward);
  assert.equal(part(planner.before, 'lands').have, 0);
  assert.equal(part(planner.after, 'lands').have, 1);
  assert.ok(planner.after.pct > planner.before.pct);
  assert.deepEqual(planner.options.map(o => [o.hero, o.mode, o.map]), [
    ['knight', 's15', 'frozen'], ['archer', 's15', 'desert'], ['knight', 'dungeon', 'desert'],
  ]);
  assert.match(planner.options[0].goal, /250 extra gold/);
  assert.match(planner.options[1].goal, /2:00.*Arrow Storm/);
  assert.match(planner.options[2].goal, /Ranger/);
  for (const o of planner.options) {
    assert.ok(canPlay(won.profile, o.mode, o.hero));
    assert.ok(mapOpen(won.profile, o.map));
  }
  assert.deepEqual(won.profile, copy, 'browsing spends nothing and writes nothing');
});

test('the planner finds another hero’s missing star and personal Ranked targets even at 100%', () => {
  const p = openEverything(defaultProfile());
  p.heroes = [...HERO_ORDER];
  p.feats = Object.fromEntries(HERO_ORDER.map(h => [h, ALL_STARS]));
  p.mw = 2 ** 15 - 1;
  p.wins.s15[0] = 1;
  p.ranked.knight = 721;
  const options = adventures(p, firstWin, {});
  assert.equal(options.length, 1);
  assert.equal(options[0].mode, 'ranked');
  assert.match(options[0].goal, /15:00.*Champion/);
  p.feats.archer &= ~FEAT.dungeonNightmare;
  const [star] = adventures(p, firstWin, {});
  assert.deepEqual([star.hero, star.mode, star.diff, star.nightmare], ['archer', 'dungeon', 'hard', true]);
  p.ranked.knight = 3600;
  const [rank] = adventures(p, { ...firstWin, mode: 'ranked' }, {});
  assert.match(rank.goal, /best of 60:00/);
});

test('the adventure carousel browses with arrows and shoulders and fits small or portrait canvases', () => {
  const p = defaultProfile(), won = applyRun(p, firstWin);
  const planner = new RunJourney(journey(p), won.profile, firstWin, won.reward);
  const ctx = document.createElement('canvas').getContext('2d');
  const ui = new UI();
  planner.open(ui);
  const draw = (w, h) => {
    planner.draw(ctx, ui, w, h, 0.3);
    input.endFrame();
    assert.equal(ui.items.length, 4);
    for (const it of ui.items) {
      assert.ok(it.x >= 0 && it.y >= 0 && it.x + it.w <= w && it.y + it.h <= h, it.id);
    }
  };
  draw(480, 270);
  input.justDown.add('ArrowRight');
  draw(427, 240);
  assert.equal(planner.index, 1);
  input.justDown.add('KeyE');
  draw(240, 427);
  assert.equal(planner.index, 2);
  input.justDown.add('KeyE');
  draw(320, 240);
  assert.equal(planner.index, 0, 'wraps forward');
  input.justDown.add('ArrowLeft');
  draw(320, 200);
  assert.equal(planner.index, 2, 'wraps back');
});
