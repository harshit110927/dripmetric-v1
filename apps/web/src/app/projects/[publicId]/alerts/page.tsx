import Link from 'next/link';
import { alertFeed, markFeedRead, unreadAlertCount } from '@dripmetric/db';
import { Empty } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';

/**
 * The in-app feed (brief §9: "always to the in-app feed").
 *
 * Every alert is here whatever happened to the channel post, and each row says which
 * it was: sent, waiting for the morning, feed-only because the day's tenth had
 * already gone out. That last part is the point of the `because` line — a founder
 * who sees nine alerts in Slack and twenty here should be able to tell why without
 * asking.
 *
 * An unread one carries a red edge; a read one does not. The word "New" is on it too,
 * because an edge is a colour and a colour is never the only signal here.
 */
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Alerts' };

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
      <div className="page-head">
        <h1>Alerts</h1>
        <p className="lede">
          {projectName} · every leak lands here, whether or not it reached your chat app.
        </p>
        <p className="actions">
          {unread > 0 && (
            <Link className="btn--ghost btn btn--sm" href={`/projects/${publicId}/alerts?read=1`}>
              Mark all {unread} read
            </Link>
          )}
          <Link className="note" href={`/projects/${publicId}/settings#alerts`}>
            Where alerts go
          </Link>
        </p>
      </div>

      {feed.length === 0 ? (
        <div className="card">
          <Empty>Nothing yet. Alerts appear here as soon as a leak is found.</Empty>
        </div>
      ) : (
        <ul className="feed">
          {feed.map((alert) => (
            <li key={alert.id} className={alert.read ? 'alert' : 'alert alert--unread'}>
              <div className="alert__top">
                <strong className="alert__title">{alert.title}</strong>
                {!alert.read && <span className="pill pill--now">New</span>}
                <span className="shell__spacer" />
                <span className="note cell-when">{alert.when}</span>
              </div>
              <p className="alert__says">{alert.says}</p>

              {alert.fields.length > 0 && (
                <dl className="alert__fields">
                  {alert.fields.map((field) => (
                    <div key={field.label}>
                      <dt>{field.label}</dt>
                      <dd>{field.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <p className="note">
                {deliveryLine(alert.delivery, alert.route)} {alert.because}
              </p>
            </li>
          ))}
        </ul>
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
