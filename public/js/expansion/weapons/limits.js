// A recruit's extra point in amount can buy several splinters or one
// more target along a line. Share the per-cast limits with the previews.
export const sweepHits = s => Math.min(10, 3 + s.amount);
export const boltImpacts = s => Math.min(8, s.pierce + s.amount);
export const siphons = s => Math.min(6, s.amount);
export const splinterPairs = s => Math.min(4, s.amount);
export const shockHits = s => s.amount + 4;
export const guardCuts = s => Math.min(6, s.amount + 1);
export const wingHits = s => Math.min(10, 4 + s.amount);
export const cleaveHits = (s, charged = false) => Math.min(8, s.amount + (charged ? 2 : 0));
export const wardCharges = s => Math.min(10, 4 + s.amount);
export const thornSpokes = s => Math.min(8, 3 + s.amount);
export const lineTrips = s => Math.min(9, s.amount + 2);
export const shadeCuts = (s, echo = false) => Math.min(echo ? 5 : 7, s.amount + (echo ? 1 : 2));

// Duration bonuses apply before these limits, in combat and in rank previews.
export const guardSeconds = s => Math.min(0.34, s.dur);
export const wardSeconds = s => Math.min(s.dur, 1.9);
export const triplineSeconds = s => Math.min(s.dur, 3);
export const shadeSeconds = s => Math.min(s.dur, 3);
