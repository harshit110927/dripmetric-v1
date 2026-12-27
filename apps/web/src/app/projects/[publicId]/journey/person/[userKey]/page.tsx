import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  journeyPerson,
  personLinkFor,
  serializeContext,
  type JourneyPersonPage,
} from '@dripmetric/db';
import { formatMoney } from '@dripmetric/engine';
import { cancelFeedbackWords } from '@/lib/cancel-feedback';
import { Card, TableWrap } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'One person' };

/**
 * One person on the map (M23): where they are, the steps they took, what they paid.
 *
 * The person arrives already serialized: on a free project it is a tag, a coarse
 * time and the hints the masked serializer allows, never a name, email or id. Money
 * and steps are not identity, so they show either way.
 */

const STATE_WORDS: Record<JourneyPersonPage['row']['state'], string> = {
  moving: 'Moving through the steps',
  stuck: 'Stuck: quiet for longer than most people take here',
  left: 'Gone quiet for 7 days or more',
  'first-period': 'Paying, in their first period',
  renewed: 'Paying, and has renewed',
  upgraded: 'Paying, and has upgraded',
  'quiet-payer': 'Paying, but has not used the product for 14 days or more',
  cancelling: 'Paying, with a cancellation booked',
  'card-failed': 'Their card failed and nothing has been paid since',
  cancelled: 'Cancelled',
  refunded: 'Refunded or disputed',
};

function when(text: string | null, masked: boolean): string {
  if (text === null) return '—';
  return masked ? text : text.slice(0, 16).replace('T', ' ');
}

export default async function JourneyPersonView({
  params,
}: {
  params: Promise<{ publicId: string; userKey: string }>;
}) {
  const { publicId, userKey } = await params;
  const key = Number.parseInt(userKey, 10);
  if (!Number.isSafeInteger(key) || key <= 0 || String(key) !== userKey) notFound();

  const { page, simulated, linkTemplate, linkLabel } = await withOwnedProject(
    publicId,
    async (db, project) => ({
      page: await journeyPerson(db, await serializeContext(db, new Date()), key),
      simulated: project.settings.simulatedData,
      linkTemplate: project.settings.personLinkTemplate,
      linkLabel: project.settings.personLinkLabel,
    }),
  );
  if (!page) notFound();

  const { row, steps, billing, cancelFeedback } = page;
  const person = row.person;
  const masked = person.masked;
  const name = masked ? person.tag : (person.name ?? person.email ?? person.userId);
  const source = row.sourceKey === 'source:none' ? 'No source recorded' : row.sourceKey.slice(7);

  return (
    <>
      <p className="crumb">
        <Link href={`/projects/${publicId}/journey?at=${encodeURIComponent(row.nodeKey)}#place`}>
          The map
        </Link>{' '}
        › One person
      </p>
      <div className="page-head">
        <h1>{name}</h1>
        <p className="lede">
          {STATE_WORDS[row.state]}, since {when(row.since, masked)}. Came from {source}.
        </p>
      </div>
      {simulated && (
        <p className="notice notice--warn">
          Simulated data. This person comes from the simulator, not a customer.
        </p>
      )}

      {masked ? (
        <div className="card">
          <p>
            {person.emailHint !== null && <>{person.emailHint}. </>}
            {person.country !== null && <>In {person.country}. </>}
            Last seen {person.lastSeen}.
          </p>
          <p className="note measure">
            On the free plan people are shown as tags and times are coarse, so nobody can be picked
            out from your own logs. The paid plan shows who they are.
          </p>
        </div>
      ) : (
        <div className="card">
          <p>
            {person.email ?? 'No email'}
            {person.company !== null && <> · {person.company}</>}
            {person.country !== null && <> · {person.country}</>}
          </p>
          <p className="note">Their id in your product: {person.userId}</p>
          {(() => {
            // Built only here, where identity is revealed: the link carries their id.
            const href = personLinkFor(linkTemplate, person.userId);
            return href === null ? null : (
              <p>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  Open them in {linkLabel.trim() || 'your other tool'}
                </a>
              </p>
            );
          })()}
        </div>
      )}

      <h2>Steps</h2>
      <div className="card">
        <TableWrap label="The steps they took">
          <table>
            <thead>
              <tr>
                <th>Step</th>
                <th>Started</th>
                <th>Finished</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((s) => (
                <tr key={s.position}>
                  <td className="row-head">
                    {s.label}
                    {s.optional && <span className="note"> (optional)</span>}
                  </td>
                  <td className="note cell-when">{when(s.entered, masked)}</td>
                  <td className="note cell-when">{when(s.completed, masked)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </div>

      <h2>Payments</h2>
      {billing === null || billing.firstPaid === null ? (
        <Card>
          <p className="note">No payment yet.</p>
        </Card>
      ) : (
        <div className="card">
          <TableWrap label="What they have paid">
            <table className="kv">
              <tbody>
                <tr>
                  <td className="kv__label">First paid</td>
                  <td>
                    {when(billing.firstPaid, masked)}
                    {billing.firstAmount !== null && billing.currency !== null && (
                      <> · {formatMoney(billing.firstAmount, billing.currency)}</>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="kv__label">Last paid</td>
                  <td>
                    {when(billing.lastPaid, masked)}
                    {billing.lastAmount !== null && billing.currency !== null && (
                      <> · {formatMoney(billing.lastAmount, billing.currency)}</>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="kv__label">Renewals</td>
                  <td>{billing.renewals}</td>
                </tr>
                {billing.failedSince !== null && (
                  <tr>
                    <td className="kv__label">Card failed</td>
                    <td>{when(billing.failedSince, masked)}</td>
                  </tr>
                )}
                {billing.cancelScheduled !== null && (
                  <tr>
                    <td className="kv__label">Cancellation booked</td>
                    <td>{when(billing.cancelScheduled, masked)}</td>
                  </tr>
                )}
                {billing.cancelled !== null && (
                  <tr>
                    <td className="kv__label">Cancelled</td>
                    <td>{when(billing.cancelled, masked)}</td>
                  </tr>
                )}
                {cancelFeedback !== null && (
                  <tr>
                    <td className="kv__label">Reason they picked in Stripe</td>
                    <td>{cancelFeedbackWords(cancelFeedback)}</td>
                  </tr>
                )}
                {billing.refunded !== null && (
                  <tr>
                    <td className="kv__label">Refunded</td>
                    <td>{when(billing.refunded, masked)}</td>
                  </tr>
                )}
                {billing.disputed !== null && (
                  <tr>
                    <td className="kv__label">Disputed</td>
                    <td>{when(billing.disputed, masked)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableWrap>
        </div>
      )}
    </>
  );
}
