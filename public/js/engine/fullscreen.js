// A portal can put its iframe into fullscreen. In a cross-site frame the game's
// own fullscreenElement stays null. Asking again can leave Chrome's next
// requests pending even after the host has returned to the page. The frame
// can see its own dimensions, but cannot read the host's document. Compare
// both axes with a rounding allowance. A frame's reported screen can be
// smaller than the browser window (seen in embedded Edge).
function fills(win, width, height) {
  return width > 0 && height > 0 && Math.abs(win.innerWidth - width) <= 2 && Math.abs(win.innerHeight - height) <= 2;
}

export function fullscreenState(doc = globalThis.document, win = globalThis.window) {
  if (doc?.fullscreenElement) return 'game';
  if (win?.top && win !== win.top) {
    const s = win.screen;
    if (fills(win, s?.width, s?.height) || fills(win, win.outerWidth, win.outerHeight)) return 'host';
  }
  if (doc?.fullscreenEnabled === false || !doc?.documentElement?.requestFullscreen) return 'blocked';
  return 'available';
}

export async function toggleFullscreen(explain, doc = globalThis.document, win = globalThis.window) {
  const mode = fullscreenState(doc, win);
  if (mode === 'host' || mode === 'blocked') {
    explain?.(mode);
    return;
  }
  try {
    if (mode === 'game') await doc.exitFullscreen();
    else await doc.documentElement.requestFullscreen();
  } catch {
    // The feature can be present but denied at request time.
    explain?.('blocked');
  }
}
