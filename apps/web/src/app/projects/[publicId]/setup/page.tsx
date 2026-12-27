import Link from 'next/link';
import {
  coverageFacts,
  displayKey,
  listKeys,
  setupState,
  type FactState,
  type ApiKeyRecord,
} from '@dripmetric/db';
import { coverage, type Coverage } from '@dripmetric/engine';
import { Copyable } from '@/components/copy';
import { Card, More, TableWrap } from '@/components/ui';
import { webEnv } from '@/lib/env';
import { withOwnedProject } from '@/lib/project-access';
import { confirmFactAction, saveMoneyFactsAction, unconfirmFactAction } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Setup' };

/**
 * Setup: connect the product, then the five facts, then the coverage checklist
 * (brief §2 and §7).
 *
 * The keys and the snippet moved here at M27. They used to live on the project's own
 * page, which redirects to the map the moment the engine has drawn one — so from a
 * founder's second day onwards there was no screen in the app showing their
 * publishable key. Setup is where someone goes when they want to connect something,
 * so that is where the thing they connect with belongs.
 *
 * The screen says what we know, where each answer came from, and what is still
 * missing — and it never pretends setup is a gate. Everything that can be shown is
 * shown before setup is finished; the only thing missing is the explanation.
 */
export default async function SetupPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;

  const view = await withOwnedProject(publicId, async (db, project) => {
    const named = await db.one<{ names: string }>(
      'SELECT count(*)::text AS names FROM event_names WHERE project_id = $1',
      [db.projectId],
    );
    return {
      project,
      setup: await setupState(db),
      coverage: coverage(await coverageFacts(db)),
      keys: (await listKeys(db)).sort(byUsefulness),
      anyEvents: Number(named.names) > 0,
    };
  });

  const { setup, keys, anyEvents } = view;
  const publishable = keys.find((k) => k.kind === 'publishable' && k.mode === 'live');
  const host = webEnv().APP_URL;

  return (
    <>
      <div className="page-head">
        <h1>Set up {view.project.name}</h1>
        <p className="lede">
          Two things: send us your events, then tell us five facts about your product so every
          number can explain itself.
        </p>
      </div>

      {/* ---------------- 1. Connect ---------------- */}
      <section id="connect">
        <div className="section-head">
          <h2>1 · Connect your product</h2>
          <span className={anyEvents ? 'pill pill--ok' : 'pill pill--soon'}>
            {anyEvents ? 'Events arriving' : 'Waiting for your first event'}
          </span>
        </div>

        <Card title="Your keys">
          <TableWrap label="Your API keys">
            <table>
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Where it goes</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td className="row-head">
                      {k.kind === 'publishable' ? 'Publishable' : 'Secret'}
                      <br />
                      <span className="note">{k.mode}</span>
                    </td>
                    <td className="note">
                      {k.kind === 'publishable' ? 'Your website' : 'Your server only'}
                    </td>
                    <td>
                      <code>{tokenOf(k)}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <p className="note">
            Secret keys are stored hashed, so we can only show you the last four characters. If you
            have lost one, rotate it in{' '}
            <Link href={`/projects/${publicId}/settings`}>settings</Link>.
          </p>
        </Card>

        <Card title="The snippet">
          <p className="note measure">
            One line in your page shell. Nothing is stored on a visitor&rsquo;s device and nothing
            is sent until they consent, because this project has &ldquo;consent required&rdquo;
            switched {view.project.settings.consentRequired ? 'on' : 'off'}.
          </p>
          <Copyable
            text={`dripmetric.init('${publishable?.token ?? 'pk_live_…'}')`}
            what="the snippet"
          />
          <p className="actions">
            <Link className="btn" href={`/projects/${publicId}/setup/snippet`}>
              Get the full code
            </Link>
          </p>
          <p className="help">
            Pick your stack there and copy the ready-made code — or the prompt to hand your AI
            coder.
          </p>
        </Card>

        {!anyEvents && (
          <Card title="Check the connection">
            <p className="note measure">
              Send one event from anywhere — your terminal will do — and this page turns green.
            </p>
            <Copyable
              text={`curl ${host}/v1/batch \\\n  -H "Authorization: Bearer $DRIPMETRIC_SECRET_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"batch":[{"type":"track","messageId":"test-1","userId":"user_123","event":"Signed Up"}]}'`}
              what="the check"
            />
          </Card>
        )}

        {!setup.paidEventArriving && (
          <p className="notice notice--warn">
            We are not getting a paid event yet, so we can show you where people drop out but not
            what it costs you. Send <code>Subscription Started</code> from your server, or{' '}
            <Link href={`/projects/${publicId}/inbox`}>map one of your own events to it</Link>.
          </p>
        )}
      </section>

      {/* ---------------- 2. The five facts ---------------- */}
      <section id="facts">
        <div className="section-head">
          <h2>2 · Confirm five facts</h2>
          <span className="note">
            {setup.completedAt ? 'All five confirmed' : `${setup.confirmedCount} of 5 confirmed`}
          </span>
        </div>
        <Progress done={setup.confirmedCount} total={5} />
        <p className="note measure">
          {setup.completedAt
            ? 'Change any of them whenever your product changes.'
            : 'Your dashboard works already — these five facts are what let it explain itself.'}
        </p>

        {setup.facts.map((fact) => (
          <FactCard key={fact.fact} fact={fact} publicId={publicId} />
        ))}

        <Card title="Change the price or the trial" aside="The last two facts come from here">
          <form action={saveMoneyFactsAction}>
            <input type="hidden" name="publicId" value={publicId} />
            <div className="field field--short">
              <label htmlFor="price">What does it cost?</label>
              <input
                id="price"
                name="price"
                type="text"
                inputMode="decimal"
                defaultValue={
                  view.project.settings.listPriceAmount === null
                    ? ''
                    : (view.project.settings.listPriceAmount / 100).toFixed(2)
                }
                placeholder="29.00"
              />
              <p className="help">
                Per {view.project.settings.listPriceInterval}, in{' '}
                {view.project.settings.listPriceCurrency.toUpperCase()}. Every leak is shown in
                money, and this is where the money comes from.
              </p>
            </div>

            <div className="field field--short">
              <label htmlFor="currency">Currency</label>
              <input
                id="currency"
                name="currency"
                type="text"
                maxLength={3}
                defaultValue={view.project.settings.listPriceCurrency}
              />
            </div>

            <div className="field field--short">
              <label htmlFor="interval">Billed</label>
              <select
                id="interval"
                name="interval"
                defaultValue={view.project.settings.listPriceInterval}
              >
                <option value="month">every month</option>
                <option value="year">every year</option>
              </select>
            </div>

            <div className="field field--short">
              <label htmlFor="trialDays">Trial length in days</label>
              <input
                id="trialDays"
                name="trialDays"
                type="text"
                inputMode="numeric"
                defaultValue={view.project.settings.trialDays ?? ''}
                placeholder="leave empty for no trial"
              />
            </div>

            <div className="actions">
              <button type="submit">Save</button>
            </div>
          </form>
        </Card>
      </section>

      {/* ---------------- 3. Coverage ---------------- */}
      <CoverageChecklist coverage={view.coverage} publicId={publicId} />
    </>
  );
}

/** Publishable before secret, live before test: the order you reach for them in. */
function byUsefulness(a: ApiKeyRecord, b: ApiKeyRecord): number {
  const rank = (k: ApiKeyRecord) =>
    (k.kind === 'publishable' ? 0 : 2) + (k.mode === 'live' ? 0 : 1);
  return rank(a) - rank(b);
}

function tokenOf(key: ApiKeyRecord): string {
  return key.token ?? displayKey(`sk_${key.mode}_xxxxxxxxxxxxxxxx${key.lastFour}`);
}

/** Five facts, drawn as five marks. The count beside it is what a screen reader hears. */
function Progress({ done, total }: { done: number; total: number }) {
  return (
    <p className="progress" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < done ? 'progress__pip progress__pip--on' : 'progress__pip'} />
      ))}
    </p>
  );
}

function FactCard({ fact, publicId }: { fact: FactState; publicId: string }) {
  const confirmed = fact.confirmedAt !== null;

  return (
    <div className={confirmed ? 'card fact fact--done' : 'card fact'}>
      <div className="card__head">
        <h3 className="card__title">{fact.question}</h3>
        <span className={confirmed ? 'pill pill--ok' : 'pill pill--quiet'}>
          {confirmed ? 'Confirmed' : originNote(fact)}
        </span>
      </div>
      <p>
        {fact.value === null ? (
          <span className="note">Nothing to show yet.</span>
        ) : (
          <strong>{fact.value}</strong>
        )}
      </p>
      <p className="note measure">{fact.why}</p>

      {confirmed ? (
        <form action={unconfirmFactAction} className="actions">
          <input type="hidden" name="publicId" value={publicId} />
          <input type="hidden" name="fact" value={fact.fact} />
          <button type="submit" className="secondary btn--sm">
            Change this
          </button>
        </form>
      ) : fact.ready ? (
        <form action={confirmFactAction} className="actions">
          <input type="hidden" name="publicId" value={publicId} />
          <input type="hidden" name="fact" value={fact.fact} />
          <button type="submit">That&rsquo;s right</button>
        </form>
      ) : (
        <p className="note">{fact.blockedBecause}</p>
      )}
    </div>
  );
}

/** Where the answer came from. A default we guessed is not a fact they checked. */
function originNote(fact: FactState): string {
  switch (fact.origin) {
    case 'founder':
      return 'you confirmed this';
    case 'observed':
      return 'from your events — check it';
    case 'default':
      return 'our assumption — check it';
    case 'missing':
      return 'not set';
  }
}

function CoverageChecklist({
  coverage: result,
  publicId,
}: {
  coverage: Coverage;
  publicId: string;
}) {
  return (
    <section id="coverage">
      <div className="section-head">
        <h2>3 · What we are getting</h2>
        <span className="note">{result.score}% of the events we can use</span>
      </div>

      <div className="card">
        {result.unmappedCount > 0 && (
          <p>
            <Link href={`/projects/${publicId}/inbox`}>
              {result.unmappedCount} name{result.unmappedCount === 1 ? '' : 's'} waiting in the
              Inbox
            </Link>
            , counting toward nothing until you map them.
          </p>
        )}

        {result.switchedOff.length === 0 ? (
          <p className="note">Nothing is switched off. Every module has what it needs.</p>
        ) : (
          <>
            <p className="note">These are off until the events arrive:</p>
            <TableWrap label="What is switched off">
              <table>
                <thead>
                  <tr>
                    <th>What is off</th>
                    <th>Why</th>
                  </tr>
                </thead>
                <tbody>
                  {result.switchedOff.map((off) => (
                    <tr key={off.metric}>
                      <td className="row-head">{off.metric}</td>
                      <td className="note">{off.because}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </>
        )}
      </div>

      {result.tiers.map((tier) => (
        <More
          key={tier.priority}
          label={`${TIER_TITLE[tier.priority]} — ${tier.arrivingCount} of ${tier.total} arriving`}
        >
          <div className="card">
            {tier.missing.length === 0 ? (
              <p className="note">All arriving.</p>
            ) : (
              <TableWrap label={TIER_TITLE[tier.priority] ?? 'Events'}>
                <table>
                  <thead>
                    <tr>
                      <th>Not arriving</th>
                      <th>What it is for</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tier.missing.map((item) => (
                      <tr key={item.name}>
                        <td>
                          <code>{item.name}</code>
                        </td>
                        <td className="note">{item.job}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </div>
        </More>
      ))}
    </section>
  );
}

/** Brief Appendix B's three tiers, in the founder's words rather than ours. */
const TIER_TITLE: Record<string, string> = {
  must: 'Needed for the funnel, timing and the leaks',
  should: 'Needed for stalls, depth and the upgrade moment',
  could: 'Needed for the "why" behind a leak',
};
