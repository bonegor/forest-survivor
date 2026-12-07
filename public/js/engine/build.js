// Whether this is a release build: the zip for itch.io (tools/build-itch.mjs writes true into its
// copy of this file). A release is static hosting only, so it never asks for the game's server,
// and has neither the debug address (storage.js DEBUG, audio.js) nor the developer panel
// (main.js). False in the repository and on GitHub Pages.
export const RELEASE = false;
// Set only in generated free-demo builds (tools/build-itch.mjs). The working game and full releases
// retain all content.
export const DEMO = false;
// Optional destination supplied by the publisher when packaging the demo (tools/build-itch.mjs).
export const PRODUCT_URL = '';
// Set only in the copy the publish puts on GitHub Pages (.github/workflows/pages.yml): static
// hosting, with no game server to ask for, so a network blip while the game loads is never taken
// for a game server down (engine/storage.js init) with the browser's save left unread.
export const STATIC = false;
