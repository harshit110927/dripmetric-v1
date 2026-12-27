import Link from 'next/link';
import {
  journeyCancelReasons,
  journeyPlacePeople,
  readJourney,
  serializeContext,
  type JourneyMoment,
  type JourneyMoney,
  type JourneyNode,
  type JourneyPersonRow,
} from '@dripmetric/db';
import { formatMoney } from '@dripmetric/engine';
import { Bar, Card, Empty, How, Stat, Stats, TableWrap } from '@/components/ui';
import { cancelFeedbackWords } from '@/lib/cancel-feedback';
import { withOwnedProject } from '@/lib/project-access';
import { JourneyMap, healthClass, healthMark, healthWords, moneyPhrase } from './map';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Journey' };

/**
 * The project's home once data arrives (M23): what needs you, then the map, then the
 * people at whichever place you pick.
 *
 * "Message first, then map, then person": the ranked moments are the first thing on
 * the page, each one links to its place on the map, and each place lists its people,
 * who link to their own page. A free project sees tags, never names (the people come
 * through the same serializer as every other list).
 *
 * The band of figures above them (M27) is the same summary the lede used to say in a
 * sentence. A founder opening this page wants one thing first — how much is at stake
 * — and a figure set apart in its own box is read before a clause in the middle of a
 * paragraph is. The sentence that explains each one is still under it.
 */

const URGENCY: Record<JourneyMoment['urgency'], { words: string; pill: string }> = {
  3: { words: 'Today', pill: 'pill pill--now' },
  2: { words: 'This week', pill: 'pill pill--soon' },
  1: { words: 'When you can', pill: 'pill pill--later' },
};

const STATE_WORDS: Record<JourneyPersonRow['state'], string> = {
  moving: 'Moving',
  stuck: 'Stuck',
  left: 'Gone quiet',
  'first-period': 'First period',
  renewed: 'Renewed',
  upgraded: 'Upgraded',
  'quiet-payer': 'Paying, gone quiet',
  cancelling: 'Cancelling',
  'card-failed': 'Card failed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

function money(list: JourneyMoney[]): string | null {
  if (list.length === 0) return null;
  return list
    .map(
      (m) =>
        `${formatMoney(Number(m.minor), m.currency)}${m.basis === 'estimate' ? ' (estimate)' : ''}`,
    )
    .join(' + ');
}

/** How an estimate was worked out, with its own numbers (CLAUDE.md rule 7). */
function howMoney(list: JourneyMoney[]): string | null {
  const parts = list.map((m) =>
    m.basis === 'estimate' && m.shareBp !== null && m.each !== null
      ? `${m.people} people × ${(m.shareBp / 100).toFixed(1)}% who went on to pay × ` +
        `${formatMoney(Number(m.each), m.currency)} typical first payment = ` +
        `${formatMoney(Number(m.minor), m.currency)}`
      : `${m.people} ${m.people === 1 ? 'person' : 'people'}, real amounts added up: ` +
        formatMoney(Number(m.minor), m.currency),
  );
  return parts.length === 0 ? null : parts.join('; ');
}

/** How many people are behind a money figure, for the sentence under it. */
function peopleIn(list: JourneyMoney[]): number {
  return list.reduce((total, m) => total + m.people, 0);
}

function day(at: Date): string {
  return at.toISOString().slice(0, 16).replace('T', ' ');
}

export default async function JourneyPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ at?: string }>;
}) {
  const { publicId } = await params;
  const { at } = await searchParams;

  const data = await withOwnedProject(publicId, async (db, project) => {
    const view = await readJourney(db);
    const context = await serializeContext(db, new Date());
    const selected = view?.nodes.find((n) => n.key === at) ?? null;
    const people = selected ? await journeyPlacePeople(db, context, selected.key) : [];
    // What people who cancelled picked in Stripe's cancellation flow (M25): counts only.
    const reasons =
      selected?.key === CANCELLED_PLACE ? await journeyCancelReasons(db, selected.key) : [];
    return { project, view, selected, people, reasons };
  });
  const { project, view, selected, people, reasons } = data;
  const base = `/projects/${publicId}/journey`;
  const hrefFor = (key: string) => `${base}?at=${encodeURIComponent(key)}#place`;

  if (!view) {
    return (
      <>
        <div className="page-head">
          <h1>{project.name}</h1>
          <p className="lede">Your map is being drawn.</p>
        </div>
        <Card title="Nothing has arrived yet">
          <p>
            The map draws itself a few minutes after your first events arrive, and refreshes every
            five minutes after that.
          </p>
          <p className="actions">
            <Link className="btn" href={`/projects/${publicId}/setup`}>
              Set up your product
            </Link>
          </p>
        </Card>
      </>
    );
  }

  const summary = view.summary;
  const spine = view.nodes.filter((n) => n.kind === 'step' || n.kind === 'paid');
  const top = view.moments.slice(0, 8);
  // The widest step, so the bars under "reached" compare like with like.
  const widest = Math.max(1, ...spine.map((n) => n.counts.reached));

  return (
    <>
      <div className="page-head">
        <h1>{project.name}</h1>
        <p className="lede">
          Everyone who arrived in the last {summary?.windowDays ?? 90} days, and where they got to.
          As of {day(view.asOf)} UTC.
        </p>
      </div>

      {project.settings.simulatedData && (
        <p className="notice notice--warn">
          Simulated data. Everything on this page comes from the simulator, not from real customers.
        </p>
      )}

      {summary && (
        <Stats>
          <Stat
            label="Paying now"
            value={summary.paying}
            note={
              money(summary.payingMoney) === null
                ? 'No payments recorded yet.'
                : `${money(summary.payingMoney)} each period.`
            }
          />
          <Stat
            label="At risk"
            value={money(summary.atRiskMoney) ?? '—'}
            tone={summary.atRiskMoney.length > 0 ? 'leak' : 'plain'}
            note={
              summary.atRiskMoney.length === 0
                ? 'Nobody paying is in trouble.'
                : `${peopleIn(summary.atRiskMoney)} paying customers: a card that failed, a cancellation booked, or gone quiet.`
            }
          />
          <Stat
            label="Lost"
            value={money(summary.lostMoney) ?? '—'}
            tone={summary.lostMoney.length > 0 ? 'leak' : 'plain'}
            note={
              summary.lostMoney.length === 0
                ? 'Nobody has cancelled or been refunded.'
                : `${peopleIn(summary.lostMoney)} who cancelled, were refunded or disputed.`
            }
          />
          <Stat
            label="People on the map"
            value={summary.people}
            note={`${summary.visitors > 0 ? `${summary.visitors} visitors, ` : ''}over ${summary.windowDays} days.`}
          />
        </Stats>
      )}

      <section>
        <div className="section-head">
          <h2>What needs you</h2>
          {view.moments.length > top.length && (
            <span className="note">
              {view.moments.length - top.length} more, less urgent, are marked on the map.
            </span>
          )}
        </div>
        {top.length === 0 ? (
          <Card quiet>
            <Empty>Nothing needs you right now. The map below shows how everyone is doing.</Empty>
          </Card>
        ) : (
          <ol className="moments">
            {top.map((m) => (
              <li key={m.key} className={`moment u-${m.urgency}`}>
                <p className="moment__top">
                  <span className={URGENCY[m.urgency].pill}>{URGENCY[m.urgency].words}</span>
                  <span className="pill pill--quiet">{m.certainty}</span>
                </p>
                <p className="moment__headline">
                  {m.headline}
                  {money(m.money) !== null && (
                    <>
                      {' '}
                      <span className="moment__money">{money(m.money)}</span>
                    </>
                  )}
                </p>
                <p className="moment__links">
                  {m.nodeKey !== null && <Link href={hrefFor(m.nodeKey)}>See them on the map</Link>}
                </p>
                <How>
                  {m.detail} {howMoney(m.money)}
                </How>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <div className="section-head">
          <h2>The journey</h2>
          <span className="note">Pick any place to see who is there.</span>
        </div>
        <div className="bleed">
          <div className="bleed__scroll" role="region" aria-label="The journey map" tabIndex={0}>
            <JourneyMap view={view} selected={selected?.key ?? null} hrefFor={hrefFor} />
          </div>
        </div>
        <p className="note legend">
          <span className="h-good">
            <b>{healthMark('good', 0)}</b> fine
          </span>
          <span className="h-bad-1">
            <b>{healthMark('bad', 1)}</b> worse
          </span>
          <span className="h-bad-2">
            <b>{healthMark('bad', 2)}</b> much worse
          </span>
          <span className="h-bad-3">
            <b>{healthMark('bad', 3)}</b> far worse
          </span>
          <span className="h-unknown">
            <b>?</b> too few to tell
          </span>
          <span className="legend__note">
            A percentage on a branch is the share of people who got through it. The map is wider
            than the screen on most products — scroll it sideways to reach Paid and what happens
            after.
          </span>
        </p>
      </section>

      {selected && <Place node={selected} people={people} reasons={reasons} publicId={publicId} />}

      <section>
        <h2>Step by step</h2>
        <div className="card">
          <TableWrap label="Every step, in order">
            <table>
              <thead>
                <tr>
                  <th>Step</th>
                  <th className="cell-num">Reached</th>
                  <th className="cell-num">Got through</th>
                  <th className="cell-num">Stuck</th>
                  <th className="cell-num">Gone quiet</th>
                </tr>
              </thead>
              <tbody>
                {spine.map((n) => (
                  <tr key={n.key}>
                    <td>
                      <Link href={hrefFor(n.key)} className="row-head">
                        {n.label}
                      </Link>{' '}
                      <span className={healthClass(n.health, n.severity)}>
                        {healthMark(n.health, n.severity)}
                      </span>
                      <br />
                      <span className="note">{n.reason}</span>
                    </td>
                    <td className="cell-num">
                      {n.counts.reached}
                      <Bar share={n.counts.reached / widest} tone="ok" />
                    </td>
                    <td className="cell-num">{n.kind === 'paid' ? '—' : n.counts.through}</td>
                    <td className="cell-num">{n.counts.stuck}</td>
                    <td className="cell-num">{n.counts.left}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </div>
        <p className="note">
          Drawn by the journey engine at {day(view.finishedAt)} UTC. It refreshes every five minutes
          and rebuilds everything from your raw events every night.
        </p>
      </section>
    </>
  );
}

/** The outcome node for customers who cancelled (engine/crates/core/src/journey.rs). */
const CANCELLED_PLACE = 'paid:cancelled';

function Place({
  node,
  people,
  reasons,
  publicId,
}: {
  node: JourneyNode;
  people: JourneyPersonRow[];
  reasons: { feedback: string | null; people: number }[];
  publicId: string;
}) {
  const worth = moneyPhrase(node);
  const picked = reasons.filter((r) => r.feedback !== null);
  return (
    <section id="place" className="place">
      <div className="section-head">
        <h2>
          {node.label}{' '}
          <span className={`place__health ${healthClass(node.health, node.severity)}`}>
            {healthMark(node.health, node.severity)} {healthWords(node.health, node.severity)}
          </span>
        </h2>
        {worth !== null && <span className="note">{worth}</span>}
      </div>
      <div className="card">
        <p>{node.reason}</p>
        {worth !== null && <How>{howMoney(node.money)}</How>}

        {picked.length > 0 && (
          <>
            <h3>What they told Stripe when they cancelled</h3>
            <ul className="plain-list">
              {reasons.map((r) => (
                <li key={r.feedback ?? 'none'}>
                  {cancelFeedbackWords(r.feedback)}: {r.people}{' '}
                  {r.people === 1 ? 'person' : 'people'}
                </li>
              ))}
            </ul>
            <p className="note">
              From the reason list in Stripe&rsquo;s cancellation page, for people who saw it. Their
              own comments are never read.
            </p>
          </>
        )}

        {people.length === 0 ? (
          <Empty>Nobody is here right now.</Empty>
        ) : (
          <TableWrap label={`People at ${node.label}`}>
            <table>
              <thead>
                <tr>
                  <th>Who</th>
                  <th>Where</th>
                  <th>Since</th>
                  <th className="cell-num">Money</th>
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr key={p.userKey}>
                    <td>
                      <Link href={`/projects/${publicId}/journey/person/${p.userKey}`}>
                        {p.person.masked
                          ? p.person.tag
                          : (p.person.name ?? p.person.email ?? p.person.userId)}
                      </Link>
                    </td>
                    <td>{STATE_WORDS[p.state]}</td>
                    <td className="note">{p.person.masked ? p.since : p.since.slice(0, 10)}</td>
                    <td className="cell-num">
                      {p.value === null
                        ? '—'
                        : `${formatMoney(p.value.minor, p.value.currency)}${p.value.basis === 'estimate' ? ' (est.)' : ''}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        {people.some((p) => p.value?.basis === 'estimate') && (
          <p className="note">
            An estimate is what one person here is worth on average: the share of people who got
            this far and went on to pay, times a typical first payment.
          </p>
        )}
        {people.some((p) => p.person.masked) && (
          <p className="note">
            On the free plan people are shown as tags, and times are coarse. The paid plan shows who
            they are.
          </p>
        )}
      </div>
    </section>
  );
}
