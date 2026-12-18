// The album is a normal media element. A listener can opt into the
// game's recorded parts without interrupting playback or the download.
// Leave the element's output alone, even if a decoder cannot play a part.
import { BattleScore, battleParts } from '../js/engine/battle-score.js';
import { recordingUrl } from '../js/engine/music-output.js?mix=fang-and-feather-1';

export function fightMix(audio, root) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const buttons = root.querySelectorAll('button');
  const help = root.querySelector('#mix-help');
  let score, file, ctx, track, battle, frame = 0, intensity = 0;
  let failed = false;

  function stop(release) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    battle?.stop(release);
  }

  function show() {
    for (const b of buttons) b.setAttribute('aria-pressed', String(Number(b.dataset.pressure) === intensity));
    if (failed) help.textContent = 'Only the album mix is available. Select a fight to retry.';
    else if (!intensity) help.textContent = 'Hear the extra instruments from a fight.';
    else if (audio.paused) help.textContent = 'Press play to hear the fight build.';
    else if (battle?.status === 'loading') help.textContent = 'Loading the fight instruments…';
    else help.textContent = intensity === 1 ? 'Full drums and a new countermelody.' : 'Extra percussion joins on the beat.';
  }

  function fallback() {
    stop(true);
    failed = true;
    intensity = 0;
    show();
  }

  function tick() {
    frame = 0;
    if (battle.status === 'unavailable') return fallback();
    if (battle.status === 'ready') battle.tick(null, intensity);
    frame = requestAnimationFrame(tick);
  }

  function update() {
    const volume = audio.muted ? 0 : audio.volume;
    // A fixed-volume media player cannot reserve the normal headroom.
    // In that case carry the trim on the extra instruments alone.
    if (track) track.gain.gain.setTargetAtTime(volume > .84 ? .62 : volume, ctx.currentTime, .01);
    if (!score || !intensity || !ctx || !volume || audio.paused || audio.ended || audio.error || document.hidden) {
      stop(false);
    } else {
      if (battle.track !== track) {
        const parts = file.replace('fang-and-feather/', 'fang-and-feather/parts/');
        const url = '../audio/music/' + recordingUrl(parts, audio);
        battle.load(track, score, url).then(show);
      }
      if (!frame) frame = requestAnimationFrame(tick);
    }
    show();
  }

  function resume() {
    if (!intensity || !score) return;
    try {
      if (!ctx) {
        ctx = new Audio();
        const gain = ctx.createGain();
        gain.connect(ctx.destination);
        track = { el: audio, gain };
        battle = new BattleScore(ctx);
      }
      if (ctx.state !== 'running') ctx.resume().catch(fallback);
    } catch { fallback(); }
  }

  for (const button of buttons) button.addEventListener('click', () => {
    failed = false;
    intensity = Number(button.dataset.pressure);
    resume();
    update();
  });
  for (const event of ['playing', 'volumechange', 'pause', 'ended', 'error']) audio.addEventListener(event, update);
  audio.addEventListener('seeking', () => { if (!audio.loop || audio.currentTime > .05) battle?.stop(); });
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => stop(true));
  window.addEventListener('pageshow', update);

  return {
    resume,
    select(song) {
      stop(true);
      file = song;
      score = battleParts(file);
      failed = false;
      root.hidden = !Audio || !score;
      show();
    },
  };
}
