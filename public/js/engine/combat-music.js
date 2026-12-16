// The music each role plays (MUSIC_ROLES: the menus, a night's battle, a boss, a crypt or Dungeon Run
// floor), each track with a separate ten-second preview for the music menus. Settings keep
// only track ids, role -> id (settings.musicTracks).

// The fifteen-minute combat recordings.
export const LONG_COMBAT_TRACKS = Object.freeze([
  Object.freeze({"id": "clockwork-charge", "name": "Clockwork Charge", "genre": "Orchestral", "piece": "combat-clockwork-charge", "file": "combat/clockwork-charge-15m.mp3", "seconds": 900, "preview": "combat/previews/clockwork-charge-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "lantern-guard", "name": "Lantern Guard", "genre": "Harp", "piece": "combat-lantern-guard", "file": "combat/lantern-guard-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/lantern-guard-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "spark-rush", "name": "Spark Rush", "genre": "Electronic", "piece": "combat-spark-rush", "file": "combat/spark-rush-15m.mp3", "seconds": 900, "preview": "combat/previews/spark-rush-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "dusty-trail-stampede", "name": "Dusty Trail Stampede", "genre": "Country", "piece": "combat-dusty-trail-stampede", "file": "combat/dusty-trail-stampede-15m.mp3", "seconds": 900, "preview": "combat/previews/dusty-trail-stampede-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "steel-tread", "name": "Steel Tread", "genre": "Metal", "piece": "combat-steel-tread", "file": "combat/steel-tread-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/steel-tread-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "bootheel-loop", "name": "Bootheel Loop", "genre": "Country", "piece": "combat-bootheel-loop", "file": "combat/bootheel-loop-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/bootheel-loop-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "neon-motor", "name": "Neon Motor", "genre": "Electronic", "piece": "combat-neon-motor", "file": "combat/neon-motor-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/neon-motor-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "breakbeat-circuit", "name": "Breakbeat Circuit", "genre": "Breakbeat", "piece": "combat-breakbeat-circuit", "file": "combat/breakbeat-circuit-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/breakbeat-circuit-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
]);

// Short, reusable recordings keep the download small; the audio player loops them.
const curated = (id, name, genre, seconds = 0, roles = ['battle', 'boss', 'crypt']) => Object.freeze({
  id, name, genre, roles: Object.freeze(roles), piece: roles.includes('battle') ? 'combat-' + id : 'music-' + id,
  file: `curated/${id}.ogg`, seconds, preview: `curated/previews/${id}-10s.ogg`,
  previewStart: Math.max(0, (seconds - 10) / 2), previewSeconds: 10,
});

// Watchfire recordings are exact musical loops. The preview starts at the
// given bar, so it opens on a downbeat even when the midpoint is a bridge.
const theme = (id, name, genre, bpm, bars, start, menu = false) => Object.freeze({
  id, name, genre, bpm, seconds: bars * 240 / bpm, previewStart: start * 240 / bpm, previewSeconds: 10,
  roles: menu ? Object.freeze(['menu']) : undefined, piece: (menu ? 'music-' : 'combat-') + id,
  file: `watchfire/${id}.ogg`, preview: `watchfire/previews/${id}-10s.ogg`,
});
const CROWN = theme('crown-of-cinders', 'Crown of Cinders', 'Melodic metal', 180, 96, 8);
export const WATCHFIRE = Object.freeze([
  theme('hearthward', 'Hearthward', 'Harp & strings', 84, 48, 8, true),
  theme('one-more-ember', 'One More Ember', 'After a fall', 80, 32, 8, true),
  theme('banners-at-dawn', 'Banners at Dawn', 'Victory march', 120, 40, 8, true),
  theme('dune-dancer', 'Dune Dancer', 'Desert rock', 156, 104, 8),
  theme('rime-runner', 'Rime Runner', 'Orchestral', 150, 88, 16),
  theme('foxglove', 'Foxglove', 'Funk', 147, 96, 8),
  theme('briarbound', 'Briarbound', 'Folk rock', 160, 112, 24),
  theme('the-last-pyre', 'The Last Pyre', 'Metal', 168, 96, 16),
  CROWN,
  theme('hollow-bells', 'Hollow Bells', 'Breakbeat', 144, 96, 0),
  theme('understone', 'Understone', 'Reel', 140, 84, 20),
  theme('ashen-ascent', 'Ashen Ascent', 'Flamenco rock', 175, 100, 24),
]);

// The bell cracks, Second wind and A ring of fire start on bars 1, 41
// and 65. Only this recording has those entrances.
export function bossEntryTime(piece, stage) {
  if (piece !== CROWN.piece) return 0;
  const bars = stage === 3 ? 64 : stage === 2 ? 40 : 0;
  return bars * 240 / CROWN.bpm;
}

export const MUSIC_ROLES = Object.freeze([
  Object.freeze({ id: 'menu', name: 'MENU' }), Object.freeze({ id: 'battle', name: 'BATTLE' }),
  Object.freeze({ id: 'boss', name: 'BOSS' }), Object.freeze({ id: 'crypt', name: 'CRYPT' }),
]);
export const MUSIC_TRACKS = Object.freeze([
  ...WATCHFIRE,
  curated('menu-harp', 'Style of Harp', 'Harp', 81.824989, ['menu']),
  curated('menu-guitar', 'A Small Fire Will Do', 'Guitar', 64, ['menu']),
  curated('boss-battle-2', 'Boss Battle #2', 'Symphonic metal', 26.4827664399),
  curated('epic-boss-battle', 'Epic Boss Battle', 'Orchestral', 123.4285941043),
  curated('boss-battle-6', 'Boss Battle #6 Metal', 'Metal', 209.3544444444),
  curated('battle-theme-a', 'Battle Theme A', 'Orchestral', 92.7103401361),
  curated('fairy-battles', 'Fairy Battles', 'Fantasy synth', 97.3333333333),
  ...LONG_COMBAT_TRACKS,
]);
// These two selections follow a location. A player can also choose any
// individual recording and keep it through every map or floor.
const MAP_THEME = Object.freeze({
  desert: 'dune-dancer', frozen: 'rime-runner', meadow: 'foxglove', forest: 'briarbound', hell: 'the-last-pyre',
});
const FLOOR_THEME = Object.freeze({
  crypt: 'hollow-bells', 'dungeon-crypt': 'hollow-bells', 'dungeon-catacombs': 'understone', 'dungeon-inferno': 'ashen-ascent',
});
const MAPS = Object.freeze({ id: 'map-themes', name: 'By map', genre: '5 themes',
  help: 'Play a different battle theme on each {map}. Choose a song below to use it everywhere.' });
const FLOORS = Object.freeze({ id: 'floor-themes', name: 'By floor', genre: '3 themes',
  help: 'Music changes between the {crypt}, {catacombs} and {inferno}. Choose a song below to keep it on every floor.' });

export const DEFAULT_MUSIC = Object.freeze({
  menu: 'hearthward', battle: MAPS.id, boss: 'crown-of-cinders', crypt: FLOORS.id,
});
// These went into every save before Watchfire, even when nobody opened
// the picker. Keep the four together so the same set can be chosen again.
export const CLASSIC_MUSIC = Object.freeze({
  menu: 'menu-harp', battle: 'boss-battle-2', boss: 'epic-boss-battle', crypt: 'battle-theme-a',
});

export function musicTracksForRole(role) {
  const tracks = MUSIC_TRACKS.filter(track => (track.roles || ['battle', 'boss', 'crypt']).includes(role));
  if (role === 'battle') tracks.unshift(MAPS);
  if (role === 'crypt') tracks.unshift(FLOORS);
  return tracks;
}

// Resolve only at playback or preview time. Saving a preview's resolved
// track here would pin a location-aware choice to the previous level.
export function recordingFor(id, cue) {
  if (id === MAPS.id) id = Object.hasOwn(MAP_THEME, cue) ? MAP_THEME[cue] : MAP_THEME.desert;
  if (id === FLOORS.id) id = Object.hasOwn(FLOOR_THEME, cue) ? FLOOR_THEME[cue] : FLOOR_THEME.crypt;
  return MUSIC_TRACKS.find(track => track.id === id);
}

export function normalizeMusicTrack(id, role = 'battle') {
  return musicTracksForRole(role).some(track => track.id === id) ? id : DEFAULT_MUSIC[role] || DEFAULT_MUSIC.battle;
}

// Every role's choice, each one its role offers or else the role's default.
export function normalizeMusicTracks(value) {
  const choices = value && typeof value === 'object' ? value : {};
  return Object.fromEntries(MUSIC_ROLES.map(({ id }) => [id, normalizeMusicTrack(choices[id], id)]));
}

// The role whose choice a game cue plays, or null for a cue that plays its own piece (victory or results).
export function musicRoleForCue(name) {
  if (name === 'title') return 'menu';
  if (Object.hasOwn(MAP_THEME, name)) return 'battle';
  if (name === 'boss') return 'boss';
  if (name === 'crypt' || (typeof name === 'string' && name.startsWith('dungeon-'))) return 'crypt';
  return null;
}
