import { alertFeed, markFeedRead, unreadAlertCount } from '@dripmetric/db';
import { withOwnedProject } from '@/lib/project-access';
import { Card, Empty, PageHead } from '@/ui/kit';
import { UnreadBadge } from './badge';

/**
 * The in-app feed (brief §9: "always to the in-app feed").
 *
 * Every alert is here whatever happened to the channel post, and each row says which
 * it was: sent, waiting for the morning, feed-only because the day's tenth had
 * already gone out. That last part is the point of the `because` column — a founder
 * who sees nine alerts in Slack and twenty here should be able to tell why without
 * asking.
 */
export const dynamic = 'force-dynamic';

export default async function AlertsPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ read?: string }>;
}) {
  const { publicId } = await params;
  const { read } = await searchParams;
  const now = new Date();

  const { feed, unread, projectName } = await withOwnedProject(publicId, async (db, project) => {
    // `?read=1` is a plain link rather than a button: marking a feed read is not
    // something worth a form, and a link survives JavaScript being off.
    if (read === '1') await markFeedRead(db, now);
    return {
      feed: await alertFeed(db, now, { limit: 100 }),
      unread: await unreadAlertCount(db),
      projectName: project.name,
    };
  });

  return (
    <>
      <PageHead
        title={
          <>
            Alerts <UnreadBadge publicId={publicId} initial={unread} />
          </>
        }
        lede={<>{projectName} · every leak lands here, whether or not it reached your chat app.</>}
        actions={
          unread > 0 ? (
            <a className="button secondary" href={`/projects/${publicId}/alerts?read=1`}>
              Mark all read
            </a>
          ) : undefined
        }
      />

      {feed.length === 0 ? (
        <Card>
          <Empty mark="✓" title="Nothing yet">
            Alerts appear here as soon as a leak is found. Slack and Discord can get them too —
            connect one in <a href={`/projects/${publicId}/settings`}>settings</a>.
          </Empty>
        </Card>
      ) : (
        <ol className="moments">
          {feed.map((alert) => (
            <li key={alert.id} className={alert.read ? '' : 'u-2'}>
              <div className="moment-top">
                <p className="moment-head" style={{ flex: 1 }}>
                  {alert.title}
                </p>
                <span className="note">{alert.when}</span>
              </div>
              <p className="tight">{alert.says}</p>

              {alert.fields.length > 0 && (
                <dl
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
                    gap: '0.15rem 0.9rem',
                    margin: '0.6rem 0 0.4rem',
                    fontSize: '0.85rem',
                  }}
                >
                  {alert.fields.map((field) => (
                    <div key={field.label}>
                      <dt className="note">{field.label}</dt>
                      <dd style={{ margin: 0 }}>{field.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <p className="note tight">
                {deliveryLine(alert.delivery, alert.route)} {alert.because}
              </p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

/** What became of the channel post, in the founder's words. */
function deliveryLine(
  delivery: { channel: string; state: string; attempts: number; lastError: string | null } | null,
  route: string,
): string {
  if (delivery === null) return route === 'feed-only' ? 'Not sent to a channel.' : '';
  switch (delivery.state) {
    case 'sent':
      return `Sent to ${delivery.channel}.`;
    case 'held':
      return `Waiting for the morning, then ${delivery.channel}.`;
    case 'pending':
      return delivery.attempts > 0
        ? `Retrying ${delivery.channel} (attempt ${delivery.attempts + 1}).`
        : `Queued for ${delivery.channel}.`;
    case 'failed':
      return `Could not reach ${delivery.channel} after ${delivery.attempts} tries${
        delivery.lastError === null ? '' : `: ${delivery.lastError}`
      }.`;
    case 'skipped':
      return `Not sent to ${delivery.channel}.`;
    default:
      return '';
  }
}
