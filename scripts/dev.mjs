#!/usr/bin/env node
/**
 * `pnpm dev` — the shared packages, the journey engine the first time, Postgres,
 * migrations, then the web app and the worker together. One command, so a fresh clone
 * is running in a few minutes (the engine's first build is most of that).
 */
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { existsSync, copyFileSync } from 'node:fs';

if (!existsSync('.env')) {
  copyFileSync('.env.example', '.env');
  console.log('Created .env from .env.example.');
}

// The children inherit process.env, so loading it once here is what gets the web app
// its configuration; the migrate CLI and the worker load it themselves as well, so
// each also works when run on its own.
process.loadEnvFile('.env');

function run(command, args, label) {
  const child = spawn(command, args, { stdio: 'inherit', env: process.env });
  child.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`${label} exited with code ${code}`);
      process.exit(code);
    }
  });
  return child;
}

// The app and the worker import the shared packages from their built output (`dist/`,
// which git ignores), so a fresh clone has nothing to import until it is built. A
// fresh clone failed exactly that way: the app answered 500 ("Can't resolve
// '@dripmetric/db'") and the worker exited. About 8 s the first time, 2 s after.
console.log('Building the shared packages…');
execFileSync('pnpm', ['-r', '--filter', './packages/**', 'build'], { stdio: 'inherit' });

// The map is drawn by the journey engine, a Rust binary. Without it the app runs and
// events arrive, but the map never appears and the only sign was one line deep in
// the worker's log. So build it the first time, and if Rust is missing, say so here.
const engineBin = 'engine/target/release/dripmetric-engine';
if (!process.env.JOURNEY_ENGINE_BIN?.trim() && !existsSync(engineBin)) {
  console.log('Building the journey engine (once; a few minutes the first time)…');
  const built = spawnSync(process.execPath, ['scripts/engine.mjs', 'build'], { stdio: 'inherit' });
  if (built.status !== 0) {
    console.warn(
      '\nThe journey engine did not build, so no map will be drawn. Install Rust 1.85 or ' +
        'newer (https://rustup.rs), run `pnpm engine:build`, then `pnpm dev` again.\n',
    );
  }
}

console.log('Starting Postgres…');
execFileSync('docker', ['compose', 'up', '-d', 'postgres'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/wait-for-db.mjs'], { stdio: 'inherit' });

console.log('Applying migrations…');
execFileSync('pnpm', ['--filter', '@dripmetric/db', 'migrate'], { stdio: 'inherit' });

const web = run('pnpm', ['--filter', '@dripmetric/web', 'dev'], 'web');
const worker = run('pnpm', ['--filter', '@dripmetric/worker', 'dev'], 'worker');

const stop = () => {
  web.kill('SIGTERM');
  worker.kill('SIGTERM');
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
