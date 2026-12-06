// The app's one rule about where a screen may lead (main.js app.go), kept apart from main.js because
// main.js boots the game the moment it is imported and exports nothing, so a test could not reach
// the rule there. It imports nothing and touches only what it is handed.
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
