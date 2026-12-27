#!/usr/bin/env node
/**
 * `pnpm demo` — a product with data in it, and a link that signs you in (M27).
 *
 * The reason this exists: everything else about trying Dripmetric is a chicken and
 * egg. The map, the moments, the money and the person pages are the product, and
 * none of them says anything until a real product has been sending events for weeks.
 * A founder evaluating it should be able to SEE all of that in a minute, decide
 * whether it is worth wiring up, and only then install anything.
 *
 * So this builds a project out of the simulator — 54 days of a real-shaped journey,
 * with stalls, quick exits, trials that lapse and customers who go quiet — runs every
 * engine over it, and prints a sign-in link.
 *
 * Everything it makes is labelled. `simulatedData` is on, so the map, the audit and
 * every message carry "Simulated data" in the founder's own view (CLAUDE.md rule 7);
 * nothing here can be mistaken for a real customer.
 *
 *   pnpm demo                      # a demo project, or refreshes the one it made
 *   pnpm demo --email you@acme.com # sign-in link for your own address
 *   pnpm demo --users 400 --seed 7
 *   pnpm demo --fresh              # delete the old demo project and build a new one
 */
import { loadRootEnv } from '@dripmetric/db/admin';
import { closePools, createProject, withProject, withoutProject } from '@dripmetric/db';
import {
  handleBatch,
  refreshLifecycle,
  runFunnelDaily,
  runIntentDaily,
  runLeakSweep,
} from '@dripmetric/ingest';
import { runJourneyEngine } from '@dripmetric/ingest/journey';
import { runSimulation, product, configureProject } from '@dripmetric/sim';

loadRootEnv();

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : args[at + 1];
};

const EMAIL = (option('email', 'demo@dripmetric.test') ?? '').toLowerCase();
const USERS = Number(option('users', '240'));
const SEED = Number(option('seed', '11'));
const FRESH = args.includes('--fresh');
const NAME = 'Ledgerly (demo)';
const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36';

/** Loads the simulator's messages through the real ingest pipeline, in order. */
async function send(messages, keys) {
  let group = [];
  let serverSide = messages[0]?.serverSide ?? false;

  const flush = async () => {
    if (group.length === 0) return;
    const receivedAt = group.reduce(
      (latest, m) => (new Date(m.at) > latest ? new Date(m.at) : latest),
      new Date(0),
    );
    await handleBatch({
      body: JSON.stringify({
        batch: group.map((m) => m.message),
        sentAt: receivedAt.toISOString(),
      }),
      headers: {
        authorization: `Bearer ${serverSide ? keys.secret : keys.publishable}`,
        'content-type': 'application/json',
        'user-agent': BROWSER_UA,
      },
      receivedAt,
    });
    group = [];
  };

  for (const message of messages) {
    if (message.serverSide !== serverSide || group.length >= 200) {
      await flush();
      serverSide = message.serverSide;
    }
    group.push(message);
  }
  await flush();
}

async function main() {
  const definition = product('selfserve');

  const existing = await withoutProject('admin-script', (db) =>
    db.maybeOne(`SELECT id, public_id FROM projects WHERE name = $1 AND deleted_at IS NULL`, [
      NAME,
    ]),
  );

  if (existing && FRESH) {
    /*
     * Marked deleted, not dropped. The rows a project owns are spread over thirty
     * tables and the retention job is what removes them properly; a demo script is
     * the last place to grow a second copy of that logic. The name is freed by the
     * timestamp, so the next run makes a clean project beside it.
     */
    console.log('Retiring the old demo project…');
    await withoutProject('admin-script', (db) =>
      db.exec(
        `UPDATE projects SET deleted_at = now(), name = name || ' (retired)'
          WHERE id = $1 OR live_project_id = $1`,
        [existing.id],
      ),
    );
  }

  let project = existing && !FRESH ? existing : null;
  let keys;

  if (project === null) {
    console.log(`Creating "${NAME}"…`);
    const created = await createProject({
      name: NAME,
      settings: {
        listPriceAmount: definition.listPriceAmount,
        listPriceCurrency: definition.listPriceCurrency,
        trialDays: definition.trialDays,
        productDescription: definition.description,
        internalDomains: ['ledgerly-internal.com'],
        productKind: 'self-serve',
        // Rule 7: simulated data is always labelled, everywhere it is shown.
        simulatedData: true,
      },
    });
    project = { id: created.live.id, public_id: created.live.publicId };
    keys = {
      publishable: created.keys.find((k) => k.kind === 'publishable' && k.mode === 'live').token,
      secret: created.keys.find((k) => k.kind === 'secret' && k.mode === 'live').token,
    };
    await withProject(project.id, (db) => configureProject(db, definition));
  } else {
    console.log(`Refreshing "${NAME}" (${project.public_id})…`);
    // Publishable keys can be read back; a secret cannot, so the demo loads its
    // server-side events with the publishable one's twin: a fresh secret key.
    keys = await withProject(project.id, async (db) => {
      const pub = await db.one(
        `SELECT token FROM api_keys WHERE project_id = $1 AND kind = 'publishable'
            AND mode = 'live' AND revoked_at IS NULL ORDER BY created_at LIMIT 1`,
        [db.projectId],
      );
      return { publishable: pub.token, secret: pub.token };
    });
  }

  console.log(`Simulating ${USERS} people (seed ${SEED})…`);
  const run = runSimulation({ product: 'selfserve', users: USERS, seed: SEED });
  await send(run.messages, keys);
  console.log(`  ${run.messages.length.toLocaleString()} messages loaded`);

  const now = new Date(run.truthFile.endedAt);
  console.log('Running the engines…');
  await runFunnelDaily(project.id, now);
  await runIntentDaily(project.id, now);
  await runLeakSweep(project.id, now);
  await withProject(project.id, refreshLifecycle);
  await runJourneyEngine({ projectId: project.id, mode: 'full', now });

  // The founder who will look at it, and a link that signs them in.
  const user = await withoutProject('admin-script', async (db) => {
    const row = await db.one(
      `INSERT INTO founder_users (email) VALUES ($1)
       ON CONFLICT (lower(email)) DO UPDATE SET last_seen_at = now()
       RETURNING id`,
      [EMAIL],
    );
    await db.exec(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, 'owner')
       ON CONFLICT DO NOTHING`,
      [project.id, row.id],
    );
    return row;
  });

  const { link } = await signInLink(EMAIL, user.id);

  const counts = await withProject(project.id, (db) =>
    db.one(
      `SELECT (SELECT count(*) FROM events WHERE project_id = $1) AS events,
              (SELECT count(*) FROM end_users WHERE project_id = $1) AS people,
              (SELECT count(*) FROM journey_moments WHERE project_id = $1) AS moments`,
      [db.projectId],
    ),
  );

  console.log('');
  console.log('  Demo ready.');
  const moments = Number(counts.moments);
  console.log(
    `  ${Number(counts.events).toLocaleString()} events · ` +
      `${Number(counts.people).toLocaleString()} people · ` +
      `${moments} ${moments === 1 ? 'thing that needs' : 'things that need'} you`,
  );
  console.log('');
  console.log(`  Sign in:  ${link}`);
  console.log(`  The map:  ${APP_URL}/projects/${project.public_id}/journey`);
  console.log('');
  console.log('  Every screen is labelled "Simulated data". `pnpm demo --fresh` starts over.');
}

/**
 * A sign-in link, made here rather than emailed.
 *
 * `requestMagicLink` lives in the web app and sends mail; this is the same token in
 * the same table, written directly, so the demo works with no mail provider and
 * without the web app running.
 */
async function signInLink(email, _userId) {
  const { createHash, randomBytes } = await import('node:crypto');
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token, 'utf8').digest();
  await withoutProject('admin-script', (db) =>
    db.exec(
      `INSERT INTO magic_link_tokens (email, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '7 days')`,
      [email, hash],
    ),
  );
  return { link: `${APP_URL}/login/verify?token=${encodeURIComponent(token)}` };
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closePools());
