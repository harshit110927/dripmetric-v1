#!/usr/bin/env node
/**
 * Puts the script-tag build of the SDK where the web app can serve it, as
 * `/dripmetric.js` (M27).
 *
 * Why the app serves it at all: the npm package is not published yet, and a founder
 * trying the product on their own app should not have to wait for that, build a
 * tarball, or run a bundler. One script tag pointed at their own Dripmetric is the
 * shortest path from "I have a key" to "events are arriving", and it is the same
 * build that npm would ship — `packages/sdk/dist/dripmetric.js`, byte for byte.
 *
 * Run before `next build` and `next dev`. If the SDK has not been built, this says
 * so and exits 0: a missing script tag must not stop the app from starting, and the
 * install page says the same thing in the founder's words.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'packages', 'sdk', 'dist', 'dripmetric.js');
const to = join(root, 'apps', 'web', 'public', 'dripmetric.js');

if (!existsSync(from)) {
  console.warn('[copy-sdk] packages/sdk/dist/dripmetric.js is missing — run `pnpm sdk:build`.');
  process.exit(0);
}

mkdirSync(dirname(to), { recursive: true });
copyFileSync(from, to);
console.log('[copy-sdk] apps/web/public/dripmetric.js updated');
