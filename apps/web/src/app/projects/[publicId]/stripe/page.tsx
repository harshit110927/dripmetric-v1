import Link from 'next/link';
import { STRIPE_READ_PERMISSIONS, stripeConnection, type StripeConnection } from '@dripmetric/db';
import { TableWrap } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';
import { connectStripeAction, disconnectStripeAction } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Stripe' };

/**
 * Connect Stripe, read-only (M15).
 *
 * The page answers three questions in order: what Dripmetric will read, how to make a
 * key that can read only that, and — once connected — whether it is working. Every
 * error is in our words; the key is never shown back, only its last four characters.
 */

const REFUSALS: Record<string, string> = {
  format:
    'That is not a restricted key. Full secret keys (sk_) can move money, so we never accept one; create a restricted key (rk_) with the read permissions below.',
  auth: 'Stripe did not accept that key. Check you copied all of it, and that it has not been rolled or deleted.',
  permission:
    'The key works but cannot read Events. Edit it in Stripe and set every permission below to Read.',
  unreachable: 'We could not reach Stripe just now. Nothing was saved; try again in a minute.',
  rate: 'Too many attempts in the last hour. Nothing was saved; try again later.',
};

const ERROR_KINDS: Record<NonNullable<StripeConnection['lastErrorKind']>, string> = {
  auth: 'The key stopped working — it was probably rolled or revoked in Stripe. Connect a new one.',
  permission:
    'The key is missing a read permission. Edit it in Stripe and set the list below to Read.',
  rate: 'Stripe asked us to slow down. The next read, in a few minutes, will catch up.',
  network: 'Stripe could not be reached. The next read will retry.',
  other: 'The last read did not finish. The next read will retry.',
};

function when(date: Date | null): string {
  return date ? date.toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'not yet';
}

export default async function StripePage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { publicId } = await params;
  const query = await searchParams;
  const connection = await withOwnedProject(publicId, (db) => stripeConnection(db));
  const refused = typeof query['refused'] === 'string' ? REFUSALS[query['refused']] : undefined;

  return (
    <>
      <p className="crumb">
        <Link href={`/projects/${publicId}/settings`}>Settings</Link> › Stripe
      </p>
      <div className="page-head">
        <h1>Stripe</h1>
        <p className="lede">
          Read payments straight from Stripe — real amounts, declined cards and failed renewals —
          with a read-only key you can revoke at any time.
        </p>
      </div>

      {refused && <p className="notice notice--warn">{refused}</p>}
      {query['connected'] === '1' && (
        <p className="notice notice--ok">
          Connected. The first read brings in up to 90 days of history within a few minutes.
        </p>
      )}
      {query['disconnected'] === '1' && (
        <p className="notice">Disconnected. The key was deleted from our side.</p>
      )}

      {connection ? (
        <div className="card">
          <h2>Connected</h2>
          <TableWrap label="What Stripe has given us">
            <table className="kv">
              <tbody>
                <tr>
                  <th>Key</th>
                  <td>
                    {connection.keyMode === 'live' ? 'Live' : 'Test'} restricted key ending{' '}
                    <code>{connection.keyHint}</code>
                  </td>
                </tr>
                <tr>
                  <th>History</th>
                  <td>
                    {connection.backfillState === 'done'
                      ? `Imported from ${when(connection.backfillFrom)}`
                      : connection.backfillState === 'failed'
                        ? 'The import stopped; it retries every few minutes'
                        : 'Importing'}
                  </td>
                </tr>
                <tr>
                  <th>Last read</th>
                  <td>{when(connection.lastPollAt)}</td>
                </tr>
                <tr>
                  <th>Objects read</th>
                  <td>{connection.objectsRead}</td>
                </tr>
                <tr>
                  <th>Payments not tied to a person</th>
                  <td>
                    {connection.unlinkedMessages}
                    {connection.unlinkedMessages > 0 && (
                      <span className="note">
                        {' '}
                        — counted in totals. Pass your user id as <code>
                          client_reference_id
                        </code>{' '}
                        when you create a Checkout Session, and future payments are linked.
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </TableWrap>
          {connection.lastErrorKind && (
            <p className="notice notice--warn">{ERROR_KINDS[connection.lastErrorKind]}</p>
          )}
          <p className="note measure">
            Since {when(connection.ownsBillingSince)}, payments are read from Stripe. If your own
            code still sends payment events, we ignore those copies so nothing counts twice; your
            debug log shows them as <code>billing_owned_by_stripe</code>.
          </p>
          <form action={disconnectStripeAction} className="actions">
            <input type="hidden" name="publicId" value={publicId} />
            <button type="submit" className="danger">
              Disconnect and delete the key
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          <h2>Connect a restricted key</h2>
          <p>
            Dripmetric only <strong>reads</strong> from Stripe. In your Stripe dashboard, go to
            Developers → API keys → <em>Create restricted key</em>, and set these to{' '}
            <strong>Read</strong>. Leave everything else at <strong>None</strong>:
          </p>
          <ul className="plain-list">
            {STRIPE_READ_PERMISSIONS.map((permission) => (
              <li key={permission}>
                <code>{permission}</code>
              </li>
            ))}
          </ul>
          <p className="note measure">
            We never accept a full secret key: it could move money, and we never need to. You can
            revoke the restricted key in Stripe at any time, and reading stops within five minutes.
          </p>
          <form action={connectStripeAction}>
            <input type="hidden" name="publicId" value={publicId} />
            <div className="field">
              <label htmlFor="restrictedKey">Restricted key</label>
              <input
                id="restrictedKey"
                name="restrictedKey"
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="rk_live_…"
                required
              />
            </div>
            <div className="actions">
              <button type="submit">Check and connect</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
