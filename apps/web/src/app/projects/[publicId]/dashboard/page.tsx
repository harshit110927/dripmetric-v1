import Link from 'next/link';
import { loadDashboard } from '@/lib/dashboard';
import { withOwnedProject } from '@/lib/project-access';
import { Callout, Card, Empty, PageHead, Stats } from '@/ui/kit';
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

/**
 * The details behind the map: eight modules (brief §9).
 *
 * One await for the lot, cached 60 seconds. Masking is not decided here — the rows
 * arrive already serialized by the data-access layer, so this page renders whatever
 * the project's plan allows and could not leak a name if it tried.
 *
 * M27 gave it a spine. The eight modules were a single unbroken scroll with every row
 * of every list printed in full, which on real data is thousands of rows: the jump
 * links at the top say what is on the page, each list stops at ten rows with a link
 * to the rest, and the three numbers everyone opens this page for are tiles above the
 * fold.
 */
const SECTIONS: [string, string][] = [
  ['leaks', 'Where you are losing people'],
  ['funnel', 'Your funnel'],
  ['intent', 'Who looks ready to buy'],
  ['checkout', 'Checkout'],
  ['retention', 'Do they come back'],
  ['quiet', 'Paying customers going quiet'],
  ['tracking', 'Is the tracking healthy'],
  ['changes', 'Did your changes work'],
];

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ all?: string }>;
}) {
  const { publicId } = await params;
  const { all } = await searchParams;
  const data = await withOwnedProject(publicId, (db) => loadDashboard(db, new Date()));

  const nothingYet = data.intent.users === 0 && data.funnel.steps.length === 0;
  const worst = data.leaks.byType[0] ?? null;

  return (
    <>
      <PageHead
        title="Details"
        lede={
          <>
            The numbers behind the map, module by module.{' '}
            {data.reveals.note.length > 0 && <span className="note">{data.reveals.note}</span>}
          </>
        }
        actions={
          <Link className="button secondary" href={`/projects/${publicId}/journey`}>
            Back to the map
          </Link>
        }
      />

      {nothingYet ? (
        <Card>
          <Empty mark="◷" title="Nothing has arrived yet">
            <p>Once your first events land, this page fills in on its own.</p>
            <p>
              <Link className="button" href={`/projects/${publicId}/install`}>
                Install Dripmetric
              </Link>
            </p>
          </Empty>
        </Card>
      ) : (
        <>
          {data.setup.completedAt === null && (
            <Callout tone="warn" mark="!">
              <strong>{data.setup.confirmedCount} of 5 setup facts confirmed.</strong> Everything
              below works already — the facts are what let it explain itself.{' '}
              <Link href={`/projects/${publicId}/setup`}>Finish setup</Link>.
            </Callout>
          )}

          <Stats
            items={[
              {
                k: 'People',
                v: data.intent.users.toLocaleString(),
                s: 'seen in this window',
              },
              {
                k: 'Look ready to buy',
                v: data.intent.bands.high.toLocaleString(),
                s: `${data.intent.bands.warm} warm, ${data.intent.bands.low} low`,
              },
              {
                k: 'Checkouts',
                v:
                  data.checkout.started === 0
                    ? '—'
                    : `${data.checkout.completed}/${data.checkout.started}`,
                s:
                  data.checkout.completionRate === null
                    ? 'none started yet'
                    : `${Math.round(data.checkout.completionRate * 100)}% finished`,
              },
              {
                k: 'Biggest leak',
                v: worst === null ? 'None' : worst.open.toLocaleString(),
                s: worst === null ? 'nothing open' : `${worst.type.replace(/-/g, ' ')}, open now`,
                tone: worst === null ? 'good' : 'warn',
              },
              {
                k: 'Events we can use',
                v: `${data.coverage.score}%`,
                s:
                  data.coverage.unmappedCount > 0
                    ? `${data.coverage.unmappedCount} name${data.coverage.unmappedCount === 1 ? '' : 's'} waiting in Events`
                    : data.coverage.switchedOff.length > 0
                      ? `${data.coverage.switchedOff.length} metric${data.coverage.switchedOff.length === 1 ? '' : 's'} off for want of an event`
                      : 'every module has what it needs',
                tone:
                  data.coverage.unmappedCount > 0 || data.coverage.switchedOff.length > 0
                    ? 'warn'
                    : 'good',
              },
            ]}
          />

          <nav className="card" aria-label="On this page">
            <span className="note" style={{ marginRight: '0.5rem' }}>
              On this page:
            </span>
            {SECTIONS.map(([id, label], i) => (
              <span key={id}>
                {i > 0 && <span className="note"> · </span>}
                <a href={`#${id}`}>{label}</a>
              </span>
            ))}
          </nav>

          <LeakSummary data={data} />
          <FunnelModule data={data} publicId={publicId} />
          <IntentModule data={data} publicId={publicId} all={all} />
          <CheckoutModule data={data} publicId={publicId} all={all} />
          <RetentionModule data={data} />
          <QuietPayersModule data={data} publicId={publicId} all={all} />
          <TrackingHealthModule data={data} publicId={publicId} />
          <ChangesModule data={data} publicId={publicId} />
        </>
      )}

      <p className="note">
        Computed at {data.computedAt.toISOString().slice(0, 16).replace('T', ' ')} UTC, and cached
        for a minute. We keep {data.retentionDays} days of raw events; the daily summaries are kept
        for good.
      </p>
    </>
  );
}
