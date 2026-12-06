// Fusions (G2 of the 21 November 2026 gameplay review; data/fusions.js): two evolved weapons of a
// recipe become one at a chest, freeing a slot; both go on as its parts, each striking harder and
// carrying its partner's mark, and neither is ever offered again.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { heroStats } from '../public/js/game/weapons.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, sanitizeRun } from '../public/js/shared/profile.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../public/js/data/weapons.js';
import { SHARED_WEAPONS } from '../public/js/data/heroes.js';
import { FUSION, FUSION_WEAPONS, FUSION_IDS, fusionOf, fusionWith } from '../public/js/data/fusions.js';
import { loadoutItems } from '../public/js/game/loadout.js';
import { evolveLines, chestTease } from '../public/js/game/chests.js';
import { heldBuild, revealOn } from '../public/js/game/hud.js';

function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(77);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, maxWeapons: 6 });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

test('each fusion is two evolutions of shared weapons, either way round, and no pool offers it', () => {
  for (const id of FUSION_IDS) {
    const d = FUSION_WEAPONS[id];
    assert.equal(WEAPONS[id], d, `${id} is among the weapons`);
    assert.ok(d.evolved && d.fusion && !SHARED_WEAPONS.includes(id));
    for (const part of d.of) assert.ok(WEAPONS[part]?.evolved, `${id}: ${part} is an evolution`);
    assert.equal(fusionOf(d.of[0], d.of[1]), id);
    assert.equal(fusionOf(d.of[1], d.of[0]), id);
  }
  assert.equal(fusionOf('excalibur', 'hellfire'), null);
  assert.deepEqual(evolveLines('frozenheart', 'steamvent').slice(0, 2), ['Frozen Heart + Hellfire', 'Each strikes 25% harder']);
});

test('a chest fuses Frozen Heart and Hellfire into Steamvent: one slot, both parts, each marked by the other', () => gameCase((g, p) => {
  const fh = g.addWeapon('frozenheart'), hf = g.addWeapon('hellfire');
  fh.dmgDealt = 100;
  hf.dmgDealt = 50;
  const before = p.weapons.length;
  assert.deepEqual(g.fusable().slice(2), ['steamvent']);
  const roll = g.rollChest('boss');
  assert.equal(roll.items[0].type, 'evolve');
  assert.ok(roll.items[0].fusion && roll.items[0].id === 'steamvent');
  const f = p.weapons.find((w) => w.id === 'steamvent');
  assert.ok(f && f.parts.length === 2, 'Steamvent, with its two parts');
  assert.ok(p.weapons.length <= before - 1 + roll.items.length, 'a slot freed');
  assert.ok(!p.weapons.includes(fh) && !p.weapons.includes(hf));
  assert.equal(f.dmgDealt, 150, 'what they dealt is its');
  assert.equal(fh.infuse, 'burn', "Frozen Heart's blows burn");
  assert.equal(hf.infuse, 'freeze', "Hellfire's freeze");
  assert.ok(g.ownsWeapon('frost') && g.ownsWeapon('flask') && g.ownsWeapon('frozenheart'), 'neither is offered again');
  assert.equal(g.fusable(), null, 'and the fusion fuses no further');
  const plain = heroStats(WEAPONS.frozenheart, MAX_WEAPON_LEVEL, p).dmg;
  assert.ok(Math.abs(fh.s.dmg - plain * FUSION.dmg) < 1e-6, 'each part strikes a quarter harder');
}));

test("a part's blow carries its partner's mark, and an Overcharge on the fusion is its parts'", () => gameCase((g, p) => {
  const fh = g.addWeapon('frozenheart'), hf = g.addWeapon('hellfire');
  const f = g.fuse(fh, hf, 'steamvent');
  const e = g.spawnEnemy('zombie', p.x + 80, p.y, { instant: true, hpMul: 1e5 });
  g.hitEnemy(e, 50, { w: fh, kb: 0 });
  assert.ok(e.dots.fire.t > 0, "Frozen Heart's blow set it burning");
  const dealt = f.dmgDealt;
  g.hitEnemy(e, 50, { w: hf, type: 'fire', kb: 0 });
  assert.ok(f.dmgDealt > dealt, 'a part counts for the fusion');
  const dmg = fh.s.dmg;
  f.over = 2;
  f.recompute();
  assert.equal(fh.over, 2);
  assert.ok(fh.s.dmg > dmg, 'the Overcharge reaches its parts');
}));

test('a fusion, with no damage of its own, takes an Overcharge through its parts', () => gameCase((g, p) => {
  const sword = p.weapons[0];
  const f = g.fuse(g.addWeapon('aegis'), g.addWeapon('sanctuary'), 'hallowedaegis');
  f.dmgDealt = 1e6;
  assert.ok(!sword.maxed, 'no other weapon at its top');
  assert.ok(!(f.s.dmg > 0) && !(f.s.dot > 0), 'its parts do its damage');
  assert.equal(g.overTarget(), f);
  assert.equal(g.blessingCapped('over'), false, 'the Overcharge card is on offer');
  assert.deepEqual(g.filler('over'), { type: 'over', id: f.id });
  g.applyChoice(g.filler('over'), true);
  assert.equal(f.over, 1);
  assert.ok(f.parts.every((q) => q.over === 1), 'and its parts take it');
}));

test("a part's burn and bleed are set by the blow as the weapon struck it: the hero's might is in each tick once", () => gameCase((g, p) => {
  const fh = g.addWeapon('frozenheart'), hf = g.addWeapon('hellfire');
  g.fuse(fh, hf, 'steamvent');
  const shares = [];
  for (const blessings of [0, 40]) {
    p.blessings = blessings;
    p.recompute();
    const roll = Math.random;
    Math.random = () => 0.5; // no crit, no spread
    try {
      const e = g.spawnEnemy('zombie', p.x + 80, p.y, { instant: true, hpMul: 1e6 });
      const blow = g.hitEnemy(e, 100, { w: fh, kb: 0, noCrit: true });
      assert.equal(e.dots.fire.dps, 100 * FUSION.burn, `the mark at might ${p.might.toFixed(2)}`);
      const hp = e.hp;
      for (let i = 0; i < 240; i++) e.update(1 / 60);
      shares.push((hp - e.hp) / blow);
      g.infuse(e, 'bleed', 100, fh);
      assert.equal(e.dots.bleed.dps, 100 * FUSION.bleed);
      e.dead = true;
    } finally {
      Math.random = roll;
    }
  }
  assert.ok(p.might > 2.5, 'the second blow was struck at three times the might');
  assert.ok(shares[0] > 0 && Math.abs(shares[0] - shares[1]) < 0.02, `the burn's share of the blow holds (${shares.map((s) => s.toFixed(3))})`);
}));

test("Hallowed Aegis's blades and holy ground wait outside a crypt, as every other weapon's do, and come back with him", () => {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(77);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: true, maxWeapons: 6 });
    g.spawner.update = () => {};
    const p = g.player;
    p.devGod = true;
    const step = (s) => { for (let i = 0; i < Math.round(s * 60); i++) g.update(1 / 60); };
    const a = g.addWeapon('aegis'), b = g.addWeapon('sanctuary');
    step(1);
    const f = g.fuse(a, b, 'hallowedaegis');
    step(0.5);
    assert.ok(a.fx && b.fx && g.effects.includes(a.fx) && g.effects.includes(b.fx), 'its blades and ground out in the night');
    const d = { key: '3,4', depth: 1, x: p.x, y: p.y, t: 0 };
    g.crypts.push(d);
    g.enterCrypt(d);
    step(2);
    assert.ok(g.inCrypt, 'down in the crypt');
    assert.ok(a.fx === null && b.fx === null, 'both put out');
    assert.ok(!g.effects.some((e) => e.w === a || e.w === b), 'nothing of them left about him');
    const e = g.spawnEnemy('skeleton', p.x + 20, p.y, { instant: true, hpMul: 1000 });
    const dealt = f.dmgDealt;
    step(2);
    assert.equal(e.hp, e.maxHp, 'a foe beside him untouched with nothing struck');
    assert.equal(f.dmgDealt, dealt);
    g.leaveCrypt();
    for (let i = 0; i < 600 && (g.inCrypt || g.state !== 'play'); i++) g.update(1 / 60);
    assert.ok(!g.inCrypt && g.state === 'play', 'back up');
    step(1);
    assert.ok(a.fx && !a.fx.dead && b.fx && !b.fx.dead, 'they come back');
    assert.ok(g.effects.includes(a.fx) && g.effects.includes(b.fx));
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
});

// The review of 22 November 2026, CB-4: the chest's screen tells a fusion as one, and the HUD's
// plate under it takes the two parents' cells as one in the first's place, the second's gone.
test("a fusion's reveal makes its parents' two cells one; its tease's orange beam is a fusion's", () => gameCase((g, p) => {
  g.addWeapon('frozenheart');
  g.addWeapon('hellfire');
  const held = heldBuild(g), n = held.weapons.length;
  assert.deepEqual(held.weapons.map((x) => x.w.id), ['sword', 'frozenheart', 'hellfire']);
  const roll = g.rollChest('boss'), it = roll.items.find((x) => x.fusion);
  assert.ok(it, 'the chest fused them');
  assert.deepEqual(revealOn(held, it, g), { row: 'w', i: 1, gone: 2 });
  assert.equal(held.weapons.length, n - 1, 'one cell fewer');
  assert.equal(held.weapons[1].w, it.w);
  assert.equal(held.weapons[1].icon, 'i_steamvent');
  assert.ok(held.weapons[1].evolved && held.weapons[1].level === MAX_WEAPON_LEVEL);
  assert.ok(!held.weapons.some((x) => x.w.id === 'frozenheart' || x.w.id === 'hellfire'), 'neither parent left on the plate');
  const tease = chestTease(roll.items);
  assert.ok(tease.fused && tease.orange);
  assert.equal(tease.beams, roll.items.length, 'still a beam for each thing inside');
  assert.equal(chestTease([{ type: 'evolve', id: 'excalibur' }]).fused, false, 'a plain evolution is none');
}));

test('a fusion keeps its two evolutions on the run report: their relics stay known, a lock on one still opens', () => gameCase((g, p) => {
  g.addWeapon('thunderstorm');
  g.addWeapon('lodestar');
  g.time = 600;
  const lock = { need: 'evolution', of: 'thunderstorm', after: 0 }; // Chain Lightning's
  assert.ok(g.lockReached(lock));
  g.rollChest('boss');
  let f = p.weapons.find((w) => w.id === 'stormglaive');
  if (!f) f = g.fuse(p.weapons.find((w) => w.id === 'thunderstorm'), p.weapons.find((w) => w.id === 'lodestar'), 'stormglaive');
  assert.equal(f.parts.length, 2);
  const evos = g.runReport().evos;
  assert.ok(evos.includes('thunderstorm') && evos.includes('lodestar'), 'both parts reported');
  assert.deepEqual(sanitizeRun(g.runReport()).evos, ['lodestar', 'thunderstorm'], 'kept as evolutions made, the fusion itself dropped');
  assert.ok(g.lockReached(lock), 'the lock waiting on Thunderstorm is still reached');
}));

// WB-8 (22 November 2026): a recipe is named only once a run in this browser has made it; before,
// a weapon only says that it can fuse, never with what, held or not. With both halves evolved and
// held and no evolution due, their cells are marked and the chests glow as for an evolution.
test('each evolution is in one recipe at most, found either way round', () => {
  assert.deepEqual(fusionWith('frozenheart'), { id: 'steamvent', partner: 'hellfire' });
  assert.deepEqual(fusionWith('hellfire'), { id: 'steamvent', partner: 'frozenheart' });
  assert.equal(fusionWith('excalibur'), null);
  const seen = new Map();
  for (const id of FUSION_IDS) for (const part of FUSION_WEAPONS[id].of) {
    assert.ok(!seen.has(part), `${part} is in ${seen.get(part)} and ${id}`);
    seen.set(part, id);
  }
});

test("a weapon's fusion: unknown until made, then its partner as held, as its base, or owned", () => gameCase((g, p) => {
  g.fusions = [];
  assert.deepEqual(g.fuseState('frost'), { state: 'unknown' }, 'Frost Nova can fuse, with what is not told');
  g.addWeapon('flask');
  assert.deepEqual(g.fuseState('frost'), { state: 'unknown' }, 'nor while the partner is held');
  g.fusions = null; // the tests' and the bots': every recipe known
  assert.deepEqual(g.fuseState('frost'), { id: 'steamvent', name: WEAPONS.flask.name, icon: WEAPONS.flask.icon, held: true, state: 'open' });
  g.fusions = ['steamvent'];
  g.addWeapon('hellfire');
  assert.equal(g.fuseState('frozenheart').state, 'owned', 'its partner evolved and held');
  assert.equal(g.fuseState('frozenheart').name, 'Hellfire');
  assert.equal(g.fuseState('steamvent'), null, 'a fusion fuses no further');
  assert.equal(g.fuseState('sword'), null, 'a weapon in no recipe');
  p.boons.add('hollowcrown');
  p.recompute();
  assert.equal(g.fuseState('frost'), null, 'nothing under the Hollow Crown');
}));

test('two halves held and no evolution due: both cells marked ready, the chests glow; an evolution due goes first', () => gameCase((g, p) => {
  const fh = g.addWeapon('frozenheart'), hf = g.addWeapon('hellfire');
  g.update(1 / 60);
  assert.deepEqual(g.fuseReady.slice(0, 2), [fh, hf]);
  const cells = loadoutItems(g, null).weapons;
  assert.ok(cells[1].ready && cells[2].ready, 'both halves marked');
  assert.ok(!cells[0].ready, 'the Longsword not');
  const sword = p.weapons[0];
  while (sword.level < MAX_WEAPON_LEVEL) sword.levelUp();
  g.addPassive('might', 1);
  g.update(1 / 60);
  assert.equal(g.evoReady.length, 1, 'the Longsword is due');
  assert.equal(g.fuseReady, null, 'the fusion waits, as rollChest takes them');
  p.passives.delete('might');
  p.recompute();
  g.update(1 / 60);
  assert.ok(g.fuseReady && g.evoReady.length === 0, 'no evolution due: the fusion is');
}));
