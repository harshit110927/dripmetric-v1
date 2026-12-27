import Link from 'next/link';
import { dataFastConnection, type DataFastConnection } from '@dripmetric/db';
import { TableWrap } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';
import { connectDataFastAction, disconnectDataFastAction } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'DataFast' };

/**
 * Connect DataFast, read-only (M25): "they collect, we connect".
 *
 * A founder who runs DataFast on their website already knows where each visitor came
 * from. With their website key, the map takes the source from DataFast instead of
 * asking for the same visit to be tracked twice. The page says what is read, how the
 * two are joined, and — once connected — whether it is working. The key is never
 * shown back, only its last four characters.
 */

const REFUSALS: Record<string, string> = {
  format:
    'That is not a DataFast website API key. Create one in DataFast under Website settings → Developer; it starts with df_. Account tokens (dft_) reach every website, so we do not accept them.',
  auth: 'DataFast did not accept that key. Check you copied all of it, and that it has not been deleted.',
  unreachable: 'We could not reach DataFast just now. Nothing was saved; try again in a minute.',
  rate: 'Too many attempts in the last hour. Nothing was saved; try again later.',
};

const ERROR_KINDS: Record<NonNullable<DataFastConnection['lastErrorKind']>, string> = {
  auth: 'The key stopped working; it was probably deleted in DataFast. Connect a new one.',
  rate: 'DataFast asked us to slow down. The next run, in fifteen minutes, carries on.',
  network: 'DataFast could not be reached. The next run will retry.',
  other: 'The last run did not finish. The next run will retry.',
};

function when(date: Date | null): string {
  return date ? date.toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'not yet';
}

export default async function DataFastPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { publicId } = await params;
  const query = await searchParams;
  const connection = await withOwnedProject(publicId, (db) => dataFastConnection(db));
  const refused = typeof query['refused'] === 'string' ? REFUSALS[query['refused']] : undefined;

  return (
    <>
      <p className="crumb">
        <Link href={`/projects/${publicId}/settings`}>Settings</Link> › DataFast
      </p>
      <div className="page-head">
        <h1>DataFast</h1>
        <p className="lede">
          They collect, we connect: the map shows where each person first came from, from
          DataFast&rsquo;s own records. Nothing to track twice.
        </p>
      </div>

      {refused && <p className="notice notice--warn">{refused}</p>}
      {query['connected'] === '1' && (
        <p className="notice notice--ok">
          Connected. Sources start to appear on the map within half an hour.
        </p>
      )}
      {query['disconnected'] === '1' && (
        <p className="notice">
          Disconnected. The key was deleted from our side; the sources DataFast already gave stay on
          the map.
        </p>
      )}

      <div className="card">
        <h2>How the two are joined</h2>
        <p className="measure">
          DataFast gives each visitor an id, in a cookie called <code>datafast_visitor_id</code>.
          When one of your events carries that id, we ask DataFast where that visitor first came
          from, once, and put the answer on the map. Two places can carry it:
        </p>
        <ul className="plain-list measure">
          <li>
            <strong>Stripe Checkout.</strong> If you followed DataFast&rsquo;s own Stripe guide,
            your Checkout Sessions already have <code>datafast_visitor_id</code> in their metadata.
            With Stripe connected here too, there is nothing more to do.
          </li>
          <li>
            <strong>Your Signed Up event.</strong> Read the cookie on your server and send it as{' '}
            <code>datafastVisitorId</code> in the event&rsquo;s properties. This covers people who
            have not paid yet, which is where the map needs sources most.
          </li>
        </ul>
        <p className="note measure">
          When DataFast and your own tracking disagree, DataFast wins: it runs on your website,
          where the first visit happens. A visit DataFast saw as direct leaves your own source in
          place.
        </p>
      </div>

      {connection ? (
        <div className="card">
          <h2>Connected</h2>
          <TableWrap label="What DataFast has given us">
            <table className="kv">
              <tbody>
                <tr>
                  <th>Key</th>
                  <td>
                    Website key ending <code>{connection.keyHint}</code>
                  </td>
                </tr>
                <tr>
                  <th>Last run</th>
                  <td>{when(connection.lastRunAt)}</td>
                </tr>
                <tr>
                  <th>Visitor ids in your events</th>
                  <td>{connection.visitorsSeen}</td>
                </tr>
                <tr>
                  <th>Answered by DataFast</th>
                  <td>
                    {connection.visitorsFound}
                    {connection.visitorsPending > 0 && (
                      <span className="note"> ({connection.visitorsPending} still to ask)</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </TableWrap>
          {connection.lastErrorKind && (
            <p className="notice notice--warn">{ERROR_KINDS[connection.lastErrorKind]}</p>
          )}
          <form action={disconnectDataFastAction} className="actions">
            <input type="hidden" name="publicId" value={publicId} />
            <button type="submit" className="danger">
              Disconnect and delete the key
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          <h2>Connect a website key</h2>
          <p className="measure">
            In DataFast, open your website&rsquo;s settings → <em>Developer</em> and create an API
            key. It starts with <code>df_</code> and reads one website. We only ask it where a
            visitor came from; we never send DataFast anything.
          </p>
          <form action={connectDataFastAction}>
            <input type="hidden" name="publicId" value={publicId} />
            <div className="field">
              <label htmlFor="websiteKey">Website API key</label>
              <input
                id="websiteKey"
                name="websiteKey"
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="df_…"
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
