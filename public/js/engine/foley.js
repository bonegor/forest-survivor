// Recorded performances are packed by material. Every strip has independent
// codec fallback. An absent strip never delays a swing or the simulation.
import { FIELD_BANKS, FIELD_CUES } from './foley-map.js';
import { decodeSample, stripLead } from './sample-strip.js';
import { mulberry32 } from './util.js';

const RATE = 44100;
const banks = new WeakMap();
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const cue = key => Object.hasOwn(FIELD_CUES, key) ? FIELD_CUES[key] : null;
const armour = new Set(['deathknight', 'anubite', 'rimeknight', 'thornknight']);

export function struckMaterial(enemy, blocked) {
  if (blocked) return 'shield';
  if (enemy.mod?.id === 'stone') return 'stone';
  if (enemy.prop) return 'bark';
  if (armour.has(enemy.def.sprite)) return 'plate';
  switch (enemy.def.death) {
    case 'bones': return 'bone';
    case 'goo': return 'slime';
    case 'ice': return 'shell';
    case 'sand': return 'stone';
    case 'sap': return 'bark';
    case 'ecto': return 'ghost';
    case 'gold': return 'plate';
    default: return 'flesh';
  }
}

async function load(ctx, state, id, [frames, ogg, mp3], portable) {
  const versions = { ogg, mp3 };
  for (const ext of portable ? ['mp3', 'ogg'] : ['ogg', 'mp3']) {
    try {
      const file = new URL(`../../audio/sfx/field/${id}.${ext}?v=${versions[ext]}`, import.meta.url);
      const response = await fetch(file);
      if (!response.ok) continue;
      const data = await response.arrayBuffer();
      const buffer = await decodeSample(ctx, data);
      // Media decodes at the hardware rate. A stale or incomplete strip can
      // otherwise play an entirely different effect at a valid offset.
      const lead = stripLead(buffer, frames, ext === 'mp3');
      if (buffer?.numberOfChannels !== 1 || lead === null) continue;
      state.buffers.set(id, { buffer, lead });
      return;
    } catch { /* try the other codec, then use the local procedural fallback */ }
  }
}

function performanceState() {
  return { buffers: new Map(), next: new Map(), shot: new Map(), rng: mulberry32(0xaf7124),
    lastFusion: -Infinity, lastAccent: -Infinity, lastTarget: -Infinity, budget: new Map() };
}

export function prepareField(ctx, portable = false) {
  if (!ctx?.decodeAudioData || typeof fetch !== 'function') return;
  if (banks.has(ctx)) return banks.get(ctx).ready;
  const state = performanceState();
  banks.set(ctx, state);
  // A 96/192 kHz output device mustn't multiply the memory used by 44.1 kHz mono strips.
  let decoder = ctx;
  if (ctx.sampleRate > 48000 && typeof OfflineAudioContext !== 'undefined') {
    try { decoder = new OfflineAudioContext(1, 1, RATE); } catch { /* use the playback context */ }
  }
  state.ready = Promise.all(Object.entries(FIELD_BANKS).map(([id, entry]) => load(decoder, state, id, entry, portable)));
  return state.ready;
}

// Also used by the browser render tests. A style change doesn't reload the bank.
export function fieldReady(ctx) {
  return banks.get(ctx)?.buffers.size === Object.keys(FIELD_BANKS).length;
}

const turns = { glaiveBack: '-return', glaiveCatch: '-catch' };
const bursts = { fireball: 'fire', meteor: 'fire', flask: 'fire', hellfire: 'fire', lightning: 'storm',
  thunderstorm: 'storm', purifier: 'iron', copper_foundry: 'iron', hollow: 'void', abyss: 'void' };
const loose = { hit: 'strike-cut', crit: 'strike-critical', slash: 'sword', axe: 'axe', arrow: 'bow',
  whoosh: 'scythe', dagger: 'daggers', fireball: 'fireball', zap: 'chain', blade: 'blades', flask: 'flask',
  shard: 'frost', explode: 'blast-blast', bones: 'death-bones' };
const fields = new Set(['aura', 'sanctuary', 'lantern', 'beacon', 'miasma', 'pestilence', 'starfall', 'comet',
  'copper_furnace', 'copper_crown']);
const fusions = new Set(['steamvent', 'stormglaive', 'briarroad', 'maelstrom', 'stampede', 'hallowedaegis']);

export function fieldKey(name, o = {}) {
  // These actions share an older synthesizer recipe with an attack. They
  // must never borrow a hero's attack recording or their weapon settings.
  if (o.weaponSound === false) {
    if (name === 'wood') return 'wood';
    if (name === 'whoosh') return 'gust';
    if (name === 'slash') return 'hostile-blade';
    if (name === 'shard') return 'shards';
    return null;
  }
  const id = o.formId || o.weaponId;
  if (id && cue(id)) {
    if (name === 'explode') return 'blast-' + (bursts[id] || 'blast');
    if (name === 'hit' || name === 'crit') return fields.has(id) ? id : 'strike-' + cue(id)[1];
    if (name === 'gem') return 'star-pick';
    return id + (turns[name] || '');
  }
  if (name === 'die' || name === 'goo') return 'death-' + (o.kind || (name === 'goo' ? 'goo' : 'blood'));
  if (name === 'villageStep') return o.kind === 'grass' ? 'foot-grass' : 'foot-path';
  if (name === 'gear') return ['tally', 'pick', 'revealnew', 'epic', 'legendary'][o.size ?? 1];
  if (name === 'bell') return 'toll';
  if (name === 'boss') return cue('herald-' + o.kind) ? 'herald-' + o.kind : 'herald-unknown';
  if (name === 'warnpack' && o.kind === 'wolf') return 'wolfpack';
  if (name === 'warnpack' && o.kind === 'hellhound') return 'hellhounds';
  if (name === 'sunseal' && o.size === 2) return 'sunseal-two';
  if (name === 'stair') return (o.size === 2) === (o.kind === 'exit') ? 'catch-high' : 'catch-low';
  if (name === 'descend' && (o.kind === 'enter' || o.kind === 'exit')) return o.kind;
  if (name === 'hurt') return o.size >= 1.4 ? 'hurt-heavy' : 'hurt';
  if (name === 'ult') return 'ult-' + (o.kind || 'whirlwind');
  if (name === 'enemyshot') {
    if (o.kind === 'iceshard') return 'enemy-ice';
    if (o.kind === 'firebolt' || o.kind === 'cryptfireball') return 'enemy-fire';
    if (['arrow', 'bone', 'thornbolt', 'queenthorn'].includes(o.kind)) return 'enemy-dry';
    return 'enemy-hex';
  }
  return loose[name] || name;
}

function start(ctx, state, bus, key, time, level, rate, pan, o) {
  const cut = cue(key);
  if (state.emit) return !!cut && state.emit(key, time, level, rate, o);
  const strip = cut && state.buffers.get(cut[0]);
  if (!strip) return false;
  const count = (cut.length - 2) / 2;
  const index = state.next.get(key) || 0;
  state.next.set(key, (index + 1) % count);
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = strip.buffer;
  source.playbackRate.value = rate;
  source.connect(gain);
  if (o?.salvo) {
    gain.gain.setValueAtTime(level * .51, time);
    gain.gain.linearRampToValueAtTime(0, time + .176);
  } else gain.gain.value = level;
  let panner;
  if (pan && ctx.createStereoPanner) {
    panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(o?.outward ? 0 : pan, time);
    if (o?.outward || o?.back) panner.pan.linearRampToValueAtTime(o.back ? 0 : pan, time + o.flight);
    if (o?.approach) panner.pan.linearRampToValueAtTime(pan * .45, time + o.approach);
    gain.connect(panner);
    panner.connect(bus);
  } else gain.connect(bus);
  source.onended = () => { source.disconnect(); gain.disconnect(); panner?.disconnect(); };
  // Buffer offsets and durations are source seconds, independent of playbackRate.
  source.start(time, strip.lead + cut[2 + 2 * index] / RATE, cut[3 + 2 * index] / RATE);
  if (o?.salvo) source.stop(time + .18);
  return true;
}

const fixedPitch = new Set(['gem', 'gemrich', 'pick', 'tally', 'reveal', 'revealnew', 'ui', 'back', 'select', 'deny',
  'buy', 'sell', 'ult', 'tierup', 'levelup', 'furyready', 'heal', 'enemyshot', 'charge', 'gear',
  'heartbeat', 'bossbeat', 'boss', 'warnswarm', 'warnpack', 'warnring', 'warnstand', 'champion', 'lordsting',
  'sunrise', 'sunseal', 'suncrown', 'descend', 'stair', 'bell']);

// Keep a release, a contact and a death from merging into a sustained rattle.
// Each class gets its own slots, so a busy floor never eats a block or a catch.
function available(state, slot, time, interval) {
  if (time - (state.budget.get(slot) ?? -Infinity) < interval) return false;
  state.budget.set(slot, time);
  return true;
}

export function playField(ctx, bus, name, o, time, activity = 0) {
  const state = banks.get(ctx);
  if (!state?.buffers.size) return false;
  return schedule(ctx, state, bus, name, o, time, activity);
}

// Element-only players share the attack, collision and warning rules. They
// play one complete clip per note and never seek within a longer strip.
export function fieldSequence(emit) {
  const state = performanceState();
  state.emit = emit;
  return (name, o, time, activity) => schedule(null, state, null, name, o, time, activity);
}

function schedule(ctx, state, bus, name, o, time, activity) {
  const key = fieldKey(name, o);
  if (!cue(key) || (!state.emit && !state.buffers.has(cue(key)[0]))) return false;
  let pan = clamp(o.pan || 0, -1, 1);
  const contact = name === 'hit' || name === 'crit';
  const pressure = clamp((activity - 3) / 10, 0, 1);
  const death = key.startsWith('death-');
  const blocked = o.surface === 'shield';
  const pulse = fields.has(key);
  if (death && !available(state, 'fall', time, .062 + .17 * pressure)) return true;
  if (blocked && !available(state, 'block', time, .085)) return true;
  if (pulse && !blocked && !available(state, key, time, .24 + .25 * pressure)) return true;
  if (contact && !blocked && !pulse && !available(state, 'contact', time, .074 + .124 * pressure)) {
    // When a single slash hits a pack, accent the first crit on the
    // existing impact rather than layering a second complete collision.
    if (name === 'crit' && time - state.lastAccent > .13 + .16 * pressure) {
      start(ctx, state, bus, 'strike-critical', time + .009, .81, 1, pan);
      state.lastAccent = time;
    }
    return true;
  }
  if (o.followup && !available(state, 'volley', time, .093 + .18 * pressure)) return true;
  const moving = name === 'glaive' || name === 'glaiveBack';
  const flight = o.flightTime || (name === 'glaive' ? .52 : .46);
  let position = moving && { outward: name === 'glaive', back: name === 'glaiveBack', flight, salvo: o.salvo };
  const heavy = name === 'explode' || name === 'hurt';
  let speed = fixedPitch.has(name) ? (o.pitch || 1) :
    name === 'glaiveBack' ? clamp(.46 / flight, .77, 1.6) :
    (1 + clamp(((o.pitch || 1) - 1) * .17, -.12, .12) + (state.rng() - .5) * .068) /
      (heavy ? Math.pow(o.size || 1, .2) : 1);
  // Follow the warning arrow. A rising call means north in mono too.
  if (o.from && (name === 'warnpack' || name === 'warnswarm')) {
    const [x, y] = o.from, d = Math.hypot(x, y);
    if (d) {
      pan = .68 * x / d;
      speed = 2 ** (-y / d / 4);
      position = { approach: name === 'warnpack' ? .65 : .5 };
    }
  }
  if (name === 'stair') pan = o.size === 2 ? .12 : -.12;
  let gain = pan ? 1.12 : 1;
  if (name === 'boss' && o.size < 1) { speed = 1.19; gain *= .81; }
  if (name === 'stair' && o.size === 2) gain *= 1.18;
  if (blocked) gain *= .57;
  else if (contact || death) gain *= 1 - .45 * pressure;
  if (name === 'chest' || name === 'chestlid') {
    const rank = clamp((o.size || 1) - 1, 0, 2);
    gain *= .8 + .17 * rank;
  }
  if (o.followup) gain *= .64 - .21 * pressure;
  if (o.tick) gain *= .45;
  if (name === 'gemrich') gain *= o.size >= 3 ? 1.2 : 1;
  if (name === 'hurt') gain *= clamp(.68 + .32 * (o.size || 1), .92, 1.24);
  // A close sword swing can deal damage in the same simulation step as
  // the release. Seat contact just after the leading air, never on a miss.
  if (contact && o.surface && ['cut', 'chop'].includes(cue(o.formId)?.[1])) time += .026;
  // At point blank range a shaft can hit in the release frame. Give
  // the string a transient of its own. Leave longer flights untouched.
  if (key === 'strike-shaft') time = Math.max(time, (state.shot.get(o.formId) ?? -Infinity) + .048);
  if (!start(ctx, state, bus, key, time, gain, speed, pan, position)) return false;
  if (cue(key)[1] === 'shaft') state.shot.set(key, time);
  if (name === 'heartbeat') {
    const urgency = clamp(o.size || 1, 1, 2);
    start(ctx, state, bus, 'heart-answer', time + .18 / urgency, .96, 1, pan);
  }
  if (contact && o.surface && !o.tick) {
    if ((!pulse && time - state.lastTarget > .073 + .143 * pressure) || blocked) {
      start(ctx, state, bus, 'target-' + o.surface, time + .003, 1, speed, pan);
      state.lastTarget = time;
    }
    if (name === 'crit' && key !== 'strike-critical' && time - state.lastAccent > .13 + .16 * pressure) {
      start(ctx, state, bus, 'strike-critical', time + .005, .87, 1, pan);
      state.lastAccent = time;
    }
  }
  if (fusions.has(o.weaponId) && !turns[name] && time - state.lastFusion > .45) {
    start(ctx, state, bus, 'fusion-' + o.weaponId, time + .02, .83, 1, pan);
    state.lastFusion = time;
  }
  return true;
}
