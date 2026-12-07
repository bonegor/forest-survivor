// What a boss's kit (bosses.js), his map's own mechanic (boss-mechanics.js) and his touch
// (enemies.js) share. It imports neither of them, so each can import it.

// A boss's telegraphed blow lands only while that same boss stands. Once it falls, its body
// goes back to the pool and may come out again as another monster, with a new id.
export const still = (e, id) => !e.dead && e.id === id;

// How much harder a boss hits as the night goes on: 0.6 of the night's own growth (Game.dmgScale),
// times the run's boss power (Game.bossPower). His touch (Enemy.update) and his warned blows alike,
// so a warned slam late in the night never hurts less than a stray bolt.
export const bossGrowth = (g) => (1 + (g.dmgScale - 1) * 0.6) * g.bossPower;
export const bossDamage = (g, damage) => damage * bossGrowth(g);

// How many times longer than Elite's a boss's warned blow is warned: as much longer as the hero
// walks slower (the difficulty's pace, data/difficulty.js), so he has as many steps to get out of
// the red on every difficulty, Elite's being the tuned ones. Elite, Ranked and Nightmare have no
// pace: exactly 1. From the difficulty, not g.move, which tests and tools set as they like. The
// boss's hold and pose stretch with it; his cooldowns, damage and reach do not.
export const warnSlow = (g) => 1 / (g.diff?.pace ?? 1);
