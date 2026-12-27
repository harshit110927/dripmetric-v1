import Link from 'next/link';
import { formatMoney } from '@dripmetric/engine';
import { Stat, Stats } from '@/components/ui';
import { loadDashboard } from '@/lib/dashboard';
import { withOwnedProject } from '@/lib/project-access';
import {
  ChangesModule,
  CheckoutModule,
  FunnelModule,
  IntentModule,
  LeakSummary,
  QuietPayersModule,
  RetentionModule,
  TrackingHealthModule,
} from './modules';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

/** The eight modules, in page order, for the row of jump links at the top. */
const MODULES = [
  ['leaks', 'Where you are losing people'],
  ['funnel', 'Your funnel'],
  ['intent', 'Who looks ready to buy'],
  ['checkout', 'Checkout'],
  ['retention', 'Do they come back'],
  ['quiet-payers', 'Paying customers going quiet'],
  ['tracking', 'Is the tracking healthy'],
  ['changes', 'Did your changes work'],
] as const;

/**
 * The dashboard: eight modules (brief §9).
 *
 * One await for the lot, cached 60 seconds. Masking is not decided here — the rows
 * arrive already serialized by the data-access layer, so this page renders whatever
 * the project's plan allows and could not leak a name if it tried.
 *
 * Two things were added at M27, both because the page had become a nine-thousand
 * pixel scroll of tables. A band of figures at the top answers "how bad is it" before
 * any table is read, and a row of jump links means the eighth module is one press
 * away rather than eight screens down. The long lists of people inside the modules
 * now show the first few with the rest behind "Show all", which is where most of
 * those pixels were.
 */
export default async function DashboardPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const data = await withOwnedProject(publicId, (db) => loadDashboard(db, new Date()));

  const nothingYet = data.intent.users === 0 && data.funnel.steps.length === 0;

  /*
   * Every leak's money is worked out from the project's ONE list price, so the
   * currency is the same on every row and these can be added up. If that ever stops
   * being true this sum has to become a sum per currency, as the journey summary is.
   */
  const withMoney = data.leaks.byType.filter((entry) => entry.potentialRevenue !== null);
  const atStake = withMoney.reduce(
    (total, entry) => total + (entry.potentialRevenue?.amountMinor ?? 0),
    0,
  );
  const currency = withMoney[0]?.potentialRevenue?.currency ?? 'usd';

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <p className="lede">
          {data.project.name}, on the {data.plan.planCode} plan. {data.reveals.note}
        </p>
      </div>

      {nothingYet ? (
        <div className="card">
          <p>
            Nothing has arrived yet. Once your first events land, this page fills in on its own.
          </p>
          <p className="actions">
            <Link className="btn" href={`/projects/${publicId}/setup`}>
              Your keys and the snippet
            </Link>
          </p>
        </div>
      ) : (
        <>
          {data.setup.completedAt === null && (
            <p className="notice notice--warn">
              {data.setup.confirmedCount} of 5 setup facts confirmed. Everything below works already
              — the facts are what let it explain itself.{' '}
              <Link href={`/projects/${publicId}/setup`}>Finish setup</Link>.
            </p>
          )}

          <Stats>
            <Stat
              label="At stake now"
              value={atStake === 0 ? '—' : formatMoney(atStake, currency)}
              tone={atStake > 0 ? 'leak' : 'plain'}
              note="Everyone currently leaking, at your list price. What it could be worth, not money you have lost."
            />
            <Stat
              label="Open leaks"
              value={data.leaks.totalOpen}
              note={`Across ${data.leaks.byType.length} ${data.leaks.byType.length === 1 ? 'kind' : 'kinds'} of leak${data.leaks.off.length > 0 ? `, with ${data.leaks.off.length} more switched off until the events arrive` : ''}.`}
            />
            <Stat
              label="Looked ready, didn't pay"
              value={data.intent.didntPay.pastWindow}
              note={
                data.intent.didntPay.note ??
                `Past the ${data.intent.didntPay.windowDays}-day window. ${data.intent.didntPay.insideWindow} still have time.`
              }
            />
            <Stat
              label="Events we can use"
              value={`${data.coverage.score}%`}
              tone={data.coverage.score >= 80 ? 'ok' : 'plain'}
              note={
                data.coverage.unmappedCount > 0 ? (
                  <Link href={`/projects/${publicId}/inbox`}>
                    {data.coverage.unmappedCount} name
                    {data.coverage.unmappedCount === 1 ? '' : 's'} waiting in the Inbox
                  </Link>
                ) : (
                  'Every name you send has a meaning.'
                )
              }
            />
          </Stats>

          <nav className="jump" aria-label="The eight modules">
            {MODULES.map(([id, title]) => (
              <a key={id} href={`#${id}`}>
                {title}
              </a>
            ))}
          </nav>

          <LeakSummary data={data} />
          <FunnelModule data={data} publicId={publicId} />
          <IntentModule data={data} publicId={publicId} />
          <CheckoutModule data={data} publicId={publicId} />
          <RetentionModule data={data} />
          <QuietPayersModule data={data} publicId={publicId} />
          <TrackingHealthModule data={data} publicId={publicId} />
          <ChangesModule data={data} publicId={publicId} />
        </>
      )}

      <p className="note dashboard__foot">
        Computed at {data.computedAt.toISOString().slice(0, 16).replace('T', ' ')} UTC, and cached
        for a minute. We keep {data.retentionDays} days of raw events; the daily summaries are kept
        for good.
      </p>
    </>
  );
}
