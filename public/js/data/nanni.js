// Nanni, the keeper of the night's stall (game/stall.js; his shop is ui/shop.js): the customer of
// the famous complaint tablet to Ea-nāṣir, who is this game's dishonest copper merchant already.
// An honest trader who has been burned before. Only his words are here; which line he says when
// is the run's to decide (game/loot/loot.js), by count and never by a die.
export const NANNI = {
  name: 'Nanni',
  lines: {
    // As the shop opens, one a visit in turn.
    greet: [
      'Good weight, fair measure. Unlike some.',
      'I was cheated once. I do not cheat.',
      'Look freely. Looking costs nothing.',
      'Every piece tested. I learned the hard way.',
      'Still alive? Then you still need me.',
    ],
    // To Ea-nāṣir himself, when he is the hero.
    eanasir: ['You. I still have the tablet.', 'Your gold is good. Your copper never was.'],
    // The potion the run's first visit gives.
    sample: 'A sample. So you know I am not him.',
    buy: ['A fair trade. Remember my name.', 'It will serve. I tested it myself.', 'Sound work, that.'],
    poor: 'I do not give credit. I have been burned.',
    sold: ["I'll take it. Honest silver for honest iron.", 'Done. No haggling, no tablets.'],
    // What he will not buy: cursed copper, and the hero's own signature.
    copper: 'Copper? From HIM? I wrote a tablet about that man. No.',
    bound: "That one is yours to the grave. I won't take it.",
    // A wrapped bundle as it is bought, and what it turned out to be.
    bundle: 'Wrapped as I got it. Could be gold, could be gravel.',
    magic: 'Sound work. Nothing to complain of.',
    rare: 'Ha! Finer than I paid for.',
    unique: 'By my seal... I should have kept that one.',
    // Why he buys nothing: the night's last stall, and after the win.
    shut: "Dawn is close. I'm packing, not buying.",
    won: 'The night is won. I buy nothing now.',
    // Why he has no potions: the Oath of Famine, the Blood Pact.
    famine: 'No draughts tonight. Your oath, not my doing.',
    pact: 'Draughts are wasted on the pact-bound.',
    packFull: 'Your pack is full.',
    beltFull: 'Your belt is full.',
    noHand: 'No hand to hold it.',
    oneJob: 'One job a visit.',
    leave: 'Go well. Send no messengers.',
  },
};

// The n-th line of a kind: a kind with one line gives it whatever n is, a list goes round.
export function say(kind, n = 0) {
  const line = NANNI.lines[kind];
  return Array.isArray(line) ? line[n % line.length] : line;
}
