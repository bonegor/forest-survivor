// The recording is the clock. Each answer has a place in its harmony.
// Never let a free-running beat timer drift away from an HTML media player.
import { BATTLE_PARTS } from './battle-parts.js';
import { stripLead } from './sample-strip.js';

const RATE = 44100;
const LOOK_AHEAD = .21;
const FIRST = 0, SECOND = 1, TURN = 2, STING = 3;

export function battleParts(file) {
  const match = /^fang-and-feather\/([a-z-]+)\.ogg$/.exec(file);
  return match && Object.hasOwn(BATTLE_PARTS, match[1]) ? BATTLE_PARTS[match[1]] : null;
}

// Score pressure locally. A hundred enemies off camera should leave the
// melody alone. This is measured in world pixels, independent of zoom.
export function pressure(game) {
  const { player, enemies, boss } = game;
  let amount = 0;
  if (boss && !boss.dead && !boss.sealed && !boss.sleeping && boss.maxHp > 0) {
    amount = .47 + .53 * (1 - boss.hp / boss.maxHp);
  }
  for (let i = 0; i < enemies.length && amount < 1; i++) {
    const e = enemies[i];
    if (e === boss || e.dead || e.prop || e.sealed || e.dormant || e.sleeping || e.aware === false) continue;
    const dx = player.x - e.x, dy = player.y - e.y;
    const d2 = dx*dx + dy*dy;
    if (d2 < 150*150) amount += (e.elite ? .19 : .065) * (d2 < 78*78 ? 1.8 : 1);
  }
  return Math.min(1, amount);
}

// A pair of alternating hands. Keep one bar open for every four as
// pressure builds. In a crescendo an instrumental answer replaces it.
export function phrase(score, bar, intensity, pass) {
  const answer = score.grid[Math.floor(bar / 4)];
  if (!answer || intensity < .31) return [];
  const step = bar % 4;
  const level = Math.min(1, .34 + .66 * intensity);
  if (step === 3) {
    if (intensity < .53) return [];
    if (intensity < .75) return [[TURN, .61 * level]];
    return [[TURN, .65 * level], [answer, .92 * level]];
  }
  if (step === 1 && intensity < .55) return [];
  // Change who leads the next phrase without touching gameplay RNG.
  const second = (Math.floor(bar/4) + bar + pass) % 2;
  return [[second ? SECOND : FIRST, level * (step === 1 ? .75 : 1)]];
}

export class BattleScore {
  constructor(ctx) {
    this.ctx = ctx;
    this.lead = 0;
    this.voices = new Set();
    this.starts = 0;
    this.offsets = new Float64Array(10);
    this.reset();
  }

  reset() {
    this.intensity = 0;
    this.bar = -1;
    this.lastTime = null;
    this.offsetCount = 0;
    this.nextCheck = 0;
    this.boostUntil = 0;
    this.pass = 0;
  }

  async load(track, score, url) {
    this.stop(true);
    this.track = track;
    this.score = score;
    this.status = 'loading';
    let request;
    try {
      request = this.request = new AbortController();
      const result = await fetch(url, { signal: request.signal });
      if (!result.ok) throw new Error('Missing battle parts');
      const data = await result.arrayBuffer();
      if (request.signal.aborted) return;
      const buffer = await this.ctx.decodeAudioData(data);
      if (request.signal.aborted) return;
      // Reject stale strips and misplaced codec fallbacks. The decoder
      // may resample to the hardware rate, so compare durations in seconds.
      const frames = (Math.max(...score.grid) + 1) * score.stride;
      this.lead = stripLead(buffer, frames, /\.mp3(?:\?|$)/.test(url));
      if (this.lead === null) throw new Error('Wrong battle parts');
      this.buffer = buffer;
      this.status = 'ready';
    } catch {
      // The song already plays in full. Do not retry every animation frame.
      if (!request?.signal.aborted) this.status = 'unavailable';
    }
  }

  quiet() {
    const now = this.ctx.currentTime;
    for (const { source, gain } of this.voices) {
      gain.gain.setTargetAtTime(0, now, .011);
      source.stop(now + .065);
    }
    this.voices.clear();
  }

  stop(release = false) {
    if (this.lastTime !== null || this.voices.size) {
      this.quiet();
      this.reset();
    }
    if (!release) return;
    this.launch = null;
    this.request?.abort();
    this.track = this.request = this.buffer = this.score = null;
    this.status = 'idle';
  }

  play(slot, level, downbeat) {
    if (!this.buffer) return;
    const { ctx, score } = this;
    const stride = score.stride / RATE;
    // The full transient reaches the beat. Trim only the start of the
    // pickup if a frame was late. Never delay the rest of the bar.
    const start = downbeat - 15 / score.bpm;
    const when = Math.max(start, ctx.currentTime);
    const skip = when - start;
    if (skip > 15 / score.bpm + .015) return;
    const gain = ctx.createGain(), source = ctx.createBufferSource();
    gain.gain.value = level;
    source.buffer = this.buffer;
    source.connect(gain);
    gain.connect(this.track.gain); // same fades, ducking, mute and preview bus
    const voice = { source, gain };
    this.voices.add(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      this.voices.delete(voice);
    };
    try {
      source.start(when, this.lead + slot * stride + skip, stride - skip);
      this.starts++;
    } catch {
      // A context can be closed while the music element is still playing.
      source.onended();
      this.buffer = null;
      this.status = 'unavailable';
    }
  }

  // Some media elements publish their playhead one packet at a time.
  // Infer the clock offset from recent samples on the same uninterrupted
  // play. A stale packet can only make that offset larger. When both
  // clocks move smoothly, average away sub-frame rounding instead.
  position(now, time) {
    const offsets = this.offsets;
    offsets[this.offsetCount++ % offsets.length] = now - time;
    const count = Math.min(this.offsetCount, offsets.length);
    let lo = Infinity, hi = -Infinity, sum = 0;
    for (let i = 0; i < count; i++) {
      lo = Math.min(lo, offsets[i]);
      hi = Math.max(hi, offsets[i]);
      sum += offsets[i];
    }
    const estimate = now - (hi - lo < .009 ? sum / count : lo);
    return Math.min(time + .05, Math.max(time - .006, estimate));
  }

  // The soundtrack page can audition a fixed pressure on the same clock
  // as a live fight. It has no player, enemies or ultimate to simulate.
  tick(game, previewPressure) {
    if (!this.buffer) return;
    const el = this.track.el, now = this.ctx.currentTime;
    // A native loop can briefly set seeking at the seam.
    if (el.seeking && el.loop && el.currentTime < .05 && this.lastTime > el.duration - .25) return;
    if (el.paused || el.seeking || el.readyState < 2 || el.playbackRate !== 1 || el.error) {
      this.stop();
      return;
    }
    if (now < this.nextCheck) return;
    this.nextCheck = now + .04;
    const raw = el.currentTime, beat = 60 / this.score.bpm;
    const barSec = 4 * beat, bars = this.score.grid.length * 4;
    const dt = this.lastTime === null ? 0 : now - this.lastClock;
    if (this.lastTime !== null) {
      const change = raw - this.lastTime;
      const wrapped = change < 0 && Math.abs(change + bars*barSec - dt) < .1;
      if (wrapped) {
        this.pass++;
        this.offsetCount = 0;
      }
      // A seek or a stall invalidates both sounding and future hits.
      else if (Math.abs(change - dt) > .11 || raw === this.lastTime && now - this.movedAt > .13) {
        this.stop();
        return;
      }
    }
    if (raw !== this.lastTime) this.movedAt = now;
    const time = this.position(now, raw);
    this.lastTime = raw;
    this.lastClock = now;
    if (game?.ultLaunch?.started && game.ultLaunch !== this.launch) {
      this.launch = game.ultLaunch;
      this.boostUntil = now + 8 * beat;
      const next = Math.ceil((time + .04) / beat) * beat;
      this.play(STING, .86, now + next - time);
    }
    const target = now < this.boostUntil ? 1 : previewPressure ?? pressure(game);
    const tau = target > this.intensity ? .43 : 1.65;
    this.intensity += (target - this.intensity) * (1 - Math.exp(-Math.min(dt, .25) / tau));
    const nextBar = Math.ceil(time / barSec), left = nextBar * barSec - time;
    // At an album track change the next beat belongs to a different
    // song. Only a looping player needs the pickup for its own bar one.
    if (el.loop === false && nextBar >= bars) return;
    const bar = nextBar % bars;
    if (left > LOOK_AHEAD || bar === this.bar) return;
    this.bar = bar;
    for (const [slot, gain] of phrase(this.score, bar, this.intensity, this.pass)) {
      this.play(slot, gain, now + left);
    }
  }
}
