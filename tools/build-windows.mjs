#!/usr/bin/env node
// Assemble a self-contained offline Windows download from the same
// player-facing release as the itch.io build. Only the game is staged.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildItch, checkBuildDestination, releaseManifest } from './build-itch.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const desktop = join(root, 'desktop');

function copyNotices(game, destination) {
  // ASAR is convenient for loading the game. Keep the licence texts and
  // recording index readable without any special software as well.
  for (const file of readdirSync(game, { recursive: true })) {
    if (!/\.(txt|md)$/i.test(file) && !/[\\/](index|tracks|manifest)\.json$/.test(file)) continue;
    const dest = join(destination, 'Credits', file);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(game, file), dest);
  }
  copyFileSync(join(game, 'release-manifest.json'), join(destination, 'release-manifest.json'));
}

export function windowsPaths(demo = false) {
  const title = releaseManifest({ demo }).name;
  const slug = 'forest-survivor' + (demo ? '-demo' : '') + '-windows-x64';
  const dist = join(root, 'dist');
  return {
    title, slug, dist,
    directory: checkBuildDestination(join(dist, title)),
    zip: checkBuildDestination(join(dist, slug + '.zip')),
  };
}

async function build(demo, compress) {
  if (process.platform !== 'win32') throw new Error('Build the Windows download on Windows.');
  const { packager } = await import('@electron/packager');
  const { version, devDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const { title, slug, dist, directory, zip } = windowsPaths(demo);
  const outputs = compress ? [directory, zip, checkBuildDestination(zip + '.sha256')] : [directory];
  for (const file of outputs.slice(1)) {
    if (existsSync(file) && !statSync(file).isFile()) throw new Error('Expected a regular file: ' + file);
  }
  const checkFile = join(directory, 'release-manifest.json');
  if (existsSync(directory) && (!existsSync(checkFile) || !existsSync(join(directory, title + '.exe')) ||
      !existsSync(join(directory, 'resources', 'app.asar')) || JSON.parse(readFileSync(checkFile)).name !== title)) {
    throw new Error('This directory is not a previous Forest Survivor package: ' + directory);
  }
  mkdirSync(dist, { recursive: true });
  const stage = mkdtempSync(join(dist, '.windows-'));
  const src = join(stage, 'package');
  const previous = join(stage, 'previous');
  let installed = false;
  try {
    const { out: game, files } = buildItch({ demo, out: join(src, 'game'), zip: null });
    for (const file of ['main.cjs', 'host.cjs', 'preload.cjs', 'save-store.cjs']) {
      copyFileSync(join(desktop, file), join(src, file));
    }
    const meta = { name: slug, version, productName: title, main: 'main.cjs' };
    writeFileSync(join(src, 'package.json'), JSON.stringify(meta) + '\n');
    const [folder] = await packager({
      dir: src, out: join(stage, 'assembled'), name: title, appVersion: version,
      electronVersion: devDependencies.electron, platform: 'win32', arch: 'x64',
      asar: true, prune: false, icon: join(desktop, 'favicon.ico'),
      appCopyright: 'See Credits, LICENSE and LICENSES.chromium.html for copyright notices.',
      win32metadata: { CompanyName: 'Forest Survivor', FileDescription: title },
    });
    const target = join(stage, title);
    renameSync(folder, target);
    copyNotices(game, target);
    // Both the playable folder and its ZIP put the action beside the executable.
    writeFileSync(join(target, '.itch.toml'), '[[actions]]\nname = "play"\npath = ' + JSON.stringify(title + '.exe') + '\n');
    const guide = readFileSync(join(desktop, 'Welcome.txt'), 'utf8').replaceAll('{title}', title);
    writeFileSync(join(target, 'Start here.txt'), guide.replace(/\r?\n/g, '\r\n'));
    for (const file of [title + '.exe', 'resources/app.asar', 'LICENSES.chromium.html', 'LICENSE', 'Credits/audio/music/CREDITS.md']) {
      if (!existsSync(join(target, file))) throw new Error('Missing Windows release file: ' + file);
    }

    const archive = join(stage, slug + '.zip');
    let sha;
    if (compress) {
      // Name each root entry explicitly so .itch.toml really is at the
      // top level, even for an upload through the itch.io web form.
      const entries = readdirSync(target).sort();
      execFileSync('tar.exe', ['-a', '-cf', archive, '-C', target, ...entries], { windowsHide: true });
      const digest = createHash('sha256');
      for await (const chunk of createReadStream(archive)) digest.update(chunk);
      sha = digest.digest('hex');
      writeFileSync(archive + '.sha256', sha + '  ' + slug + '.zip\n');
    }
    // Replace the folder, ZIP and checksum together. A player may still
    // have an older build open, in which case Windows refuses a rename.
    mkdirSync(previous);
    const moves = [];
    const move = (a, b) => { renameSync(a, b); moves.push([a, b]); };
    try {
      for (const out of outputs) {
        if (existsSync(out)) move(out, join(previous, basename(out)));
        move(join(stage, basename(out)), out);
      }
      installed = true;
    } catch (error) {
      for (const [a, b] of moves.reverse()) renameSync(b, a);
      throw error;
    }
    console.log(files + ' game files packaged in ' + relative(root, directory));
    if (compress) console.log(relative(root, zip), sha);
  } finally {
    // Keep an old package intact even when Windows refuses to roll back a move.
    if (installed || !existsSync(previous) || !readdirSync(previous).length) {
      rmSync(checkBuildDestination(stage), { recursive: true, force: true });
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some(arg => !['--demo', '--no-zip'].includes(arg))) throw new Error('npm run windows -- [--demo] [--no-zip]');
  await build(args.includes('--demo'), !args.includes('--no-zip'));
}
