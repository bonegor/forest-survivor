import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { guideRoster } from '../tools/guide-roster.mjs';
import { defaultProfile, nextHeroUnlock, HERO_ORDER, upgradeCost } from '../public/js/shared/profile.js';
import { PROGRESS } from '../public/js/shared/progress.js';

const file = name => new URL('../public/guide/' + name, import.meta.url);

test('the public field guide matches every starter recipe and the recruitment order', () => {
  const data = JSON.parse(readFileSync(file('heroes.json'), 'utf8'));
  assert.deepEqual(data, guideRoster(), 'regenerate with node tools/press-art.mjs');
  assert.deepEqual(data.map(h => h.id), HERO_ORDER);
  assert.equal(data.flatMap(h => h.recipes).length, 25);
  const profile = defaultProfile();
  for (const h of data.slice(1, -1)) {
    assert.equal(h.id, nextHeroUnlock(profile));
    profile.heroes.push(h.id);
  }
  assert.equal(nextHeroUnlock(profile), null);
  const knight = data[0].recipes[0];
  assert.deepEqual([knight.weapon, knight.rank, knight.partner, knight.evolution],
    ['Longsword', 8, 'Gauntlets of Might', 'Excalibur']);
  assert.equal(data.find(h => h.id === 'necromancer').recipes.length, 2);
  const heart = data.at(-1).recipes[1];
  assert.deepEqual([heart.partner, heart.need, heart.buy], ['Phoenix Heart', 'Evolve Whip this run', false]);
  assert.deepEqual([PROGRESS.ultTime, upgradeCost('might', 0), upgradeCost('armor', 0)], [120, 75, 125]);
});

test('the handbook has a native hero sheet and a local, opt-in trailer', () => {
  const sheet = readFileSync(file('heroes.png'));
  assert.deepEqual([sheet.readUInt32BE(16), sheet.readUInt32BE(20)], [336, 224]);
  const html = readFileSync(file('index.html'), 'utf8');
  assert.match(html, /<video [^>]*preload="none"/);
  assert.doesNotMatch(html, /autoplay/);
  for (const m of html.matchAll(/(?:src|poster)="([^"]+)"/g)) {
    const path = file(m[1]);
    assert.equal(path.protocol, 'file:');
    assert.ok(statSync(path).size > 0);
  }
});
