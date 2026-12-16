const byId = id => document.getElementById(id);
const video = document.querySelector('video');
const watch = byId('watch');
const picker = byId('picker');
const roster = byId('roster');
const tips = {
  knight: 'Turn left or right to aim. Clear one side of the pack before you turn. Let your health recover while you make another pass.',
  archer: 'Take a short step toward the pack, then stop to hold your aim. Line up two or three foes so the same arrow can pierce them.',
  mage: 'Loop around the nearest foes to bunch them together. A fireball bursts on impact and catches the pack behind the first hit.',
  rogue: 'Keep moving. Your blades can find the nearest foe behind you. Slip past the edge of a crowd and let it follow in a line.',
  necromancer: 'Stay close to your guards. Leave a trail of poison across the route the next wave will take. Each starting weapon has its own evolution.',
  paladin: 'Smite seeks out strong foes. Lead a champion toward smaller enemies so that you can heal from those kills while you fight.',
  druid: 'Circle a stand of trees to keep your damage bonus. Move past the foes you root while they are still stuck.',
  berserker: 'Turn toward a clear landing spot before a leap. When your health runs low, use Red Frenzy near a pack you can finish to heal from kills.',
  witchhunter: 'Your crossbow hunts strong targets. Pull a champion away from the pack and save Purge for the moment the gap closes.',
  footman: 'Lead the horde in a line, then turn into a gap. Linebreaker cuts ahead and behind, and its shock travels into the ranks.',
  marksman: 'Pick the first target carefully. Fire into the middle of a row so both halves of your split bolt have somewhere to go.',
  templar: 'Guide enemies through your ward. Cross its seal when the path is clear to ready your blade again.',
  trailblazer: 'Turn a corner after the first shot. Enemies following the bend will cross the tripline your arrow left behind.',
  thornkeeper: 'Keep the nearest enemy in view. Circle it so the pack follows into the path of the thorns as they close in.',
  wraith: 'Draw enemies past the last shade you left behind. Attack from the far side of the pack to catch them between two cuts.',
  gravebinder: 'Stay near a few lesser enemies while fighting a champion. They feed the crows. Call your army if the crowd cuts off your retreat.',
  arcanist: 'Move along a thin edge of the pack. Your second arc can catch enemies coming up behind you, so keep the first arc on the main group.',
  praetorian: 'Face a narrow gap and advance one cut at a time. Heavy Plate adds one point of armor but costs you speed.',
  seraph: 'Keep the closest enemy just ahead. When others try to surround you, sweep the flanks and use Sanctum to heal.',
  boltguard: 'Keep lesser foes in a line between you and the champion. Your bolts grow stronger on the way through.',
  swordbearer: 'Walk in a wide loop to charge a longer cut. The backswing can guard your retreat when a second pack arrives.',
  sentinel: 'Turn left or right for two cuts. Watch for the glint on your shield and face the lane you want to open for the bash.',
  eanasir: 'The whip marks a foe for a stronger disc hit. Pull enemies close with Liquidation, then make room for the returning copper.',
};

// The trailer is silent until requested. Give playback back to the game
// or album if that tab resumes while this page is still open.
let channel;
function disconnect() {
  channel?.close();
  channel = null;
}
function unavailable() {
  watch.hidden = true;
  video.controls = true;
  byId('download').hidden = false;
}
video.querySelector('source').addEventListener('error', unavailable);
video.addEventListener('error', unavailable);
video.addEventListener('play', () => {
  watch.hidden = true;
  video.controls = true;
  if (!window.BroadcastChannel || channel) return;
  try {
    channel = new BroadcastChannel('fs-soundtrack');
    channel.onmessage = () => video.pause();
    channel.postMessage('trailer');
  } catch { /* Playback is independent in isolated contexts. */ }
});
video.addEventListener('pause', disconnect);
window.addEventListener('pagehide', () => { video.pause(); disconnect(); });
if (video.canPlayType('video/mp4')) {
  video.controls = false;
  watch.hidden = false;
  watch.addEventListener('click', () => {
    video.play().then(() => video.focus({ preventScroll: true }), unavailable);
  });
} else unavailable();

const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};

function sprite(node, index) {
  node.style.backgroundPosition = (index % 6) * 20 + '% ' + Math.floor(index / 6) * (100 / 3) + '%';
}

function recipe(r) {
  const block = el('div', '', 'recipe');
  const ingredients = el('p', '');
  ingredients.append(el('strong', r.weapon), ' at rank ' + r.rank, el('br', ''),
    '+ ', el('strong', r.partner), el('br', ''), '+ a chest');
  const note = r.need ? r.need + (r.buy ? ', then buy it in the Armory.' : '.') : 'This relic is available from the start.';
  const reveal = el('details', '');
  reveal.append(el('summary', 'Reveal evolution'), el('strong', r.evolution));
  block.append(ingredients, el('p', note, 'condition'), reveal);
  return block;
}

function assemble(heroes) {
  const buttons = heroes.map((h, i) => {
    const option = el('option', h.title);
    option.value = h.id;
    picker.append(option);
    const button = el('button', '');
    button.type = 'button';
    button.title = h.title;
    button.setAttribute('aria-label', h.title);
    const face = el('span', '', 'sprite');
    sprite(face, i);
    button.append(face);
    button.addEventListener('click', () => select(i, true));
    button.addEventListener('keydown', e => {
      const colCount = getComputedStyle(roster).gridTemplateColumns.split(' ').length;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowUp: i - colCount, ArrowDown: i + colCount,
        Home: 0, End: heroes.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select((next + heroes.length) % heroes.length, true, true);
    });
    roster.append(button);
    return button;
  });
  function select(index, link = false, focus = false) {
    const h = heroes[index];
    picker.value = h.id;
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === index));
      b.tabIndex = i === index ? 0 : -1;
    });
    if (focus) buttons[index].focus();
    sprite(byId('figure'), index);
    byId('name').textContent = h.name;
    byId('role').textContent = h.title;
    byId('tip').textContent = tips[h.id];
    byId('ultimate').textContent = 'Survive 2 minutes as the ' + h.title + ' to unlock ' + h.ultimate + '. Use it when your Fury fills.';
    byId('join').textContent = h.id === 'knight' ? 'The Knight joins you at the start.'
      : h.id === 'eanasir' ? 'Win a run carrying all six cursed copper discs to recruit the Copper Merchant.'
      : 'After recruiting the ' + h.after + ', last ' + h.minutes + ' minutes in a new run with any hero to recruit the ' + h.title + '.';
    byId('enter').textContent = h.dungeon ? 'Beat the Dungeon with the ' + h.dungeon + ' to enter with this hero.'
      : 'The ' + h.title + ' can enter the Dungeon as soon as the north gate opens.';
    byId('recipes').replaceChildren(...h.recipes.map(recipe));
    if (link) history.replaceState(null, '', '#' + h.id);
  }
  function followLink() {
    const i = heroes.findIndex(h => h.id === location.hash.slice(1));
    if (i < 0) return;
    select(i);
    byId('heroes').scrollIntoView();
  }
  picker.hidden = false;
  picker.addEventListener('change', () => select(picker.selectedIndex, true));
  window.addEventListener('hashchange', followLink);
  select(0);
  followLink();
}

try {
  const response = await fetch('heroes.json');
  if (!response.ok) throw new Error('Roster unavailable');
  assemble(await response.json());
} catch {
  byId('problem').textContent = 'The roster could not load. Try reloading, or check your hero’s recipe in the game.';
  byId('problem').hidden = false;
}
