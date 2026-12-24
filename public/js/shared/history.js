// Learning from a run: the results of a fall tell its last moments, the blows of its last RECENT s
// by who struck them (lastMoments, from Player.recent), and the Records' HISTORY keeps the last
// HISTORY_MOST runs (recordRun), a few short fields each, in this browser's localStorage alone
// (HISTORY_KEY: a convenience of its own, never a cookie, and never the settings, which a run writes
// at most once). Where localStorage can't be used, there is no history.
import { DEMO, RELEASE } from '../engine/build.js';
import { DEBUG_FLAG } from '../engine/debugflag.js';
import { FUSION_IDS } from '../data/fusions.js';
import { MONTHS, fmtClock } from '../engine/util.js';

// The demo and the debug address keep their history and fusions apart from the full game's, as they
// keep their saves (engine/storage.js, whose DEBUG is this same test of the address).
const DEBUG = !RELEASE && !DEMO && !!globalThis.location && new URLSearchParams(globalThis.location.search).has(DEBUG_FLAG);

export const RECENT = 5;
export const HISTORY_MOST = 10;

// The blows of the last span s before now (recent: [{ t, who, dmg }]), by who struck them, the
// hardest first: [{ who, n, dmg }], three at most.
export function lastMoments(recent, now, span = RECENT) {
  const by = new Map();
  for (const b of recent) {
    if (b.t < now - span) continue;
    const e = by.get(b.who) || { who: b.who, n: 0, dmg: 0 };
    e.n++;
    e.dmg += b.dmg;
    by.set(b.who, e);
  }
  return [...by.values()].sort((a, b) => b.dmg - a.dmg).slice(0, 3);
}

// The results' line of them: "Last 5 s: 3× Death Knight 210 · 1× Cultist's bolt 40".
export const momentsLine = (moments) => `Last ${RECENT} s: ${moments.map((m) => `${m.n}× ${m.who} ${Math.round(m.dmg)}`).join(' · ')}`;

export const HISTORY_KEY = DEMO ? 'fs_demo_history' : DEBUG ? 'fs_dhistory' : 'fs_history';
export function loadHistory() {
  try {
    const list = JSON.parse(globalThis.localStorage?.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(list) ? list.filter((e) => e && typeof e.d === 'string' && typeof e.h === 'string').slice(0, HISTORY_MOST) : [];
  } catch {
    return [];
  }
}
export function saveHistory(list) {
  try {
    globalThis.localStorage?.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    /* a full or blocked storage keeps no history */
  }
}

// The fusions this browser has seen made: a recipe is named only once a run has made it, as an
// evolution's relic is, and the save's cookie has no room for it, so it is kept here alone
// (FUSIONS_KEY), as the history is. Where localStorage can't be used they are known for the page's
// life only. Read once, then kept (knownFusions); forgotten with the save they were made in
// (clearFusions, at an erase or a save loaded from a file). A save file carries them along
// (engine/storage.js exportSave), and loading it puts the file's own back (keepFusions).
export const FUSIONS_KEY = DEMO ? 'fs_demo_fusions' : DEBUG ? 'fs_dfusions' : 'fs_fusions';
let fusionsMade = null;
export function knownFusions() {
  if (fusionsMade) return fusionsMade;
  let list = [];
  try {
    list = JSON.parse(globalThis.localStorage?.getItem(FUSIONS_KEY) || '[]');
  } catch {
    list = [];
  }
  fusionsMade = Array.isArray(list) ? FUSION_IDS.filter((id) => list.includes(id)) : [];
  return fusionsMade;
}
// A run ended with these evolutions (Game.result evos): the fusions among them not known before are
// kept, and returned.
export function recordFusions(evos) {
  const known = knownFusions(), fresh = FUSION_IDS.filter((id) => Array.isArray(evos) && evos.includes(id) && !known.includes(id));
  if (!fresh.length) return [];
  fusionsMade = [...known, ...fresh];
  try {
    globalThis.localStorage?.setItem(FUSIONS_KEY, JSON.stringify(fusionsMade));
  } catch {
    /* a full or blocked storage keeps them for the page only */
  }
  return fresh;
}
// The fusions a loaded save file lists, in place of this browser's: only ids the game knows, so a
// file from elsewhere names no recipe that is not one.
export function keepFusions(list) {
  fusionsMade = Array.isArray(list) ? FUSION_IDS.filter((id) => list.includes(id)) : [];
  try {
    if (fusionsMade.length) globalThis.localStorage?.setItem(FUSIONS_KEY, JSON.stringify(fusionsMade));
    else globalThis.localStorage?.removeItem(FUSIONS_KEY);
  } catch {
    /* a full or blocked storage keeps them for the page only */
  }
  return fusionsMade;
}
export function clearFusions() {
  fusionsMade = [];
  try {
    globalThis.localStorage?.removeItem(FUSIONS_KEY);
  } catch {
    /* a blocked storage kept none */
  }
}

// The hero of the latest run kept, if the save still has him (owned: profile.heroes), else null:
// the hero chosen when a session begins (main.js boot).
export const lastHero = (list, owned) => (Array.isArray(list) && owned.includes(list[0]?.h) ? list[0].h : null);

// A run ended (res: Game.result): first of the list (a copy), the oldest let go past HISTORY_MOST.
export function recordRun(list, res, now = Date.now()) {
  // The day as the player's own calendar has it, not UTC's: an evening's run is today's.
  const day = new Date(now), d = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const entry = {
    d, h: res.hero, m: res.mode === 's15' ? res.map || 'forest' : res.mode,
    t: Math.floor(res.time || 0), v: res.victory ? 1 : 0, k: res.kills || 0, l: res.level || 1,
    x: res.died ? res.stats?.killedBy || res.killedBy || '' : '', o: (res.oaths || []).length,
  };
  return [entry, ...(Array.isArray(list) ? list : [])].slice(0, HISTORY_MOST);
}

// A history row as the Records' HISTORY shows it: [what, how] ("21 Nov · Sir Aldric · The
// Frostfell · 12:41", "slain by a Death Knight").
export function historyRow(e, heroName, placeName) {
  const day = `${+e.d.slice(8, 10)} ${MONTHS[+e.d.slice(5, 7) - 1]}`;
  const how = e.v ? 'won' : e.x ? `slain by ${e.x}` : 'left';
  return [`${day} · ${heroName} · ${placeName} · ${fmtClock(e.t)}`, `${how} · Lv ${e.l} · ${e.k} kills`];
}
