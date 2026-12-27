#!/usr/bin/env node
/**
 * `pnpm dev` — Postgres, migrations, then the web app and the worker together.
 * One command, so a fresh clone is running in under a minute.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, copyFileSync } from 'node:fs';
import net from 'node:net';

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

/** Is something already listening where DATABASE_URL points? */
async function databaseIsUp() {
  let url;
  try {
    url = new URL(process.env.DATABASE_URL ?? '');
  } catch {
    return false;
  }
  const port = Number(url.port || 5432);
  const host = url.hostname || '127.0.0.1';
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (answer) => {
      socket.destroy();
      resolve(answer);
    };
    socket.setTimeout(1000);
    socket.on('connect', () => done(true));
    socket.on('timeout', () => done(false));
    socket.on('error', () => done(false));
  });
}

/**
 * Docker is how this repository runs Postgres, and it is not the only way.
 *
 * `pnpm dev` used to call `docker compose up` unconditionally and die on the spot
 * where Docker was absent or its daemon was not running — on a machine where a
 * perfectly good Postgres was already listening on the port `.env` points at. The
 * first command a new contributor runs should not fail over something it can see is
 * already done, so: if the database answers, carry on; if it does not, try Docker;
 * if Docker cannot start it, say what to do in words rather than printing a daemon
 * error.
 */
async function startPostgres() {
  if (await databaseIsUp()) {
    console.log('Postgres is already listening where DATABASE_URL points — using it.');
    return;
  }

  console.log('Starting Postgres…');
  try {
    execFileSync('docker', ['compose', 'up', '-d', 'postgres'], { stdio: 'inherit' });
  } catch {
    console.error(
      [
        '',
        'Could not start Postgres with Docker.',
        '',
        'Either start Docker and run this again, or point DATABASE_URL and',
        'ADMIN_DATABASE_URL in .env at a Postgres you already have. Then:',
        '',
        '  pnpm db:migrate && pnpm dev',
        '',
      ].join('\n'),
    );
    process.exit(1);
  }
  execFileSync(process.execPath, ['scripts/wait-for-db.mjs'], { stdio: 'inherit' });
}

await startPostgres();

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
