// Choose the playable copy before assigning src. No download probe and no
// change to the recording id saved in Options.
export function musicFile(file, probe) {
  if (/^(fang-and-feather|watchfire|curated)\/.+\.ogg$/.test(file) && probe?.canPlayType?.('audio/ogg; codecs="vorbis"') === '' &&
      probe.canPlayType('audio/mpeg')) return 'portable/' + file.slice(0, -4) + '.mp3';
  return file;
}

// Keep saved ids and relative asset paths stable when a mix is replaced.
// The game, previews, extra fight parts and album use the same revision.
export const SCORE_VERSION = 'fang-and-feather-1';
export function recordingUrl(file, probe) {
  const path = musicFile(file, probe);
  return /^(portable\/)?fang-and-feather\//.test(path) ? path + '?mix=' + SCORE_VERSION : path;
}

// Some embedded players can play recordings but have no Web Audio API.
// Share the normal transport, loop, preview and fade timings. Only the
// output stage differs. field-output.js supplies complete clips on this path.
export function elementMixer(probe, initial, now = () => performance.now() / 1000) {
  // A player with fixed volume could turn a saved mute into full volume.
  if (!probe?.canPlayType || !('volume' in probe)) return null;
  try {
    probe.volume = .5;
    if (probe.volume !== .5) return null;
  } catch { return null; }

  const channels = new Set();
  let volume = initial, hidden = false, frame = 0;
  // Only animate while a fade is in progress. Multiple simultaneous
  // crossfades and the background under a preview share this one clock.
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint() {
    frame = 0;
    const time = now();
    background.advance(time);
    for (const c of channels) {
      c.gain.advance(time);
      const level = hidden ? 0 : volume * .5 * .9 * c.gain.value * (c.preview ? 1 : background.value);
      if (c.el.volume !== level) c.el.volume = Math.min(1, Math.max(0, level));
    }
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    paint();
  }
  // Linear segments in seconds. A new scene can interrupt a ramp at
  // the last rendered volume, including midway through the boss cut.
  class Fader {
    constructor(value) {
      this.value = this.from = value;
      this.time = now();
      this.queue = [];
    }
    cancelScheduledValues(time) {
      this.queue.length = 0;
      this.from = this.value;
      this.time = time;
    }
    setValueAtTime(value, time) {
      if (time <= now()) {
        this.from = this.value = value;
        this.time = time;
        sync();
      } else {
        this.queue.push({ time, value, hold: true });
        schedule();
      }
    }
    linearRampToValueAtTime(value, time) {
      this.queue.push({ time, value });
      schedule();
    }
    advance(time) {
      while (this.queue.length) {
        const next = this.queue[0];
        if (time < next.time) {
          if (!next.hold && time >= this.time) {
            this.value = this.from + (next.value - this.from) * (time - this.time) / (next.time - this.time);
          }
          schedule();
          return;
        }
        this.from = this.value = next.value;
        this.time = next.time;
        this.queue.shift();
      }
    }
  }
  const background = new Fader(1);
  return {
    now,
    connect(el, value, preview) {
      const c = { el, preview, gain: new Fader(value), disconnect() { channels.delete(c); } };
      channels.add(c);
      sync();
      return { gain: c };
    },
    setVolume(level) { volume = level; sync(); },
    setHidden(value) { hidden = value; sync(); },
    get background() { return background.value; },
    quiet(value) {
      const time = now();
      background.cancelScheduledValues(time);
      background.linearRampToValueAtTime(value ? 0 : 1, time + (value ? .024 : .12));
    },
  };
}
