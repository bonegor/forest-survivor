// Player profile persistence, in one of two places under the same rules (shared/profile.js):
//  - 'local': saveBox, the browser's localStorage (a cookie only where the browser refuses
//    localStorage), or a desktop shell's file. The static copy on GitHub Pages (build.js STATIC), a
//    release build (build.js RELEASE, the itch.io zip), the demo and a desktop shell always keep the
//    save here, and never ask for a server.
//  - 'server': the local Node server (server.js), when it serves the game, keeps the profile in an
//    encrypted, HttpOnly cookie behind /api/*.
// Either way, a save that exists but can't be read is flagged in store.unreadable so the title
// screen can offer a fresh start, and one a newer build of the game wrote is left untouched
// (store.newerSave). Settings always live in the browser's storage. A run is never saved: progress
// is kept only when it ends (death, Quit Run, or victory), through submitRun.
//
// The debug address (?DEBUG_FLAG, an unlisted token; an unlisted folder forwards there) opens every hero and mode, in a save of its
// own (in the browser even where the server is), so nothing played there touches the real one.
// Never in a release.

import * as P from '../shared/profile.js';
import { supportsTradeReport } from '../shared/trade.js';
import { clearFusions, keepFusions, knownFusions } from '../shared/history.js';
import { DEBUG_FLAG } from './debugflag.js';
import { RELEASE, DEMO, STATIC } from './build.js';
import { CLASSIC_MUSIC, WATCHFIRE_MUSIC, DEFAULT_MUSIC, normalizeMusicTracks } from './combat-music.js';
import { MAX_CLAIMS, partitionRunSpoils, sealedFinds, validRunId } from '../shared/spoils.js';

// The same test as shared/history.js makes for its keys.
export const DEBUG = !RELEASE && !DEMO && !!globalThis.location && new URLSearchParams(globalThis.location.search).has(DEBUG_FLAG);
// A demo can share a browser origin with the full game without reading,
// changing, or migrating its profile, settings, pending loot, or NEW marks.
const LOCAL_PROFILE = DEMO ? 'fs_demo_profile' : DEBUG ? 'fs_dprofile' : 'fs_lprofile';
// The report of a run being saved (settleRun), kept until its spoils are revealed; and one parked
// beside it while that one waits, saved after it (stow).
const RUN_OUTBOX = DEMO ? 'fs_demo_spoils' : DEBUG ? 'fs_dspoils' : 'fs_spoils';
const RUN_PARKED = DEMO ? 'fs_demo_parked' : DEBUG ? 'fs_dparked' : 'fs_parked';
const REPORTS = [RUN_OUTBOX, RUN_PARKED];
// Said while the save is one a newer build of the game wrote (store.newerSave), in full and in short,
// with the way to the newer build for the store's mode: a reload of the page, the game server
// updated or, in the Windows build (which has no page to reload), the game itself.
export const NEWER = 'This save is from a newer version of the game';
export const NEWER_SHORT = 'Save from a newer version';
export const newerFix = (mode) => (mode === 'server' ? 'Update the game server' : globalThis.forestDesktop ? 'Update the game' : 'Reload the page');
// Said when a change could not be saved and trying again may help.
const SAVE_FAILED = 'Could not save. Try again.';
let queuedProfileWrite = Promise.resolve();

export async function withProfileLock(callback) {
  let entered = false;
  try {
    const locks = globalThis.navigator?.locks;
    if (locks) return await locks.request(LOCAL_PROFILE, () => {
      entered = true;
      return callback();
    });
  } catch (error) {
    // Sandboxed embeds can expose Web Locks but refuse access. Serialize
    // locally then. Never repeat a callback that already started a write.
    if (entered) throw error;
  }
  const result = queuedProfileWrite.then(callback);
  queuedProfileWrite = result.catch(() => {});
  return result;
}
// The game once kept a run to pick up again in these (the server's own, fs_run, it deletes
// itself); one a player still has is deleted when the game loads, so nothing lingers.
const STALE_RUNS = DEMO ? [] : ['fs_lrun', 'fs_drun'];

// Every hero in, and as if each had survived the night and beaten the Dungeon: every mode open
// to every hero (shared/profile.js canPlay); every weapon, relic and ultimate and every Survival map
// open, and the Armory's weapon and relic slots full (P.openEverything).
export function unlockEverything(p) {
  p.heroes = [...P.HERO_ORDER];
  for (const h of P.HERO_ORDER) p.feats[h] = (p.feats[h] || 0) | P.FEAT.survivalHard | P.FEAT.dungeon;
  P.openEverything(p);
  return p;
}
// The debug address keeps settings of its own (its Daily, its hints), starting from the player's.
const PLAYER_SETTINGS = DEMO ? 'fs_demo_settings' : 'fs_settings';
const SETTINGS = DEBUG ? 'fs_dsettings' : PLAYER_SETTINGS;
const MAX_AGE = 60 * 60 * 24 * 400;

// A sandboxed frame throws on document.cookie, as a page with storage switched off does on
// localStorage: no cookie there, never a game stuck on its loading screen.
function readCookie(name) {
  if (!globalThis.document) return null;
  try {
    const m = document.cookie?.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

// Whether the game plays in a frame of another origin's page (itch.io's, for one): that page's
// address can't be read from here.
function inForeignFrame() {
  try {
    return globalThis.top !== globalThis.self && globalThis.top.location.origin !== globalThis.location?.origin;
  } catch {
    return true;
  }
}

// In another origin's frame (on https) the cookie is written as a third party's: SameSite=None and
// Secure, without which a frame of another site keeps none, and Partitioned (kept for the framing
// site alone), which a browser that blocks third parties' cookies still keeps if it knows the
// attribute. A browser that keeps none even so is found when the game loads (keepsSave). Elsewhere
// SameSite=Lax.
function writeCookie(name, value) {
  if (!globalThis.document) return;
  const https = globalThis.location?.protocol === 'https:';
  const site = https && inForeignFrame() ? 'SameSite=None; Secure; Partitioned' : `SameSite=Lax${https ? '; Secure' : ''}`;
  try {
    if (value == null) document.cookie = `${name}=; Path=/; Max-Age=0; ${site}`;
    else document.cookie = `${name}=${value}; Path=/; Max-Age=${MAX_AGE}; ${site}`;
  } catch {}
}

const COOKIE_PART = 3700, MAX_COOKIE_PARTS = 3;
const partsHeader = /^parts-([01])-([23])$/;
const partName = (name, bank, i) => `${name}_${bank}_${i}`;
const fallbackMark = (name) => name + '_fallback';

function readCookieSave(name) {
  const head = readCookie(name), parts = head?.match(partsHeader);
  if (!parts) return head;
  const values = Array.from({ length: Number(parts[2]) }, (_, i) => readCookie(partName(name, parts[1], i)));
  return values.every(Boolean) ? values.join('') : head; // an incomplete save is reported as unreadable
}

function writeCookieSave(name, value) {
  const old = readCookie(name)?.match(partsHeader);
  if (value == null || value.length <= COOKIE_PART) writeCookie(name, value);
  else {
    const count = Math.ceil(value.length / COOKIE_PART);
    if (count > MAX_COOKIE_PARTS) return;
    const bank = old?.[1] === '1' ? '0' : '1';
    for (let i = 0; i < count; i++) {
      const key = partName(name, bank, i), part = value.slice(i * COOKIE_PART, (i + 1) * COOKIE_PART);
      writeCookie(key, part);
      if (readCookie(key) !== part) return;
    }
    const header = `parts-${bank}-${count}`;
    writeCookie(name, header);
    if (readCookie(name) !== header) return;
  }
  if (old && readCookie(name) !== old[0]) {
    for (let i = 0; i < Number(old[2]); i++) writeCookie(partName(name, old[1], i), null);
  }
}

// The save without the server, and the settings: in localStorage where the browser lets the page
// use it, else in a cookie. On itch.io the game plays in a frame of another site's
// (itch.zone inside itch.io), where browsers block or partition such a frame's cookies, and a save
// kept in one could be gone on the next visit; localStorage keeps. A save or settings still in a
// cookie move across the first time they are read.
function desktopStore() {
  const storage = globalThis.forestDesktop?.storage;
  return storage && typeof storage.read === 'function' && typeof storage.write === 'function' ? storage : null;
}

function browserStore() {
  const desktop = desktopStore();
  if (desktop) return {
    getItem: (name) => desktop.read(name),
    setItem: (name, value) => desktop.write(name, value),
    removeItem: (name) => desktop.write(name, null),
  };
  try {
    const s = globalThis.localStorage;
    return s && typeof s.getItem === 'function' ? s : null;
  } catch {
    return null; // storage switched off for the site: reading it throws
  }
}

export const saveBox = {
  read(name) {
    // Desktop saves have one authoritative file. Never hide a disk error by
    // falling back to Chromium storage or a different browser cookie.
    const desktop = desktopStore();
    if (desktop) return desktop.read(name);
    const s = browserStore();
    let local = null;
    if (s) {
      try {
        local = s.getItem(name);
        if (local != null && !readCookie(fallbackMark(name))) return local;
      } catch {}
    }
    const c = readCookieSave(name);
    if (c == null) return local;
    if (s) {
      try {
        s.setItem(name, c);
        if (s.getItem(name) === c) {
          writeCookieSave(name, null);
          if (readCookie(fallbackMark(name))) writeCookie(fallbackMark(name), null);
        }
      } catch {} // full, or refused: it stays in its cookie
    }
    return c;
  },
  write(name, value) {
    const desktop = desktopStore();
    if (desktop) {
      try {
        return desktop.write(name, value) === true;
      } catch {
        return false; // saveLocal/submitRun report the result as not kept
      }
    }
    const s = browserStore();
    if (s) {
      try {
        if (value == null) s.removeItem(name);
        else s.setItem(name, value);
        if (s.getItem(name) !== value) throw new Error('Storage refused the value');
        if (readCookie(name) != null) writeCookieSave(name, null);
        if (readCookie(fallbackMark(name))) writeCookie(fallbackMark(name), null);
        return;
      } catch {}
    }
    if (s && value == null) {
      try { if (s.getItem(name) != null) return false; } catch {}
    }
    writeCookieSave(name, value);
    // At quota an old local value can mask a newer cookie forever. Retire the
    // old value only after every part of the fallback save reads back intact.
    if (s && value != null && readCookieSave(name) === value) {
      try {
        if (s.getItem(name) != null) {
          // Other Chromium tabs can see the cookie before their localStorage
          // cache sees the removal. Mark this cookie as the current copy.
          writeCookie(fallbackMark(name), '1');
          s.removeItem(name);
        }
      } catch {}
    } else if (value == null && readCookie(fallbackMark(name))) {
      writeCookie(fallbackMark(name), null);
    }
  },
};

// What this browser has been shown, for the NEW marks: the Codex entries looked at (codex) and the
// milestones' weapons and relics a level-up has offered (offered), as keys (ui/ladder.js seenKey,
// ui/levelup.js offerKey). A convenience, never the save: localStorage only, no cookie, and where
// the browser keeps nothing (a private window, storage off) there are no marks at all, rather than
// marks that never go. Its first fill (start) is all a save has open then, so only what opens from
// there on is marked.
const SEEN = DEMO ? 'fs_demo_seen' : DEBUG ? 'fs_dseen' : 'fs_seen';
export const seenBox = {
  // { codex: Set, offered: Set }, or null: no localStorage, or nothing kept in it yet.
  read() {
    const s = browserStore();
    if (!s) return null;
    try {
      const raw = s.getItem(SEEN), o = raw == null ? null : JSON.parse(raw);
      if (!o || typeof o !== 'object') return null;
      const set = (a) => new Set(Array.isArray(a) ? a.filter((k) => typeof k === 'string') : []);
      return { codex: set(o.codex), offered: set(o.offered) };
    } catch {
      return null; // refused, or not ours to read
    }
  },
  write(seen) {
    try {
      browserStore()?.setItem(SEEN, JSON.stringify({ codex: [...seen.codex], offered: [...seen.offered] }));
    } catch {} // full, or refused: the marks stay as they were
  },
  // The first fill, once a browser: { codex: [keys], offered: [keys] }.
  start(keys) {
    if (browserStore() && !this.read()) this.write({ codex: new Set(keys.codex), offered: new Set(keys.offered) });
  },
  // Keys added to one list ('codex' or 'offered'); nothing without one.
  add(list, keys) {
    const seen = this.read();
    if (!seen) return;
    const n = seen[list].size;
    for (const k of keys) seen[list].add(k);
    if (seen[list].size > n) this.write(seen);
  },
  clear() {
    try {
      browserStore()?.removeItem(SEEN);
    } catch {}
  },
};

// No answer in this long is no answer at all: thrown as a TypeError, as a dropped connection is
// (serverDown), so a run is kept to save again rather than left counting on the results screen.
const API_WAIT = 20000;

async function api(path, body) {
  const signal = globalThis.AbortSignal?.timeout?.(API_WAIT);
  let res;
  try {
    res = await fetch('/api/' + path, body === undefined
      ? { credentials: 'same-origin', cache: 'no-store', signal }
      : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
  } catch (e) {
    throw e instanceof TypeError ? e : new TypeError(e?.message || 'No answer from the game server');
  }
  const data = await res.json().catch(() => {
    if (res.ok && /application\/json/i.test(res.headers?.get('content-type'))) {
      throw new TypeError('The save response was interrupted. Try again.');
    }
    return {};
  }) || {};
  if (!res.ok) {
    // Error responses can carry the current profile when a purchase conflicts.
    // Never install a truncated one as the result of a failed request.
    if (data.profile && !profileData(data.profile)) delete data.profile;
    throw Object.assign(new Error(data.error || res.statusText), { data, status: res.status });
  }
  return data;
}

// Both the old list-based saves and the compact roster have a purse and heroes.
const profileData = (p) => p && Number.isFinite(p.gold) && (Array.isArray(p.heroes) || Number.isFinite(p.heroes));

async function profileApi(path, body) {
  const data = await api(path, body);
  if (!profileData(data.profile)) throw new TypeError('The save response was interrupted. Try again.');
  return data;
}

// The game's server is there but failing (no answer at all, or a 5xx), as against a
// host with no game API, which answers 404 or with something that isn't ours.
const serverDown = (e) => (e.status ? e.status >= 500 : e instanceof TypeError);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const unsavedRun = (error, down = false) => ({ collected: 0, bonus: 0, total: 0, multiplier: 1, unsaved: true, down, error });
// A run kept to save again for a reason the player can act on (retry: its error said as is).
const retryLater = (error) => ({ ...unsavedRun(error, true), retry: true });
// A run this build is too old to save (a trade report, or a save from a newer build): kept to save
// again once the game is updated (tradeUpdate).
const waitingForUpdate = (error = 'Update the server to save this trade.') => ({ ...retryLater(error), tradeUpdate: true });
// A server-mode change whose request failed: what the server sent with its refusal (a profile, its
// error), else why there is no answer.
const failedAnswer = (e) => ({ ...e.data, error: e.data?.error || e.message || "The game server can't be reached" });

function savedReport(key = RUN_OUTBOX) {
  const raw = saveBox.read(key);
  const run = raw && P.decodeState(raw);
  return validRunId(run?.runId) && Number.isSafeInteger(run.runFrom) && run.runFrom >= 0 ? run : null;
}

// The browser's save as written, read back: a write can fail and leave an older save to be read (a
// full localStorage, as on itch.io, or a browser that refuses the fallback cookie).
function writeProfile(raw) {
  return saveBox.write(LOCAL_PROFILE, raw) !== false && saveBox.read(LOCAL_PROFILE) === raw;
}

// A throwaway key, written and removed again to learn whether the browser keeps a save (keepsSave).
const PROBE = LOCAL_PROFILE + '_probe';

// Whether the browser keeps a save of `length` characters, tried on PROBE and cleared again whatever
// the answer: localStorage with room for it, else a cookie at all. The cookie is tried with one
// character, never the save's length: Chrome holds a frame's partitioned cookies to about 10 KB a
// site and drops some of the site's past that, which may be the save's own. A desktop shell's file
// says with each write whether it kept it (saveBox.write).
function keepsSave(length) {
  if (desktopStore()) return true;
  const s = browserStore();
  if (s) {
    const value = 'x'.repeat(length);
    try {
      s.setItem(PROBE, value);
      if (s.getItem(PROBE) === value) return true;
    } catch {
      // full, or refused: the cookie is tried
    } finally {
      try { s.removeItem(PROBE); } catch {}
    }
  }
  try {
    writeCookie(PROBE, '1');
    return readCookie(PROBE) === '1';
  } finally {
    writeCookie(PROBE, null);
  }
}

// A save's text as the browser or a file keeps it: { newer: true } for one a newer build of the game
// wrote (P.fromNewerBuild, told by its version alone, whatever else its format changed: never read
// in), else { profile } (decodeState, then sanitizeProfile), or null for anything that isn't a save
// (a save keeps its gold and its heroes).
function openSave(text) {
  const raw = typeof text === 'string' ? text.trim() : '';
  const data = raw ? P.decodeState(raw) : null;
  if (P.fromNewerBuild(data)) return { newer: true };
  return profileData(data) ? { profile: P.sanitizeProfile(data) } : null;
}
// The game opened on this machine (localhost, 127.x.x.x, [::1]), not as a published site.
export const onThisMachine = (host = globalThis.location?.hostname || '') =>
  /^(?:(?:[^.]+\.)*localhost|127(?:\.\d{1,3}){3}|\[::1\])$/i.test(host);

export const store = {
  mode: 'local',
  profile: P.defaultProfile(),
  lastReward: null,
  unreadable: null, // { profile: true } when a save exists but can't be read
  offline: false, // the game's server can't be reached: nothing can be loaded or saved
  watching: false, // another tab's saving is heard (init)
  kept: true, // this tab's last save is what the browser now holds (saveLocal); false from the start where it keeps none (checkKeeping)
  // The save is one a newer build of the game wrote (P.fromNewerBuild): never read in, and nothing
  // written over it or beside it while this page lasts; a reload brings the newer build.
  newerSave: false,
  runOutbox: null,

  // The reports waiting to be saved: the outbox's (in the browser, or in hand where it kept
  // nothing), then one parked beside it (stow).
  reports() {
    return [savedReport() || this.runOutbox, savedReport(RUN_PARKED)].filter(Boolean);
  },

  waitingReport() {
    return this.reports()[0] || null;
  },

  clearReport(id) {
    if (this.runOutbox?.runId === id) this.runOutbox = null;
    if (this.newerSave) return; // a report there may be the newer build's
    for (const key of REPORTS) if (savedReport(key)?.runId === id) saveBox.write(key, null);
  },

  // A report kept to save later where no other run's report is: the outbox, else the parked slot.
  stow(run) {
    const key = REPORTS.find((k) => (savedReport(k)?.runId ?? run.runId) === run.runId);
    if (key) saveBox.write(key, P.encodeState(run));
  },

  // The first report waiting that this save has not banked.
  get pendingRun() {
    return this.reports().find((run) => !P.runBanked(this.profile, run.runId)) || null;
  },

  get pendingReveal() {
    const receipt = this.profile.lastRun;
    if (!receipt?.pending) return null;
    if (receipt.truncated) {
      const run = this.reports().find((r) => r.runId === receipt.id);
      if (run?.runFrom === receipt.from) {
        const spoils = partitionRunSpoils(run.spoils, P.sanitizeRun(run)?.found ?? 0, receipt.claimIndices)?.history;
        if (spoils) return { ...receipt, spoils, truncated: false };
      }
    }
    return receipt;
  },

  async resumeRun(report = this.pendingRun) {
    return report ? this.submitRun(report) : null;
  },

  async init() {
    for (const name of STALE_RUNS) if (readCookie(name) != null) writeCookie(name, null);
    // Never on a static host (build.js STATIC, the Pages copy): no game server there to ask for.
    for (let attempt = 0; !DEBUG && !RELEASE && !STATIC && !DEMO && !desktopStore(); attempt++) {
      try {
        const data = await api('state');
        if (!data.server) throw new Error('not our server');
        if (!profileData(data.profile)) throw new TypeError('The save response was interrupted');
        this.mode = 'server';
        this.offline = false;
        this.profile = P.sanitizeProfile(data.profile);
        this.unreadable = data.unreadable?.profile ? { profile: true } : null;
        if (data.newerSave) this.markNewer(); // the server writes nothing over it either
        return this;
      } catch (e) {
        if (!serverDown(e)) break;
        // Not the cookie save in its place: progress made there would never reach the server's.
        if (attempt === 2) {
          this.mode = 'server';
          this.offline = true;
          return this;
        }
        await sleep(600 * 2 ** attempt);
      }
    }
    // Static hosting: the save is the browser's (saveBox).
    this.mode = 'local';
    this.offline = false;
    const rawProfile = saveBox.read(LOCAL_PROFILE);
    const save = openSave(rawProfile);
    // A newer build's save is left as it is, a fresh profile in hand meanwhile: never offered as
    // unreadable (a fresh start would erase it).
    if (save?.newer) this.markNewer();
    this.profile = save?.profile || P.defaultProfile();
    if (DEBUG) unlockEverything(this.profile);
    this.unreadable = rawProfile != null && !save ? { profile: true } : null;
    // Another tab saving is read at once, and one erasing the save starts afresh here too. Another
    // page of this site clearing the browser's storage (the game never does) has the save in hand
    // written back.
    if (!this.watching) {
      this.watching = true;
      globalThis.addEventListener?.('storage', (e) => {
        if (this.mode !== 'local') return;
        if (e.key === null) {
          withProfileLock(async () => {
            if (saveBox.read(LOCAL_PROFILE) == null) this.saveLocal();
            else this.reload();
          }).catch(() => {});
          return;
        }
        if (e.key !== LOCAL_PROFILE) return;
        // A deletion can be a quota fallback to the cookie. Read the current
        // save, including a newer write that arrived before this event.
        if (saveBox.read(LOCAL_PROFILE) != null) return this.reload();
        this.profile = P.defaultProfile();
        this.kept = !this.newerSave;
        this.unreadable = null;
        if (DEBUG) unlockEverything(this.profile);
      });
    }
    // Not beside a newer build's save (kept false already), nor an unreadable one, whose fresh start
    // (reset) checks again.
    if (!this.newerSave && !this.unreadable) this.checkKeeping();
    return this;
  },

  // The save is a newer build's: nothing is written from here on (saveLocal), and the title's line
  // for a save not kept shows until the page is reloaded.
  markNewer() {
    this.newerSave = true;
    this.kept = false;
  },

  // A second tab can update the save while confirmation is open. The
  // storage event may still be queued when we acquire the profile lock.
  protectNewer(raw = saveBox.read(LOCAL_PROFILE)) {
    if (!this.newerSave && raw && P.fromNewerBuild(P.decodeState(raw.trim()))) this.markNewer();
    return this.newerSave;
  },

  // Whether the browser keeps a save the size of the one in hand with a kilobyte to grow on
  // (keepsSave), checked when the game loads and after an erase. Where it keeps none, kept is false
  // from the start: the title says so before a run is lost to it, and the session's changes are
  // kept in hand (commitLocal).
  checkKeeping() {
    // A save already stored is written over in place, so only its growth needs room beside it: where
    // the space is shared and nearly full (itch.io's one origin for every game), a probe of the whole
    // save would fail though the next save fits.
    const length = P.encodeState(P.packProfile(this.profile)).length;
    this.kept = keepsSave(Math.max(0, length - (saveBox.read(LOCAL_PROFILE)?.length || 0)) + 1024);
  },

  // Accept the loss of an unreadable save: wipe it and carry on.
  async startFresh() {
    if (this.unreadable) await this.reset();
  },

  // The profile in hand as the browser's save (writeProfile), never over a newer build's. Where the
  // browser refuses localStorage the save is a cookie's few kilobytes (COOKIE_PART *
  // MAX_COOKIE_PARTS): a save past them keeps only the tail of a pending receipt's history, as the
  // server's cookie does (server.js profileCookie), and the run's report in the outbox tells it
  // whole until the reveal (pendingReveal).
  saveLocal() {
    if (this.protectNewer()) {
      this.kept = false;
      return;
    }
    const packed = P.packProfile(this.profile);
    this.kept = writeProfile(P.encodeState(packed));
    if (!this.kept && packed.lastRun?.spoils) {
      packed.lastRun = { ...packed.lastRun, truncated: true, spoils: packed.lastRun.spoils.split('|').slice(-6).join('|') };
      this.kept = writeProfile(P.encodeState(packed));
    }
  },

  // A change made here (local mode) and saved at once: kept in hand when the browser kept it, or
  // where the browser keeps nothing at all (kept already false: the session's progress lives in
  // hand). Else the profile in hand stays as it was, and false.
  commitLocal(next) {
    const previous = this.profile, wasKept = this.kept;
    this.profile = next;
    this.saveLocal();
    if (this.kept || (!wasKept && !this.newerSave)) return true;
    this.profile = previous;
    if (!this.newerSave) this.kept = wasKept;
    return false;
  },

  // Why a change was not saved, for the screens.
  get unsavedChange() {
    return this.newerSave ? `${NEWER}. ${newerFix(this.mode)}.` : SAVE_FAILED;
  },

  // A server-mode decision the server refused or never answered: the profile it sent with the
  // refusal taken in, and why, for the screens.
  refused(error) {
    if (error.data?.profile) this.profile = P.sanitizeProfile(error.data.profile);
    return { ok: false, error: serverDown(error) ? SAVE_FAILED : error.message };
  },

  // The browser's save as another tab of the game may have left it (local mode). Every change starts
  // from it, and another tab's saving is read at once (init), so two tabs never write over each
  // other's gold, unlocks, gear or purchases. A save that is gone or can't be read leaves the
  // profile in hand (a browser that keeps nothing still keeps the session's progress), and so does
  // one this tab could not write over (saveLocal kept): the older save would undo the runs and
  // purchases since. A newer build's save is never read in (markNewer).
  reload() {
    if (this.mode !== 'local' || !this.kept) return;
    const save = openSave(saveBox.read(LOCAL_PROFILE));
    if (save?.newer) return this.markNewer();
    if (!save) return;
    this.profile = save.profile;
    this.unreadable = null;
    if (DEBUG) unlockEverything(this.profile);
  },

  // The run's reward. When the server doesn't take the run nothing changes, and the reward
  // comes back with unsaved set (down: worth trying again) for the results screen to say so.
  // Never rejects: the results and spoils screens wait on it, and a throw (a disk error on the
  // desktop, a storage that refuses) would leave them counting for ever. Such a run stays to save again.
  async submitRun(run) {
    return withProfileLock(async () => {
      try {
        return await this.settleRun(run);
      } catch (e) {
        return unsavedRun(e?.message || 'The run could not be saved', true);
      }
    });
  },

  async settleRun(run) {
    this.reload();
    const modern = validRunId(run?.runId);
    // Nothing is saved over a newer build's save: the report is kept for that build to save, once
    // the page is reloaded (or, in server mode, the game server updated).
    if (this.newerSave) {
      if (modern) this.stow(run);
      return waitingForUpdate(`${NEWER_SHORT} · ${newerFix(this.mode)} to save this run`);
    }
    if (modern) {
      // Another run's report fills the outbox until it is saved and its spoils are revealed (a
      // run ended in another tab or window): this one is parked beside it, to save after it.
      const outbox = savedReport() || this.runOutbox;
      if (outbox && outbox.runId !== run.runId && (!P.runBanked(this.profile, outbox.runId) || this.profile.lastRun?.pending)) {
        this.stow(run);
        return retryLater("Collect the other run's spoils first, then save this one again");
      }
      // The copy kept in the browser, with the finds chosen to keep, if they were.
      const stored = this.reports().find((r) => r.runId === run.runId && r.runFrom === run.runFrom);
      if (stored?.claimIndices !== undefined) run = stored;
      // Write before making any request. Until the reveal is acknowledged, this also
      // supplies the full gear ledger when a server cookie could only fit its tail.
      this.runOutbox = run;
      const packed = P.encodeState(run);
      saveBox.write(RUN_OUTBOX, packed);
      const volatile = saveBox.read(RUN_OUTBOX) !== packed;
      if (!volatile && savedReport(RUN_PARKED)?.runId === run.runId) saveBox.write(RUN_PARKED, null);
      if (run.sealedGear === true && run.selectSpoils === true && run.claimIndices === undefined) {
        const finds = sealedFinds(run.spoils, P.sanitizeRun(run)?.found ?? 0);
        if (finds.length > MAX_CLAIMS) return { chooseSpoils: finds, volatile };
      }
    }
    if (this.mode === 'server') {
      const needsTradeServer = modern && run.sealedGear === true && run.trade != null;
      if (needsTradeServer) {
        // Old servers bank the run and silently skip an unknown trade. Check the
        // running server on every attempt, including a retry after it restarts.
        try {
          const state = await profileApi('state');
          if (!state.server || !supportsTradeReport(run.trade.v, state.tradeReportVersion ?? 0)) return waitingForUpdate();
        } catch (e) {
          return unsavedRun(e.message, true);
        }
      }
      try {
        // A server restarted between the check and the write must refuse the
        // trade. The old /run endpoint would accept it but discard the gear.
        const data = await profileApi(needsTradeServer ? 'run/trades' : 'run', run);
        if (!data.reward || modern && data.profile.lastRun?.id !== run.runId) {
          throw new TypeError('The run receipt was interrupted');
        }
        this.profile = P.sanitizeProfile(data.profile);
        this.lastReward = data.reward;
        if (modern && !this.profile.lastRun?.pending) this.clearReport(run.runId);
        return data.reward;
      } catch (e) {
        if (e.data?.tradeUpdate || (needsTradeServer && e.status === 404)) return waitingForUpdate();
        if (e.data?.newerSave) {
          this.markNewer();
          return waitingForUpdate(e.message);
        }
        if (e.data?.wait) return retryLater(e.message); // its report stays in the outbox
        const down = serverDown(e);
        if (modern && !down) this.clearReport(run.runId);
        return unsavedRun(e.message, down);
      }
    }
    const r = P.applyRun(this.profile, run);
    if (!r.ok) {
      if (r.tradeUpdate) return waitingForUpdate(r.error);
      if (r.wait) return retryLater(r.error); // its report stays in the outbox
      if (modern) this.clearReport(run.runId);
      return unsavedRun(r.error);
    }
    this.profile = r.profile;
    this.saveLocal();
    this.lastReward = r.reward;
    if (modern && this.kept && !this.profile.lastRun?.pending) this.clearReport(run.runId);
    return this.kept ? r.reward : { ...r.reward, volatile: true };
  },

  async acknowledgeReveal(id) {
    return withProfileLock(async () => {
      this.reload();
      if (this.mode === 'server') {
        const data = await profileApi('spoils', { id });
        if (data.profile?.lastRun?.id !== id || data.profile.lastRun.pending !== false) return false;
        this.profile = P.sanitizeProfile(data.profile);
        this.clearReport(id);
        return true;
      }
      const r = P.acknowledgeReveal(this.profile, id);
      if (!r.ok || !this.commitLocal(r.profile)) return false;
      if (this.kept) this.clearReport(id);
      return true;
    });
  },

  async resolveSpoil(decision) {
    return withProfileLock(async () => {
      this.reload();
      if (this.mode === 'server') {
        try {
          const data = await profileApi('spoils', decision);
          if (data.profile?.lastRun?.id !== decision.id) return { ok: false, error: 'Receipt interrupted. Try again.' };
          if (decision.action === 'keep-all' && data.profile.lastRun.pending !== false) return { ok: false, error: 'Receipt interrupted. Try again.' };
          this.profile = P.sanitizeProfile(data.profile);
          if (!this.profile.lastRun.pending) this.clearReport(decision.id);
          return { ok: true };
        } catch (error) {
          return this.refused(error);
        }
      }
      const r = P.resolveSpoil(this.profile, decision);
      if (!r.ok) return { ok: false, error: r.error };
      if (!this.commitLocal(r.profile)) return { ok: false, error: this.unsavedChange };
      if (this.kept && !this.profile.lastRun.pending) this.clearReport(decision.id);
      return { ok: true };
    });
  },

  async manageInventory(decision) {
    return withProfileLock(async () => {
      this.reload();
      if (this.mode === 'server') {
        try {
          const data = await profileApi('inventory', decision);
          this.profile = P.sanitizeProfile(data.profile);
          return { ok: true };
        } catch (error) {
          return this.refused(error);
        }
      }
      const r = P.manageInventory(this.profile, decision);
      if (!r.ok) return { ok: false, error: r.error };
      if (!this.commitLocal(r.profile)) return { ok: false, error: this.unsavedChange };
      return { ok: true };
    });
  },

  // A purchase or a gamble in the village (shared/profile.js villageTrade), saved at once: the
  // server's rule, or the same rule here for the static build. Answers the item bought or won for
  // the reveal; no answer, or a write the browser did not keep, is no trade.
  async villageTrade(decision) {
    return withProfileLock(async () => {
      this.reload();
      if (this.mode === 'server') {
        try {
          const data = await profileApi('village', decision);
          this.profile = P.sanitizeProfile(data.profile);
          return { ok: true, item: data.item };
        } catch (error) {
          return this.refused(error);
        }
      }
      const r = P.villageTrade(this.profile, decision);
      if (!r.ok) return { ok: false, error: r.error };
      if (!this.commitLocal(r.profile)) return { ok: false, error: this.unsavedChange };
      return { ok: true, item: r.item };
    });
  },

  async buy(id, expectedRank) {
    return withProfileLock(async () => {
      if (this.mode === 'server') {
        // No answer (a dropped connection, a 5xx) is a failure too, never a purchase.
        const data = await profileApi('buy', { id, expectedRank }).catch(failedAnswer);
        if (data.profile) this.profile = P.sanitizeProfile(data.profile);
        return !data.error;
      }
      this.reload();
      const r = P.buyUpgrade(this.profile, id, expectedRank);
      return r.ok && this.commitLocal(r.profile);
    });
  },

  // A shared weapon left at home (on) or taken along again (shared/profile.js setHome).
  async setHome(id, on) {
    return withProfileLock(async () => {
      if (this.mode === 'server') {
        const data = await profileApi('home', { id, on }).catch(failedAnswer);
        if (data.profile) this.profile = P.sanitizeProfile(data.profile);
        return !data.error;
      }
      this.reload();
      const r = P.setHome(this.profile, id, on);
      return r.ok && this.commitLocal(r.profile);
    });
  },

  // Debug only (the debug flag): upgrades set to any ranks, { id: rank }, at no cost. False, and
  // nothing changed, where the browser did not keep it (commitLocal).
  setUpgrades(ranks) {
    if (!DEBUG) return false;
    this.reload();
    const up = { ...this.profile.up };
    for (const [id, r] of Object.entries(ranks)) {
      const u = P.UPGRADES.find((x) => x.id === id);
      if (!u) continue;
      const rank = Math.max(0, Math.min(u.max, Math.floor(r)));
      if (rank) up[id] = rank;
      else delete up[id];
    }
    return this.commitLocal({ ...this.profile, up });
  },

  async refund() {
    return withProfileLock(async () => {
      if (this.mode === 'server') {
        const data = await profileApi('refund', {});
        this.profile = P.sanitizeProfile(data.profile);
        return data.refunded;
      }
      this.reload();
      const r = P.refundUpgrades(this.profile);
      if (!this.commitLocal(r.profile)) throw new Error(this.unsavedChange);
      return r.refunded;
    });
  },

  // ------------------------------------------------------ developer mode --
  // On the server these need a developer session (see server.js). With plain
  // static hosting the save is the browser's anyway, so they just work, but
  // only on this machine: the published game has no developer mode, nor has a release.

  async devStatus() {
    if (RELEASE || DEMO || desktopStore()) return { enabled: false, open: false, authed: false, local: true };
    if (this.mode !== 'server') {
      const here = onThisMachine();
      return { enabled: here, open: here, authed: here, local: true };
    }
    try {
      return await api('dev');
    } catch {
      return { enabled: false, open: false, authed: false };
    }
  },

  async devLogin(key) {
    return api('dev/login', { key });
  },

  async devLogout() {
    return api('dev/logout', {});
  },

  // Replace the whole profile with anything (it is still sanitized). Rejects, nothing changed, where
  // the browser did not keep it (commitLocal).
  async devSaveProfile(profile) {
    if (this.mode === 'server') {
      const data = await profileApi('dev/profile', { profile });
      this.profile = P.sanitizeProfile(data.profile);
    } else if (!this.commitLocal(P.sanitizeProfile(profile))) throw new Error(this.unsavedChange);
    return this.profile;
  },

  // Save files (Options, SAVE TO FILE and LOAD FROM FILE), to back the save up or move it to
  // another browser. Only exports need the edition label, and the fusion recipes this browser has
  // learned (shared/history.js knownFusions), which live beside the save, not in it: left out, a
  // backup put back would have forgotten them. Listed only when there are any. Older games ignore
  // both extra fields and older files still load. Leave future versions intact.
  exportSave() {
    if (this.mode !== 'local') return null;
    this.reload(); // A newer build could have saved in a different tab.
    if (this.newerSave) return saveBox.read(LOCAL_PROFILE);
    const packed = P.packProfile(this.profile), edition = DEMO ? 'demo' : 'full', fusions = knownFusions();
    const full = fusions.length ? P.encodeState({ ...packed, edition, fusions }) : null;
    if (full && full.length <= P.MAX_STATE) return full;
    const file = P.encodeState({ ...packed, edition });
    return file.length <= P.MAX_STATE ? file : P.encodeState(packed);
  },

  // The fusion recipes a save file lists (exportSave), for importSave; none in an older file.
  saveFileFusions(text) {
    const list = P.decodeState(typeof text === 'string' ? text.trim() : '')?.fusions;
    return Array.isArray(list) ? list.filter((id) => typeof id === 'string').slice(0, 64) : [];
  },

  saveFileEdition(text) {
    const edition = P.decodeState(text?.trim())?.edition;
    return edition === 'demo' || edition === 'full' ? edition : null;
  },

  // A file's text as a save, read as the browser's own is at init (openSave): the profile it holds,
  // or null for anything that isn't one, and for a save a newer build of the game wrote.
  readSaveFile(text) {
    return openSave(text)?.profile || null;
  },

  // Whether a file's text is a save a newer build of the game wrote, which readSaveFile reads as none.
  newerSaveFile(text) {
    return openSave(text)?.newer === true;
  },

  // A save read from a file (readSaveFile) in place of this browser's: the NEW marks, the fusions
  // seen and the runs waiting to be saved go with the old one, as at reset; the fusions the file
  // lists (saveFileFusions) are then known in their place. Where the browser does
  // not keep it (replaceLocal false, the old save left as it was), it is played in hand for the
  // session (kept false, which the title says), unless a run of the old save waits in the browser
  // to be saved: that one would be offered to the file's save. True when the save is loaded; never
  // over a newer build's save.
  async importSave(profile, fusions = []) {
    if (this.mode !== 'local' || !profile || this.newerSave) return false;
    return withProfileLock(async () => {
      const replacement = P.sanitizeProfile(profile);
      if (DEBUG) unlockEverything(replacement);
      const kept = this.replaceLocal(P.encodeState(P.packProfile(replacement)));
      if (!kept && (this.newerSave || REPORTS.some((key) => savedReport(key)))) return false;
      this.profile = replacement;
      this.kept = kept;
      this.finishReplacement();
      if (fusions.length) keepFusions(fusions);
      return true;
    });
  },

  // Replacing a profile also retires its recovery reports. On a partial write the original profile
  // and every report are put back as they were, for the next launch.
  replaceLocal(raw) {
    const previous = saveBox.read(LOCAL_PROFILE);
    if (this.protectNewer(previous)) return false;
    const reports = REPORTS.map((key) => saveBox.read(key));
    if (saveBox.write(LOCAL_PROFILE, raw) === false || saveBox.read(LOCAL_PROFILE) !== raw) return false;
    const reads = (key, value) => (value == null ? saveBox.read(key) == null : saveBox.read(key) === value);
    const holds = (key, value) => reads(key, value) || (saveBox.write(key, value) !== false && reads(key, value));
    if (REPORTS.every((key) => holds(key, null))) return true;
    const restored = [...REPORTS.map((key, i) => holds(key, reports[i])), holds(LOCAL_PROFILE, previous)];
    if (restored.includes(false)) throw new Error('Storage stopped responding during the save change.');
    return false;
  },

  finishReplacement() {
    seenBox.clear();
    clearFusions();
    this.runOutbox = null;
    this.unreadable = null;
    this.lastReward = null;
  },

  async reset() {
    return withProfileLock(async () => {
      if (this.mode === 'server') {
        const data = await profileApi('reset', {});
        this.profile = P.sanitizeProfile(data.profile);
        for (const key of REPORTS) saveBox.write(key, null);
      } else {
        if (!this.replaceLocal(null)) {
          throw new Error(this.newerSave ? this.unsavedChange : 'The saved adventure could not be erased. Try again.');
        }
        this.profile = P.defaultProfile();
        if (DEBUG) unlockEverything(this.profile);
        this.checkKeeping();
      }
      this.finishReplacement();
    });
  },
};

// diff: Normal ('easy'), Veteran ('medium') or Elite ('hard'), and nightmare: its box ticked or not,
// as last chosen on the trial screen.
// musicTracks (set by loadSettings, not a default here): the track each music role plays, role -> track
// id (engine/combat-music.js), as chosen in the MUSIC menu or, for battle and dungeons, on the trial screen.
// skins: hero -> look id. No screen sets it, and heroLook (data/heroes.js) draws every hero in his
// roster look whatever it holds.
// softFlash: the options' FLASHES: SOFT, white flashes held to FLASH_SOFT and crits in steady gold.
// boneKingLegs: displays Ossarian's legged sprite in place of his floating one.
// rankedNote: the trial screen's word that Ranked is always Elite has been said (ModeScreen).
// map: the first battle's desert or the Survival map last picked on the trial screen.
const DEFAULT_SETTINGS = { music: 0.55, sfx: 0.75, shake: true, numbers: true, weather: true, crt: false, fps: false, menuHelp: true, diff: 'easy', nightmare: false, skins: {}, softFlash: false, boneKingLegs: false, rankedNote: false };

// A setting of the wrong kind (a damaged or tampered save) is taken as its default, and the volumes
// kept within 0 to 1: a volume that isn't a number makes initAudio throw half way (setTargetAtTime
// NaN), leaving the game without sound for the rest of the session. The settings without a default
// alike: the Daily Night's first try (daily, data/daily.js recordDaily) is kept only with a day
// (YYYY-MM-DD) for its key and its oaths in a list, as the Records' DAILY tab reads them; the hints
// said (hints) only as an object, and the oaths last sworn (oaths) only as a list.
const plainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const dailyRecord = (d) => plainObject(d) && typeof d.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.key) && (d.oaths === undefined || Array.isArray(d.oaths));
function wellFormed(s) {
  for (const [k, d] of Object.entries(DEFAULT_SETTINGS)) {
    const v = s[k];
    if (typeof d === 'number') s[k] = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d;
    else if (typeof d === 'boolean' || typeof d === 'string') s[k] = typeof v === typeof d ? v : d;
    else if (!plainObject(v)) s[k] = {};
  }
  if (!dailyRecord(s.daily)) delete s.daily;
  if (Object.hasOwn(s, 'hints') && !plainObject(s.hints)) s.hints = {};
  if (!Array.isArray(s.oaths)) delete s.oaths;
  return s;
}

// A save without musicTracks names one battle track, combatMusic, which the build that wrote it set
// to clockwork-charge for every player who never chose one. Any other track there carries over as
// the battle choice; clockwork-charge, and every other role, take DEFAULT_MUSIC.
const UNCHOSEN_BATTLE = 'clockwork-charge';
const musicTracksOf = (s) => normalizeMusicTracks(Object.hasOwn(s, 'musicTracks') ? s.musicTracks
  : { battle: s.combatMusic === UNCHOSEN_BATTLE ? undefined : s.combatMusic });

export function loadSettings() {
  try {
    const raw = saveBox.read(SETTINGS) ?? (SETTINGS !== PLAYER_SETTINGS ? saveBox.read(PLAYER_SETTINGS) : null);
    const s = raw ? JSON.parse(decodeURIComponent(raw)) : {};
    const saved = plainObject(s) ? s : {};
    const settings = wellFormed({ ...DEFAULT_SETTINGS, ...saved, musicTracks: musicTracksOf(saved) });
    delete settings.combatMusic;
    // A filled slot used to be the default even if the player never opened
    // Music. Keep explicit pins, including someone who switched back to
    // Classic on Watchfire. The marker makes a later choice permanent.
    // Resolve retired track IDs once. Keep custom pins and the four auto selectors.
    let upgrade = !Object.hasOwn(saved, 'musicTracks') || saved.musicDefaults === 'second-wind';
    const unmarked = !Object.hasOwn(saved, 'musicDefaults');
    if ((unmarked || saved.musicDefaults === 'watchfire') && plainObject(saved.musicTracks)) {
      for (const [role, old] of Object.entries(WATCHFIRE_MUSIC)) {
        const id = saved.musicTracks[role];
        if (id !== old && !(unmarked && id === CLASSIC_MUSIC[role])) continue;
        settings.musicTracks[role] = DEFAULT_MUSIC[role];
        upgrade = true;
      }
    }
    delete settings.musicDefaults;
    if (raw && saved === s && upgrade) {
      try { saveSettings(settings); } catch { /* Keep the loaded settings if storage refuses the upgrade. */ }
    }
    return settings;
  } catch {
    return { ...DEFAULT_SETTINGS, musicTracks: normalizeMusicTracks() };
  }
}

export function saveSettings(s) {
  saveBox.write(SETTINGS, encodeURIComponent(JSON.stringify({ ...s, musicDefaults: 'fang-and-feather' })));
}
