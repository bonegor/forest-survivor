// Paired Normal Sunscorch openings. Run with node tools/sun-seal-playtest.mjs [count] [firstSeed] [--first-run].
// The same gem seeker chooses the same way in both runs. Only its steering
// while a sun is up changes. Even the control can light a sun by accident.
import { playGame } from './headless.mjs';
import { botFrom } from '../public/js/bots/strategies.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { CHEST_SETTLE } from '../public/js/game/pickups.js';
import { STRONGBOX } from '../public/js/ui/gamescreen.js';

const count = Number(process.argv[2] ?? 24), first = Number(process.argv[3] ?? 83);
if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(first)) throw new Error('Expected a positive run count and an integer seed');
const firstRun = process.argv.includes('--first-run');
const max = firstRun ? 302 : 345;
const fresh = defaultProfile();
const trained = {
  ...defaultProfile(), runs: 20, deaths: 20, bt: { knight: 276 },
  best: { level: 23, time: 276, gold: 124, kills: 726 }, effort: 23000, kills: 6200,
  up: { might: 3, armor: 3, recovery: 3, vitality: 3, haste: 2, swiftness: 2, arsenal: 2, reliquary: 2 },
};

function opening(profile, seed, follow) {
  const gems = botFrom('gems'), completed = new Set();
  let camp = firstRun;
  function bot(v) {
    if (firstRun) {
      const g = v.g, p = g.player;
      // GameScreen places this by camp. Walk to it and open it as usual.
      if (camp) {
        camp = false;
        const at = g.world.freeSpot(p.x + STRONGBOX.dx, p.y + STRONGBOX.dy);
        g.addPickup('chest', at.x, at.y, 0, { kind: 'elite', pop: false, t: 0 }).age = CHEST_SETTLE;
      }
      if (g.loot.potions && p.hp < p.maxHp * 0.42) g.loot.drink();
    }
    const action = gems.tick(v);
    const s = v.g.world.seals;
    if (!s?.sites) return action;
    if (s.count === 3) completed.add(s.next);
    const goal = follow && s.nearest(v.me);
    if (!goal) return action;
    const dx = goal.x - v.me.x, dy = goal.y - v.me.y, d = Math.hypot(dx, dy) || 1;
    return { ...action, x: dx / d, y: dy / d };
  }
  const run = playGame({ bot, hero: 'knight', mode: 's15', map: 'desert', diff: 'easy', profile, seed, max });
  return { time: run.time, boss: run.bossLog.length > 0, alive: run.outcome === 'alive', completed: completed.size };
}

for (const [name, profile] of Object.entries(firstRun ? { fresh } : { fresh, trained })) {
  const pairs = [];
  for (let i = 0; i < count; i++) {
    const seed = first + i;
    pairs.push({ seed, gems: opening(profile, seed, false), suns: opening(profile, seed, true) });
  }
  for (const strategy of ['gems', 'suns']) {
    const runs = pairs.map(p => p[strategy]).sort((a, b) => a.time - b.time);
    const median = (runs[Math.floor(count / 2)].time + runs[Math.floor((count - 1) / 2)].time) / 2;
    console.log(JSON.stringify({ profile: name, strategy, first, count, cap: max, median: +median.toFixed(2),
      bossArrivals: runs.filter(r => r.boss).length, aliveAtCap: runs.filter(r => r.alive).length,
      setsCompleted: runs.reduce((n, r) => n + r.completed, 0) }));
  }
}
