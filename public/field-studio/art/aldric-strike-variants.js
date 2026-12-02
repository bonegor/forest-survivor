import { strikeClip } from '../../js/game/hero-animation.js';

// Timing alternatives for the original gameplay Knight in the Field Studio.
export const aldricStrikeVariants = [
  { id: 'strike-skip-1', name: 'Skip 1 frame', version: 'Original gameplay sprite', strikeSkip: 1 },
  { id: 'strike-skip-2', name: 'Skip 2 frames', version: 'Original gameplay sprite', strikeSkip: 2 },
];

export function aldricStrikeVariant(id, look) {
  if (id === 'knight') return aldricStrikeVariants.find(option => option.id === look);
}

export function trimmedStrikeTiming(source, strikeSkip) {
  const { from, hit } = strikeClip(source);
  const attackStart = from + strikeSkip;
  // When the opening frame already shows contact, the trial hits on the click.
  return { attackStart, attackRelease: Math.max(attackStart, hit) };
}
