// The audio ladder: a stinger of its own for each beat, every one limited, and the music ducked
// under the biggest beats. The boss's stir, a lord's waking, the heartbeat, the three event
// warnings and the last stand's (27 October 2026) and the ultimate's launch are sounds of their own too,
// and so is a combo's new tier (28 October 2026), synthesised, never ducking the music.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/headless.mjs';
import { soundNames, limited, DUCK, DUCKED, ducks, COMBAT, CUTS, COMBAT_DUCK, GEAR_CUT, ultVoices } from '../public/js/engine/audio.js';
import { ULT_DURATION } from '../public/js/game/player.js';

// A fusion's own stinger, over an evolution's, and a night won's (the review of 22 November 2026, CB-4, AU-4).
const STINGERS = ['levelup', 'chest', 'evolve', 'fuse', 'epic', 'legendary', 'bossslain', 'lordslain', 'record', 'milestone', 'revive', 'unlock', 'dawn'];
const BEATS = ['rumble', 'lordsting', 'heartbeat', 'bossbeat', 'warnswarm', 'warnring', 'warnpack', 'warnstand'];
// Sounds of their own where cues had borrowed the hero's (a Shaman's rally, the Gem Eater's gulp, a
// champion's horn, the thief's coins, a boss's boon) and the level-up deal's (a card flipping up, the
// lucky fourth), the 2026-11-22 pass.
const OWN = ['rally', 'gulp', 'champion', 'thief', 'boon', 'flip', 'lucky'];
// The 22 November 2026 review's: a champion's fall (CF-4), a blow by hand landing (CF-7), a rich gem's
// bell, a gold pile's purse, a chest's lid by tier and a NEW thing a chest shows (AU-7). None ducks.
const PAYOUTS = ['champslain', 'thud', 'gemrich', 'purse', 'chestlid', 'revealnew'];

test('each beat has a stinger of its own, and each is limited', () => {
  const names = soundNames();
  for (const s of [...STINGERS, ...BEATS]) {
    assert.ok(names.includes(s), `${s} is a sound`);
    assert.ok(limited(s), `${s} has its LIMITS`);
  }
  assert.ok(names.includes('ult'), 'the ultimate has its launch');
  // The seal's crack and the banish, apart from the blows and the frost weapon's recording.
  for (const s of ['thaw', 'banish']) assert.ok(names.includes(s) && limited(s), s);
  // A rare box find's chime, the rarest's sting, a chest landing and a chest's coins landing on
  // the gold counter (28 October 2026).
  for (const s of ['find', 'treasure', 'chestland', 'coinland']) assert.ok(names.includes(s) && limited(s), s);
  assert.ok(names.includes('combo') && limited('combo'), "a combo's new tier has its sting");
  // A step of the results' gold formula stamped in (the review's C11, 28 October 2026).
  assert.ok(names.includes('stamp') && limited('stamp'), "the results' gold has its stamp");
  // A screen-wide kill is one rattle and one squelch a frame, as 'die' is (the 2026-11-22 pass).
  for (const s of ['die', 'bones', 'goo']) assert.ok(names.includes(s) && limited(s), s);
  for (const s of OWN) assert.ok(names.includes(s) && limited(s), s);
  for (const s of PAYOUTS) assert.ok(names.includes(s) && limited(s), s);
});

// Sounds of the 2026-11-22 likeability pass: his armor ringing, a power-up running out, each
// reaction's own, a boss's drum apart from the hero's heart, and each ultimate's own chord in its
// launch. None ducks the music.
test('armor, a buff running out and each reaction are heard, each limited; every ultimate has its chord', () => {
  const names = soundNames();
  for (const s of ['plate', 'buffout', 'scald', 'combust', 'shatter', 'bossbeat']) {
    assert.ok(names.includes(s) && limited(s), `${s} is a sound with its LIMITS`);
    assert.ok(!DUCKED.has(s), `${s} ducks nothing`);
  }
  for (const s of ['scald', 'combust', 'shatter']) assert.ok(COMBAT.has(s), `${s} is the fight's`);
  assert.ok(!DUCKED.has('ult'));
  for (const type of Object.keys(ULT_DURATION)) assert.ok(ultVoices().includes(type), `${type} has its chord`);
  const src = readFileSync(new URL('../public/js/game/reactions.js', import.meta.url), 'utf8');
  assert.match(src, /sfx\(kind, HEARD\)/, 'a reaction plays the sound named as it is');
});

test('the music ducks about 8 dB for about 1.2 s under every T4 and T5 stinger', () => {
  assert.equal(DUCK.db, -8);
  assert.ok(DUCK.secs >= 1 && DUCK.secs <= 1.5);
  for (const s of ['evolve', 'fuse', 'epic', 'legendary', 'bossslain', 'dawn', 'revive', 'record', 'unlock']) assert.ok(DUCKED.has(s), s);
  for (const s of ['levelup', 'chest', 'coin', 'milestone', 'find', 'treasure', 'chestland', 'coinland', 'combo', 'stamp', 'pick', ...BEATS, ...OWN, ...PAYOUTS]) assert.ok(!DUCKED.has(s), `${s} is no jackpot`);
  // An Epic or Legendary piece of gear landing in a run ducks it too; an Enchanted one or less not.
  assert.ok(ducks('gear', 3) && ducks('gear', 4));
  assert.ok(!ducks('gear', 2) && !ducks('gear', 1) && !ducks('gear', 0));
  assert.ok(ducks('epic') && !ducks('levelup'));
});

test('every sound a death plays is limited', () => {
  const src = readFileSync(new URL('../public/js/game/game.js', import.meta.url), 'utf8');
  const start = src.indexOf('\n  deathFx('), end = src.indexOf('\n  breakProp(', start);
  assert.ok(start > 0 && end > start, 'Game.deathFx and Game.breakProp found');
  const played = new Set([...src.slice(start, end).matchAll(/sfx\('(\w+)'/g)].map((m) => m[1]));
  for (const s of ['die', 'bones', 'goo', 'bigdie']) assert.ok(played.has(s), `a death plays ${s}`);
  for (const s of played) assert.ok(soundNames().includes(s) && limited(s), `${s} is a sound with its LIMITS`);
});

test("the fight's own sounds dip under the cues that tell the player something", () => {
  const names = soundNames();
  for (const s of [...COMBAT, ...Object.keys(CUTS)]) assert.ok(names.includes(s), `${s} is a sound`);
  for (const s of COMBAT) assert.ok(!(s in CUTS), `${s} is the fight's, not a cue over it`);
  // The jackpots duck the music and are loud over the fight already; the ultimate's mass kills are its payoff.
  for (const s of [...DUCKED, 'ult']) assert.ok(!(s in CUTS), `${s} dips nothing`);
  assert.equal(COMBAT_DUCK.db, -6);
  for (const [s, secs] of Object.entries(CUTS)) assert.ok(secs >= 0.25 && secs <= 1.6, `${s} dips ${secs} s`);
  for (const s of ['hit', 'crit', 'die', 'bones', 'explode']) assert.ok(COMBAT.has(s), `${s} is the fight's`);
  for (const s of ['furyready', 'find', 'treasure', 'chestland', 'hurt', 'heartbeat', 'warnswarm', 'warnring', 'warnpack', 'warnstand']) assert.ok(s in CUTS, `${s} dips the fight`);
  // Pips the player counts and tells he must hear stay out of both.
  for (const s of ['gem', 'coin', 'enemyshot', 'charge', 'slam']) assert.ok(!COMBAT.has(s) && !(s in CUTS), `${s} neither dips nor is dipped`);
  // Gear dips from Enchanted up, by its rarity (the sound's size).
  assert.equal(GEAR_CUT.rarity, 2);
  assert.ok(GEAR_CUT.secs >= 0.25 && GEAR_CUT.secs <= 1.6);
});
