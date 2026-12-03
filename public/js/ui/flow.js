// The app's one rule about where a screen may lead (main.js app.go), kept apart from main.js because
// main.js boots the game the moment it is imported and exports nothing, so a test could not reach
// the rule there. Pure: it imports nothing and reads only what it is handed.
//
// A run's report not yet settled (store.pendingRun) or its finds not yet revealed
// (store.pendingReveal) must be dealt with on the spoils screen first. Neither a new run nor the
// village may open over them: the village trades the stash and gold that settlement is about to
// change, and shared/profile.js villageTrade refuses a trade while a receipt is pending anyway.
export const guardedScreen = (name, store) => ((name === 'game' || name === 'village') && (store.pendingRun || store.pendingReveal) ? 'spoils' : name);
