import Link from 'next/link';
import {
  entitlements,
  integrationSummary,
  listChanges,
  revealAllowanceNote,
  revealState,
} from '@dripmetric/db';
import { Card } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';
import { markChangeAction, saveSettingsAction, unfreezeAction } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings' };

/**
 * The settings page (brief §9).
 *
 * Every field here is something the engines read, and each one says what it changes
 * rather than what it is called — a founder should never have to guess what
 * "didntPayWindowDays" does to their numbers.
 *
 * Three things landed at M27. The chat install was unreachable: the alert channel
 * could be set to Slack with nothing anywhere offering to install Slack, and the
 * outcome the callback redirects back with (`?integration=…`) was never read, so a
 * failed install looked like a successful one. The audit log had no link from
 * anywhere in the app. And the page is grouped now, with one save for the fields and
 * the things that are not fields — connections, people, a marked change — under
 * their own headings below it.
 */

/** What the OAuth callback redirects back with, in the founder's words. */
function installOutcome(value: string | undefined): { tone: 'ok' | 'warn'; says: string } | null {
  if (value === undefined) return null;
  const [kind, rest] = [value.slice(0, value.indexOf(':')), value.slice(value.indexOf(':') + 1)];
  if (kind === 'connected') {
    return { tone: 'ok', says: `Connected to ${rest}. Your alerts will go there from now on.` };
  }
  if (kind === 'cancelled') {
    return { tone: 'warn', says: `The install was cancelled (${rest}). Nothing was changed.` };
  }
  return { tone: 'warn', says: `The install did not finish: ${rest}. Nothing was changed.` };
}

const CHANNELS = [
  { kind: 'slack', name: 'Slack' },
  { kind: 'discord', name: 'Discord' },
] as const;

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ link?: string; integration?: string }>;
}) {
  const { publicId } = await params;
  const { link, integration } = await searchParams;

  const view = await withOwnedProject(publicId, async (db, project) => ({
    project,
    plan: await entitlements(db),
    reveals: await revealState(db),
    changes: await listChanges(db),
    integrations: await integrationSummary(db),
  }));

  const s = view.project.settings;
  const frozen = view.changes.some((change) => change.result === null);
  const outcome = installOutcome(integration);

  return (
    <>
      <div className="page-head">
        <h1>Settings</h1>
        <p className="lede">
          What {view.project.name} is, who is on your own team, and how we count. Everything here
          changes the numbers; each field says how.
        </p>
      </div>

      {outcome && <p className={`notice notice--${outcome.tone}`}>{outcome.says}</p>}

      <form action={saveSettingsAction}>
        <input type="hidden" name="publicId" value={publicId} />

        <section id="product">
          <h2>Your product</h2>
          <div className="card">
            <div className="field">
              <label htmlFor="productDescription">One line about what it does</label>
              <input
                id="productDescription"
                name="productDescription"
                type="text"
                defaultValue={s.productDescription}
                placeholder="Invoicing for freelancers"
              />
              <p className="help">
                Used when we suggest what your event names mean. It never leaves our servers with
                anyone&rsquo;s data attached.
              </p>
            </div>

            <div className="field">
              <label htmlFor="productKind">What kind of product is it</label>
              <select id="productKind" name="productKind" defaultValue={s.productKind}>
                <option value="self-serve">One person signs up and uses it</option>
                <option value="team">A team uses it together</option>
                <option value="developer">Developers use it</option>
              </select>
              <p className="help">
                Changes which signals count. &ldquo;Signed up on a desktop&rdquo; is a buying signal
                for a team product and noise for a phone-first one.
              </p>
            </div>

            <label>
              <input type="checkbox" name="mobileFirst" defaultChecked={s.mobileFirst} />
              <span>Most of our users are on phones</span>
            </label>
            <p className="help">Turns off the desktop-at-signup signal.</p>
          </div>
        </section>

        <section id="your-team">
          <h2>Your own team</h2>
          <div className="card">
            <div className="field">
              <label htmlFor="internalDomains">Your email domains</label>
              <input
                id="internalDomains"
                name="internalDomains"
                type="text"
                defaultValue={s.internalDomains.join(', ')}
                placeholder="acme.com, acme-internal.com"
              />
            </div>
            <div className="field">
              <label htmlFor="internalEmails">And any individual addresses</label>
              <input
                id="internalEmails"
                name="internalEmails"
                type="text"
                defaultValue={s.internalEmails.join(', ')}
              />
              <p className="help">
                Anyone on this list is kept out of every number, and anything already stored for
                them is deleted.
              </p>
            </div>
          </div>
        </section>

        <section id="counting">
          <h2>How we count</h2>
          <div className="card">
            <div className="field field--short">
              <label htmlFor="didntPayWindowDays">
                Days to wait before someone counts as &ldquo;looked ready and didn&rsquo;t
                pay&rdquo;
              </label>
              <input
                id="didntPayWindowDays"
                name="didntPayWindowDays"
                type="text"
                inputMode="numeric"
                defaultValue={String(s.didntPayWindowDays)}
              />
              <p className="help">
                Currently {s.didntPayWindowDays} days. Someone inside the window is shown
                separately, as &ldquo;still time&rdquo;.
              </p>
            </div>

            <div className="field">
              <label htmlFor="brandTerms">
                Your product&rsquo;s name, and anything people search for it by
              </label>
              <input
                id="brandTerms"
                name="brandTerms"
                type="text"
                defaultValue={s.brandTerms.join(', ')}
              />
              <p className="help">
                Matched against your own campaign tags. Search engines hide the search terms, so
                this is the only way we can tell someone came looking for you by name.
              </p>
            </div>
          </div>
        </section>

        <section id="privacy">
          <h2>Privacy and keys</h2>
          <div className="card">
            <label>
              <input type="checkbox" name="consentRequired" defaultChecked={s.consentRequired} />
              <span>Store nothing on a visitor&rsquo;s device until they consent</span>
            </label>
            <p className="help">
              On by default. With it on, the snippet keeps nothing and sends nothing until you call
              consent.
            </p>

            <div className="field">
              <label htmlFor="allowedOrigins">Websites your publishable key may be used from</label>
              <input
                id="allowedOrigins"
                name="allowedOrigins"
                type="text"
                defaultValue={s.allowedOrigins.join(', ')}
                placeholder="https://acme.com"
              />
            </div>

            <div className="field field--short">
              <label htmlFor="revealAllowance">How many names you may reveal</label>
              <input
                id="revealAllowance"
                name="revealAllowance"
                type="text"
                inputMode="numeric"
                defaultValue={String(s.revealAllowance)}
              />
              <p className="help">{revealAllowanceNote(view.reveals, view.plan)}</p>
            </div>
          </div>
        </section>

        <section id="other-tools">
          <h2>Your other tools</h2>
          <div className="card">
            {link === 'refused' && (
              <p className="notice notice--warn">
                That link was not saved, so the old one is still in use. It needs to start with
                https:// and have {'{id}'} once, where the person&rsquo;s id goes.
              </p>
            )}
            <div className="field">
              <label htmlFor="personLinkTemplate">A link to one person in another tool</label>
              <input
                id="personLinkTemplate"
                name="personLinkTemplate"
                type="url"
                defaultValue={s.personLinkTemplate ?? ''}
                placeholder="https://us.posthog.com/project/12345/person/{id}"
              />
              <p className="help">
                Open any person in PostHog (or another tool that knows people by your user id), copy
                the address, and put {'{id}'} where their id is. Each person page then links to them
                there, for example to watch their session replays. It shows only where names are
                shown, because the link carries their id.
              </p>
            </div>
            <div className="field field--short">
              <label htmlFor="personLinkLabel">What to call that tool</label>
              <input
                id="personLinkLabel"
                name="personLinkLabel"
                type="text"
                maxLength={40}
                defaultValue={s.personLinkLabel}
                placeholder="PostHog"
              />
            </div>
          </div>
        </section>

        <section id="alerts">
          <h2>Alerts</h2>
          <div className="card">
            <div className="field field--short">
              <label htmlFor="alertChannel">Where instant alerts go</label>
              <select id="alertChannel" name="alertChannel" defaultValue={s.alertChannel}>
                <option value="none">Nowhere yet — just the in-app feed</option>
                <option value="slack">Slack</option>
                <option value="discord">Discord</option>
                <option value="email-digest">One email a day</option>
              </select>
              <p className="help">
                At most 10 instant alerts a day; the rest wait in the{' '}
                <Link href={`/projects/${publicId}/alerts`}>feed</Link> and the weekly report.
              </p>
            </div>
          </div>
        </section>

        <div className="actions save-row">
          <button type="submit">Save settings</button>
          <span className="note">
            Saves everything above. The connections below save themselves.
          </span>
        </div>
      </form>

      <section id="chat">
        <h2>Chat apps</h2>
        <div className="card">
          {view.integrations.length > 0 && (
            <ul className="plain-list">
              {view.integrations.map((i) => (
                <li key={i.id}>
                  <strong>{i.kind === 'slack' ? 'Slack' : 'Discord'}</strong> · {i.channelLabel} in{' '}
                  {i.workspaceLabel}
                  {i.lastError !== null && (
                    <span className="note"> — the last post failed: {i.lastError}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="note measure">
            Picking Slack or Discord above only says where to send. Installing is what gives us
            somewhere to post; it takes one press and you can revoke it from your own workspace.
          </p>
          <p className="actions">
            {CHANNELS.map((channel) => (
              <Link
                key={channel.kind}
                className="btn btn--ghost btn--sm"
                href={`/projects/${publicId}/integrations/${channel.kind}/install`}
              >
                {view.integrations.some((i) => i.kind === channel.kind)
                  ? `Reinstall ${channel.name}`
                  : `Install ${channel.name}`}
              </Link>
            ))}
          </p>
        </div>
      </section>

      <section id="connections">
        <h2>Connections</h2>
        <div className="link-cards">
          <Link className="link-card" href={`/projects/${publicId}/stripe`}>
            <strong>Stripe</strong>
            <span className="note">
              Read payments straight from Stripe — real amounts, declined cards and failed renewals
              — with a read-only key you can revoke at any time.
            </span>
          </Link>
          <Link className="link-card" href={`/projects/${publicId}/datafast`}>
            <strong>DataFast</strong>
            <span className="note">
              Already use DataFast on your website? Connect it and the map shows where each person
              first came from, from DataFast&rsquo;s own records. Nothing to track twice.
            </span>
          </Link>
          <Link className="link-card" href={`/projects/${publicId}/people`}>
            <strong>People</strong>
            <span className="note">Who can see this project, and invitations.</span>
          </Link>
          <Link className="link-card" href={`/projects/${publicId}/audit`}>
            <strong>Audit log</strong>
            <span className="note">
              Settings changes, key events, reveals and deletions, with who did each one and when.
            </span>
          </Link>
        </div>
      </section>

      <section id="mark-a-change">
        <h2>Mark a change</h2>
        <Card>
          <p className="note measure">
            When you ship something, mark it. We freeze the thresholds at what they are now, so the
            before and after are measured against the same bar rather than a moving one.
          </p>
          <form action={markChangeAction}>
            <input type="hidden" name="publicId" value={publicId} />
            <div className="field">
              <label htmlFor="note">What did you change?</label>
              <input
                id="note"
                name="note"
                type="text"
                placeholder="Cut the bank step down to one screen"
              />
            </div>
            <div className="field field--short">
              <label htmlFor="happenedAt">When did it go live?</label>
              <input id="happenedAt" name="happenedAt" type="text" placeholder="2026-10-29" />
            </div>
            <div className="actions">
              <button type="submit">Mark it</button>
            </div>
          </form>

          {frozen && (
            <form action={unfreezeAction}>
              <input type="hidden" name="publicId" value={publicId} />
              <p className="note measure">
                Your thresholds are frozen at a marked change. Unfreeze them when the comparison has
                served its purpose, and they will start tracking your product again.
              </p>
              <div className="actions">
                <button type="submit" className="secondary">
                  Unfreeze thresholds
                </button>
              </div>
            </form>
          )}
        </Card>
      </section>
    </>
  );
}
