import { clamp } from '../engine/util.js';

// The Armory's list: its groups, each upgrade of UPGRADES in one of them (test/menu-review.test.js).
export const UPGRADE_GROUPS = [
  ['power', 'POWER', ['might', 'haste', 'reach', 'endurance', 'velocity', 'echo']],
  ['survival', 'SURVIVAL', ['armor', 'vitality', 'recovery', 'swiftness', 'revival', 'phoenix']],
  ['preparation', 'PREPARATION', ['arsenal', 'reliquary', 'magnet', 'fortune', 'wisdom', 'greed', 'reroll', 'banish']],
];

// Each heading occupies a row but never takes focus. Keep one ordered set
// of IDs for keys and controllers in both the list and the portrait grid.
const ids = UPGRADE_GROUPS.flatMap(g => g[2]);
function makeRows(cols) {
  const rows = [];
  for (const [, head, group] of UPGRADE_GROUPS) {
    rows.push({ head });
    for (let i = 0; i < group.length; i += cols) rows.push({ items: group.slice(i, i + cols) });
  }
  return rows;
}
const list = makeRows(1), pairs = makeRows(2);

export function armoryLayout(W, H) {
  const portrait = H >= 400 && H > W * 1.15;
  const rows = portrait ? pairs : list;
  const width = Math.min(W - (portrait ? 16 : 24), 540), x = Math.round((W - width) / 2);
  const listW = portrait ? width : Math.min(190, Math.floor(width * .46));
  const top = portrait ? 38 : 43, detailX = portrait ? x : x + listW + 10;
  const detailW = portrait ? width : width - listW - 10;
  const reserved = portrait ? clamp(Math.round(H / 4), 159, 196) : 0;
  // Leave the Buy and Back buttons in place when scrolling or buying.
  const space = H - top - (portrait ? reserved + 54 : 34);
  const step = portrait ? clamp(Math.floor(space / rows.length), 29, 50) : 22;
  const height = Math.floor(space / step) * step;
  const detailH = portrait ? reserved : Math.min(height, detailW < 150 ? 218 : 184);
  const detailY = portrait ? H - 48 - detailH : top;
  return { portrait, ids, rows, x, top, listW, height, step, detailX, detailY, detailW, detailH };
}

// Move within a group or to the same column in the next group. A short
// final row takes either column. Page keys count visible rows.
export function armoryStep(layout, at, horizontal, vertical) {
  const { rows, ids } = layout;
  const r = rows.findIndex(row => row.items?.includes(ids[at]));
  const col = rows[r].items.indexOf(ids[at]);
  if (horizontal) return rows[r].items[col + horizontal] || ids[at];
  let next = r;
  for (let i = 0; i < Math.abs(vertical); i++) {
    do next += Math.sign(vertical); while (rows[next]?.head);
    if (!rows[next]) return i === 0 ? (vertical < 0 ? ids[at] : null) : vertical < 0 ? ids[0] : ids.at(-1);
  }
  return rows[next].items[col] || rows[next].items[0];
}
