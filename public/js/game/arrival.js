// Bosses as events. Real seconds unless said.
//   stir:        before a night's boss the edges darken and a rumble rises, "Something stirs in the dark…"
//   (stirWords: by day beyond the map's side, "…beyond the dunes…"; before the last, "The final boss
//   stirs…"), its line kept clear of the banners (stirY)
//   at its spawn the horde within recoilR recoils outward (Game.pushback: monsters only, never the hero),
//   the music is cut for `gap` and the boss piece slams in, the name card shows for `card` (letterbox
//   bars for `letterbox`), and the bar slams in at `slamAt` (Ranked's lighter return: `lightSlamAt`, no
//   letterbox, no cut; a crypt's lord: at once).
//   coming in beyond the screen's edge, a second ring where he will step on (`edgeRing`, inside the
//   letterbox `bars`), a short flash (`flash`), and while his card is up that edge glows in his
//   colour (`edge`, Hud.drawArrivalEdge).
//   under LOW_HP of its health the bar pulses white and a heartbeat plays every `beat`.
//   at its fall the music eases back to the night's over `easeBack`.
//   no level-up, chest or trophy screen opens over it (Game.arriving): not during the stir (at most
//   `stirMost`, should the boss find no place to come), nor until `hold` into the card (its bar has
//   landed; Ranked's lighter return `lightHold`).
export const ARRIVAL = {
  stir: 1.5,
  stirOut: 0.6,
  recoilR: 120,
  recoilF: 260,
  gap: 0.4,
  card: 2.4,
  letterbox: 0.8,
  slamAt: 0.9,
  lightSlamAt: 0.3,
  slam: 0.25,
  beat: 0.7,
  easeBack: 3,
  hold: 1.45, // slamAt 0.9 + slam 0.25 + 0.3 to see it land
  lightHold: 0.85, // lightSlamAt 0.3 + slam 0.25 + 0.3
  stirMost: 3,
  bars: 0.12, // the letterbox bars' share of the screen's height (Hud.barsH)
  flash: 0.25,
  edgeRing: { in: 14, r: 70, dur: 0.6 },
  edge: { bands: 6, step: 4, half: 64, alpha: 0.5, fadeIn: 10 },
};
// A boss slain while his name card is up: the card fades out in CARD_END s, and the banners (his
// "…is slain!" with them) wait for it, so the two never share the screen.
export const CARD_END = 0.2;
export const LOW_HP = 0.1;

// The stir's words (Game.bossStir): before the night's last boss, that he is the final one; by day
// (a look with sun) beyond the map's side (data/maps.js side: the dunes, the snows), as an event's
// warning says it (events.js eventWords); else in the dark.
export const stirWords = (look, map, last = false) => (last ? 'The final boss stirs…' : look && look.sun && map && map.side ? `Something stirs beyond the ${map.side}…` : 'Something stirs in the dark…');

// Where the stir's line (y, h tall) stands clear of the banners' block (Hud.bannerSpan): at y if
// they don't meet; else just under the block, or just over it when under would pass maxBottom (the
// hero) and over still fits below minTop (the top lines).
export function stirY(y, h, span, minTop, maxBottom) {
  if (!span || y + h + 2 <= span.top || y - 2 >= span.bottom) return y;
  const below = span.bottom + 3, above = span.top - h - 3;
  return below + h > maxBottom && above >= minTop ? above : below;
}
