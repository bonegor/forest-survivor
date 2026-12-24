# Forest Survivor for Windows

The Windows x64 edition runs offline. Extract the entire ZIP into its own folder and launch **Forest Survivor.exe**. Keep the executable, `resources`, credits and runtime files together. **Start here.txt** in the download covers controls, progress and moving a save.

## Build and verify

Use Windows x64 with Node 24, npm and Windows `tar.exe`. The first build needs access to the pinned Electron runtime and packaging tools. Run these commands from the repository root in PowerShell.

```powershell
npm ci
npm test
npm run windows
npm run windows:check -- --archive
```

The playable folder is `dist/Forest Survivor/`. Distribute `dist/forest-survivor-windows-x64.zip` and provide its companion `.zip.sha256`. Both Windows ZIPs have the [itch.io app manifest](https://itch.io/docs/itch/integrating/manifest.html) and executable at the archive root. Extract each one to its own empty folder. To see the hash independently, run `Get-FileHash -Algorithm SHA256 .\dist\forest-survivor-windows-x64.zip`.

For the free demo, use the same commands with the demo flag.

```powershell
npm run windows -- --demo
npm run windows:check -- --demo --archive
```

This produces `dist/Forest Survivor Demo/` and `dist/forest-survivor-demo-windows-x64.zip`. Each edition uses the same content rules as its respective HTML release. The demo has no hardcoded store link.

For a faster local check, `npm run windows -- --no-zip` updates **only the playable folder**. Test this folder with `npm run windows:check`. The previous ZIP and hash stay unchanged. Close any running copy before rebuilding. Generated packages live under `dist/` outside version control.

The archive check verifies the hash, extracts the download, and launches the actual packaged executable twice with a temporary Windows profile. It checks release mode, isolation from Node, score migration, song playback and seeking, the sound library, cancelling window close during a run, banking progress, and exporting and importing a portable save. It runs with hidden windows and muted output. It does not evaluate speaker quality, controller feel or the install experience on another PC. Nor does it cover the window's own fullscreen (F11 or Options: the window goes fullscreen instead of the page, so Esc stays the pause key), **Quit Game** on the title screen or the display being kept awake while the window is in use. Try those three by hand.

The [release checklist](../release/README.md) generates a real demo save in a cross-site browser frame. Pass that file to the full edition with `npm run windows:check -- --archive --demo-save=tools/out/demo-handoff/profile.txt` to verify the transfer. Each Windows folder includes an `.itch.toml` launch action. Check the packaged folder with `butler validate "dist/Forest Survivor"` or `butler validate "dist/Forest Survivor Demo"`.

## Progress and updates

The full game keeps `saves.json` and the previous successful snapshot `saves.backup.json` in `%APPDATA%\Forest Survivor\Progress`. The demo uses `%APPDATA%\Forest Survivor Demo\Progress`. A damaged primary is preserved as `saves.corrupt.json` when a backup can be restored. If both copies fail, the application leaves them in place.

Extract updates to a fresh folder. Keep the app name and save format stable across updates. Use **Options → Save File** at the title screen to transfer progress between a local browser game and Windows. Loading a file replaces the current profile. Export a copy first. Runs end on death, victory or **Quit Run**. There is no mid-run resume or cloud sync.

## Notices and publication

The ZIP keeps a readable copy of the notices beside the executable. Music credits, score manifests and instrument licence texts are in `Credits/audio/music/`. Sound-effect credits, licences and the source index are in `Credits/audio/sfx/`. Art and font notices are in `Credits/assets/`. The runtime supplies `LICENSE` and `LICENSES.chromium.html`. References to playable audio and game source files in these documents use the game's paths inside `resources/app.asar`.

- Both executables are unsigned. Windows may show an unknown publisher warning. If the publisher signs a release, sign before archiving, regenerate the checksum and repeat the final checks. Keep private signing material outside the repository.
- Confirm the publisher's rights to all included assets, instruments and recordings. Keep the notices with the download.
- [itch.io's HTML5 guide](https://itch.io/docs/creators/html5) describes browser donations and selling a downloadable game. For a paid Windows edition, choose **Downloadable** and label the Windows x64 ZIP clearly. Note that the full game can also be played on the web. The desktop edition adds offline play, local backups and a standalone window.
- Complete the storefront's [AI disclosure](https://itch.io/docs/creators/quality-guidelines) for the materials actually included. Set the price and publisher details in the storefront. No build command publishes, handles payments or changes an account.
- Test the final download on a separate Windows PC, including first launch, mouse and controller input, fullscreen, physical audio playback, saving, upgrading and offline play.
