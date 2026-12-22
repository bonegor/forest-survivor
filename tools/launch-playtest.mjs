// Matched openings on the real game clock. Every run passes through
// applyRun in headless.mjs. These are deterministic stress tests, not an
// estimate of the difficulty a human player experiences.
// node tools/launch-playtest.mjs [unlimited|dungeon|elite|campaign|opening|recruit|outfit] [jobs]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { HERO_ORDER, LADDER, FEAT, UPGRADES, decodeState, defaultProfile, openEverything, sanitizeProfile, villageTrade, gearRevision } from '../public/js/shared/profile.js';
import { villageShelf } from '../public/js/shared/trade.js';
import { canEquipItem, SLOTS } from '../public/js/shared/items.js';
import { setPriority } from './priority.mjs';

const early = { might: 2, vitality: 2, armor: 2, recovery: 2, arsenal: 1, reliquary: 1, haste: 1, swiftness: 1 };
const mid = { arsenal: 2, reliquary: 3, might: 7, armor: 4, vitality: 6, recovery: 10, haste: 3, swiftness: 3 };
const max = Object.fromEntries(UPGRADES.map(u => [u.id, u.max]));
const profiles = { early, mid, ready: { ...mid, revival: 1, echo: 1 }, max };
const pair = ['tactician', 'autopilot'];

function schedule(suite) {
  const games = [];
  function add(mode, heroes, bots, tier, cap, seeds, diff = 'hard', map) {
    for (const bot of bots) for (const seed of seeds) for (const hero of heroes) {
      games.push({ mode, hero, bot, tier, max: cap, seed, diff, map });
    }
  }
  switch (suite) {
    case 'outfit': {
      // The first and last lands play very differently on Elite. Compare
      // identical Armory ranks with and without a single village outfit.
      const party = ['knight', 'archer', 'arcanist'];
      for (let seed = 9191; seed < 9215; seed++) {
        for (const tier of ['bare', 'outfit']) add('s15', party, ['tactician'], tier, 1250, [seed], 'hard', 'hell');
      }
      break;
    }
    case 'recruit': {
      // Replay the very first opportunity to pick Ylva with the exact earned
      // upgrades and unlocks. Each of the 72 games gets a fresh copy.
      const { rows } = JSON.parse(readFileSync('tools/out/launch-route-718.json', 'utf8'));
      const save = rows.find(row => row.unlocked.includes('hero:berserker'))?.save;
      if (!save) throw new Error('Run node tools/launch-route.mjs 718 first');
      add('s15', ['berserker', 'knight', 'archer'], ['tactician'], 'recruit', 1250,
        Array.from({ length: 24 }, (_, i) => 9191 + i), 'easy', 'desert');
      for (const job of games) job.save = save;
      break;
    }
    case 'unlimited':
      add('ranked', LADDER, pair, 'mid', 180, [1115, 2601, 6621]);
      add('ranked', LADDER, pair, 'max', 300, [1115, 2601, 6621]);
      add('ranked', HERO_ORDER, pair, 'mid', 130, [1591, 2929, 8007]);
      break;
    case 'dungeon':
      for (const tier of ['mid', 'ready', 'max']) {
        add('dungeon', LADDER, ['tactician'], tier, 95, Array.from({ length: 24 }, (_, i) => 9191 + i));
      }
      break;
    case 'elite':
      for (const tier of ['mid', 'max']) {
        for (const mode of ['s15', 'dungeon']) {
          add(mode, LADDER, pair, tier, 150, [1115, 2601, 6621], 'hard', mode === 's15' ? 'desert' : undefined);
        }
      }
      break;
    case 'opening':
      add('s15', HERO_ORDER, ['autopilot', 'tactician'], 'early', 1200, [127, 517, 991], 'easy');
      break;
    case 'campaign':
      for (const map of ['desert', 'frozen', 'meadow', 'forest', 'hell']) {
        add('s15', HERO_ORDER.slice(0, 3), ['tactician'], 'mid', 1300, [127, 517, 991], 'easy', map);
      }
      for (const diff of ['easy', 'medium', 'hard']) {
        add('dungeon', LADDER, ['autopilot'], 'mid', 1300, [127, 517, 991], diff);
      }
      break;
    default: throw new Error('Expected unlimited, dungeon, elite, opening, campaign, recruit or outfit');
  }
  return games;
}

function profileFor(tier, hero) {
  let p = defaultProfile();
  if (tier !== 'early') {
    p.heroes = [...LADDER];
    p.feats.knight = FEAT.survivalHard;
    for (const id of LADDER) p.feats[id] = (p.feats[id] || 0) | FEAT.dungeon;
    openEverything(p);
  }
  if (!p.heroes.includes(hero)) p.heroes.push(hero);
  p.runs = tier === 'early' ? 6 : 24;
  if (tier === 'bare' || tier === 'outfit') {
    // Both begin with the same bank, an earlier 15-minute best and
    // every Armory rank. No legendary gear, rerolls or hand-picked stats.
    p.best.time = 900;
    p.up = { ...max };
    const wares = villageShelf(p).filter(w => canEquipItem(w.item, hero));
    p.gold = wares.reduce((sum, w) => sum + w.price, 0);
    if (tier === 'bare') return p;
    for (const w of wares) {
      const sale = villageTrade(p, { action: 'buy', hero, cell: w.kind, to: 'wear', expected: w.item,
        expectedCost: w.price, expectedGearRev: gearRevision(p, hero) });
      if (!sale.ok) throw new Error(sale.error);
      p = sale.profile;
    }
    if (p.gold || SLOTS.some(id => !p.gear[hero]?.[id])) throw new Error('Incomplete outfit for ' + hero);
  } else p.up = { ...profiles[tier] };
  return p;
}

function summarize(rows) {
  const group = Object.groupBy(rows, r => [r.mode, r.map || '-', r.diff, r.tier === 'recruit' ? r.hero : r.map === 'hell' ? r.tier + ' ' + r.hero : r.tier, r.cap].join(' '));
  for (const [label, games] of Object.entries(group)) {
    const times = games.map(g => g.time).sort((a, b) => a - b);
    const mid = Math.floor(times.length / 2);
    const median = (times[mid] + times[Math.floor((times.length - 1) / 2)]) / 2;
    const early = games.filter(g => g.outcome === 'dead' && g.time < 60).length;
    const wins = games.filter(g => g.outcome === 'win').length;
    const capped = games.filter(g => g.outcome === 'alive').length;
    console.log(`${label} | ${early}/${games.length} deaths before 60s | median ${median.toFixed(1)}s | ${wins} wins | ${capped} at time cap`);
  }
}

setPriority();
if (isMainThread) {
  const [suite = 'unlimited', count = '3'] = process.argv.slice(2);
  if (!/^(?:[1-9]|1[0-6])$/.test(count)) throw new Error('Expected 1 to 16 jobs');
  const games = schedule(suite), rows = [];
  console.log(`Starting ${games.length} games, ${count} workers`);
  let next = 0, completed = 0;
  await Promise.all(Array.from({ length: Number(count) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url));
    const assign = () => {
      if (next === games.length) return worker.terminate().then(resolve, reject);
      worker.postMessage({ job: games[next], index: next++ });
    };
    worker.on('error', reject);
    worker.on('message', ({ index, row }) => {
      rows[index] = row;
      if (++completed % 10 === 0) console.log(completed, '/', games.length);
      assign();
    });
    assign();
  })));
  summarize(rows);
  mkdirSync('tools/out', { recursive: true });
  writeFileSync('tools/out/launch-' + suite + '.json', JSON.stringify(rows, null, 2) + '\n');
} else {
  const { playGame } = await import('./headless.mjs');
  parentPort.on('message', ({ job, index }) => {
    const { tier, save, ...options } = job;
    const profile = save ? sanitizeProfile(decodeState(save)) : profileFor(tier, job.hero);
    if (!profile.heroes.includes(job.hero)) throw new Error('Unrecruited ' + job.hero);
    const { report, ms, ...result } = playGame({ ...options, profile, hz: 60,
      pick: job.bot === 'tactician' ? 'tactical' : 'build' });
    parentPort.postMessage({ index, row: { ...result, bot: job.bot, tier, cap: job.max } });
  });
}
