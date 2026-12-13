import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  closePools,
  connectStripe,
  createProject,
  withProject,
  type CreatedProject,
} from '@dripmetric/db';
import {
  createStripeHttp,
  fakeStripe,
  refreshIntentState,
  refreshLifecycle,
  runFunnelDaily,
  runStripeSync,
  sweepUserLeaks,
} from '@dripmetric/ingest';
import { runSimulation } from '../run.js';
import { configureProject } from '../setup.js';
import { product } from '../products/index.js';
import { isStripeOwned, toStripeAccount } from '../emitters.js';
import { ensureMigrated, resetData } from './db.js';
import { keysOf, sendRun } from '../send.js';

/**
 * M15's exit check, as a real comparison.
 *
 * The SAME simulated journeys are loaded twice. One project gets its payments the way
 * it does today — `Subscription Started` and `Trial Started` from the founder's own
 * webhook handler. The other gets everything else the same way, but its payments only
 * exist in a (simulated) Stripe account, which the Stripe sync reads. If the sync is
 * right, the two projects end up with the same billing events for the same people,
 * and the leak engine finds the same leaks in both.
 *
 * 80 people spans about 54 days, so both halves of the import are exercised: the
 * recent ~29 days through Stripe's Events API, the older part through the invoice
 * and subscription lists.
 */

const KEY = 'rk_test_simulated';

async function newProject(name: string): Promise<CreatedProject> {
  const definition = product('selfserve');
  const created = await createProject({
    name,
    settings: {
      internalDomains: ['ledgerly-internal.com'],
      listPriceAmount: definition.listPriceAmount,
      listPriceCurrency: definition.listPriceCurrency,
      trialDays: definition.trialDays,
    },
  });
  await withProject(created.live.id, (db) => configureProject(db, definition));
  return created;
}

/** `event · person` for the two billing events the simulator emits. */
async function billingByPerson(projectId: number): Promise<string[]> {
  const rows = await withProject(projectId, (db) =>
    db.query<{ event: string; person: string }>(
      `SELECT n.canonical AS event, u.external_id AS person
         FROM events e
         JOIN event_names n ON n.project_id = e.project_id AND n.id = e.name_id
         JOIN end_users u ON u.project_id = e.project_id AND u.user_key = e.user_key
        WHERE e.project_id = $1 AND n.canonical IN ('Subscription Started', 'Trial Started')`,
      [db.projectId],
    ),
  );
  return rows.map((r) => `${r.event} · ${r.person}`).sort();
}

/** `leak · person` for every per-person leak the engine recorded. */
async function leaksByPerson(projectId: number): Promise<string[]> {
  const rows = await withProject(projectId, (db) =>
    db.query<{ leak: string; person: string }>(
      `SELECT l.leak_type AS leak, u.external_id AS person
         FROM leak_instances l
         JOIN end_users u ON u.project_id = l.project_id AND u.user_key = l.subject_key
        WHERE l.project_id = $1 AND l.subject_kind = 'user'`,
      [db.projectId],
    ),
  );
  return rows.map((r) => `${r.leak} · ${r.person}`).sort();
}

async function runEngines(projectId: number, now: Date): Promise<void> {
  await withProject(projectId, refreshLifecycle);
  await runFunnelDaily(projectId, now);
  await withProject(projectId, (db) => refreshIntentState(db, now));
  await withProject(projectId, (db) => sweepUserLeaks(db, now));
}

describe('payments from Stripe instead of the founder’s own events', () => {
  beforeAll(ensureMigrated);
  beforeEach(resetData);
  afterAll(closePools);

  it('rebuilds the same billing events, for the same people, and the same leaks', async () => {
    const run = runSimulation({ product: 'selfserve', users: 80, seed: 7 });
    const now = new Date(run.truthFile.endedAt);

    // Today's way: the founder's webhook handler sends the payments.
    const native = await newProject('native');
    await sendRun(run.messages, keysOf(native));

    // The Stripe way: everything but the payments, which only Stripe holds.
    const viaStripe = await newProject('via stripe');
    await sendRun(
      run.messages.filter((m) => !isStripeOwned(m)),
      keysOf(viaStripe),
    );
    const stripe = fakeStripe(KEY);
    const written = toStripeAccount(run.messages, stripe);
    await withProject(viaStripe.live.id, (db) => connectStripe(db, KEY, null, now));
    const result = await runStripeSync(viaStripe.live.id, now, {
      http: (key) => createStripeHttp({ apiKey: key, fetch: stripe.fetch, sleep: async () => {} }),
      sleep: async () => {},
    });
    expect(result).toMatchObject({ ran: 'backfill', ok: true, unlinked: 0, truncated: false });

    const nativeBilling = await billingByPerson(native.live.id);
    const stripeBilling = await billingByPerson(viaStripe.live.id);
    expect(nativeBilling).toHaveLength(written);
    expect(stripeBilling).toEqual(nativeBilling);

    await runEngines(native.live.id, now);
    await runEngines(viaStripe.live.id, now);
    const nativeLeaks = await leaksByPerson(native.live.id);
    const stripeLeaks = await leaksByPerson(viaStripe.live.id);

    console.log(
      `  stripe vs founder's own events: ${stripeBilling.length} billing events for the same people; ` +
        `${stripeLeaks.length} leaks vs ${nativeLeaks.length}`,
    );
    expect(nativeLeaks.length).toBeGreaterThan(0);
    const onlyStripe = stripeLeaks.filter((l) => !nativeLeaks.includes(l));
    const onlyNative = nativeLeaks.filter((l) => !stripeLeaks.includes(l));
    if (onlyStripe.length + onlyNative.length > 0)
      console.log('  DIFF', { onlyStripe, onlyNative });
    expect(stripeLeaks).toEqual(nativeLeaks);
  }, 300_000);
});
