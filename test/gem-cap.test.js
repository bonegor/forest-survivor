// At most 380 soul gems lie about. Past that, a new gem takes over the XP of the one lying farthest
// from the hero, so the XP comes to where he fights and never piles up in a gem he left far behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const mod = (file) => import(pathToFileURL(root + file).href);
await mod('tools/headless.mjs');
const { Game } = await mod('public/js/game/game.js');
const { Driver } = await mod('public/js/bots/driver.js');
const { input } = await mod('public/js/engine/input.js');
const { mulberry32 } = await mod('public/js/engine/util.js');
const P = await mod('public/js/shared/profile.js');

const liveGems = (g) => g.pickups.filter((pk) => pk.kind === 'gem' && !pk.dead);
const sum = (gems) => gems.reduce((s, pk) => s + pk.value, 0);
// The gem sizes of pickups.js: gold from 100 XP, red from 25, green from 5.
const rankOf = (v) => (v >= 100 ? 3 : v >= 25 ? 2 : v >= 5 ? 1 : 0);

// A seeded run, on Veteran unless o.diff says ('hard', Elite: a Nightmare needs it); `xp` counts
// what the gems dropped and what the hero picked up.
function play(o, fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(o.seed);
  try {
    const g = new Game({ hero: o.hero, mode: 's15', diff: o.diff || 'medium', nightmare: !!o.nightmare, meta: P.metaBonuses(P.sanitizeProfile({ up: o.up || {} })), settings: { numbers: false }, crypts: false });
    const xp = { dropped: 0, collected: 0 };
    const drop = g.dropGem, add = g.player.addXp;
    g.dropGem = function (x, y, v) {
      xp.dropped += v;
      return drop.call(this, x, y, v);
    };
    g.player.addXp = function (v) {
      xp.collected += v;
      return add.call(this, v);
    };
    const d = o.bot ? new Driver(g, { bot: o.bot, rng: mulberry32(Math.imul(o.seed, 0x9e3779b1) ^ 0x5bd1e995) }) : null;
    return fn(g, g.player, xp, d);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

test("past the cap, the farthest gem's XP drops where the hero fights", () =>
  play({ hero: 'knight', seed: 3 }, (g, p, xp) => {
    g.spawner.update = () => {};
    p.devGod = true;
    p.weapons.length = 0;
    g.pickups.length = 0;
    // 400 one-XP gems in a row 1500 px and more east of him, each new one farther out.
    for (let i = 0; i < 400; i++) g.dropGem(p.x + 1500 + i * 4, p.y, 1);
    let gems = liveGems(g);
    assert.equal(gems.length, 380, 'no more than 380 lie about');
    assert.equal(sum(gems), 400, 'and not one XP is lost');
    const dist = (pk) => Math.hypot(pk.x - p.x, pk.y - p.y);
    const far = gems.reduce((a, b) => (dist(b) > dist(a) ? b : a));
    assert.ok(far.value > 1, 'the farthest has taken over the XP of those beyond it');
    // A skeleton slain at his side.
    const e = g.spawnEnemy('skeleton', p.x + 20, p.y, { instant: true });
    g.killEnemy(e);
    gems = liveGems(g);
    assert.equal(gems.length, 380);
    assert.ok(!gems.includes(far), 'the farthest gem is gone');
    const near = gems.filter((pk) => dist(pk) < 80);
    assert.equal(near.length, 1, 'one gem by the hero');
    const [gem] = near;
    assert.equal(gem.value, far.value + e.xp, 'holding its XP and the kill’s');
    assert.equal(gem.rank, rankOf(gem.value), 'shown as the gem its XP makes it');
    assert.equal(sum(gems), 400 + e.xp);
    // His magnet takes it as before...
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    assert.ok(gem.dead && xp.collected === gem.value, `picked up (${xp.collected} XP)`);
    // ...and a Scroll of Gathering still brings in every gem, however far.
    g.magnetAll = 2.5;
    for (let i = 0; i < 8 * 60; i++) g.update(1 / 60);
    assert.equal(liveGems(g).length, 0, 'every gem gathered');
    assert.equal(xp.collected, 400 + e.xp, 'and with them all the XP');
  }));

// Two seeded bot nights of a Nightmare past the cap: the gems' invariants hold through real kills,
// level-ups, pulled gems and drops moved out of walls. The ground starts at the cap, 380 one-XP
// gems strewn 600 px and more around the hero, so the drops fold from the first kill on. The hero
// can't fall (devGod), so only the gems are on trial. A large burst can legitimately make a rich
// gem that is collected seconds later; hoarding means XP stays in an old distant gem instead of
// following the current drops. Each night plays SOAK seconds; GEM_SOAK=240 makes it four minutes.
const SOAK = Number(process.env.GEM_SOAK) || 30;
test('a Nightmare played past the cap: no XP lost, never over 380 gems lying, no gem hoarding', () => {
  for (const o of [{ hero: 'knight', bot: 'autopilot', seed: 2 }, { hero: 'necromancer', bot: 'gems', seed: 1 }]) {
    // The Armory full, so the hero kills fast enough on Elite to keep the gems coming.
    const up = Object.fromEntries(P.UPGRADES.map((u) => [u.id, u.max]));
    play({ ...o, diff: 'hard', nightmare: true, up }, (g, p, xp, d) => {
      assert.equal(g.nightmare, true, 'a Nightmare (Elite only)');
      p.devGod = true;
      for (let i = 0; i < 380; i++) g.dropGem(p.x + (600 + i * 2.5) * Math.cos(i * 2.4), p.y + (600 + i * 2.5) * Math.sin(i * 2.4), 1);
      assert.equal(liveGems(g).length, 380, 'the ground at the cap');
      let folds = 0, most = 0;
      const drop = g.dropGem;
      g.dropGem = function (x, y, v) {
        const gems = liveGems(this), dist = pk => (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
        const far = gems.length >= 380 ? gems.filter(pk => !pk.pulled).reduce((a, b) => !a || dist(b) > dist(a) ? b : a, null) : null;
        const expected = v + (far?.value || 0);
        drop.call(this, x, y, v);
        if (far) {
          folds++;
          const fresh = this.pickups.at(-1);
          assert.ok(far.dead, `${o.hero}: a fold retires the distant XP owner`);
          assert.ok(fresh !== far && !fresh.dead && fresh.kind === 'gem', `${o.hero}: XP moves into a new gem`);
          assert.equal(fresh.value, expected, `${o.hero}: the new drop holds all folded XP`);
          // Topology may move a drop out of a wall; ordinary floor drops must
          // appear exactly at this kill, never remain behind at the old gem.
          if (!this.world.free || this.world.free(x, y)) {
            assert.equal(fresh.x, x, `${o.hero}: folded XP follows the current drop x`);
            assert.equal(fresh.y, y, `${o.hero}: folded XP follows the current drop y`);
          }
          assert.equal(fresh.rank, rankOf(expected), `${o.hero}: folded XP has the right visible gem tier`);
        }
      };
      for (let t = 1; t <= SOAK; t++) {
        d.run(t - g.time);
        const gems = liveGems(g);
        most = Math.max(most, gems.filter((pk) => !pk.pulled).length);
      }
      assert.ok(folds > 0, `${o.hero}: drops folded past the cap`);
      assert.ok(most <= 380, `${o.hero}: at most 380 gems lay about unpulled (${most})`);
      assert.ok(Math.abs(xp.collected + sum(liveGems(g)) - xp.dropped) < 1e-6 * xp.dropped, `${o.hero}: no XP is lost: picked up or still lying about`);
    });
  }
});
