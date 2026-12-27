import Link from 'next/link';
import {
  generateSnippet,
  librariesFor,
  SNIPPET_STACKS,
  type SnippetLibrary,
  type SnippetStack,
  type SnippetStep,
} from '@dripmetric/engine';
import { PAID_EVENT } from '@dripmetric/engine';
import { Copyable } from '@/components/copy';
import { Card } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';
import { webEnv } from '@/lib/env';

/**
 * The AI-coder prompt generator (brief §9).
 *
 * The founder picks a stack and a library; the page renders the code and the prompt
 * from the SAME engine function the tests exercise, using their own funnel steps.
 *
 * The secret key is a placeholder, never the real one. A key printed on a page ends
 * up in a screenshot, a support ticket and a browser's history — and this page can be
 * reloaded, whereas the real secret was readable exactly once at creation.
 */
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your tracking code' };

/** The stack names a founder would recognise, rather than our slugs. */
const STACK_NAMES: Record<SnippetStack, string> = {
  'next-app-router': 'Next.js (App Router)',
  'node-express': 'Node + Express',
  'python-django': 'Python + Django',
  'python-flask': 'Python + Flask',
  'ruby-rails': 'Ruby on Rails',
  'php-laravel': 'PHP + Laravel',
  'go-net-http': 'Go (net/http)',
  'plain-http': 'Anything else (plain HTTP)',
};

const LIBRARY_NAMES: Record<SnippetLibrary, string> = {
  dripmetric: 'Our own package (dripmetric)',
  segment: "Segment's library, pointed at us",
  http: 'No dependency, plain HTTP',
};

export default async function SnippetPage({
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

  const { steps, publishableKey, paidEvent } = await withOwnedProject(
    publicId,
    async (db, project) => {
      /*
       * Read from `funnel_steps` directly, not through `loadStepDefinitions`.
       *
       * That returns the ENGINE's `StepDefinition` — position, importance, expected
       * seconds — which is what the funnel maths needs and does not carry the
       * canonical event name. The snippet needs exactly the opposite three fields:
       * the founder's label, the position, and the event that completes the step.
       *
       * Two interfaces share the name `StepDefinition`, one in `packages/engine` and
       * one in `packages/ingest`, and conflating them is how this page shipped a type
       * error that only `next build` caught.
       */
      const definitions = await db.query<{
        label: string;
        position: number;
        event_name: string | null;
      }>(
        `SELECT label, position, event_name
           FROM funnel_steps
          WHERE project_id = $1
          ORDER BY position`,
        [db.projectId],
      );
      const key = await db.maybeOne<{ token: string }>(
        `SELECT token FROM api_keys
          WHERE project_id = $1 AND kind = 'publishable' AND mode = 'live'
            AND revoked_at IS NULL
          ORDER BY created_at LIMIT 1`,
        [db.projectId],
      );
      const paid = await db.maybeOne<{ canonical: string }>(
        `SELECT canonical FROM event_names
          WHERE project_id = $1 AND canonical = $2 AND status = 'confirmed' LIMIT 1`,
        [db.projectId, PAID_EVENT],
      );

      return {
        /*
         * Steps with no canonical event are left out.
         *
         * A step reached by a URL rule has nothing for a server snippet to call, and
         * printing a `track('')` line would be worse than printing nothing.
         */
        steps: definitions
          .filter((step): step is typeof step & { event_name: string } => step.event_name !== null)
          .map((step): SnippetStep => ({
            label: step.label,
            eventName: step.event_name,
            position: step.position,
          })),
        publishableKey: key?.token ?? 'pk_live_your_key',
        paidEvent: paid?.canonical ?? null,
        projectName: project.name,
      };
    },
  );

  const generated = generateSnippet({
    stack,
    library,
    host: webEnv().APP_URL,
    publishableKey,
    secretKeyPlaceholder: 'YOUR_SECRET_KEY',
    steps,
    paidEvent,
  });

  return (
    <>
      <p className="crumb">
        <Link href={`/projects/${publicId}/setup`}>Setup</Link> › Your tracking code
      </p>
      <div className="page-head">
        <h1>Your tracking code</h1>
        <p className="lede">
          Pick your stack. The prompt below is written to be pasted into an AI coding agent — it
          carries your own funnel steps and the exact event names.
        </p>
      </div>

      {/* A plain GET form: the page is server-rendered per stack, so it works with
          JavaScript off and every combination has its own address to share. */}
      <form className="card picker">
        <div className="field field--short">
          <label htmlFor="stack">Your stack</label>
          <select id="stack" name="stack" defaultValue={stack}>
            {SNIPPET_STACKS.map((option) => (
              <option key={option} value={option}>
                {STACK_NAMES[option]}
              </option>
            ))}
          </select>
        </div>
        <div className="field field--short">
          <label htmlFor="library">How to send</label>
          <select id="library" name="library" defaultValue={library}>
            {allowed.map((option) => (
              <option key={option} value={option}>
                {LIBRARY_NAMES[option]}
              </option>
            ))}
          </select>
        </div>
        <div className="actions">
          <button type="submit">Show the code</button>
        </div>
      </form>

      {steps.length === 0 && (
        <p className="notice notice--warn">
          You have not confirmed your funnel yet, so this uses the default event names.{' '}
          <Link href={`/projects/${publicId}/setup#facts`}>Confirm your steps</Link> and this page
          will use your own labels.
        </p>
      )}

      {generated.notes.length > 0 && (
        <ul className="plain-list note">
          {generated.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      {generated.install !== null && (
        <section>
          <h2>Install</h2>
          <Card>
            <Copyable text={generated.install} what="the command" />
          </Card>
        </section>
      )}

      <section>
        <h2>The prompt</h2>
        <Card aside="Paste this whole thing into your coding agent">
          <Copyable text={generated.prompt} what="the prompt" scroll />
        </Card>
      </section>

      <section>
        <h2>Or the code on its own</h2>
        <Card>
          <Copyable text={generated.code} what="the code" scroll />
        </Card>
      </section>

      <p className="note measure">
        Your secret key is shown as <code>YOUR_SECRET_KEY</code> on purpose: it was readable once,
        when the project was made. Put it in an environment variable. If you have lost it, rotate it
        in <Link href={`/projects/${publicId}/settings`}>settings</Link>.
      </p>
    </>
  );
}
