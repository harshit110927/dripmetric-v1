import Link from 'next/link';
import {
  AUDIT_PATTERN_MIN_PEOPLE,
  AUDIT_WINDOWS_DAYS,
  buildMoneyAudit,
  formatMoney,
  generateBuilderKit,
  type AuditLine,
  type MoneyAudit,
} from '@dripmetric/engine';
import { loadAuditReadiness, loadMoneyAuditFacts } from '@dripmetric/ingest';
import { Copyable } from '@/components/copy';
import { Bar, Card, Stat, Stats, TableWrap } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';
import { webEnv } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Money audit' };

/**
 * The money audit (M16): what was lost or put at risk in the last 30 and 90 days,
 * by cause, read from Stripe and the founder's own events.
 *
 * Aggregate by construction — counts and money, never a person — so it reads the
 * same on a free project as on a paid one, and cannot show a name it should not.
 * Every figure carries the formula it came from (settled decision 14), and a
 * simulated project says so on every screen (CLAUDE.md rule 7). Print it from the
 * browser to hand over as a PDF.
 */

function totals(line: { totals: { amount: number; currency: string }[] }): string {
  return line.totals.length === 0
    ? 'no amount'
    : line.totals.map((t) => formatMoney(t.amount, t.currency)).join(' and ');
}

function Window({ audit }: { audit: MoneyAudit }) {
  const top = audit.topCauses
    .map((key) => audit.lines.find((line) => line.key === key))
    .filter((line): line is AuditLine => line !== undefined);
  const biggest = Math.max(1, ...audit.lines.flatMap((line) => line.totals.map((t) => t.amount)));
  return (
    <section>
      <h2>The last {audit.windowDays} days</h2>
      <div className="card">
        <p className="audit__headline">
          {audit.atStake.length === 0
            ? 'Nothing lost or at risk found in this window.'
            : `${audit.atStake.map((t) => formatMoney(t.amount, t.currency)).join(' and ')} lost or at risk`}
        </p>
        {top.length > 0 && (
          <p className="note">
            Biggest causes: {top.map((line) => line.label.toLowerCase()).join('; ')}.
          </p>
        )}
      </div>
      {audit.lines.length > 0 && (
        <div className="card">
          <TableWrap label={`What happened in the last ${audit.windowDays} days`}>
            <table>
              <thead>
                <tr>
                  <th>What happened</th>
                  <th className="cell-num">People</th>
                  <th className="cell-num">Money</th>
                  <th>How it is counted</th>
                </tr>
              </thead>
              <tbody>
                {audit.lines.map((line) => (
                  <tr key={line.key}>
                    <td>
                      <span className="row-head">{line.label}</span>
                      {line.kind === 'returned' && <span className="note"> (money returned)</span>}
                      {line.topReasons.length > 0 && (
                        <div className="note">
                          Why:{' '}
                          {line.topReasons
                            .map((r) => `${r.reason.replace(/_/g, ' ')} (${r.people})`)
                            .join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="cell-num">
                      {line.people}
                      {line.confidence === 'few' && (
                        <div className="note">
                          Fewer than {AUDIT_PATTERN_MIN_PEOPLE}: worth knowing, not yet a pattern.
                        </div>
                      )}
                    </td>
                    <td className="cell-num cell-money">
                      {totals(line)}
                      {line.totals.length > 0 && (
                        <Bar share={Math.max(...line.totals.map((t) => t.amount)) / biggest} />
                      )}
                    </td>
                    <td className="note">{line.formula}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </div>
      )}
    </section>
  );
}

export default async function MoneyAuditPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const now = new Date();

  const view = await withOwnedProject(publicId, async (db, project) => {
    const readiness = await loadAuditReadiness(db, now);
    // Real projects count back from now; a simulated one from the day its data ends.
    const facts = await loadMoneyAuditFacts(db, readiness.asOf);
    const steps = await db.query<{ label: string; position: number; event_name: string | null }>(
      `SELECT label, position, event_name FROM funnel_steps WHERE project_id = $1 ORDER BY position`,
      [db.projectId],
    );
    const key = await db.maybeOne<{ token: string }>(
      `SELECT token FROM api_keys
        WHERE project_id = $1 AND kind = 'publishable' AND mode = 'live' AND revoked_at IS NULL
        ORDER BY created_at LIMIT 1`,
      [db.projectId],
    );
    return { project, readiness, facts, steps, publishableKey: key?.token ?? '' };
  });

  const audits = AUDIT_WINDOWS_DAYS.map((days) => buildMoneyAudit(view.facts, days));
  const kit = generateBuilderKit({
    host: webEnv().APP_URL,
    publishableKey: view.publishableKey,
    steps: view.steps
      .filter((step) => step.event_name !== null)
      .map((step) => ({
        label: step.label,
        eventName: step.event_name as string,
        position: step.position,
      })),
    stripeConnected: view.readiness.stripe !== null,
  });
  const stripe = view.readiness.stripe;

  const ticked = view.readiness.checks.filter((check) => check.ok).length;

  return (
    <>
      <div className="page-head">
        <h1>Money audit</h1>
        <p className="lede">
          {view.project.name}: where money was lost between someone deciding to pay and the payment
          landing, with how every figure is counted. As of{' '}
          {view.readiness.asOf.toISOString().slice(0, 10)}.
        </p>
      </div>

      {view.readiness.simulated && (
        <p className="notice notice--warn">
          Simulated data. These numbers come from the simulator, not from real customers.
        </p>
      )}

      <Stats>
        {audits.map((audit) => (
          <Stat
            key={audit.windowDays}
            label={`Last ${audit.windowDays} days`}
            value={
              audit.atStake.length === 0
                ? '—'
                : audit.atStake.map((t) => formatMoney(t.amount, t.currency)).join(' + ')
            }
            tone={audit.atStake.length > 0 ? 'leak' : 'plain'}
            note="Lost or at risk, by the lines below."
          />
        ))}
        <Stat
          label="Checks passed"
          value={`${ticked}/${view.readiness.checks.length}`}
          tone={view.readiness.ready ? 'ok' : 'plain'}
          note={
            view.readiness.ready
              ? 'Every line is ticked.'
              : 'The figures are real; read them as early signs until every line is ticked.'
          }
        />
      </Stats>

      <section>
        <h2>Is there enough to go on?</h2>
        <div className="card">
          <ul className="checks">
            {view.readiness.checks.map((check) => (
              <li key={check.key} className={check.ok ? 'check--ok' : 'check--waiting'}>
                <span aria-hidden="true">{check.ok ? '✓' : '○'}</span> {check.says}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {audits.map((audit) => (
        <Window key={audit.windowDays} audit={audit} />
      ))}

      <section>
        <h2>What the data can and cannot see</h2>
        <div className="card">
          <ul className="plain-list measure">
            {stripe ? (
              <>
                <li>
                  Payments are read from Stripe
                  {stripe.backfillFrom
                    ? ` since ${stripe.backfillFrom.toISOString().slice(0, 10)}`
                    : ''}
                  . Stripe keeps failed-payment events for about 30 days, so failures older than
                  that are not in these figures; paid invoices, trials and cancellations are.
                </li>
                {stripe.unlinkedMessages > 0 && (
                  <li>
                    {stripe.unlinkedMessages} Stripe payments are not tied to a person. They are
                    counted in the totals; the setup kit below links future ones.
                  </li>
                )}
              </>
            ) : (
              <li>
                Stripe is not connected, so declined cards and failed renewals are only counted if
                your own code reports them.{' '}
                <Link href={`/projects/${publicId}/stripe`}>Connect Stripe</Link>.
              </li>
            )}
            {view.readiness.findings.map((finding, index) => (
              <li key={index}>
                {finding.says} <span className="note">{finding.fix}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="no-print">
        <h2>Setup kit</h2>
        <Card aside="Paste this into the AI builder the app was made with">
          <p className="note measure">
            Lovable, Replit, Bolt or Cursor — or hand it to whoever writes the code. It carries your
            own keys and event names.
          </p>
          <Copyable text={kit.prompt} what="the kit" scroll />
        </Card>
      </section>

      <p className="note">
        <Link href={`/projects/${publicId}/dashboard`}>Back to the dashboard</Link>
      </p>
    </>
  );
}
