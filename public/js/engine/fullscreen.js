// A portal can put its iframe into fullscreen. In a cross-site frame the game's
// own fullscreenElement stays null. Asking again can leave Chrome's next
// requests pending even after the host has returned to the page. The frame
// can see its own dimensions, but cannot read the host's document. Compare
// both axes with a rounding allowance. A frame's reported screen can be
// smaller than the browser window (seen in embedded Edge).
function fills(win, width, height) {
  return width > 0 && height > 0 && Math.abs(win.innerWidth - width) <= 2 && Math.abs(win.innerHeight - height) <= 2;
}

// The Windows build puts its own window into fullscreen (desktop/preload.cjs), never the page:
// Chromium leaves a page's fullscreen on Esc before the page hears the key, so Esc there would drop
// to a window at every pause and never go back in a menu. The window's fullscreen leaves Esc to the
// game, and needs no key press or click to be allowed (a pad's button toggles it too).
const desktopWindow = () => {
  const w = globalThis.forestDesktop?.window;
  return w?.isFullscreen && w.toggleFullscreen ? w : null;
};

export function fullscreenState(doc = globalThis.document, win = globalThis.window) {
  const desk = desktopWindow();
  if (desk) return desk.isFullscreen() ? 'game' : 'available';
  if (doc?.fullscreenElement) return 'game';
  if (win?.top && win !== win.top) {
    const s = win.screen;
    if (fills(win, s?.width, s?.height) || fills(win, win.outerWidth, win.outerHeight)) return 'host';
  }
  if (doc?.fullscreenEnabled === false || !doc?.documentElement?.requestFullscreen) return 'blocked';
  return 'available';
}

export async function toggleFullscreen(explain, doc = globalThis.document, win = globalThis.window) {
  const desk = desktopWindow();
  if (desk) {
    desk.toggleFullscreen();
    return;
  }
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
