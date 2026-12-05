// Kessa Knucklebones, who gambles gear in the village (ui/village-shop.js). Only her words are here;
// which line she says when is the village's to decide, by count and never by a die, as Nanni's are
// (data/nanni.js).
export const KESSA = {
  name: 'Kessa',
  lines: {
    // As her panel opens, one a visit in turn.
    greet: ["Bones don't lie. Players do.", 'Pick a shape. The bones pick the rest.', 'Every bundle is wrapped by fate. And by me.'],
    // A bundle as it is paid for, and what it turned out to be.
    gamble: 'Sealed by fate. Open it.',
    rare: 'Blue and true. Not bad.',
    legendary: 'Ha! The bones loved you tonight.',
    // Why she will not throw: too poor, no room in the stash, enough gambles since the last run.
    poor: 'No coin, no throw.',
    full: 'Your inventory is full, love. Make room.',
    spent: 'Enough for one night. Come back after the next.',
    leave: 'Come back when your purse is heavy.',
  },
};

// The n-th line of a kind: a kind with one line gives it whatever n is, a list goes round.
export function say(kind, n = 0) {
  const line = KESSA.lines[kind];
  return Array.isArray(line) ? line[n % line.length] : line;
}
