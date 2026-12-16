// The level-up screen as a reward (order 2 item 5): a card that completes an evolution is told
// (Game.completesEvolution, both ways it can), and the cards flip up before any can be taken. The
// owner (2026-10-20): in its first moments (LEVELUP_DELAY) the focus moves but nothing is taken; a
// press then is dropped, never kept for later. A chain of levels gained at once is stamped "×2",
// then "2 of 2" (chainStamp, 28 October 2026), a reroll keeping its place.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, MILESTONES, CARD_WEIGHT, SIGNATURE_PITY } from '../public/js/game/game.js';
import { GameScreen, LevelUpOverlay, PauseOverlay, cardsReadyAt, LEVELUP_DELAY, cardChange, cardSynergy, UNTOLD, chainStamp } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { choiceInfo, toldCompletes, weaponChange } from '../public/js/ui/card-info.js';
import { cardDescription, cardPreview } from '../public/js/ui/card-preview.js';
import { textCanvas } from '../public/js/engine/font.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { sanitizeProfile, metaBonuses, openFor } from '../public/js/shared/profile.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { SIGNATURES } from '../public/js/expansion/signatures.js';

// A save from before progression (21 October 2026): six weapon and relic slots, two rerolls and
// banishes, as these tests were written for.
const before = () => sanitizeProfile({ v: 3 });

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

function screen(fn, o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(5);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(before()), settings: { numbers: false }, ...o });
    g.player.devGod = true;
    const gs = new GameScreen();
    gs.app = { ui: new UI(), settings: {}, devHold: false, store: {} };
    gs.game = g;
    gs.overlay = null;
    gs.frame(1 / 60);
    return fn(g, gs, g.player);
  } finally {
    input.bot = oldBot;
    input.endFrame();
    input.held.clear();
    Math.random = oldRandom;
  }
}

const sword = (p) => p.weapons.find((w) => w.id === 'sword');
const toLevel = (w, n) => {
  while (w.level < n) w.levelUp();
};
const levelCard = (id, level) => ({ type: 'weapon', id, level });
const relicCard = (id) => ({ type: 'passive', id, level: 1, isNew: true });
const preview = (g, c) => cardPreview(g, c, choiceInfo(g, c), toldCompletes(g, c))?.text;

test('the card preview explains the reaction with the held partner, even when its fusion is secret', () => {
  screen((g) => {
    const weapon = id => ({ type: 'weapon', id, isNew: true, level: 1 });
    assert.match(preview(g, weapon('frost')), /Shatter .*×1\.5.*frozen/);
    g.addWeapon('frost');
    assert.match(preview(g, weapon('flask')), /Scald .*×2.*splash/);
    assert.match(preview(g, levelCard('sword', 2)), /Rank 8 .*Gauntlets of Might.*chest/, 'planning the starter takes priority over an old reaction');
    g.addWeapon('miasma');
    assert.match(preview(g, relicCard('ember')), /Combust .*×1\.5.*poison/);
  }, { fusions: [] });
});

test('the last slot warns only for an open, known recipe and never reveals the secret partner', () => {
  screen((g, gs, p) => {
    g.maxRelics = 1;
    const other = relicCard('armor'), pair = relicCard('might');
    assert.match(preview(g, other), /no room for Gauntlets of Might/);
    assert.match(choiceInfo(g, other).hint.line1, /No room for/, 'the touch card warns before the tap');
    assert.match(preview(g, pair), /Longsword.*rank 8.*chest/);
    g.open.evos = ['excalibur'];
    assert.match(preview(g, other), /no room for Gauntlets of Might/);
    assert.match(preview(g, pair), /Longsword.*rank 8.*chest/);
    assert.equal(preview(g, relicCard('phoenix')), undefined, 'the Heart evolves it too');
    g.banish(levelCard('sword', 2));
    assert.equal(preview(g, other), undefined, 'further ranks are gone');
    assert.equal(preview(g, pair), undefined);
    g.banished.clear();
    toLevel(sword(p), 8);
    assert.equal(preview(g, pair), 'Open a chest to evolve');
    g.open.evos = [];
    assert.equal(preview(g, pair), 'Open a chest to evolve', 'the result is secret, the starter recipe public');
    g.open.evos = ['excalibur'];
    g.banish(pair);
    assert.equal(preview(g, other), undefined);
    g.banished.clear();
    p.noEvolve = true;
    assert.equal(preview(g, other), undefined);
    assert.equal(preview(g, pair), undefined);
    assert.equal(p.passives.size, 0, 'looking at the cards takes none of them');
  }, { open: { ...openFor(before(), 'knight'), evos: [] } });
});

test('Ineffective armor and evolution effects are explained before choosing the card', () => {
  screen((g, gs, p) => {
    p.boons.add('wolfsoath');
    p.recompute();
    assert.equal(choiceInfo(g, relicCard('armor')).change, 'Armor 0.5 → {1}');
  });
  screen((g, gs, p) => {
    const armor = choiceInfo(g, relicCard('armor'));
    assert.match(armor.desc, /Oath of Iron/);
    assert.match(armor.desc, /evol/i);
    assert.equal(armor.max, 1);
    assert.equal(armor.change, null);
    p.noEvolve = true;
    p.gearRanks.allWeapons = true;
    toLevel(sword(p), 7);
    const sword8 = choiceInfo(g, levelCard('sword', 8));
    assert.match(sword8.desc, /gear/);
    assert.doesNotMatch(sword8.desc, /lets it evolve/);
    assert.match(sword8.change, /Hollow Crown/);
  }, { oaths: ['iron'] });
});

test('all weapon upgrades show a real change, including the less common effects', () => {
  screen((g, gs, p) => {
    for (const [id, def] of Object.entries(WEAPONS)) {
      if (!def.levels) continue;
      for (let rank = 2; rank <= def.levels.length + 1; rank++) {
        const change = weaponChange(p, id, rank - 1, rank);
        assert.ok(change?.text, id + ' rank ' + rank);
        assert.doesNotMatch(change.text, /NaN|undefined|Infinity/);
      }
    }
    assert.equal(cardChange(g, levelCard('chain', 2)), 'Chain jumps 3 → {4}');
    assert.equal(cardChange(g, levelCard('frost', 6)), 'Freeze every 10th → {12%}');
    assert.equal(cardChange(g, levelCard('leech', 6)), 'Heal per tick 0.3% → {0.35%}');
    assert.equal(cardChange(g, levelCard('gale', 4)), 'Arc 92 deg → {109 deg}');
    assert.equal(cardChange(g, levelCard('scythe', 4)), 'Reap below 15% → {17%}');
    p.luck = 2;
    assert.equal(cardChange(g, levelCard('spores', 2)), 'Spore chance 20% → {26%}');
  });
});

test('duration previews use actual hero bonuses, short intervals and the caps of recruit abilities', () => {
  screen((g, gs, p) => {
    const info = (hero, rank) => choiceInfo(g, levelCard(SIGNATURES[hero].id, rank));
    p.duration = 1.3;
    assert.equal(info('praetorian', 3).change, 'Guard 0.26s → {0.33s}');
    p.duration = 1.5;
    assert.equal(info('praetorian', 3).change, 'Guard 0.3s → {0.34s}');
    assert.equal(cardChange(g, levelCard('roots', 5)), 'Root time 1.5s → {1.95s}');
    p.duration = 2.5;
    for (const [hero, rank, time] of [['praetorian', 3, 0.34], ['trailblazer', 3, 3], ['wraith', 6, 3], ['templar', 6, 1.9]]) {
      const { change, desc } = info(hero, rank);
      assert.ok(desc.includes(time + 's') && desc.includes('cap'), hero + ' ' + desc);
      assert.doesNotMatch(change, /(\d+\.?\d*s) → \{\1\}/);
    }
  });
  screen((g) => {
    const raise = choiceInfo(g, levelCard('raise', 4));
    assert.equal(raise.change, 'Summons 11.7s → {14.3s}');
    assert.match(raise.desc, /14\.3s/);
  }, { hero: 'necromancer' });
});

test('Rimeheart shows the actual freeze and rest at its next rank, including gear', () => {
  screen((g, gs, p) => {
    const card = relicCard('rime'), copy = () => cardDescription(g, card, choiceInfo(g, card));
    assert.match(copy(), /\{1s\}.*\{7s\}/);
    p.gearRanks.allPassives = true;
    assert.match(copy(), /\{1\.2s\}.*\{6\.4s\}/);
    assert.match(copy(), /Bosses, lords and champions only slow/);
  });
});

test('slot counts and the selected reaction fit desktop and touch screens, and no payoff leaks during the deal', () => {
  screen((g, gs) => {
    g.levelChoices = () => [{ type: 'weapon', id: 'frost', isNew: true, level: 1 }, relicCard('regen'), levelCard('sword', 2), relicCard('rime')];
    g.state = 'levelup';
    g.pendingLevels = 1;
    g.addPassive('armor', 2);
    g.maxWeapons = g.maxRelics = 3;
    const lv = new LevelUpOverlay(gs);
    const drawn = new Map(), spy = new Proxy(ctx, { get(t, k) {
      return k === 'drawImage' ? (img, x, y) => drawn.set(img, { x, y }) : t[k];
    } });
    const payoff = textCanvas(preview(g, lv.choices[0]), '#2ce8f5');
    lv.draw(spy, 480, 270, 0.1);
    assert.ok(!drawn.has(payoff));
    for (const [W, H] of [[640, 360], [240, 492], [390, 844]]) {
      drawn.clear();
      lv.draw(spy, W, H, 1);
      for (const label of [textCanvas('WEAPONS 1/3', '#8fb8ff'), textCanvas('RELICS 1/3', '#9ee562'), payoff]) {
        const pos = drawn.get(label);
        assert.ok(pos && pos.x >= 0 && pos.x + label.width <= W, `label on screen at ${W}×${H}`);
      }
      assert.ok(drawn.get(payoff).y > lv.rects.at(-1).y + lv.rects.at(-1).h);
      assert.ok(lv.rects.every(r => r.y + r.h < H));
    }
    gs.app.ui.focusId = 'c1';
    drawn.clear();
    lv.draw(spy, 640, 360, 0.1);
    assert.ok(!drawn.has(payoff), 'no stale Shatter advice after moving focus');
  });
});

test('a level that tops a weapon with its relic held completes its evolution', () => {
  screen((g, gs, p) => {
    toLevel(sword(p), 7);
    assert.equal(g.completesEvolution(levelCard('sword', 8)), null, 'no Giant’s Might held yet');
    g.addPassive('might', 1);
    assert.equal(g.completesEvolution(levelCard('sword', 8)), 'excalibur');
    assert.equal(g.completesEvolution(levelCard('sword', 7)), null, 'a level short of the top completes nothing');
  });
  screen((g, gs, p) => {
    toLevel(sword(p), 7);
    g.addPassive('phoenix', 1);
    assert.equal(g.completesEvolution(levelCard('sword', 8)), 'excalibur', 'the Phoenix Heart pairs with any weapon');
  });
});

test('a fully learned weapon earns one offer of its legal recipe partner, which a reroll can decline', () => {
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.pendingLevels = 1;
    g.drawUpgrades = (n, pool) => pool.filter(c => c.id !== 'might').slice(0, n);
    const first = g.levelChoices(3);
    assert.ok(first.some(c => c.id === 'might'));
    assert.ok(!g.levelChoices(3, first).some(c => c.id === 'might'));
    p.level++;
    assert.ok(!g.levelChoices(3).some(c => c.id === 'might'), 'declining leaves future offers to the draw');
    g.applyChoice(first.find(c => c.id === 'might'));
    assert.equal(g.rollChest('elite').items[0].id, 'excalibur');
  });
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.banish(relicCard('might'));
    assert.ok(!g.levelChoices(3).some(c => c.id === 'might'));
    assert.equal(g.partnerOffers.size, 0);
    g.banished.clear();
    p.noEvolve = true;
    assert.equal(g.recipeOffer(g.upgradePool()), null);
  });
});

test('a paid reroll draws all available alternatives before repeating a card', () => {
  screen((g, gs, p) => {
    gainLevel(p);
    const lv = openScreen(gs);
    while (lv.busy()) gs.frame(1 / 60);
    const key = c => c.type + ':' + c.id;
    const before = new Set(lv.choices.map(key));
    press(gs, ['KeyR']);
    assert.ok(lv.choices.every(c => !before.has(key(c))));

    // Leave one unseen upgrade for a three-card hand. It must appear exactly once.
    const old = g.upgradePool().slice(0, 3), other = g.upgradePool()[3];
    g.upgradePool = () => [...old, other];
    const tight = g.levelChoices(3, old);
    assert.ok(tight.includes(other));
    assert.equal(new Set(tight.map(key)).size, 3);

    g.upgradePool = () => old;
    lv.roll();
    assert.equal(lv.rerollable, false);
    while (lv.busy()) gs.frame(1 / 60);
    const rolls = p.rerolls;
    press(gs, ['KeyR']);
    assert.equal(p.rerolls, rolls, 'keep the charge when every upgrade is already on screen');
  });
});

test('a new relic that pairs with a weapon already at the top completes its evolution', () => {
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    assert.equal(g.completesEvolution(relicCard('might')), 'excalibur');
    assert.equal(g.completesEvolution(relicCard('phoenix')), 'excalibur', 'the Phoenix Heart pairs with any');
    assert.equal(g.completesEvolution(relicCard('regen')), null, 'a relic of another weapon');
    sword(p).evolve();
    assert.equal(g.completesEvolution(relicCard('might')), null, 'nothing left to complete once evolved');
  });
});

test('a card that completes an evolution has the gold back; a NEW weapon the blue, a NEW relic the green', () => {
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.levelChoices = () => [relicCard('might'), { type: 'weapon', id: 'axe', level: 1, isNew: true }, relicCard('regen'), levelCard('sword', 8)];
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    assert.deepEqual(lv.backs, ['gold', 'weapon', 'relic', 'plain']);
    assert.deepEqual(lv.completes, ['excalibur', null, null, null]);
    assert.ok(Math.abs(cardsReadyAt(4) - 0.45) < 1e-9, 'four cards are up by 0.45 s');
    assert.equal(lv.readyAt, LEVELUP_DELAY, 'but none can be taken in its first moments');
    lv.draw(ctx, 480, 270, 0.6); // draws face up with its callout and LUCKY! (no throw)
  });
});

// CB-7 of the 22 November 2026 review: each card's note (audio.js flip, as big as its back) plays
// once as it turns face up, the lucky fourth card's run once a deal; a card drawn in place of one
// banished sounds as it turns in its turn, the lucky run not again.
test('each card sounds once as it turns face up; one drawn in place of a banished card sounds again', () => {
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.levelChoices = () => [relicCard('might'), { type: 'weapon', id: 'axe', level: 1, isNew: true }, relicCard('regen'), levelCard('sword', 8)];
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    assert.deepEqual(lv.heard, [false, false, false, false]);
    assert.equal(lv.luckyHeard, false);
    lv.draw(ctx, 480, 270, 0.12); // the first card has turned (0.05 s, then half its flip)
    assert.deepEqual(lv.heard, [true, false, false, false]);
    lv.draw(ctx, 480, 270, cardsReadyAt(4));
    assert.deepEqual(lv.heard, [true, true, true, true]);
    assert.equal(lv.luckyHeard, true, 'four cards: the lucky run, once');
    lv.draw(ctx, 480, 270, LEVELUP_DELAY);
    assert.ok(lv.banishCard(1), 'banished');
    assert.equal(lv.heard[1], false, 'its replacement sounds as it turns');
    lv.draw(ctx, 480, 270, 0.5);
    assert.equal(lv.heard[1], true);
    assert.equal(lv.luckyHeard, true);
  });
});

// Plays on until the level-up screen opens, after the beam's lead-in.
function openScreen(gs) {
  for (let f = 0; f < 30 && !gs.overlay; f++) gs.frame(1 / 60);
  assert.ok(gs.overlay instanceof LevelUpOverlay);
  return gs.overlay;
}
const gainLevel = (p) => p.addXp((p.xpNext - p.xp) / p.growth / 1.1 + 0.01);

// One frame with these keys pressed (and the mouse clicked, if given).
function press(gs, codes, mouse) {
  for (const c of codes) input.justDown.add(c);
  if (mouse) Object.assign(input.mouse, mouse, { clicked: true });
  gs.frame(1 / 60);
  input.endFrame();
}

// The cards taken, by index, as the screen takes them.
function picks(lv) {
  const picked = [], choose = lv.choose;
  lv.choose = function (i, a) {
    picked.push(i);
    return choose.call(this, i, a);
  };
  return picked;
}

test('in its first moments the focus moves (arrows, a number) but no card is taken, and a press then is dropped', () => {
  screen((g, gs, p) => {
    gainLevel(p);
    const lv = openScreen(gs), ui = gs.app.ui, picked = picks(lv);
    assert.ok(lv.t < 0.1, 'just opened');
    assert.equal(LEVELUP_DELAY, 0.75);
    const choices = lv.choices, rerolls = p.rerolls, banishes = p.banishes;
    press(gs, ['ArrowRight']);
    assert.equal(ui.focusId, 'c1', 'right moves the focus at once, the cards still flipping');
    press(gs, ['ArrowLeft']);
    assert.equal(ui.focusId, 'c0', 'and left back');
    press(gs, ['Digit3']);
    assert.equal(ui.focusId, 'c2', "a card's number only moves the focus there");
    press(gs, ['Enter']);
    press(gs, ['KeyR']);
    press(gs, ['KeyB']);
    assert.ok(lv.heldCard(2) && lv.busy());
    assert.equal(g.pendingLevels, 1, 'nothing taken');
    assert.equal(lv.choices, choices, 'no reroll');
    assert.equal(p.rerolls, rerolls);
    assert.equal(p.banishes, banishes, 'no banish');
    assert.equal(g.banished.size, 0);
    while (lv.t < LEVELUP_DELAY + 0.05) {
      gs.frame(1 / 60);
      assert.equal(g.pendingLevels, 1, `the early presses stay dropped at ${lv.t.toFixed(3)} s`);
    }
    assert.ok(!lv.heldCard(2) && !lv.busy());
    assert.equal(ui.focusId, 'c2', 'the focus kept');
    press(gs, ['Enter']);
    assert.deepEqual(picked, [2], 'Enter takes the card in focus once the moment is past');
    assert.equal(g.pendingLevels, 0);
  });
});

test('a critical level-up only suggests a drink that will actually work after a pick', () => {
  const oldDevice = input.device;
  try {
    screen((g, gs, p) => {
      gainLevel(p);
      const lv = openScreen(gs), drawn = new Set();
      const spy = new Proxy(ctx, { get(t, k) {
        return k === 'drawImage' ? img => drawn.add(img) : t[k];
      } });
      p.hp = 7;g.loot.seen = true;g.loot.potions = 1;
      for (const [device, key] of [['kb', 'C'], ['touch', 'Tap flask']]) {
        input.device = device;
        const prompt = textCanvas(`7 HP · ${key} to heal after picking`, '#9ee562');
        const visible = () => {
          drawn.clear();lv.draw(spy, 480, 270, 1);
          return drawn.has(prompt);
        };
        assert.ok(visible());
        g.loot.potions = 0;assert.ok(!visible());g.loot.potions = 1;
        p.potionMul = 0;assert.ok(!visible());p.potionMul = 1;
        g.loot.drinkAt = g.clock;assert.ok(!visible());g.loot.drinkAt = -100;
        p.hp = p.maxHp;assert.ok(!visible());p.hp = 7;
      }
    });
  } finally { input.device = oldDevice; }
});

test('touch gets a moment to steer after a pick, with immediate movement, healing and normal collision on return', () => {
  const oldDevice = input.device;
  try {
    for (const action of ['steer', 'potion', 'wait', 'keyboard']) screen((g, gs, p) => {
      input.device = action === 'keyboard' ? 'kb' : 'touch';
      gainLevel(p);
      const lv = openScreen(gs);
      while (lv.busy()) gs.frame(1 / 60);
      press(gs, ['Enter']);
      assert.equal(gs.overlay, null);
      const time = g.time;
      p.invuln = 0;
      if (action !== 'keyboard') {
        for (let i = 0; i < 10; i++) gs.frame(1 / 60);
        assert.equal(g.time, time, 'no combat while the finger returns');
        if (action === 'steer') input.bot.x = 1;
        if (action === 'potion') {
          p.hp = 9;g.loot.potions = 1;g.loot.seen = true;
          input.virtual.add('potion');
        }
        if (action === 'wait') for (let i = 0; i < 4; i++) gs.frame(1 / 60);
      }
      gs.frame(1 / 60);
      assert.ok(g.time > time, action);
      assert.equal(p.invuln, 0, 'no protection granted');
      if (action === 'steer') assert.ok(p.vx > 0);
      if (action === 'potion') { assert.equal(g.loot.potions, 0);assert.ok(p.hp > 9); }
    });
  } finally { input.device = oldDevice; }
});

test('Space (the ultimate) never picks a card, in its first moments or after; Enter does once it is up', () => {
  screen((g, gs, p) => {
    gainLevel(p);
    const lv = openScreen(gs);
    press(gs, ['Space']);
    while (lv.t < LEVELUP_DELAY + 0.1) press(gs, ['Space']);
    assert.equal(g.pendingLevels, 1, 'Space mashed all through picks nothing');
    press(gs, ['Enter']);
    assert.equal(g.pendingLevels, 0, 'Enter takes the focused card');
  });
});

test('in its first moments the mouse over a card, or a click or tap on it, focuses it and takes nothing', () => {
  screen((g, gs, p) => {
    gainLevel(p);
    const lv = openScreen(gs), ui = gs.app.ui, picked = picks(lv);
    gs.frame(1 / 60);
    const rect = (id) => ui.items.find((it) => it.id === id);
    assert.ok(rect('c1') && rect('c2'), 'the cards are there to focus, held as they are');
    const centre = (id) => ({ x: rect(id).x + rect(id).w / 2, y: rect(id).y + rect(id).h / 2 });
    Object.assign(input.mouse, centre('c2'), { moved: true });
    gs.frame(1 / 60);
    input.endFrame();
    assert.equal(ui.focusId, 'c2', 'the mouse over a card focuses it');
    press(gs, [], centre('c1'));
    assert.equal(ui.focusId, 'c1', 'a click focuses the card');
    assert.equal(g.pendingLevels, 1, 'and takes nothing');
    while (lv.t < LEVELUP_DELAY + 0.1) gs.frame(1 / 60);
    assert.equal(g.pendingLevels, 1, 'nor is it kept for later');
    press(gs, [], centre('c1'));
    assert.deepEqual(picked, [1], 'a click after it takes the card');
  });
});

test("the next screen of a chain, and a reroll, wait only for their flips: browsing on, presses dropped", () => {
  screen((g, gs, p) => {
    gainLevel(p);
    gainLevel(p);
    const lv = openScreen(gs), ui = gs.app.ui;
    assert.equal(g.pendingLevels, 2);
    assert.equal(chainStamp(lv.chain()), '×2', 'its first screen is stamped ×2');
    assert.equal(chainStamp({ at: 1, of: 1 }), '', 'a level alone has no stamp');
    while (lv.t < LEVELUP_DELAY + 0.05) gs.frame(1 / 60);
    press(gs, ['Digit1']);
    assert.equal(g.pendingLevels, 1, 'the first level taken');
    assert.ok(gs.overlay === lv, 'the next level on the same screen');
    assert.equal(chainStamp(lv.chain()), '2 of 2', 'the next says 2 of 2');
    assert.ok(Math.abs(lv.readyAt - cardsReadyAt(lv.choices.length)) < 1e-9, 'held for its flips alone');
    assert.ok(lv.heldCard(0));
    press(gs, ['ArrowRight']);
    assert.equal(ui.focusId, 'c1', 'the focus moves while they flip');
    press(gs, ['Enter']);
    assert.equal(g.pendingLevels, 1, 'a press during them is dropped');
    while (lv.t < lv.readyAt + 0.02) gs.frame(1 / 60);
    const rerolls = p.rerolls;
    press(gs, ['KeyR']);
    assert.equal(p.rerolls, rerolls - 1, 'R rerolls once it is up');
    assert.equal(chainStamp(lv.chain()), '2 of 2', 'a reroll is the same screen');
    assert.ok(Math.abs(lv.readyAt - cardsReadyAt(lv.choices.length)) < 1e-9 && lv.t < lv.readyAt, 'the new cards held for their flips');
    press(gs, ['KeyR']);
    assert.equal(p.rerolls, rerolls - 1, 'R again during them is dropped');
    while (lv.t < lv.readyAt + 0.02) gs.frame(1 / 60);
    press(gs, ['Enter']);
    assert.equal(g.pendingLevels, 0);
  });
});

test('while held the screen draws its cards greyed, the focus framed in grey, and no BANISH or REROLL to press', () => {
  screen((g, gs, p) => {
    gainLevel(p);
    const lv = openScreen(gs), ui = gs.app.ui;
    while (lv.t < 0.5) gs.frame(1 / 60);
    // (The world drains to grey the same way when the hero falls, so only the screen is watched.)
    let ops = [];
    const comp = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'globalCompositeOperation');
    const spy = { set(v) { ops.push(v); }, get() { return 'source-over'; }, configurable: true };
    Object.defineProperty(ctx, 'globalCompositeOperation', spy);
    try {
      lv.draw(ctx, 480, 270, 1 / 60);
      assert.equal(ops.filter((o) => o === 'saturation').length, lv.choices.length, 'each card drained of its colours');
      assert.ok(!ui.items.some((it) => it.id === 'banish' || it.id === 'reroll'), 'the buttons only drawn, greyed');
      while (lv.t < LEVELUP_DELAY + 0.05) gs.frame(1 / 60);
      ops = [];
      lv.draw(ctx, 480, 270, 1 / 60);
      assert.ok(!ops.includes('saturation'), 'past it, in their colours');
      assert.ok(ui.items.some((it) => it.id === 'banish') && ui.items.some((it) => it.id === 'reroll'), 'and the buttons are buttons');
    } finally {
      delete ctx.globalCompositeOperation;
      if (comp) Object.defineProperty(Object.getPrototypeOf(ctx), 'globalCompositeOperation', comp);
    }
  });
});

test('a milestone level (10, 25, 50, 100) has its stamp on the screen, once', () => {
  assert.deepEqual(MILESTONES, [10, 25, 50, 100]);
  screen((g, gs, p) => {
    p.level = 10;
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    lv.draw(ctx, 480, 270, 0.05);
    assert.ok(g.milestones.has(10), 'told on the screen');
    assert.equal(g.milestoneDue(10), false, 'once: the stinger never plays again for it');
    assert.equal(g.milestoneDue(11), false, 'not a milestone');
    assert.equal(g.milestoneDue(25), true);
  });
});

// The starter advertises how to evolve. Other pairings retain the original
// discovery rule and neither names an evolution before it is discovered.
const known = (evos) => ({ open: { ...openFor(before(), 'knight'), evos } });

test('only the starter can disclose its relic before an evolution has been made', () => {
  screen((g, gs, p) => {
    assert.equal(g.evoKnown('sword'), false);
    assert.deepEqual(g.evoState('sword'), { state: 'open', relic: 'might' });
    g.addWeapon('axe');
    g.open.relics.push('area');
    assert.deepEqual(g.evoState('axe'), { state: 'unknown' });
    toLevel(sword(p), 8);
    toLevel(p.weapons.find(w => w.id === 'axe'), 8);
    assert.equal(preview(g, relicCard('area')), undefined);
    g.levelChoices = () => [relicCard('might'), relicCard('area')];
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    assert.deepEqual(lv.completes, [UNTOLD, null], 'a gold back on area would give away the shared recipe');
    assert.deepEqual(lv.backs, ['gold', 'relic']);
    lv.draw(ctx, 480, 270, 0.6); // its hint drawn as a relic yet unknown (no throw)
    // A Phoenix Heart held evolves any: owned, known or not.
    g.addPassive('phoenix', 1);
    assert.deepEqual(g.evoState('sword'), { relic: 'phoenix', state: 'owned' });
  }, known([]));
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.levelChoices = () => [relicCard('might')];
    g.state = 'levelup';
    g.pendingLevels = 1;
    assert.deepEqual(new LevelUpOverlay(gs).completes, ['excalibur'], 'once known, told');
  }, known(['excalibur']));
});

test('a first evolution shows the next action without giving away its name', () => {
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.addPassive('might', 1);
    g.levelChoices = () => [levelCard('sword', 8), relicCard('phoenix')];
    g.state = 'levelup';
    g.pendingLevels = 1;
    const lv = new LevelUpOverlay(gs);
    assert.deepEqual(lv.completes, [UNTOLD, UNTOLD]);
    assert.deepEqual(lv.backs, ['gold', 'gold']);
    lv.draw(ctx, 480, 270, 0.6); // drawn face up with the chest prompt
  }, known([]));
  screen((g, gs, p) => {
    toLevel(sword(p), 8);
    g.addPassive('might', 1);
    g.levelChoices = () => [levelCard('sword', 8)];
    g.state = 'levelup';
    g.pendingLevels = 1;
    assert.deepEqual(new LevelUpOverlay(gs).completes, ['excalibur'], 'once known, named');
  }, known(['excalibur']));
});

test('a known evolution says its relic is owned, may come, or is blocked this run', () => {
  screen((g, gs, p) => {
    assert.deepEqual(g.evoState('sword'), { relic: 'might', state: 'open' });
    g.addWeapon('axe');
    assert.deepEqual(g.evoState('axe'), { relic: 'area', state: 'locked' }, "Giant's Belt not yet opened");
    g.banish({ type: 'passive', id: 'might' });
    assert.deepEqual(g.evoState('sword'), { relic: 'might', state: 'banished' });
    g.banished.clear();
    g.maxRelics = 1;
    g.addPassive('armor', 1);
    assert.deepEqual(g.evoState('sword'), { relic: 'might', state: 'full' });
    g.maxRelics = 6;
    g.addPassive('might', 1);
    assert.deepEqual(g.evoState('sword'), { relic: 'might', state: 'owned' });
    // The pause screen shows them after each weapon (no throw).
    g.state = 'paused';
    gs.app.ui.lockT = 0;
    new PauseOverlay(gs).draw(ctx, 480, 270, 0.1);
  }, known(['excalibur', 'whirlwind']));
  // With no profile's open (the tests, the bots) every evolution is known.
  screen((g) => assert.equal(g.evoKnown('sword'), true));
});

test('the hero\'s own signature weighs 6, and a new relic that partners a weapon he holds two and a half times its weight', () => {
  screen((g, gs, p) => {
    const pool = g.upgradePool(), of = (type, id) => pool.find((c) => c.type === type && c.id === id);
    assert.equal(of('weapon', 'sword').weight, CARD_WEIGHT.signature);
    assert.equal(of('weapon', 'axe').weight, CARD_WEIGHT.fresh);
    assert.ok(Math.abs(of('passive', 'might').weight - (PASSIVES.might.weight || 1) * CARD_WEIGHT.freshRelic * CARD_WEIGHT.partner) < 1e-9, 'the Longsword\'s partner');
    assert.ok(Math.abs(of('passive', 'regen').weight - (PASSIVES.regen.weight || 1) * CARD_WEIGHT.freshRelic) < 1e-9, 'a relic of no weapon he holds');
    sword(p).evolve();
    assert.ok(Math.abs(g.upgradePool().find((c) => c.id === 'might').weight - (PASSIVES.might.weight || 1) * CARD_WEIGHT.freshRelic) < 1e-9, 'evolved: no partner more');
  });
});

test('after two level-up screens without his signature the next offers it, and a reroll is the same screen', () => {
  screen((g, gs, p) => {
    assert.equal(SIGNATURE_PITY, 2);
    g.drawUpgrades = (n, pool) => pool.filter((c) => c.id !== 'sword').slice(0, n); // a draw that never takes it
    const has = (cards) => cards.some((c) => c.id === 'sword');
    g.pendingLevels = 1;
    p.level = 2;
    assert.ok(!has(g.levelChoices(3)));
    p.level = 3;
    assert.ok(!has(g.levelChoices(3)));
    assert.ok(!has(g.levelChoices(3)), 'a reroll of the second screen is still the second');
    p.level = 4;
    const third = g.levelChoices(3);
    assert.ok(has(third), 'the third screen offers it for certain');
    assert.equal(third.length, 3);
    assert.ok(has(g.levelChoices(3)), 'and its reroll too');
    p.level = 5;
    assert.ok(!has(g.levelChoices(3)), 'then the count starts over');
  });
});

test('an upgrade card says its change in numbers, as this hero has it', () => {
  screen((g, gs, p) => {
    assert.equal(cardChange(g, levelCard('sword', 3)), 'Damage 42 → {44} (+5%)');
    assert.equal(cardChange(g, relicCard('might')), 'Damage 100% → {110%}', 'same baseline as hero selection');
    assert.equal(cardChange(g, relicCard('regen')), 'HP/sec 0.3 → {0.75}', "the Knight's regeneration half again (0.75)");
    assert.equal(cardChange(g, relicCard('phoenix')), null, 'nothing to measure');
    assert.equal(cardChange(g, { type: 'weapon', id: 'axe', level: 1, isNew: true }), null, 'a NEW weapon');
    assert.equal(cardChange(g, g.filler('bless')), null, 'a filler');
    assert.equal(p.passives.size, 0, 'and nothing is changed');
  });
});

// The review's D7 (27 October 2026): "Synergy: <perk>" in the hero's colour, only where his perk
// multiplies what the card gives.
test("a card the hero's perk makes count for more says so, in his colour", () => {
  screen((g) => {
    assert.deepEqual(cardSynergy(g, relicCard('regen')), { text: 'Synergy: Bulwark', color: g.player.hero.color }, "the Knight's regeneration half again");
    assert.equal(cardSynergy(g, relicCard('might')), null);
    assert.equal(cardSynergy(g, relicCard('fang')), null, 'no heal of his own multiplied');
    assert.equal(cardSynergy(g, g.filler('heal')), null);
    assert.equal(cardSynergy(g, levelCard('sword', 3)), null, 'nor a weapon');
  });
  screen((g) => {
    for (const c of [relicCard('regen'), relicCard('fang'), g.filler('heal')]) assert.equal(cardSynergy(g, c)?.text, 'Synergy: Devotion', c.id || c.type);
    assert.equal(cardSynergy(g, relicCard('hunter')), null);
  }, { hero: 'paladin' });
  screen((g) => assert.equal(cardSynergy(g, relicCard('hunter'))?.text, 'Synergy: Inquisition'), { hero: 'witchhunter' });
  screen((g) => assert.equal(cardSynergy(g, relicCard('torc'))?.text, 'Synergy: Bloodrage'), { hero: 'berserker' });
  // A plain stat only starts higher: no synergy for the Ranger's might.
  screen((g) => assert.equal(cardSynergy(g, relicCard('might')), null), { hero: 'archer' });
});
