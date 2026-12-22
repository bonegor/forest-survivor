// Save-file controls for Options and for the end of a run when the browser
// blocks automatic saves. Downloads always start with a player action.
import { DEMO } from '../engine/build.js';

const SAVE_FILE_MOST = 1 << 20; // bytes: a file larger is no save
const saveFileName = () => `forest-survivor-${DEMO ? 'demo-' : ''}save-${new Date().toISOString().slice(0, 10)}.txt`;

// The save's text as a file in the downloads; false where the browser has no way to.
export function downloadSave(store) {
  try {
    const text = store.exportSave(), name = saveFileName();
    if (!text) return null;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    Object.assign(a, { href: url, download: name });
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return name;
  } catch {
    return null;
  }
}

// The text of a file the player picks: null for none picked (or no picker), '' for one too large.
export function pickSaveFile() {
  return new Promise((resolve) => {
    try {
      const el = document.createElement('input');
      el.type = 'file';
      el.accept = '.txt,text/plain';
      el.style.display = 'none';
      const done = (v) => { el.remove(); resolve(v); };
      el.addEventListener('change', () => {
        const f = el.files?.[0];
        if (!f) done(null);
        else if (f.size > SAVE_FILE_MOST) done('');
        else f.text().then(done, () => done(''));
      });
      el.addEventListener('cancel', () => done(null));
      document.body.appendChild(el);
      el.click();
    } catch {
      resolve(null);
    }
  });
}
