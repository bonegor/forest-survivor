// Enamel and brass for the plates in the menus and on the village signs.
const INK = '#0d0b19', GOLD = '#fee761';

// Two steps at the corners, the edge catching light from above.
export function bevel(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillRect(x + 2, y, w - 4, h);
}

export function enamel(ctx, x, y, w, h, lit, gold, pulse = false) {
  bevel(ctx, x, y, w, h, INK);
  bevel(ctx, x + 1, y + 1, w - 2, h - 2, pulse ? '#e79b46' : lit ? '#d07a35' : gold ? '#81503a' : '#3a425d');
  bevel(ctx, x + 2, y + 2, w - 4, h - 4, lit ? '#473144' : '#171a30');
  ctx.fillStyle = lit ? '#613d42' : '#222a44';
  ctx.fillRect(x + 3, y + 3, w - 6, Math.floor(h / 2) - 3);
  ctx.fillStyle = lit ? '#8a5545' : '#343f5c';
  ctx.fillRect(x + 4, y + 2, w - 8, 1);
  ctx.fillStyle = pulse ? '#fff6c2' : lit ? GOLD : gold ? '#f0b955' : '#8f7658';
  ctx.fillRect(x + 3, y + 1, w - 6, 1);
  // Brass shoulder pieces and a highlight at the turn of the metal.
  for (const i of [0, 1]) {
    const side = i ? x + w - 2 : x + 1, corner = i ? x + w - 3 : x + 2;
    ctx.fillStyle = lit ? '#fff3a8' : gold ? '#ffe28f' : '#dba569';
    ctx.fillRect(corner, y + 2, 1, 1);
    ctx.fillRect(side, y + 3, 1, 3);
    ctx.fillStyle = lit ? GOLD : gold ? '#eca457' : '#a17950';
    ctx.fillRect(side, y + h - 5, 1, 2);
    ctx.fillRect(corner, y + h - 3, 1, 1);
    ctx.fillRect(i ? corner - 3 : corner + 1, y + h - 2, 3, 1);
  }
}
