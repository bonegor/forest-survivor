import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { HERO_ORDER, HEROES, SHARED_WEAPONS, startWeapons } from '../public/js/data/heroes.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../public/js/data/weapons.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { defaultProfile, openFor, metaBonuses } from '../public/js/shared/profile.js';
import { buildPlan, buildTip, displacedPartner, starterRecipe, relicNeed } from '../public/js/ui/build-guide.js';
import { choiceInfo, toldCompletes, UNTOLD, completesLine, weaponChange } from '../public/js/ui/card-info.js';
import { evolutionEntries, evolutionDetail, evolutionRecipe, evolutionName } from '../public/js/ui/menu-copy.js';
import { cardPreview } from '../public/js/ui/card-preview.js';

const make = (hero = 'knight', profile = defaultProfile()) => new Game({
  hero, mode: 's15', diff: 'easy', open: openFor(profile, hero), meta: metaBonuses(profile), settings: {}, headless: true,
});
const relic = id => ({ type: 'passive', id, isNew: true, level: 1 });
const lines = g => buildPlan(g).map(step => step.text).join('\n');

test('new shared weapons explain what changes right away, before a fusion has been discovered', () => {
  const g = make();
  g.fusions = [];
  const preview = id => choiceInfo(g, { type: 'weapon', id, isNew: true, level: 1 });
  for (const id of SHARED_WEAPONS) {
    const info = preview(id);
    assert.ok(info.change && /[0-9]/.test(info.change), id);
    assert.doesNotMatch(info.change, /undefined|NaN|\?/, id);
    assert.doesNotMatch(info.synergy?.text || '', /\?/, id);
  }
  assert.equal(preview('blades').change, '2 blades · 3.2s orbit');
  assert.equal(preview('axe').change, '1 axe · 1.3s cooldown');
  g.addPassive('amount');
  g.addPassive('cooldown');
  const before = preview('axe');
  const axe = g.addWeapon('axe');
  assert.equal(before.change, `${axe.s.amount} axes · ${Number(axe.s.cd.toFixed(2))}s cooldown`);
});

test('each hero sees the real starter recipe, its lock and the chest action without seeing the prize', () => {
  for (const id of HERO_ORDER) {
    const profile = defaultProfile(), hero = HEROES[id], from = hero.weapon;
    profile.heroes = [id];
    const g = make(id, profile), w = g.player.weapons.find(w => w.id === from);
    const { with: key, into } = WEAPONS[from].evo, name = PASSIVES[key].name;
    const steps = starterRecipe(hero, g.open);
    assert.ok(steps.some(line => line.includes(name)), id);
    assert.match(steps[0], /Rank 8 .*chest/);
    assert.equal(g.evoKnown(from), false);
    assert.ok(lines(g).includes(name), id);
    if (!g.relicOpen(key)) {
      assert.ok(relicNeed(key) && steps.some(line => line.includes(relicNeed(key))), id);
      assert.ok(lines(g).includes(relicNeed(key)), id);
      g.open.relics.push(key);
    } else if (startWeapons(hero).length === 1) assert.equal(steps.length, 1);
    for (const slot of startWeapons(hero)) {
      const pair = PASSIVES[WEAPONS[slot].evo.with].name;
      assert.ok(steps.some(line => line.includes(pair)), slot);
    }
    assert.deepEqual(g.evoState(from), { state: 'open', relic: key });
    const tile = evolutionEntries(profile).find(e => e.id === into);
    assert.equal(evolutionName(tile), '???', id);
    assert.ok(evolutionDetail(tile)[1].text.includes(name));
    assert.ok(evolutionRecipe({ type: 'weapon', id: from }, profile).includes(name));
    assert.equal(choiceInfo(g, relic(key)).hint.name, w.def.name);
    while (w.level < MAX_WEAPON_LEVEL) w.levelUp();
    assert.equal(toldCompletes(g, relic(key)), UNTOLD);
    assert.equal(completesLine(UNTOLD), 'EVOLVE AT A CHEST');
    g.applyChoice(relic(key));
    assert.match(lines(g), /Ready · Open a chest/);
    assert.equal(g.evolvable()[0], w);
    assert.ok(buildTip(g).includes(w.def.name) && buildTip(g).includes('{chest}'), id);
    assert.equal(g.rollChest().items[0].id, into, id);
  }
});

test('the Necromancer gets a recipe for both starting weapons before discovering either result', () => {
  const profile = defaultProfile();
  profile.heroes.push('necromancer');
  const g = make('necromancer', profile);
  const steps = starterRecipe(g.player.hero, g.open);
  assert.ok(steps.some(line => line.includes('Raise Dead') && line.includes("Scholar's Crown")));
  assert.ok(steps.some(line => line.includes('Miasma') && line.includes('Troll Blood')));
  assert.equal(g.evoKnown('miasma'), false);
  assert.deepEqual(g.evoState('miasma'), { state: 'open', relic: 'regen' });
  assert.match(lines(g), /Miasma .*Take Troll Blood/);
  const next = { type: 'weapon', id: 'miasma', level: 2 };
  assert.match(cardPreview(g, next, choiceInfo(g, next)).text, /Troll Blood/);
  const tile = evolutionEntries(profile).find(e => e.from === 'miasma');
  assert.equal(evolutionName(tile), '???');
  assert.match(evolutionDetail(tile)[1].text, /Troll Blood/);
  assert.match(evolutionRecipe(next, profile), /Troll Blood .*\?\?\?/);
  assert.doesNotMatch(evolutionRecipe(next, defaultProfile()), /Troll Blood/);
});

test('the Copper Merchant learns both recipes, the Whip prerequisite and the Heart return delay', () => {
  const profile = defaultProfile();
  profile.heroes.push('eanasir');
  for (const bought of [false, true]) {
    const g = make('eanasir', profile), p = g.player;
    if (bought) g.open.relics.push('phoenix');
    const steps = starterRecipe(p.hero, g.open).join('\n');
    assert.match(steps, /Whip .*Gauntlets of Might/);
    assert.match(steps, /Medium Copper .*Phoenix Heart/);
    assert.match(steps, /Evolve Whip this run/);
    assert.doesNotMatch(steps + lines(g), /Knight|Longsword|High Quality Copper/);
    assert.match(lines(g), /Medium Quality Copper .*Evolve Whip this run/);
    const card = { type: 'weapon', id: 'goodcopper', level: 2 };
    const plan = () => cardPreview(g, card, choiceInfo(g, card)).text;
    assert.match(plan(), /Evolve Whip this run/);
    assert.match(choiceInfo(g, card).hint.line2, /Evolve Whip this run/);
    const tile = evolutionEntries(profile).find(e => e.from === 'goodcopper');
    assert.equal(evolutionName(tile), '???');
    assert.match(evolutionDetail(tile)[1].text, /Phoenix Heart/);
    assert.match(evolutionDetail(tile)[2].text, /Evolve Whip this run/);
    const whip = g.mainWeapon();
    while (whip.level < MAX_WEAPON_LEVEL) whip.levelUp();
    g.addPassive('might');
    g.rollChest('boss');
    assert.match(lines(g), /Medium Quality Copper .*Take Phoenix Heart/);
    assert.match(plan(), /Phoenix Heart .*chest/);
    g.addPassive('phoenix');
    g.spendRelic('phoenix');
    assert.match(plan(), /returns in 5 levels/);
    assert.match(lines(g), /returns in 5 levels/);
    p.level += 4;
    assert.match(plan(), /returns in 1 level$/);
    p.level++;
    assert.match(plan(), /Phoenix Heart .*chest/);
    assert.ok(g.relicOffered('phoenix'));
  }
});

test('chests evolve one weapon in order, even while a shared recipe is hidden, then fuse once', () => {
  const g = make(), sword = g.player.weapons[0], axe = g.addWeapon('axe', 8);
  while (sword.level < MAX_WEAPON_LEVEL) sword.levelUp();
  g.addPassive('might');
  g.addPassive('area');
  g.fusions = ['steamvent'];
  g.addWeapon('frozenheart');
  g.addWeapon('hellfire');
  const before = lines(g);
  assert.match(before, /Champions drop chests/);
  assert.match(before, /Longsword 8\/8 · Ready · Open a chest/);
  assert.ok(before.includes(axe.def.name + ' 8/8 · Ready · After Longsword'));
  assert.ok(!before.includes(PASSIVES.area.name));
  assert.equal(before.match(/Fuse after evolutions/g)?.length, 1);
  assert.ok(buildTip(g).includes('evolve {Longsword}'));
  assert.equal(g.rollChest().items[0].from, 'sword');
  assert.ok(lines(g).includes(axe.def.name + ' 8/8 · Ready · Open a chest'));
  assert.ok(buildTip(g).includes(axe.def.name) && !buildTip(g).includes(PASSIVES.area.name));
  assert.equal(g.rollChest().items[0].from, 'axe');
  assert.equal(lines(g).match(/Open a chest to fuse/g)?.length, 1);
  assert.match(buildTip(g), /fuse two/);
  assert.equal(g.rollChest().items[0].id, 'steamvent');
});

test('pause tip follows the next legal step and keeps other recipes hidden', () => {
  const g = make();
  g.addWeapon('axe');
  g.open.relics.push('area');
  assert.match(buildTip(g), /Gauntlets of Might/);
  g.maxRelics = 1;
  g.addPassive('armor');
  assert.doesNotMatch(buildTip(g), /Gauntlets/);
  g.maxRelics = 3;
  g.addPassive('might');
  assert.ok(buildTip(g).includes('Raise {Longsword} to rank 8'));
  g.banished.add('weapon:sword');
  assert.doesNotMatch(buildTip(g), /Longsword/);
  assert.ok(!buildTip(g).includes(PASSIVES.area.name));
  g.player.noEvolve = true;
  assert.match(buildTip(g), /Hollow Crown/);
});

test('the last slot only warns for open paths and does not invent a discovery for a shared weapon', () => {
  const g = make();
  g.maxRelics = 1;
  g.addWeapon('axe');
  g.open.relics.push('area');
  assert.equal(displacedPartner(g, relic('might')), null);
  assert.equal(displacedPartner(g, relic('armor')).weapon, WEAPONS.sword);
  assert.equal(displacedPartner(g, relic('phoenix')), null);
  assert.equal(displacedPartner(g, { type: 'passive', level: 2, id: 'armor' }), null);
  assert.ok(!lines(g).includes(PASSIVES.area.name));
  g.addPassive('armor');
  assert.match(lines(g), /No relic slot left/);
  g.banished.add('passive:might');
  assert.match(lines(g), /Banished this run/);
  g.banished.add('weapon:sword');
  assert.match(lines(g), /Further ranks banished/);
  g.player.noEvolve = true;
  assert.match(lines(g), /Hollow Crown/);
  assert.ok(!lines(g).includes('Gauntlets'));
  assert.equal(choiceInfo(g, relic('might')).hint, null);
  assert.equal(displacedPartner(g, relic('armor')), null);
});


test('a recruit sees the same quantities on the rank card and in the signature attack', () => {
  const change = (hero, level) => choiceInfo(make(hero), { type: 'weapon', id: HEROES[hero].weapon, level }).change;
  assert.equal(change('marksman', 4), 'Splinters 2 → {4}');
  assert.equal(change('templar', 4), 'Ward charges 5 → {6}');
  assert.equal(change('footman', 3), 'Shock targets 5 → {6}');
  assert.equal(change('thornkeeper', 4), 'Thorns 4 → {5}');
});

test('the card and chest agree on units for one rank or several awarded together', () => {
  for (const hero of HERO_ORDER) {
    const g = make(hero), w = g.mainWeapon();
    for (let rank = 2; rank <= MAX_WEAPON_LEVEL; rank++) {
      const info = choiceInfo(g, { type: 'weapon', id: w.id, level: rank });
      assert.equal(info.tag, 'RANK ' + rank);
      const delta = weaponChange(g.player, w.id, rank - 1, rank);
      if (delta) assert.equal(info.change.replace(/[{}]/g, ''), delta.text + delta.pct);
    }
  }
  const g = make('marksman');
  assert.equal(weaponChange(g.player, g.mainWeapon().id, 3, 4).text, 'Splinters 2 → 4');
  assert.equal(weaponChange(g.player, g.mainWeapon().id, 2, 4).text, 'Splinters 2 → 4');
  assert.equal(weaponChange(g.player, 'sword', 1, 2).text, 'Slashes 1 → 2');
});
