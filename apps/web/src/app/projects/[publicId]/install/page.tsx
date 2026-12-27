import Link from 'next/link';
import {
  displayKey,
  firstEventState,
  listKeys,
  readJourney,
  setupState,
  type SetupState,
} from '@dripmetric/db';
import {
  generateSnippet,
  librariesFor,
  PAID_EVENT,
  SNIPPET_STACKS,
  type SnippetLibrary,
  type SnippetStack,
  type SnippetStep,
} from '@dripmetric/engine';
import { withOwnedProject } from '@/lib/project-access';
import { webEnv } from '@/lib/env';
import { Callout, Card, Checklist, How, PageHead, Scroll } from '@/ui/kit';
import { CopyButton, Snippet } from '@/ui/copy';
import { FirstEvent } from '@/ui/first-event';

export const dynamic = 'force-dynamic';

/**
 * Install: everything needed to put Dripmetric into a real product, on one screen
 * (M27).
 *
 * This replaced a project page that showed four keys in a table and a curl command.
 * Everything a founder had to work out for themselves is now on the page: which key
 * goes where, the exact code for their stack with their own key and their own step
 * names already in it, a one-line way to prove the connection before touching their
 * app, and a box that watches for the first event and says which names it can see.
 *
 * Two deliberate choices:
 *  - The script tag is first, and it is served by THIS app (`/dripmetric.js`). The
 *    npm package is not published yet, and a founder evaluating the product should
 *    not have to wait for that to see their own data.
 *  - The secret key is never printed. It was readable once, when the project was
 *    made; this page can be reloaded, screenshotted and pasted into a support thread.
 */

const STACK_LABELS: Record<SnippetStack, string> = {
  'next-app-router': 'Next.js',
  'node-express': 'Node / Express',
  'python-django': 'Django',
  'python-flask': 'Flask',
  'ruby-rails': 'Rails',
  'php-laravel': 'Laravel',
  'go-net-http': 'Go',
  'plain-http': 'Anything else (HTTP)',
};

const LIBRARY_LABELS: Record<SnippetLibrary, string> = {
  dripmetric: 'our library',
  segment: "Segment's library",
  http: 'plain HTTP',
};

export default async function InstallPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ stack?: string; library?: string }>;
}) {
  const { publicId } = await params;
  const query = await searchParams;

  const stack: SnippetStack = (SNIPPET_STACKS as readonly string[]).includes(query.stack ?? '')
    ? (query.stack as SnippetStack)
    : 'next-app-router';
  const allowed = librariesFor(stack);
  const library: SnippetLibrary = allowed.includes((query.library ?? '') as SnippetLibrary)
    ? (query.library as SnippetLibrary)
    : (allowed[0] ?? 'http');

  const view = await withOwnedProject(publicId, async (db, project) => {
    const steps = await db.query<{ label: string; position: number; event_name: string | null }>(
      `SELECT label, position, event_name FROM funnel_steps
        WHERE project_id = $1 ORDER BY position`,
      [db.projectId],
    );
    const paid = await db.maybeOne<{ canonical: string }>(
      `SELECT canonical FROM event_names
        WHERE project_id = $1 AND canonical = $2 AND status = 'confirmed' LIMIT 1`,
      [db.projectId, PAID_EVENT],
    );
    return {
      project,
      keys: await listKeys(db),
      setup: await setupState(db),
      first: await firstEventState(project.id, new Date()),
      drawn: (await readJourney(db)) !== null,
      paidEvent: paid?.canonical ?? null,
      steps: steps
        .filter((s): s is typeof s & { event_name: string } => s.event_name !== null)
        .map((s): SnippetStep => ({
          label: s.label,
          eventName: s.event_name,
          position: s.position,
        })),
    };
  });

  const host = webEnv().APP_URL;
  const live = view.keys.find((k) => k.kind === 'publishable' && k.mode === 'live');
  const test = view.keys.find((k) => k.kind === 'publishable' && k.mode === 'test');
  const secret = view.keys.find((k) => k.kind === 'secret' && k.mode === 'live');
  const publishableKey = live?.token ?? 'pk_live_your_key';

  const generated = generateSnippet({
    stack,
    library,
    host,
    publishableKey,
    secretKeyPlaceholder: 'YOUR_SECRET_KEY',
    steps: view.steps,
    paidEvent: view.paidEvent,
  });

  const scriptTag = [
    `<script src="${host}/dripmetric.js"></script>`,
    `<script>`,
    `  dripmetric.init('${publishableKey}', {`,
    `    host: '${host}',`,
    `    // Set to true if you show a cookie banner, then call`,
    `    // dripmetric.consent(true) when someone accepts.`,
    `    requireConsent: false,`,
    `  });`,
    `  // Once you know who they are:`,
    `  // dripmetric.identify(user.id, { email: user.email });`,
    `</script>`,
  ].join('\n');

  const curl = [
    `curl ${host}/v1/batch \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{"batch":[{"type":"track","messageId":"hello-1",`,
    `  "userId":"test_user_1","event":"Signed Up",`,
    `  "writeKey":"${publishableKey}"}]}'`,
  ].join('\n');

  const wanted = view.steps.slice(0, 3).map((s) => s.eventName);

  return (
    <>
      <PageHead
        title="Install"
        lede={
          <>
            Put one of these in your product and the map draws itself. Everything below already has
            your key and your own step names in it.
          </>
        }
      />

      <Card title="Where you are">
        <Checklist
          steps={[
            {
              done: true,
              title: 'Project created',
              children: <>Your keys are below.</>,
            },
            {
              done: view.first.arrived,
              now: !view.first.arrived,
              title: view.first.arrived
                ? `Events arriving — ${view.first.events.toLocaleString()} so far`
                : 'Send your first event',
              children: view.first.arrived ? (
                <>We can see {view.first.names.slice(0, 5).join(', ')}.</>
              ) : (
                <>Paste the code below into your app, or run the one-line check first.</>
              ),
            },
            {
              done: view.setup.confirmedCount >= 5,
              now: view.first.arrived && view.setup.confirmedCount < 5,
              title: 'Name your steps',
              children: (
                <>
                  {view.setup.confirmedCount} of 5 confirmed.{' '}
                  <Link href={`/projects/${publicId}/setup`}>Check what we worked out</Link> — this
                  is what lets every number explain itself.
                </>
              ),
            },
            {
              done: view.setup.paidEventArriving,
              now: view.first.arrived && view.setup.confirmedCount >= 5,
              title: 'Send the payment event',
              children: view.setup.paidEventArriving ? (
                <>Money figures are on.</>
              ) : (
                <>
                  Until <code>{PAID_EVENT}</code> arrives — from your own server or from{' '}
                  <Link href={`/projects/${publicId}/stripe`}>Stripe</Link> — we can show where
                  people drop out but not what it costs.
                </>
              ),
            },
            {
              done: view.drawn,
              title: 'Map drawn',
              children: view.drawn ? (
                <Link href={`/projects/${publicId}/journey`}>See the journey</Link>
              ) : (
                <>The engine draws it a few minutes after events start arriving.</>
              ),
            },
          ]}
        />
      </Card>

      <FirstEvent publicId={publicId} initial={view.first} wanted={wanted} />

      <section id="keys">
        <h2>Your keys</h2>
        <Card flush>
          <Scroll>
            <table>
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Where it goes</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {view.keys.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <strong>{k.kind === 'publishable' ? 'Publishable' : 'Secret'}</strong>
                      <br />
                      <span className="note">{k.mode}</span>
                    </td>
                    <td className="note">
                      {k.kind === 'publishable'
                        ? 'Your website and app. Safe to ship to a browser.'
                        : 'Your server only. Never in browser code.'}
                    </td>
                    <td>
                      <code>
                        {k.token ?? displayKey(`sk_${k.mode}_xxxxxxxxxxxxxxxx${k.lastFour}`)}
                      </code>
                      {k.token !== null && k.token !== undefined && (
                        <>
                          {' '}
                          <CopyButton text={k.token} />
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
          <div className="card-foot">
            Secret keys are stored hashed, so only the last four characters can ever be shown again.
            Lost one? Rotate it in <Link href={`/projects/${publicId}/settings`}>settings</Link>.
            Test traffic uses the <strong>test</strong> keys and never lands in your real numbers
            {test ? '' : ''}.
          </div>
        </Card>
      </section>

      <section id="check">
        <h2>Prove the connection in one line</h2>
        <Card>
          <p className="note tight">
            Run this in a terminal. It sends one event with your publishable key — no code, no
            deploy — and the box above turns green within a few seconds.
          </p>
          <Snippet code={curl} />
        </Card>
      </section>

      <section id="browser">
        <h2>The browser half</h2>
        <Card>
          <p className="tight">
            One script tag, served by this install. It captures page views, single-page-app route
            changes, time actually spent on a page and sessions on its own.
          </p>
          <Snippet code={scriptTag} />
          <How label="Using a bundler instead?">
            <p className="tight">
              <code>npm install dripmetric</code>, then:
            </p>
            <pre className="code">{`import * as dripmetric from 'dripmetric/browser';

dripmetric.init('${publishableKey}', { host: '${host}' });
dripmetric.identify(user.id, { email: user.email });`}</pre>
            <p>
              Until the package is on npm, the script tag above is the same build, served from here.
            </p>
          </How>
        </Card>
      </section>

      <section id="server">
        <h2>The server half</h2>
        <p className="note tight">
          Signups, payments and anything an ad blocker could stop belong on the server. Pick your
          stack and the code below is written for it, with your own step names in the comments.
        </p>

        <Card>
          <form className="row" style={{ marginBottom: '0.5rem' }}>
            <div className="field">
              <label htmlFor="stack">Your stack</label>
              <select id="stack" name="stack" defaultValue={stack}>
                {SNIPPET_STACKS.map((option) => (
                  <option key={option} value={option}>
                    {STACK_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="library">Using</label>
              <select id="library" name="library" defaultValue={library}>
                {allowed.map((option) => (
                  <option key={option} value={option}>
                    {LIBRARY_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ flex: '0 0 auto' }}>
              <button type="submit" className="secondary">
                Show the code
              </button>
            </div>
          </form>

          {generated.notes.length > 0 && (
            <ul className="plain note">
              {generated.notes.map((note) => (
                <li key={note}>· {note}</li>
              ))}
            </ul>
          )}

          {generated.install !== null && (
            <>
              <h3>Install</h3>
              <Snippet code={generated.install} />
            </>
          )}

          <h3>The code</h3>
          <Snippet code={generated.code} />

          {view.steps.length === 0 && (
            <p className="note">
              Your funnel steps are not confirmed yet, so this uses the default event names. Confirm
              them on <Link href={`/projects/${publicId}/setup`}>setup</Link> and this page rewrites
              itself with your own labels.
            </p>
          )}
        </Card>
      </section>

      <section id="prompt">
        <h2>Or hand it to your AI coding agent</h2>
        <Card>
          <p className="note tight">
            Built for Cursor, Claude Code, Lovable, Replit and the rest. It names your own steps and
            the exact event names, and it tells the agent what not to touch.
          </p>
          <Snippet code={generated.prompt} label="Copy prompt" />
        </Card>
      </section>

      <StepsSoFar
        setup={view.setup}
        publicId={publicId}
        secretLastFour={secret?.lastFour ?? null}
      />
    </>
  );
}

/** What we will be looking for, in the founder's own words, so the names are checkable. */
function StepsSoFar({
  setup,
  publicId,
  secretLastFour,
}: {
  setup: SetupState;
  publicId: string;
  secretLastFour: string | null;
}) {
  return (
    <section id="events">
      <h2>The events we are listening for</h2>
      <Card>
        {setup.facts.length === 0 ? (
          <p className="note tight">
            Nothing is configured yet. Send anything at all and the{' '}
            <Link href={`/projects/${publicId}/inbox`}>Events</Link> screen will list the names as
            they arrive.
          </p>
        ) : (
          <>
            <p className="tight">
              Send any name you like. Anything we do not recognise is stored and waits in{' '}
              <Link href={`/projects/${publicId}/inbox`}>Events</Link> until you say what it means —
              it never silently counts toward anything.
            </p>
            <p className="note">
              Your secret key ends {secretLastFour ?? '????'}. Keep it in an environment variable
              called <code>DRIPMETRIC_SECRET_KEY</code>.
            </p>
          </>
        )}
      </Card>
      <Callout tone="info" mark="i">
        <p className="tight">
          Already using Segment, RudderStack or PostHog? Point them here instead of installing
          anything: <Link href={`/projects/${publicId}/settings`}>settings</Link> has the webhook
          address for each.
        </p>
      </Callout>
    </section>
  );
}
