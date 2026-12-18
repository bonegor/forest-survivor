import { SECOND_WIND as album } from '../js/engine/combat-music.js';
import { recordingUrl, SCORE_VERSION } from '../js/engine/music-output.js?mix=second-wind-2';
import { fightMix } from './fight-mix.js';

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
    channel.onmessage = () => { request++; audio.pause(); };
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
const indexFromLink = () => Math.max(0, album.findIndex(t => t.id === location.hash.slice(1)));
let index = 0;
let source = '';
let request = 0;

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
  const t = audio.currentTime || 0;
  seek.value = t;
  seek.style.setProperty('--played', (100 * t / seek.max) + '%');
  seek.setAttribute('aria-valuetext', clock(t) + ' of ' + byId('length').textContent);
  byId('elapsed').textContent = clock(t);
}

function showState() {
  const playing = !audio.paused && !audio.ended;
  document.body.classList.toggle('playing', playing);
  const label = playing ? 'Pause' : 'Play';
  byId('play').setAttribute('aria-label', label);
  byId('play').title = label;
  rows[index].setAttribute('aria-label', label + ' ' + album[index].name + ' · ' + album[index].place);
}

function failed() {
  byId('message').textContent = 'Couldn’t load the song. Press play to retry or use the MP3 download.';
  showState();
}

// A single element owns the queue. No audio download on page load or focus.
async function play() {
  const ticket = ++request;
  byId('message').textContent = '';
  if (audio.error) audio.load();
  try {
    mix.resume();
    await audio.play();
  } catch (error) {
    if (ticket !== request || error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') byId('message').textContent = 'Press play to continue.';
    else failed();
  }
}

function toggle() {
  if (audio.paused) play();
  else {
    request++;
    audio.pause();
  }
}

function select(i, start, link = true) {
  request++;
  rows[index].removeAttribute('aria-current');
  rows[index].removeAttribute('aria-label');
  index = (i + album.length) % album.length;
  const t = album[index];
  rows[index].setAttribute('aria-current', 'true');
  byId('song').textContent = t.name;
  const note = {
    title: 'The horn call returns in the last boss fight.',
    village: 'Fiddle and flute trade a tavern reel.',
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
  document.title = t.name + ' · Second Wind · Forest Survivor';
  if (link) history.replaceState(null, '', '#' + t.id);
  audio.pause();
  mix.select(t.file);
  source = path(recordingUrl(t.file, audio));
  audio.src = source;
  seek.max = t.seconds;
  seek.disabled = true;
  showState();
  updateTime();
  if (start) play();
}

audio.addEventListener('timeupdate', updateTime);
audio.addEventListener('loadedmetadata', () => { seek.disabled = false; });
audio.addEventListener('play', showState);
audio.addEventListener('pause', showState);
audio.addEventListener('playing', () => { byId('message').textContent = ''; });
audio.addEventListener('error', () => {
  if (source.split('?')[0].endsWith('.ogg') && audio.error && audio.canPlayType('audio/mpeg')) {
    source = byId('mp3').href;
    audio.src = source;
    play();
  } else failed();
});
audio.addEventListener('ended', () => {
  if (index + 1 < album.length) select(index + 1, true);
  else showState();
});
seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); updateTime(); });
byId('play').addEventListener('click', toggle);
byId('prev').addEventListener('click', () => select(index - 1, true));
byId('next').addEventListener('click', () => select(index + 1, true));
byId('repeat').addEventListener('click', event => {
  audio.loop = !audio.loop;
  event.currentTarget.setAttribute('aria-pressed', String(audio.loop));
});
window.addEventListener('hashchange', () => select(indexFromLink(), !audio.paused, false));
window.addEventListener('keydown', event => {
  if (event.code === 'Space' && !event.repeat && event.target === document.body) {
    event.preventDefault();
    toggle();
  }
});
select(indexFromLink(), false, false);
