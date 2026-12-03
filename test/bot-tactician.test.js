import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { TACTICIAN } from '../public/js/bots/tactician.js';
import { tacticalScore } from '../public/js/bots/picks.js';
import { Driver } from '../public/js/bots/driver.js';
import { Game } from '../public/js/game/game.js';
import { Gas, GAS } from '../public/js/game/pressure.js';
import { MECH, runMech } from '../public/js/game/boss-mechanics.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test('tactical build reserves the final relic slot for an owned weapon evolution', () => {
  const view = { hero: 'eanasir', me: { hpFrac: 1, weapons: [
    { id: 'merchantwhip', level: 8 }, { id: 'goodcopper', level: 8 },
  ], passives: { might: 1, area: 1, cooldown: 1, armor: 1, regen: 1 } } };
  const card = id => ({ type: 'passive', id, isNew: true });
  assert.ok(tacticalScore(card('vitality'), view) > 12, 'leaves room for Phoenix Heart');
  assert.ok(tacticalScore(card('phoenix'), view) < 1, 'takes the Heart when the game offers it');
  view.me.relicSlots = 3;
  view.me.passives = { might: 1, armor: 1 };
  assert.ok(tacticalScore(card('regen'), view) > 12, 'also reserves correctly on a three-slot profile');
});

test('tactical redraws spend only existing player resources', () => {
  const g = new Game({ hero: 'knight', mode: 's15', diff: 'easy', meta: metaBonuses(defaultProfile()), crypts: false, headless: true });
  const d = new Driver(g, { bot: 'idle', pick: 'tactical' });
  const junk = { type: 'weapon', id: 'bell', isNew: true, level: 1 };
  g.player.banishes = 1;
  g.player.rerolls = 2;
  let banned = 0, redraws = 0, rerolls = 0;
  g.banish = () => { banned++; return true; };
  g.redrawCard = () => { redraws++; return { ...junk }; };
  g.levelChoices = () => { rerolls++; return [{ ...junk }]; };
  d.planCards([{ ...junk }]);
  assert.equal(banned, 1);
  assert.equal(redraws, 1);
  assert.equal(rerolls, 2);
  assert.equal(g.player.banishes, 0);
  assert.equal(g.player.rerolls, 0);
  d.planCards([{ ...junk }]);
  assert.equal(rerolls, 2, 'no free retries when exhausted');
  d.detach();
});

test('two-starter heroes can select the same three shared supports as other heroes', () => {
  const v = { hero: 'eanasir', me: { weapons: [
    { id: 'merchantwhip' }, { id: 'goodcopper' }, { id: 'blades' }, { id: 'lightning' },
  ], passives: {}, hpFrac: 1 } };
  assert.ok(tacticalScore({ type: 'weapon', id: 'aura', isNew: true }, v) < 2);
});

test('tactician avoids a solid wall even with loot behind it', () => {
  const tick = TACTICIAN.make({ ult: 1 });
  const v = { t: 0, hero: 'mage', me: { x: 0, y: 0, r: 5, speed: 40, hpFrac: 1, weapons: [], ultReady: true },
    enemies: () => [], shots: () => [], hazards: () => [],
    pickups: () => [{ kind: 'chest', dx: 50, dy: 0, d: 50 }], world: { solid: (x) => x > 8 } };
  const step = tick(v);
  assert.ok(step.x < .2, `walks along the wall, not into it: ${step.x}`);
  assert.equal(step.ult, true);
});

// The bots measure every hero's balance (tools/bots.mjs): blind to the gas, the cliffs, the lava and
// the void, they died of walking into them, and the tables measured that, not the hero.
test('the bot sees a Bloater gas cloud with its attack warning', () => {
  const g = new Game({ hero: 'knight', mode: 's15', diff: 'easy', meta: metaBonuses(defaultProfile()), crypts: false, headless: true });
  const d = new Driver(g, { bot: 'idle' }), p = g.player;
  g.effects.push(new Gas(g, p.x + 40, p.y));
  const gas = d.view.refresh().hazards(130).find(h => h.r === GAS.r);
  assert.ok(gas, 'the gas is a hazard the bot is shown');
  assert.equal(gas.shape, 'circle');
  assert.equal(gas.left, g.diff.gasWarning, 'the bot sees the same warning as the player');
  assert.equal(Math.round(gas.d), 40);
  assert.equal(d.view.hazards(30).length, 0, 'still only within the asked radius');
  p.hp = 1;
  p.hurt(50, null, "a Bloater's gas");
  assert.equal(d.cause, "a Bloater's gas", 'and the tables name it, not a blast');
  assert.equal(d.blame(null, 'a map boss', 'a map boss'), "a map boss's blast", "a boss's own blast by his name");
  assert.equal(d.blame(null), 'blast', 'a blow that names nothing');
  d.detach();
});

test('the bot sees a map boss\'s quicksand, thorns and burning fault lying there after their warnings', () => {
  const g = new Game({ hero: 'knight', mode: 's15', diff: 'easy', meta: metaBonuses(defaultProfile()), crypts: false, headless: true });
  const d = new Driver(g, { bot: 'idle' });
  for (const mech of ['sands', 'briars', 'fault']) {
    g.effects.length = g.bossPatches.length = 0;
    const boss = { g, id: 7, boss: true, phase: 0, def: { mech, name: 'a map boss' }, data: { mechT: 0 } };
    runMech(boss, 0);
    const warned = g.effects.slice();
    assert.ok(warned.length > 0 && d.view.refresh().hazards().every(h => h.left > 1), `${mech}: first only its warnings`);
    for (const fx of warned) fx.update(fx.o.dur); // each lands, and goes, as the game's loop has it
    g.effects.splice(0, warned.length);
    const lying = d.view.hazards().filter(h => h.left === 0);
    if (mech === 'sands') {
      assert.equal(lying.length, MECH.sands.n, 'every pool of quicksand');
      assert.ok(lying.every(h => h.shape === 'circle' && h.r === MECH.sands.R));
    } else if (mech === 'briars') {
      assert.equal(lying.length, MECH.briars.n, 'every hedge of thorns');
      assert.ok(lying.every(h => h.shape === 'line' && h.len === MECH.briars.len && h.w === MECH.briars.w));
    } else {
      assert.equal(lying.length, 1, 'the fault');
      assert.deepEqual([lying[0].shape, lying[0].len, lying[0].w], ['line', MECH.fault.len, MECH.fault.w]);
      assert.ok(lying[0].d < 1, 'cracked through the hero');
    }
  }
  g.bossPatches.length = 0;
  d.detach();
});

test('the bot\'s map holds a Survival map\'s cliffs, lava and void as the hero\'s ground does', () => {
  for (const map of ['desert', 'frozen', 'hell']) {
    const g = new Game({ hero: 'knight', mode: 's15', map, diff: 'easy', meta: metaBonuses(defaultProfile()), crypts: false, headless: true });
    const d = new Driver(g, { bot: 'idle' }), w = g.world, view = d.view.world, p = g.player;
    let blocked = null, open = null;
    for (let r = 0; r < 900 && !(blocked && open); r += 8) {
      for (let a = 0; a < 32; a++) {
        const x = p.x + Math.cos(a / 32 * Math.PI * 2) * r, y = p.y + Math.sin(a / 32 * Math.PI * 2) * r;
        if (w.free(x, y)) open ??= { x, y };
        else blocked ??= { x, y };
      }
    }
    assert.ok(blocked && open, `${map} has ground the hero can't stand on near the start`);
    assert.equal(w.solid(blocked.x, blocked.y), false, `${map}: the world's solid() leaves its ground to collide`);
    assert.equal(view.solid(blocked.x, blocked.y), true, `${map}: the bot sees where the hero can't go`);
    assert.equal(view.solid(open.x, open.y), false, `${map}: and where he can`);
    d.detach();
  }
});

test('tactician steps out of standing gas and leaves a far-off warning for later', () => {
  const v = (hazard) => ({ t: 0, hero: 'mage', me: { x: 0, y: 0, r: 5, speed: 40, hpFrac: 1, weapons: [] },
    enemies: () => [], shots: () => [], pickups: () => [], world: { solid: () => false },
    hazards: () => [{ shape: 'circle', x: 12, y: 0, r: GAS.r, dx: 12, dy: 0, d: 12, ...hazard }] });
  const out = TACTICIAN.make({})(v({ left: 0 }));
  assert.ok(out.x < -.9, `walks out of the gas, away from its middle: ${out.x}`);
  const later = TACTICIAN.make({})(v({ left: 3 }));
  assert.deepEqual([later.x, later.y], [1, 0], 'a strike three seconds off does not move him yet');
});
