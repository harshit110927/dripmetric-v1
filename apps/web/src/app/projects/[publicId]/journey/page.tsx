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
  type JourneyView,
} from '@dripmetric/db';
import { formatMoney } from '@dripmetric/engine';
import { cancelFeedbackWords } from '@/lib/cancel-feedback';
import { withOwnedProject } from '@/lib/project-access';
import { Badge, Callout, Card, Empty, How, PageHead, Scroll, Stats } from '@/ui/kit';
import { JourneyMap, healthClass, healthMark, healthWords, moneyPhrase } from './map';

export const dynamic = 'force-dynamic';

/**
 * The project's home once data arrives (M23, redesigned M27): what needs you, the
 * money in one row, then the map, then the people at whichever place you pick.
 *
 * "Message first, then map, then person": the ranked moments are the first thing on
 * the page, each one links to its place on the map, and each place lists its people,
 * who link to their own page. A free project sees tags, never names (the people come
 * through the same serializer as every other list).
 *
 * M27 moved the money out of the opening sentence and into a row of tiles. The
 * sentence was true and nobody read it: "34 paying now ($646.00 each period); $627.00
 * at risk" is four numbers in one breath, and the one that matters — money at risk —
 * was third.
 */

const URGENCY: Record<JourneyMoment['urgency'], string> = {
  3: 'Today',
  2: 'This week',
  1: 'When you can',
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

function day(at: Date): string {
  return at.toISOString().slice(0, 16).replace('T', ' ');
}

export default async function JourneyPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ at?: string; people?: string }>;
}) {
  const { publicId } = await params;
  const { at, people: howMany } = await searchParams;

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
        <PageHead title={project.name} />
        <Card>
          <Empty mark="◷" title="No map yet">
            <p>
              The map draws itself a few minutes after your first events arrive, and refreshes every
              five minutes after that.
            </p>
            <p>
              <Link className="button" href={`/projects/${publicId}/install`}>
                Install Dripmetric
              </Link>
            </p>
          </Empty>
        </Card>
      </>
    );
  }

  const summary = view.summary;
  const spine = view.nodes.filter((n) => n.kind === 'step' || n.kind === 'paid');
  const top = view.moments.slice(0, 8);
  const needing = view.nodes.filter((n) => n.health === 'bad').length;

  return (
    <>
      <PageHead
        title={project.name}
        lede={
          <>
            The last {summary?.windowDays ?? 90} days, from where people came from to what they did
            after paying. Pick any place on the map to see who is there.
          </>
        }
        actions={
          <Link className="button secondary" href={`/projects/${publicId}/money-audit`}>
            Money audit
          </Link>
        }
      />

      {project.settings.simulatedData && (
        <Callout tone="warn" mark="!">
          <strong>Simulated data.</strong> Everything on this page comes from the simulator, not
          from real customers.
        </Callout>
      )}

      {summary !== null && (
        <Stats
          items={[
            {
              k: 'Paying now',
              v: summary.paying.toLocaleString(),
              s:
                money(summary.payingMoney) === null
                  ? 'each period'
                  : `${money(summary.payingMoney)} each period`,
            },
            {
              k: 'At risk',
              v: money(summary.atRiskMoney) ?? '—',
              s: 'cards failing, cancelling, gone quiet',
              tone: summary.atRiskMoney.length > 0 ? 'bad' : 'plain',
            },
            {
              k: 'Lost',
              v: money(summary.lostMoney) ?? '—',
              s: 'cancelled, refunded, disputed',
            },
            {
              k: 'People',
              v: summary.people.toLocaleString(),
              s:
                summary.visitors > 0
                  ? `${summary.visitors.toLocaleString()} visits seen`
                  : 'who sent us an event',
            },
            {
              k: 'Needs a look',
              v: needing === 0 ? 'None' : needing.toLocaleString(),
              s:
                needing === 0
                  ? 'every place is fine'
                  : needing === 1
                    ? 'place on the map'
                    : 'places on the map',
              tone: needing > 0 ? 'warn' : 'good',
            },
          ]}
        />
      )}

      <section>
        <h2>What needs you</h2>
        {top.length === 0 ? (
          <Card>
            <Empty mark="✓" title="Nothing needs you right now">
              The map below shows how everyone is doing.
            </Empty>
          </Card>
        ) : (
          <ol className="moments">
            {top.map((m) => (
              <li key={m.key} className={`moment u-${m.urgency}`}>
                <div className="moment-top">
                  <Badge tone={m.urgency === 3 ? 'bad' : m.urgency === 2 ? 'warn' : 'quiet'}>
                    {URGENCY[m.urgency]}
                  </Badge>
                  <Badge tone="quiet">{m.certainty}</Badge>
                  {money(m.money) !== null && (
                    <span className="moment-money">{money(m.money)}</span>
                  )}
                </div>
                <p className="moment-head">{m.headline}</p>
                <p className="note tight">
                  {m.nodeKey !== null && (
                    <Link href={hrefFor(m.nodeKey)}>See them on the map →</Link>
                  )}
                </p>
                <How>
                  {m.detail} {howMoney(m.money)}
                </How>
              </li>
            ))}
          </ol>
        )}
        {view.moments.length > top.length && (
          <p className="note">
            {view.moments.length - top.length} more, all less urgent, are marked on the map.
          </p>
        )}
      </section>

      <section>
        <h2>The journey</h2>
        <div className="bleed">
          <div className="pane">
            <JourneyMap view={view} selected={selected?.key ?? null} hrefFor={hrefFor} />
          </div>
          <p className="legend">
            <span className="h-good">
              <b>✓</b> fine
            </span>
            <span className="h-bad-1">
              <b>▲1</b> worse
            </span>
            <span className="h-bad-2">
              <b>▲2</b> much worse
            </span>
            <span className="h-bad-3">
              <b>▲3</b> far worse
            </span>
            <span className="h-unknown">
              <b>?</b> too few to tell
            </span>
            <span>A percentage on a line is the share who got through. Wide? Scroll sideways.</span>
          </p>
        </div>
      </section>

      {selected && (
        <Place
          node={selected}
          people={people}
          reasons={reasons}
          publicId={publicId}
          showAll={howMany === 'all'}
          backTo={`${base}?at=${encodeURIComponent(selected.key)}&people=all#place`}
        />
      )}

      <section>
        <h2>Step by step</h2>
        <Card flush>
          <Scroll>
            <table>
              <thead>
                <tr>
                  <th>Step</th>
                  <th className="num">Reached</th>
                  <th className="num">Got through</th>
                  <th className="num">Stuck</th>
                  <th className="num">Gone quiet</th>
                </tr>
              </thead>
              <tbody>
                {spine.map((n) => (
                  <tr key={n.key}>
                    <td>
                      <Link href={hrefFor(n.key)}>
                        <strong>{n.label}</strong>
                      </Link>{' '}
                      <Badge
                        tone={n.health === 'good' ? 'good' : n.health === 'bad' ? 'bad' : 'quiet'}
                        mark={healthMark(n.health, n.severity)}
                      >
                        {healthWords(n.health, n.severity)}
                      </Badge>
                      <br />
                      <span className="note">{n.reason}</span>
                    </td>
                    <td className="num">{n.counts.reached}</td>
                    <td className="num">{n.kind === 'paid' ? '—' : n.counts.through}</td>
                    <td className="num">{n.counts.stuck}</td>
                    <td className="num">{n.counts.left}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
          <div className="card-foot">
            Drawn by the journey engine at {day(view.finishedAt)} UTC. It refreshes every five
            minutes and rebuilds everything from your raw events every night.
          </div>
        </Card>
      </section>

      <Sources view={view} hrefFor={hrefFor} />
    </>
  );
}

/** The outcome node for customers who cancelled (engine/crates/core/src/journey.rs). */
const CANCELLED_PLACE = 'paid:cancelled';

/**
 * Where they came from, as a table under the map.
 *
 * The same numbers the left-hand column of the map carries, for anyone who would
 * rather read a list — and because a source name is often too long for a pad.
 */
function Sources({ view, hrefFor }: { view: JourneyView; hrefFor: (key: string) => string }) {
  const sources = view.nodes.filter((n) => n.kind === 'source').sort((a, b) => a.row - b.row);
  if (sources.length === 0) return null;

  return (
    <section>
      <h2>Where they came from</h2>
      <Card flush>
        <Scroll>
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th className="num">People</th>
                <th className="num">Signed up</th>
                <th>How it is doing</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((n) => (
                <tr key={n.key}>
                  <td>
                    <Link href={hrefFor(n.key)}>{n.label}</Link>
                  </td>
                  <td className="num">{n.people}</td>
                  <td className="num">{n.counts.reached}</td>
                  <td className="note">
                    <span className={healthClass(n.health, n.severity)}>
                      {healthMark(n.health, n.severity)}
                    </span>{' '}
                    {n.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Card>
    </section>
  );
}

/**
 * A place stops at fifteen people, with a link to the rest.
 *
 * The engine hands back up to a hundred, most money first, and a hundred rows of
 * "Gone quiet · earlier · $3.12 (est.)" is a wall that buries the step table under
 * it. Fifteen is enough to see who is worth most and still leave the rest of the
 * page reachable.
 */
const PLACE_ROWS = 15;

function Place({
  node,
  people,
  reasons,
  publicId,
  showAll,
  backTo,
}: {
  node: JourneyNode;
  people: JourneyPersonRow[];
  reasons: { feedback: string | null; people: number }[];
  publicId: string;
  showAll: boolean;
  backTo: string;
}) {
  const worth = moneyPhrase(node);
  const picked = reasons.filter((r) => r.feedback !== null);
  const shown = showAll ? people : people.slice(0, PLACE_ROWS);

  return (
    <section id="place">
      <h2>
        {node.label}{' '}
        <Badge
          tone={node.health === 'good' ? 'good' : node.health === 'bad' ? 'bad' : 'quiet'}
          mark={healthMark(node.health, node.severity)}
        >
          {healthWords(node.health, node.severity)}
        </Badge>
      </h2>
      <Card
        flush
        title={`${people.length} ${people.length === 1 ? 'person' : 'people'} here`}
        aside={worth ?? undefined}
      >
        <div style={{ padding: '0.9rem 1.1rem 0' }}>
          <p className="tight">{node.reason}</p>
          {worth !== null && <How>{howMoney(node.money)}</How>}

          {picked.length > 0 && (
            <>
              <h3>What they told Stripe when they cancelled</h3>
              <ul className="plain note">
                {reasons.map((r) => (
                  <li key={r.feedback ?? 'none'}>
                    {cancelFeedbackWords(r.feedback)}: {r.people}{' '}
                    {r.people === 1 ? 'person' : 'people'}
                  </li>
                ))}
              </ul>
              <p className="note">
                From the reason list in Stripe&rsquo;s cancellation page, for people who saw it.
                Their own comments are never read.
              </p>
            </>
          )}
        </div>

        {people.length === 0 ? (
          <div style={{ padding: '0 1.1rem 1rem' }}>
            <p className="note">Nobody is here right now.</p>
          </div>
        ) : (
          <Scroll>
            <table>
              <thead>
                <tr>
                  <th>Who</th>
                  <th>Where</th>
                  <th>Since</th>
                  <th className="num">Money</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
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
                    <td className="num">
                      {p.value === null
                        ? '—'
                        : `${formatMoney(p.value.minor, p.value.currency)}${p.value.basis === 'estimate' ? ' (est.)' : ''}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        )}

        {shown.length < people.length && (
          <div className="card-foot">
            Showing the {shown.length} worth most, of {people.length}.{' '}
            <Link href={backTo}>Show all {people.length}</Link>
          </div>
        )}

        {(people.some((p) => p.value?.basis === 'estimate') ||
          people.some((p) => p.person.masked)) && (
          <div className="card-foot">
            {people.some((p) => p.value?.basis === 'estimate') && (
              <>
                An estimate is what one person here is worth on average: the share of people who got
                this far and went on to pay, times a typical first payment.{' '}
              </>
            )}
            {people.some((p) => p.person.masked) && (
              <>
                On the free plan people are shown as tags and times are coarse. The paid plan shows
                who they are.
              </>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}
