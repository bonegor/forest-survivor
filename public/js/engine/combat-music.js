// The music each role plays (MUSIC_ROLES: the menus, a night's battle, a boss, a crypt or Dungeon Run
// floor), each track with a separate ten-second preview for the music menus. Settings keep
// only track ids, role -> id (settings.musicTracks).

// The fifteen-minute combat recordings.
export const LONG_COMBAT_TRACKS = Object.freeze([
  Object.freeze({"id": "clockwork-charge", "name": "Clockwork Charge", "genre": "Orchestral", "piece": "combat-clockwork-charge", "file": "combat/clockwork-charge-15m.mp3", "seconds": 900, "preview": "combat/previews/clockwork-charge-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "lantern-guard", "name": "Lantern Guard", "genre": "Harp", "piece": "combat-lantern-guard", "file": "combat/lantern-guard-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/lantern-guard-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "spark-rush", "name": "Spark Rush", "genre": "Electronic", "piece": "combat-spark-rush", "file": "combat/spark-rush-15m.mp3", "seconds": 900, "preview": "combat/previews/spark-rush-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "dusty-trail-stampede", "name": "Dusty Trail Stampede", "genre": "Country", "piece": "combat-dusty-trail-stampede", "file": "combat/dusty-trail-stampede-steel-15m.mp3", "seconds": 900, "preview": "combat/previews/dusty-trail-stampede-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "steel-tread", "name": "Steel Tread", "genre": "Metal", "piece": "combat-steel-tread", "file": "combat/steel-tread-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/steel-tread-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "bootheel-loop", "name": "Bootheel Loop", "genre": "Country", "piece": "combat-bootheel-loop", "file": "combat/bootheel-loop-steel-15m.mp3", "seconds": 900, "preview": "combat/previews/bootheel-loop-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "neon-motor", "name": "Neon Motor", "genre": "Electronic", "piece": "combat-neon-motor", "file": "combat/neon-motor-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/neon-motor-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
  Object.freeze({"id": "breakbeat-circuit", "name": "Breakbeat Circuit", "genre": "Breakbeat", "piece": "combat-breakbeat-circuit", "file": "combat/breakbeat-circuit-v2-15m.mp3", "seconds": 900, "preview": "combat/previews/breakbeat-circuit-10s.mp3", "previewStart": 445, "previewSeconds": 10}),
]);

// Short, reusable recordings keep the download small; the audio player loops them.
const curated = (id, name, genre, seconds = 0, roles = ['battle', 'boss', 'crypt']) => Object.freeze({
  id, name, genre, roles: Object.freeze(roles), piece: roles.includes('battle') ? 'combat-' + id : 'music-' + id,
  file: `curated/${id}.ogg`, seconds, preview: `curated/previews/${id}-10s.ogg`,
  previewStart: Math.max(0, (seconds - 10) / 2), previewSeconds: 10,
});

// The two scores use exact musical loops. The preview starts at the
// given bar, so it opens on a downbeat even when the midpoint is a bridge.
const theme = (id, name, genre, bpm, bars, start, menu = false, collection = 'watchfire') => Object.freeze({
  id, name, genre, bpm, seconds: bars * 240 / bpm, previewStart: start * 240 / bpm, previewSeconds: 10,
  roles: menu ? Object.freeze(['menu']) : undefined, piece: (menu ? 'music-' : 'combat-') + id,
  file: `${collection}/${id}.ogg`, preview: `${collection}/previews/${id}-10s.ogg`,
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
// Keep the earlier location-aware choices available alongside individual songs.
const MAP_THEME = Object.freeze({
  desert: 'dune-dancer', frozen: 'rime-runner', meadow: 'foxglove', forest: 'briarbound', hell: 'the-last-pyre',
});
const FLOOR_THEME = Object.freeze({
  crypt: 'hollow-bells', 'dungeon-crypt': 'hollow-bells', 'dungeon-catacombs': 'understone', 'dungeon-inferno': 'ashen-ascent',
});

// One recording per destination. The game, release manifest and listening
// page share this running order. The first boss includes optional crypt lords.
function song(cue, place, id, name, genre, bpm, bars, start) {
  const role = musicRoleForCue(cue) || 'menu';
  return Object.freeze({ ...theme(id, name, genre, bpm, bars, start, role === 'menu', 'second-wind'),
    cue, place, role, help: `{Second Wind} · ${place} · ${genre} · ${bpm} BPM` });
}
export const SECOND_WIND = Object.freeze([
  song('title', 'Title', 'over-the-hill', 'Over the Hill', 'Orchestral', 112, 72, 24),
  song('village', 'Camp', 'last-orders', 'Last Orders', 'Tavern reel', 126, 72, 16),
  song('desert', 'The Sunscorch', 'copper-sun', 'Copper Sun', 'Breakbeat', 160, 112, 32),
  song('frozen', 'The Frostfell', 'whitewater', 'Whitewater', 'Drum & bass', 175, 112, 24),
  song('meadow', 'The Bloomvale', 'honey-thief', 'Honey Thief', 'Funk', 140, 88, 16),
  song('forest', 'The Darkwood', 'run-with-the-stag', 'Run with the Stag', 'Folk rock', 144, 96, 24),
  song('hell', 'The Abyss', 'black-glass', 'Black Glass', 'Metal', 168, 96, 32),
  song('dungeon-crypt', 'Crypt', 'lock-and-key', 'Lock and Key', 'Baroque', 150, 88, 8),
  song('dungeon-catacombs', 'Catacombs', 'bone-parade', 'Bone Parade', 'Swing', 144, 88, 16),
  song('dungeon-inferno', 'Inferno', 'fire-below', 'Fire Below', 'Flamenco', 174, 96, 24),
  song('boss', 'First boss', 'red-flag', 'Red Flag', 'Punk rock', 178, 96, 0),
  song('boss-2', 'Second boss', 'iron-wings', 'Iron Wings', 'Orchestral', 162, 88, 0),
  song('boss-3', 'Final boss', 'skybreaker', 'Skybreaker', 'Power metal', 180, 104, 0),
  song('results', 'After a fall', 'the-long-road', 'The Long Road', 'Piano', 86, 40, 8),
  song('victory', 'Victory', 'raise-the-colours', 'Raise the Colours', 'Fanfare', 132, 48, 0),
]);
const byCue = new Map(SECOND_WIND.map(track => [track.cue, track]));

export const MUSIC_TRACKS = Object.freeze([
  ...SECOND_WIND,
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
const MAPS = Object.freeze({ id: 'map-themes', name: 'Watchfire', genre: 'By map',
  help: 'Play a different battle theme on each {map}. Choose a song below to use it everywhere.' });
const FLOORS = Object.freeze({ id: 'floor-themes', name: 'Watchfire', genre: 'By floor',
  help: 'Music changes between the {crypt}, {catacombs} and {inferno}. Choose a song below to keep it on every floor.' });

const AUTO = {
  menu: { id: 'by-place', name: 'By place', genre: 'Second Wind', cue: 'title',
    help: 'Play {Over the Hill} on the title screen and {Last Orders} in camp.' },
  battle: { id: 'by-map', name: 'By map', genre: 'Second Wind', cue: 'desert',
    help: 'Play the {Second Wind} theme for each map. Pick one song below to use it everywhere.' },
  boss: { id: 'by-boss', name: 'By boss', genre: 'Second Wind', cue: 'boss',
    help: 'Play {Red Flag}, {Iron Wings} and {Skybreaker} as each boss arrives.' },
  crypt: { id: 'by-floor', name: 'By floor', genre: 'Second Wind', cue: 'dungeon-crypt',
    help: 'Play the {Second Wind} theme for each floor. A side crypt gets {Lock and Key}.' },
};
const autoById = new Map(Object.entries(AUTO).map(([role, track]) => [track.id, role]));
export const DEFAULT_MUSIC = Object.freeze(Object.fromEntries(MUSIC_ROLES.map(({ id }) => [id, AUTO[id].id])));
export const WATCHFIRE_MUSIC = Object.freeze({
  menu: 'hearthward', battle: MAPS.id, boss: 'crown-of-cinders', crypt: FLOORS.id,
});
// These went into every save before Watchfire, even when nobody opened
// the picker. Keep the four together so the same set can be chosen again.
export const CLASSIC_MUSIC = Object.freeze({
  menu: 'menu-harp', battle: 'boss-battle-2', boss: 'epic-boss-battle', crypt: 'battle-theme-a',
});

// Put the songs written for this tab first. All other combat tracks
// remain available to pin to a particular role.
const options = new Map(MUSIC_ROLES.map(({ id: role }) => {
  const allowed = MUSIC_TRACKS.filter(track => (track.roles || ['battle', 'boss', 'crypt']).includes(role));
  const previous = role === 'battle' ? [MAPS] : role === 'crypt' ? [FLOORS] : [];
  return [role, Object.freeze([Object.freeze(AUTO[role]), ...allowed.filter(t => t.role === role),
    ...allowed.filter(t => t.role && t.role !== role), ...previous, ...allowed.filter(t => !t.role)])];
}));

export function musicTracksForRole(role) {
  return options.get(role) || [];
}

// Resolve only at playback or preview time. Saving a preview's resolved
// track here would pin a location-aware choice to the previous level.
export function recordingFor(id, cue, stage = 1) {
  const role = autoById.get(id);
  if (role) {
    if (role === 'boss' && cue !== 'boss-2' && cue !== 'boss-3') {
      cue = stage === 3 ? 'boss-3' : stage === 2 ? 'boss-2' : 'boss';
    }
    const track = byCue.get(cue === 'crypt' ? 'dungeon-crypt' : cue);
    return track?.role === role ? track : byCue.get(AUTO[role].cue);
  }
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
  if (name === 'title' || name === 'village') return 'menu';
  if (name === 'boss' || name === 'boss-2' || name === 'boss-3') return 'boss';
  if (Object.hasOwn(MAP_THEME, name)) return 'battle';
  if (name === 'crypt' || (typeof name === 'string' && name.startsWith('dungeon-'))) return 'crypt';
  return null;
}
