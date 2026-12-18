import { FANG_AND_FEATHER as album, currentSongId } from '../js/engine/combat-music.js?mix=fang-and-feather-1';
import { recordingUrl, SCORE_VERSION } from '../js/engine/music-output.js?mix=fang-and-feather-1';
import { fightMix } from './fight-mix.js?mix=fang-and-feather-1';

const byId = id => document.getElementById(id);
const audio = document.querySelector('audio');
const seek = byId('seek');
const mix = fightMix(audio, byId('mix'));
const list = byId('list');

// Let the player listen while doing other things. On return to an audible
// game, or playback from another copy of this album, pause at the same bar.
let channel;
function listen() {
  if (channel || !window.BroadcastChannel) return;
  try {
    channel = new BroadcastChannel('fs-soundtrack');
    channel.onmessage = pause;
  } catch { /* Isolated browser contexts can still play the album. */ }
}
function disconnect() {
  channel?.close();
  channel = null;
}
audio.addEventListener('play', () => { listen(); channel?.postMessage('album'); });
audio.addEventListener('pause', disconnect);
window.addEventListener('pagehide', disconnect);
window.addEventListener('pageshow', () => { if (!audio.paused) listen(); });
// Some mobile systems only let hardware buttons control playback volume.
const volume = byId('volume');
// Leave 1.5 dB for the sum of the recording and the extra fight parts.
// Both use the same coefficient, even when comparing at full volume.
const level = () => .84 * volume.value / 100;
try {
  audio.volume = level();
  if (Math.abs(audio.volume - level()) < .001) {
    byId('volume-control').hidden = false;
    volume.addEventListener('input', () => { audio.volume = level(); });
  }
} catch { /* Leave system volume in charge. */ }
const two = n => String(n).padStart(2, '0');
const clock = seconds => Math.floor(seconds / 60) + ':' + two(Math.floor(seconds % 60));
const artwork = {
  desert: 'desert', frozen: 'frozen', meadow: 'meadow', hell: 'hell', village: 'meadow',
  'dungeon-crypt': 'forest', 'dungeon-catacombs': 'desert', 'dungeon-inferno': 'hell',
  boss: 'desert', 'boss-2': 'frozen', 'boss-3': 'hell', victory: 'meadow',
};
const path = file => '../audio/music/' + file;
const indexFromLink = () => Math.max(0, album.findIndex(t => t.id === currentSongId(location.hash.slice(1))));
let index = 0;
let source = '';
let request = 0;
let pendingTime = 0;
let wantsPlay = false;

byId('total').textContent = album.length + ' songs · ' + clock(Math.round(album.reduce((n, t) => n + t.seconds, 0)));
const rows = album.map((t, i) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  for (const [kind, label] of [['number', two(i + 1)], ['name', t.name], ['place-name', t.place], ['duration', clock(Math.round(t.seconds))]]) {
    const field = document.createElement('span');
    field.className = kind;
    field.textContent = label;
    button.append(field);
  }
  button.addEventListener('click', () => i === index ? toggle() : select(i, true));
  item.append(button);
  list.append(item);
  return button;
});

function updateTime() {
  const t = pendingTime ?? audio.currentTime;
  seek.value = t;
  seek.style.setProperty('--played', (100 * t / seek.max) + '%');
  seek.setAttribute('aria-valuetext', clock(t) + ' of ' + byId('length').textContent);
  byId('elapsed').textContent = clock(t);
}

function showState() {
  const playing = !audio.paused && !audio.ended && !audio.error;
  document.body.classList.toggle('playing', playing);
  const label = playing ? 'Pause' : 'Play';
  byId('play').setAttribute('aria-label', label);
  byId('play').title = label;
  rows[index].setAttribute('aria-label', label + ' ' + album[index].name + ' · ' + album[index].place);
}

function failed() {
  wantsPlay = false;
  byId('message').textContent = 'Couldn’t load the song. Press play to retry or use the MP3 download.';
  showState();
}

// A single element owns the queue. No audio download on page load or focus.
async function play() {
  const ticket = ++request;
  wantsPlay = true;
  byId('message').textContent = '';
  if (audio.error) {
    pendingTime ??= audio.currentTime;
    audio.load();
  }
  try {
    mix.resume();
    if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) applyCue();
    await audio.play();
  } catch (error) {
    if (ticket !== request || error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') {
      wantsPlay = false;
      byId('message').textContent = 'Press play to continue.';
    } else if (!audio.error) failed(); // Media errors have their own recovery below.
  }
}

function pause() {
  request++;
  wantsPlay = false;
  audio.pause();
}

function toggle() {
  if (audio.paused || audio.error) play();
  else pause();
}

function select(i, start, { link = true, at = 0 } = {}) {
  pause();
  rows[index].removeAttribute('aria-current');
  rows[index].removeAttribute('aria-label');
  index = (i + album.length) % album.length;
  const t = album[index];
  rows[index].setAttribute('aria-current', 'true');
  byId('song').textContent = t.name;
  const note = {
    title: 'Listen for the opening three notes again in Sky Hunt.',
    village: 'Guitar and piano trade the tune over a plucked cello.',
    results: 'The cello answers a falling piano line.',
    victory: 'The title melody returns in the strings.',
  }[t.cue];
  byId('note').hidden = !note;
  byId('note').textContent = note || '';
  byId('place').textContent = two(index + 1) + ' · ' + t.place;
  byId('style').textContent = t.genre + ' · ' + t.bpm + ' BPM';
  byId('length').textContent = clock(Math.round(t.seconds));
  byId('message').textContent = '';
  byId('cover').src = (artwork[t.cue] || 'forest') + '.png?mix=' + SCORE_VERSION;
  byId('mp3').href = path(recordingUrl('portable/' + t.file.replace(/\.ogg$/, '.mp3')));
  byId('mp3').download = two(index + 1) + ' - ' + t.name + '.mp3';
  document.title = t.name + ' · Fang & Feather · Forest Survivor';
  pendingTime = at > 0 && at < t.seconds ? at : 0;
  if (link) {
    const url = new URL(location.href);
    url.hash = t.id;
    if (pendingTime) url.searchParams.set('t', pendingTime);
    else url.searchParams.delete('t');
    history.replaceState(history.state, '', url);
  }
  mix.select(t.file);
  source = path(recordingUrl(t.file, audio));
  audio.src = source;
  seek.max = t.seconds;
  seek.disabled = false;
  showState();
  updateTime();
  if (start) play();
}

audio.addEventListener('timeupdate', updateTime);
// A timestamp or a scrub before Play cues the selected passage without
// downloading the recording. Even with preload=none, WebKit can load
// metadata from cache and round a paused MP3 seek to the previous frame.
// Keep the exact cue visible and editable until the listener presses Play.
function applyCue() {
  if (!wantsPlay || pendingTime === null) return;
  if (pendingTime) audio.currentTime = pendingTime;
  pendingTime = null;
  updateTime();
}
audio.addEventListener('loadedmetadata', applyCue);
audio.addEventListener('play', () => {
  if (!audio.paused) wantsPlay = true;
  showState();
});
audio.addEventListener('pause', () => {
  // A media key can pause the player outside the page controls. An
  // automatic pause on a decoder error still needs format recovery.
  if (audio.paused && !audio.error && !audio.ended) wantsPlay = false;
  showState();
});
audio.addEventListener('playing', () => { byId('message').textContent = ''; });
audio.addEventListener('error', () => {
  // Firefox reports MEDIA_ERR_ABORTED while navigating away, before pagehide.
  // Never start another download for a canceled stream or a paused song.
  const error = audio.error;
  if (!error || error.code === MediaError.MEDIA_ERR_ABORTED || !wantsPlay) return;
  pendingTime ??= audio.currentTime;
  if (source.split('?')[0].endsWith('.ogg') && audio.canPlayType('audio/mpeg')) {
    source = byId('mp3').href;
    audio.src = source;
    play();
  } else failed();
});
audio.addEventListener('ended', () => {
  if (index + 1 < album.length) select(index + 1, true);
  else { wantsPlay = false; showState(); }
});
seek.addEventListener('input', () => {
  if (pendingTime !== null || audio.error) pendingTime = Number(seek.value);
  else audio.currentTime = Number(seek.value);
  updateTime();
});
byId('play').addEventListener('click', toggle);
byId('prev').addEventListener('click', () => select(index - 1, true));
byId('next').addEventListener('click', () => select(index + 1, true));
byId('repeat').addEventListener('click', event => {
  audio.loop = !audio.loop;
  event.currentTarget.setAttribute('aria-pressed', String(audio.loop));
});
window.addEventListener('hashchange', () => select(indexFromLink(), !audio.paused));
byId('highlight').addEventListener('click', event => {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const url = new URL(event.currentTarget.href);
  const i = album.findIndex(t => t.id === url.hash.slice(1));
  if (i < 0) return;
  event.preventDefault();
  select(i, true, { at: Number(url.searchParams.get('t')) });
});
window.addEventListener('keydown', event => {
  if (event.code === 'Space' && !event.repeat && event.target === document.body) {
    event.preventDefault();
    toggle();
  }
});
// An old bookmark can carry an earlier mix tag. Keep the chosen
// song and any other parameters when sharing the new recording.
const landing = new URL(location.href);
const previous = landing.hash.slice(1);
const song = currentSongId(previous);
const edition = landing.searchParams.get('mix');
if (song !== previous || (/^(second-wind|fang-and-feather)-\d+$/.test(edition) && edition !== SCORE_VERSION)) {
  landing.hash = song;
  landing.searchParams.set('mix', SCORE_VERSION);
  history.replaceState(history.state, '', landing);
}
select(indexFromLink(), false, { link: false, at: Number(landing.searchParams.get('t')) });
