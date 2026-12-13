import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  closePools,
  createProject,
  journeyPerson,
  journeyPlacePeople,
  serializeContext,
  withProject,
} from '@dripmetric/db';
import { currentFunnelReport, refreshLifecycle } from '@dripmetric/ingest';
import { runJourneyEngine } from '@dripmetric/ingest/journey';
import { runSimulation } from '../run.js';
import { configureProject } from '../setup.js';
import { product } from '../products/index.js';
import { deliveryOrder } from '../faults.js';
import { ensureMigrated, resetData } from './db.js';
import { keysOf, sendRun } from '../send.js';

/** Loading a simulated run through real ingest takes about half a minute. */
const SIM_LOAD_TIMEOUT_MS = 1_200_000;

/**
 * M20 exit checks for the journey engine (Rust, `engine/`):
 *
 *  1. Parity. On the same simulated product, the Rust engine counts every step the
 *     way the TypeScript funnel engine does: reached, finished, dropped, stuck now,
 *     how many timed completions, and the stuck bar itself.
 *  2. Incremental equals full. Loading the product in two halves and running the
 *     engine incrementally after each lands on exactly the results a full rebuild
 *     gives, compared by the run's digest of every result row.
 *
 * M21 exit check, the journey map:
 *
 *  3. Everyone is where the simulator says they are. Each person who really stalled
 *     sits on the step they stalled at; each payer hangs off Paid; the founder's own
 *     team is nowhere on the map; and every count on the map adds up.
 *
 * M22 exit check, moments:
 *
 *  4. What needs the founder is ranked and points at the map: ranks run 1..n, every
 *     moment's place exists, its people are the people at that place, and an event
 *     that stopped arriving goes straight to the top.
 *
 * M25 exit check, they collect, we connect:
 *
 *  5. Where DataFast says people came from is where the map puts them, and a visit
 *     DataFast saw as direct leaves the person's own source alone.
 */
async function loadedProject(name: string) {
  // The simulator's own team, so the `internal` persona is filtered as intended.
  const created = await createProject({
    name,
    settings: { internalDomains: ['ledgerly-internal.com'] },
  });
  await withProject(created.live.id, (db) => configureProject(db, product('selfserve')));
  const run = runSimulation({ product: 'selfserve', users: 200, seed: 1 });
  return { created, run, now: new Date(run.truthFile.endedAt) };
}

describe('the journey engine', () => {
  beforeAll(async () => {
    await ensureMigrated();
    await resetData();
  });
  afterAll(closePools);

  it(
    'counts every step exactly as the TypeScript funnel engine does',
    async () => {
      const { created, run, now } = await loadedProject('Parity');
      await sendRun(run.messages, keysOf(created));
      await withProject(created.live.id, refreshLifecycle);

      const ts = await withProject(created.live.id, (db) => currentFunnelReport(db, now));
      const rust = await runJourneyEngine({
        projectId: created.live.id,
        mode: 'full',
        now,
        printFunnel: true,
      });

      expect(rust.people).toBeGreaterThan(50);
      expect(rust.funnel?.map((s) => s.label)).toEqual(ts.steps.map((s) => s.label));
      for (const [index, step] of ts.steps.entries()) {
        const other = rust.funnel![index]!;
        const label = step.label;
        expect(other.entered, `${label} entered`).toBe(step.entered);
        expect(other.completed, `${label} completed`).toBe(step.completed);
        expect(other.droppedOff, `${label} dropped off`).toBe(step.droppedOff);
        expect(other.stuckNow, `${label} stuck now`).toBe(step.stuckNow);
        expect(other.elapsed.count, `${label} timed completions`).toBe(step.elapsed.count);
        expect(other.thresholds.completions, `${label} completions`).toBe(
          step.thresholds.completions,
        );
        expect(other.thresholds.stuckElapsedSeconds, `${label} stuck bar`).toBeCloseTo(
          step.thresholds.stuckElapsedSeconds,
          6,
        );
        if (step.elapsed.median === null) expect(other.elapsed.median).toBeNull();
        else expect(other.elapsed.median, `${label} median`).toBeCloseTo(step.elapsed.median, 6);
      }
      // The comparison means something: people really are stuck somewhere.
      expect(ts.steps.some((s) => s.stuckNow > 0)).toBe(true);
    },
    SIM_LOAD_TIMEOUT_MS,
  );

  it(
    'lands on the same results incrementally as a full rebuild does',
    async () => {
      const { created, run, now } = await loadedProject('Incremental');
      const keys = keysOf(created);
      const ordered = deliveryOrder(run.messages);
      const half = Math.floor(ordered.length / 2);

      await sendRun(ordered.slice(0, half), keys);
      await withProject(created.live.id, refreshLifecycle);
      const first = await runJourneyEngine({
        projectId: created.live.id,
        mode: 'incremental',
        now,
      });

      await sendRun(ordered.slice(half), keys);
      await withProject(created.live.id, refreshLifecycle);
      const second = await runJourneyEngine({
        projectId: created.live.id,
        mode: 'incremental',
        now,
      });
      const full = await runJourneyEngine({ projectId: created.live.id, mode: 'full', now });

      // The second run really was incremental: it refolded only people with new
      // billing, not everyone the full rebuild folds.
      expect(first.refolded).toBeGreaterThan(0);
      expect(second.refolded).toBeGreaterThan(0);
      expect(second.refolded).toBeLessThan(full.refolded);

      expect(second.digest).toBe(full.digest);
      expect(second.people).toBe(full.people);
      // And a run is reproducible: the same facts and `now` give the same digest.
      const again = await runJourneyEngine({ projectId: created.live.id, mode: 'full', now });
      expect(again.digest).toBe(full.digest);
    },
    SIM_LOAD_TIMEOUT_MS,
  );

  it(
    'puts every person where the simulator says they are',
    async () => {
      const { created, run, now } = await loadedProject('Journey map');
      await sendRun(run.messages, keysOf(created));
      await withProject(created.live.id, refreshLifecycle);
      const result = await runJourneyEngine({ projectId: created.live.id, mode: 'full', now });

      interface PlaceRow {
        external_id: string;
        node_key: string;
        state: string;
        label: string;
      }
      interface NodeRow {
        key: string;
        kind: string;
        people: number;
        health: string;
        severity: number;
        counts: Record<string, number>;
      }
      const [places, nodes, edges] = await withProject(created.live.id, async (db) => [
        (await db.query(
          `SELECT u.external_id, p.node_key, p.state, n.label
             FROM journey_people p
             JOIN end_users u ON u.project_id = p.project_id AND u.user_key = p.user_key
             JOIN journey_nodes n ON n.project_id = p.project_id AND n.key = p.node_key`,
        )) as PlaceRow[],
        (await db.query(
          `SELECT key, kind, people, health, severity, counts FROM journey_nodes`,
        )) as NodeRow[],
        (await db.query(`SELECT from_key, to_key FROM journey_edges`)) as {
          from_key: string;
          to_key: string;
        }[],
      ]);

      // Every person row joined a node, so nobody is placed somewhere off the map.
      expect(places).toHaveLength(result.people);
      const byId = new Map(places.map((p) => [p.external_id, p]));
      const truth = run.truthFile.truth;

      const stalled = truth.filter((t) => t.stalledAtStep && !t.paidAt && !t.expectFiltered);
      expect(stalled.length).toBeGreaterThan(20);
      for (const t of stalled) {
        const place = byId.get(t.userId);
        expect(place, `${t.userId} (${t.persona}) is on the map`).toBeDefined();
        expect(place!.label, `${t.userId} stalled at`).toBe(t.stalledAtStep);
        expect(['stuck', 'left', 'moving']).toContain(place!.state);
      }

      const payers = truth.filter((t) => t.paidAt && !t.expectFiltered);
      expect(payers.length).toBeGreaterThan(10);
      for (const t of payers) {
        const place = byId.get(t.userId);
        expect(place, `payer ${t.userId} is on the map`).toBeDefined();
        expect(place!.node_key, `payer ${t.userId}`).toMatch(/^paid:/);
      }

      for (const t of truth.filter((t) => t.persona === 'internal')) {
        expect(byId.has(t.userId), `team member ${t.userId}`).toBe(false);
      }

      // The map adds up: nobody gets through more than reached a step, the people at
      // a step are its moving, stuck and gone, and every branch joins two places.
      const keys = new Set(nodes.map((n) => n.key));
      for (const n of nodes.filter((n) => n.kind === 'step' || n.kind === 'paid')) {
        expect(n.counts['through']!, n.key).toBeLessThanOrEqual(n.counts['reached']!);
        const here = places.filter((p) => p.node_key === n.key).length;
        expect(n.counts['moving']! + n.counts['stuck']! + n.counts['left']!, n.key).toBe(here);
      }
      // An outcome is either where payers are (paid:renewed) or the stuck and gone
      // under a place (step:12:stuck, paid:left): its people are counted either way.
      for (const n of nodes.filter((n) => n.kind === 'outcome')) {
        const cut = n.key.lastIndexOf(':');
        const [parent, state] = [n.key.slice(0, cut), n.key.slice(cut + 1)];
        const here = places.filter(
          (p) => p.node_key === n.key || (p.node_key === parent && p.state === state),
        ).length;
        expect(here, n.key).toBe(n.people);
      }
      for (const e of edges) {
        expect(keys.has(e.from_key), e.from_key).toBe(true);
        expect(keys.has(e.to_key), e.to_key).toBe(true);
      }
      expect(result.nodes).toBe(nodes.length);

      // M23: a place lists its people through the masking gate. This project is on the
      // free plan, so every one is a tag, and nothing in the rows names anyone.
      const card =
        nodes.find((n) => n.key === 'paid:quiet-payer') ?? nodes.find((n) => n.people > 0)!;
      const listed = await withProject(created.live.id, async (db) =>
        journeyPlacePeople(db, await serializeContext(db, now), card.key),
      );
      expect(listed.length).toBe(Math.min(card.people, 100));
      expect(listed.every((p) => p.person.masked)).toBe(true);
      const ids = (await withProject(created.live.id, (db) =>
        db.query(`SELECT external_id FROM end_users WHERE project_id = $1 AND user_key = ANY($2)`, [
          db.projectId,
          listed.map((p) => p.userKey),
        ]),
      )) as { external_id: string }[];
      const secrets = new Set(ids.map((r) => r.external_id));
      for (const t of truth) if (secrets.has(t.userId)) secrets.add(t.email);
      const text = JSON.stringify(listed);
      for (const secret of secrets) expect(text).not.toContain(secret);
      const one = await withProject(created.live.id, async (db) =>
        journeyPerson(db, await serializeContext(db, now), listed[0]!.userKey),
      );
      expect(one?.row.person.masked).toBe(true);
      expect(one?.steps.length).toBeGreaterThan(0);
      for (const secret of secrets) expect(JSON.stringify(one)).not.toContain(secret);
    },
    SIM_LOAD_TIMEOUT_MS,
  );

  it(
    'ranks what needs the founder and points every moment at the map',
    async () => {
      const { created, run, now } = await loadedProject('Moments');
      await sendRun(run.messages, keysOf(created));
      await withProject(created.live.id, refreshLifecycle);
      const projectId = created.live.id;
      await runJourneyEngine({ projectId, mode: 'full', now });

      interface MomentRow {
        key: string;
        kind: string;
        rank: number;
        node_key: string | null;
        people: number;
        urgency: number;
        headline: string;
        money: { currency: string; minor: string | number; basis: string }[];
      }
      const read = () =>
        withProject(projectId, async (db) => ({
          moments: (await db.query(
            `SELECT key, kind, rank, node_key, people, urgency, headline, money
               FROM journey_moments ORDER BY rank`,
          )) as MomentRow[],
          nodes: (await db.query(`SELECT key, people FROM journey_nodes`)) as {
            key: string;
            people: number;
          }[],
        }));

      const { moments, nodes } = await read();
      expect(moments.length).toBeGreaterThan(0);
      expect(moments.map((m) => m.rank)).toEqual(moments.map((_, i) => i + 1));
      // Most urgent first: urgency never rises further down the list.
      for (let i = 1; i < moments.length; i++) {
        expect(moments[i]!.urgency).toBeLessThanOrEqual(moments[i - 1]!.urgency);
      }
      const people = new Map(nodes.map((n) => [n.key, n.people]));
      for (const m of moments) {
        expect(m.node_key, m.key).not.toBeNull();
        expect(people.has(m.node_key!), `${m.key} points at ${m.node_key}`).toBe(true);
        // A grouped moment is exactly the people at its place.
        if (
          ['card-failed', 'cancelling', 'quiet-payers'].includes(m.kind) ||
          m.kind === 'stuck-now'
        ) {
          expect(m.people, m.key).toBe(people.get(m.node_key!));
        }
        // No identity in a headline, ever: it is the same on a free project.
        expect(m.headline).not.toMatch(/@/);
      }
      // The simulator has payers who go quiet: they are a moment, with real money.
      const quiet = moments.find((m) => m.kind === 'quiet-payers');
      const quietTruth = run.truthFile.truth.filter((t) => t.persona === 'payer-gone-quiet');
      expect(quietTruth.length).toBeGreaterThan(0);
      expect(quiet?.people ?? 0).toBeGreaterThanOrEqual(quietTruth.length);
      expect(quiet!.money.every((m) => m.basis === 'real')).toBe(true);

      // An event that stopped arriving is the first thing said.
      await withProject(projectId, (db) =>
        db.query(
          `INSERT INTO tracking_findings (project_id, kind, subject, episode_key, detected_at, says, fix)
           VALUES ($1, 'missing-event', 'Signed Up', 'quiet:test', $2, $3, $4)`,
          [
            projectId,
            new Date(now.getTime() - 30 * 3_600_000),
            'No "Signed Up" has arrived for 30 hours, against a normal 6 a day.',
            'Check that the code sending "Signed Up" still runs.',
          ],
        ),
      );
      await runJourneyEngine({ projectId, mode: 'incremental', now });
      const after = await read();
      expect(after.moments[0]!.kind).toBe('tracking-quiet');
      expect(after.moments[0]!.key).toBe('tracking-quiet:Signed Up');
      expect(after.moments).toHaveLength(moments.length + 1);

      // 5. DataFast's answers, as the sync stores them, decide the source (M25).
      const placed = (await withProject(projectId, (db) =>
        db.query(`SELECT user_key, source_key FROM journey_people ORDER BY user_key LIMIT 31`),
      )) as { user_key: number; source_key: string }[];
      expect(placed).toHaveLength(31);
      const [direct, ...fromDataFast] = placed;
      await withProject(projectId, (db) =>
        db.query(
          `INSERT INTO datafast_visitors
             (project_id, visitor_id, user_key, seen_at, state, fetched_at, utm_source, referrer_domain)
           SELECT $1, gen_random_uuid(), k, $2, 'found', $2,
                  CASE WHEN k = $3 THEN NULL ELSE 'df-newsletter' END,
                  CASE WHEN k = $3 THEN NULL ELSE 'ignored.example' END
             FROM unnest($4::int[]) AS k`,
          [projectId, now, direct!.user_key, placed.map((p) => p.user_key)],
        ),
      );
      await runJourneyEngine({ projectId, mode: 'full', now });
      const sources = new Map(
        (
          (await withProject(projectId, (db) =>
            db.query(`SELECT user_key, source_key FROM journey_people WHERE user_key = ANY($1)`, [
              placed.map((p) => p.user_key),
            ]),
          )) as { user_key: number; source_key: string }[]
        ).map((r) => [r.user_key, r.source_key]),
      );
      for (const p of fromDataFast) expect(sources.get(p.user_key)).toBe('source:df-newsletter');
      expect(sources.get(direct!.user_key)).toBe(direct!.source_key);
    },
    SIM_LOAD_TIMEOUT_MS,
  );
});
