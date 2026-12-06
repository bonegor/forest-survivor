// The app's rules kept apart from main.js, because main.js boots the game the moment it is imported
// and exports nothing, so a test could not reach them there: where a screen may lead (app.go), and
// what the loop does with a frame that throws. This module imports nothing and touches only what
// it is handed.
//
// A run's report not yet settled (store.pendingRun) or its finds not yet revealed
// (store.pendingReveal) must be dealt with on the spoils screen first. Neither a new run nor the
// village may open over them: the village trades the stash and gold that settlement is about to
// change, and shared/profile.js villageTrade refuses a trade while a receipt is pending anyway.
export const guardedScreen = (name, store) => ((name === 'game' || name === 'village') && (store.pendingRun || store.pendingReveal) ? 'spoils' : name);

// app.go's way through that rule. A run turned away takes its Daily Night with it: RECORDS' PLAY
// puts the day's night in the choice, and left there it would start the player's next ordinary run
// after the spoils and the village as that night (its map, Veteran, its oaths and seed, counted as
// the day's try).
export function guardedGo(name, store, choice) {
  const to = guardedScreen(name, store);
  if (name === 'game' && to !== 'game' && choice) delete choice.daily;
  return to;
}

// How many frames in a row must throw before a screen counts as stuck (about half a second).
export const FRAME_FAILS = 30;

// The loop's count of frames that throw (main.js loop). fail(err) tells whether to log the error
// (the first time that error is seen: a screen that throws every frame would otherwise log sixty
// times a second) and whether the frame makes the screen stuck (limit throws in a row, said once
// until reset). ok() is a frame drawn whole; it says true on the one that ends a stuck spell, once
// limit frames in a row have drawn. reset() starts the count again, as for a new screen.
export function frameGuard(limit = FRAME_FAILS) {
  const seen = new Set();
  let bad = 0, good = 0, stuck = false;
  return {
    ok() {
      bad = 0;
      if (!stuck || ++good < limit) return false;
      stuck = false;
      good = 0;
      return true;
    },
    fail(err) {
      good = 0;
      const key = String(err?.stack || err), log = !seen.has(key);
      if (log && seen.size < 100) seen.add(key);
      const starts = !stuck && ++bad >= limit;
      if (starts) stuck = true;
      return { log, stuck: starts };
    },
    reset() {
      bad = good = 0;
      stuck = false;
    },
  };
}
