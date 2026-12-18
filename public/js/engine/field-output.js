// Some embedded players can play an MP3 URL but have no Web Audio API.
// Keep their work bounded. Each voice ends with its own file, even if the
// page misses a frame. Mainstream browsers never request these clips.
import { FIELD_BANKS, FIELD_CUES } from './foley-map.js';
import { fieldSequence } from './foley.js';

const MAX_VOICES = 8, MAX_PLAYERS = 20;
const known = id => Object.hasOwn(FIELD_CUES, id);
const signal = /^(?:herald-|warn|ult-|hurt|heart|bossbeat|wolfpack|hellhounds|furyready|champion|lordsting|target-shield)/;
const frequent = /^(?:gem|foot-|step$|wetstep|coin|tally|pick$)/;

export function elementEffects(probe, initial, now, create = () => new Audio()) {
  // The music mixer has already tested that this player's volume can change.
  if (!probe?.canPlayType?.('audio/mpeg') || probe.volume !== .5) return null;
  let volume = initial, serial = 0, trim = 1;
  const pool = [];
  function stop(slot) {
    clearTimeout(slot.timer);
    slot.ticket = 0;
    slot.el.onended = slot.el.onerror = slot.el.onplaying = null;
    slot.el.pause();
  }
  function stopAll() {
    for (const slot of pool) if (slot.ticket) stop(slot);
  }
  function get(id) {
    let slot = pool.find(s => !s.ticket && s.id === id);
    if (!slot) {
      if (pool.length < MAX_PLAYERS) {
        slot = { el: create() };
        pool.push(slot);
      } else {
        slot = pool.reduce((a, s) => !s.ticket && (!a || s.last < a.last) ? s : a, null);
        if (!slot) return null;
      }
    }
    const el = slot.el;
    if (slot.id !== id || el.error) {
      const version = FIELD_BANKS[FIELD_CUES[id][0]][2];
      slot.id = id;
      el.preload = 'auto';
      el.src = new URL('../../audio/sfx/field/direct/' + id + '.mp3?v=' + version, import.meta.url).href;
    }
    slot.last = ++serial;
    return slot;
  }
  function update(slot) {
    slot.el.volume = Math.min(1, volume * .62 * slot.level);
  }
  const schedule = fieldSequence((id, at, level, rate, motion) => {
    // Leave room for an approaching pack, an incoming projectile or a
    // change in health ahead of coincident attacks and repeated impacts.
    const priority = signal.test(id) ? 4 : frequent.test(id) ? 1 : FIELD_CUES[id][0] === 'scene' ? 3
      : FIELD_CUES[id][0] === 'impact' ? 1 : 2;
    const active = pool.filter(s => s.ticket);
    if (active.length >= MAX_VOICES) {
      const lowest = active.reduce((a, b) => a.priority < b.priority ||
        (a.priority === b.priority && a.last < b.last) ? a : b);
      if (lowest.priority >= priority) return true;
      stop(lowest);
    }
    const slot = get(id);
    if (!slot) return false;
    const el = slot.el, ticket = slot.ticket = slot.last;
    slot.priority = priority;
    slot.level = level * trim * (motion?.salvo ? .45 : 1);
    update(slot);
    const finish = () => { if (slot.ticket === ticket) stop(slot); };
    el.onerror = el.onended = finish;
    el.onplaying = () => {
      // A late first download must not announce an attack from a previous wave.
      if (now() - at > .55 && el.currentTime < .05) finish();
    };
    function play() {
      if (slot.ticket !== ticket) return;
      if (!volume || globalThis.document?.hidden || now() - at > .5) return finish();
      try {
        if (el.ended || el.currentTime) el.currentTime = 0;
        if ('preservesPitch' in el) el.preservesPitch = false;
        el.playbackRate = Math.max(.65, Math.min(1.6, rate));
        el.play().catch(finish);
      } catch { finish(); }
    }
    const delay = at - now();
    if (delay > .008) slot.timer = setTimeout(play, delay * 1000);
    else play();
    return true;
  });
  return {
    preload(id, practice = false) {
      if (!known(id)) return;
      const family = FIELD_CUES[id][1];
      const keys = [id];
      if (family) keys.push('strike-' + family);
      if (practice) keys.push('target-bone');
      for (const key of keys) {
        if (pool.some(s => s.id === key)) continue;
        try { get(key); } catch { /* a later attack can retry */ }
      }
    },
    play(name, o, time, activity) {
      if (!volume || globalThis.document?.hidden) return;
      trim = activity > 3 ? Math.max(.19, 3 / activity) : 1;
      try { schedule(name, o, time + .005, activity); } catch { /* unsupported media */ }
    },
    setVolume(value) {
      volume = value;
      if (!volume) stopAll();
      else for (const slot of pool) if (slot.ticket) update(slot);
    },
    stopAll,
  };
}
