import { ART } from '../js/art/defs.js';
import { HERO_ART } from '../js/art/heroes.js';
import { FIELD_HERO_PICKS } from '../js/art/field-picks.js';
import { SPR, Frame, buildSprite } from '../js/engine/sprites.js';
import { snapAlpha } from '../js/engine/pixels.js';
import { HEROES } from '../js/data/heroes.js';
import { aldricStrikeVariant, trimmedStrikeTiming } from './art/aldric-strike-variants.js';
import { heroVariantFrame, heroVariantFallFrame, heroVariantWispFrame, proposalSoulOrigin } from './art/hero-variants.js';
import { refinedClips } from './art/refined-motion.js';
import { refinedStrikeExtras } from './art/refined-strike.js';

function lazy(object, key, make) {
  Object.defineProperty(object, key, { enumerable: true, configurable: true, get() {
    const value = make();
    Object.defineProperty(object, key, { value, writable: true, configurable: true, enumerable: true });
    return value;
  } });
}

// A review typically opens just one hero. Materialize the same game assets on first use.
export function prepareSprites() {
  for (const [id, def] of Object.entries(ART)) {
    if (!(id in SPR)) lazy(SPR, id, () => buildSprite(id, def));
  }
}

function dressFrames(source, id, look, draw, idle, extras = []) {
  const result = Object.create(source);
  result.frames = new Array(source.frames.length + extras.length);
  for (let i = 0; i < result.frames.length; i++) {
    lazy(result.frames, i, () => {
      const frame = source.frames[i < source.frames.length ? i : extras[i - source.frames.length].sourceIndex];
      return new Frame(draw(id, look, frame.buf, i, idle), frame.emissive);
    });
  }
  return result;
}

const proposalSources = new Map();
export function proposalSource(id) {
  const key = HEROES[id].sprite;
  if (!FIELD_HERO_PICKS[id]) return SPR[key];
  // Every proposal was painted against this sheet. A promoted sheet already
  // has the chosen costume and attack frames, including Maera's shield bash.
  if (!proposalSources.has(id)) proposalSources.set(id, buildSprite(key, HERO_ART[key]));
  return proposalSources.get(id);
}

export function proposalSprite(id, look, source) {
  if (look === 'original') return source ?? SPR[HEROES[id].sprite];
  source ??= proposalSource(id);
  const timing = aldricStrikeVariant(id, look);
  if (timing) {
    // Both standing and travelling attacks index the same original clock.
    return Object.assign(Object.create(source), {
      ...trimmedStrikeTiming(source, timing.strikeSkip), strikeSkip: timing.strikeSkip,
    });
  }
  // A proposal can borrow a sword or a sleeve from another pose via gen().
  // Prepare the full source here in the studio, as the original bake did.
  if (look === 'refined') HERO_ART[id].gen().forEach(snapAlpha);
  const idle = look === 'refined' ? source.frames[source.idle[0]].buf : undefined;
  const extras = look === 'refined' ? refinedStrikeExtras(id, source) : [];
  const result = dressFrames(source, id, look, heroVariantFrame, idle, extras);
  if (look === 'refined') Object.assign(result, refinedClips(id, source));
  if ('fall' in source) lazy(result, 'fall', () => {
    const fall = dressFrames(source.fall, id, look, heroVariantFallFrame, idle);
    if (source.fall.wisp) lazy(fall, 'wisp', () => {
      const origin = proposalSoulOrigin(id, look);
      return origin ? Object.assign(dressFrames(source.fall.wisp, id, look, heroVariantWispFrame), origin) : source.fall.wisp;
    });
    return fall;
  });
  return result;
}
