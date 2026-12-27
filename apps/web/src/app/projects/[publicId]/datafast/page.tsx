import Link from 'next/link';
import { dataFastConnection, type DataFastConnection } from '@dripmetric/db';
import { withOwnedProject } from '@/lib/project-access';
import { Scroll } from '@/ui/kit';
import { connectDataFastAction, disconnectDataFastAction } from './actions';

export const dynamic = 'force-dynamic';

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
      <h1>DataFast</h1>
      <p className="lede">
        <Link href={`/projects/${publicId}/settings`}>Back to settings</Link>
      </p>

      {refused && <p className="warn">{refused}</p>}
      {query['connected'] === '1' && (
        <p className="note">Connected. Sources start to appear on the map within half an hour.</p>
      )}
      {query['disconnected'] === '1' && (
        <p className="note">
          Disconnected. The key was deleted from our side; the sources DataFast already gave stay on
          the map.
        </p>
      )}

      <div className="card">
        <h2>How the two are joined</h2>
        <p>
          DataFast gives each visitor an id, in a cookie called <code>datafast_visitor_id</code>.
          When one of your events carries that id, we ask DataFast where that visitor first came
          from, once, and put the answer on the map. Two places can carry it:
        </p>
        <ul>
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
        <p className="note">
          When DataFast and your own tracking disagree, DataFast wins: it runs on your website,
          where the first visit happens. A visit DataFast saw as direct leaves your own source in
          place.
        </p>
      </div>

      {connection ? (
        <div className="card">
          <h2>Connected</h2>
          <Scroll>
            <table>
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
          </Scroll>
          {connection.lastErrorKind && (
            <p className="warn">{ERROR_KINDS[connection.lastErrorKind]}</p>
          )}
          <form action={disconnectDataFastAction}>
            <input type="hidden" name="publicId" value={publicId} />
            <button type="submit" className="secondary">
              Disconnect and delete the key
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          <h2>Connect a website key</h2>
          <p>
            In DataFast, open your website&rsquo;s settings → <em>Developer</em> and create an API
            key. It starts with <code>df_</code> and reads one website. We only ask it where a
            visitor came from; we never send DataFast anything.
          </p>
          <form action={connectDataFastAction}>
            <input type="hidden" name="publicId" value={publicId} />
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
            <button type="submit">Check and connect</button>
          </form>
        </div>
      )}
    </>
  );
}
