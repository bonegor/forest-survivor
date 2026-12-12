// Weapon recordings and short procedural alternatives for weapon launches.
import { DEMO } from './build.js';

// Each weapon's pick is stored under WEAPON_CHOICES_KEY; a weapon without one, and every cue that
// is not a weapon's, plays 'current'. There is no whole-game style: a value left under
// WEAPON_SOUND_KEY itself is cleared at load.
export const WEAPON_SOUND_KEY = DEMO ? 'fs_demo_weapon_sound_style_v1' : 'fs_weapon_sound_style_v1';
export const WEAPON_CHOICES_KEY = WEAPON_SOUND_KEY + '_weapons';
try { globalThis.localStorage?.removeItem(WEAPON_SOUND_KEY); } catch {}
export const WEAPON_SOUND_STYLES = Object.freeze([
  { id: 'current', name: 'Current', desc: 'Original in-game recordings and synthesis.' },
  { id: 'tempered', name: 'Tempered', desc: 'Short air cuts, restrained steel and a clear attack.' },
  { id: 'heavy', name: 'Heavy', desc: 'Lower iron weight with a soft, compact impact.' },
  { id: 'arcade', name: 'Arcade', desc: 'Crisp synthetic strikes with a bright, playful edge.' },
]);
export const WEAPON_SOUND_NAMES = new Set(['slash', 'arrow', 'axe', 'dagger', 'fireball', 'zap', 'flask', 'shard', 'blade', 'whoosh', 'wood']);
const validChoice = id => WEAPON_SOUND_STYLES.some(s => s.id === id) ||
  (typeof id === 'string' && id.startsWith('clip:') && id.length < 400);
let choices = {};
function readChoices(value) {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(value) || {}).filter(([id, sound]) =>
      /^[a-z0-9_]+$/.test(id) && validChoice(sound)));
  } catch { return {}; }
}
try { choices = readChoices(globalThis.localStorage?.getItem(WEAPON_CHOICES_KEY)); } catch {}
export const weaponSoundChoice = id => choices[id] || 'current';
export const AXE_RECORDINGS = Object.freeze({
  axe: 'weapons-melee/lugaru/knifedraw.ogg',
  whirlwind: 'weapons-melee/teeworlds/wp-ninja-hit-01.ogg',
});
export function resolveWeaponSound(choice, weaponId, formId = weaponId) {
  if (choice === 'current' && weaponId === 'axe' && Object.hasOwn(AXE_RECORDINGS, formId)) return 'clip:' + AXE_RECORDINGS[formId];
  return choice;
}
export function applyWeaponSoundChoice(id, sound) {
  if (typeof id !== 'string' || !/^[a-z0-9_]+$/.test(id) || !validChoice(sound)) return false;
  try {
    const storage = globalThis.localStorage;
    if (!storage) throw new Error('no storage');
    choices = { ...readChoices(storage.getItem(WEAPON_CHOICES_KEY)), [id]: sound };
    storage.setItem(WEAPON_CHOICES_KEY, JSON.stringify(choices));
    return true;
  } catch { choices[id] = sound; return false; }
}
globalThis.addEventListener?.('storage', event => {
  if (event.key === WEAPON_CHOICES_KEY) choices = readChoices(event.newValue);
  if (event.key === null) choices = {};
});
// The weapon sound page (sound-lab/), opened from the game's Options, also sends each sound applied
// there to the game that opened it: on itch.io the game plays in a frame of another site's, whose
// storage is not the page's own tab's, so the storage event above never reaches it. Only a message
// from the game's own origin is heard, and applyWeaponSoundChoice checks the weapon and the sound.
export const WEAPON_SOUND_MESSAGE = 'fs-weapon-sound';
globalThis.addEventListener?.('message', event => {
  const origin = globalThis.location?.origin;
  if (!origin || event.origin !== origin || event.data?.type !== WEAPON_SOUND_MESSAGE) return;
  applyWeaponSoundChoice(event.data.id, event.data.sound);
});

// Each family keeps its own pitch and envelope; styles change its materials.
const FAMILY = {
  slash: [650, 2100, 0.11], arrow: [1150, 3500, 0.065], axe: [250, 1500, 0.12],
  dagger: [1450, 4200, 0.05], fireball: [180, 850, 0.18], zap: [1250, 2800, 0.09],
  flask: [1750, 3200, 0.10], shard: [2350, 5000, 0.10], blade: [720, 1750, 0.10],
  whoosh: [155, 650, 0.19], wood: [320, 1200, 0.075],
};

export function weaponSoundRecipe(name, style, opts = {}) {
  if (!FAMILY[name] || !['tempered', 'heavy', 'arcade'].includes(style)) return [];
  const [pitch, air, duration] = FAMILY[name];
  const p = Math.max(0.5, Math.min(1.6, Number.isFinite(opts.pitch) ? opts.pitch : 1));
  const heavy = style === 'heavy', arcade = style === 'arcade';
  const rate = heavy ? 0.69 : arcade ? 1.35 : 1;
  const dur = duration * (heavy ? 1.12 : arcade ? 0.64 : 0.84);
  const layers = [
    { kind: 'noise', f0: air * rate * p, f1: air * (heavy ? 0.38 : arcade ? 0.55 : 0.7),
      filter: 'bandpass', q: heavy ? 0.7 : 1.0, dur, attack: 0.004, vol: heavy ? 0.17 : arcade ? 0.10 : 0.15 },
    { kind: 'tone', type: arcade ? 'square' : 'triangle', f0: pitch * rate * p,
      f1: pitch * (arcade ? 0.48 : 0.38), dur: dur * 0.7, attack: 0.002,
      vol: arcade ? 0.045 : heavy ? 0.065 : 0.035, lowpass: arcade ? 3200 : 2400 },
  ];
  if (heavy || name === 'axe' || name === 'fireball') layers.push({
    kind: 'tone', type: 'sine', f0: (name === 'axe' ? 180 : 125) * rate * p,
    f1: heavy ? 48 : 85, dur: dur * 0.8, attack: 0.003, vol: heavy ? 0.13 : 0.07,
  });
  else layers.push({ kind: 'tone', type: 'sine', f0: pitch * (arcade ? 2 : 1.7) * p,
    f1: pitch * 1.1, at: 0.012, dur: dur * 0.45, attack: 0.002, vol: arcade ? 0.035 : 0.018 });
  // Reserve headroom even for six coherent launches before the live compressor.
  return layers.map(layer => ({ ...layer, vol: layer.vol * 0.6 }));
}

const noiseBuffers = new WeakMap();
function noiseBuffer(ctx) {
  if (noiseBuffers.has(ctx)) return noiseBuffers.get(ctx);
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate), data = buffer.getChannelData(0);
  let seed = 0x61e7fe;
  for (let i = 0; i < data.length; i++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    data[i] = ((seed >>> 0) / 0x100000000) * 2 - 1;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

// Shared by the live engine and OfflineAudioContext verification. No random
// calls, sample downloads or long tails; dense volleys stay short and readable.
export function scheduleWeaponSound(ctx, destination, name, style, opts = {}, when = ctx.currentTime) {
  const layers = weaponSoundRecipe(name, style, opts);
  if (!layers.length) return false;
  let output = destination;
  if (opts.pan && ctx.createStereoPanner) {
    output = ctx.createStereoPanner();
    output.pan.value = Math.max(-1, Math.min(1, opts.pan));
    output.connect(destination);
  }
  let remaining = layers.length;
  for (const layer of layers) {
    const t = when + (layer.at || 0), end = t + layer.dur;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(layer.vol, t + layer.attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.gain.linearRampToValueAtTime(0, end + 0.005);
    gain.connect(output);
    let source, node;
    if (layer.kind === 'noise') {
      source = ctx.createBufferSource(); source.buffer = noiseBuffer(ctx);
      node = ctx.createBiquadFilter(); node.type = layer.filter;
      node.frequency.setValueAtTime(layer.f0, t);
      node.frequency.exponentialRampToValueAtTime(layer.f1, end);
      node.Q.value = layer.q;
      source.connect(node);
    } else {
      source = ctx.createOscillator(); source.type = layer.type;
      source.frequency.setValueAtTime(layer.f0, t);
      source.frequency.exponentialRampToValueAtTime(layer.f1, end);
      node = source;
      if (layer.lowpass) {
        node = ctx.createBiquadFilter(); node.type = 'lowpass'; node.frequency.value = layer.lowpass;
        source.connect(node);
      }
    }
    node.connect(gain);
    source.start(t); source.stop(end + 0.01);
    source.onended = () => {
      source.disconnect(); node.disconnect(); gain.disconnect();
      if (--remaining === 0 && output !== destination) output.disconnect();
    };
  }
  return true;
}
