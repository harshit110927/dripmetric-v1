import Link from 'next/link';
import { formatMoney } from '@dripmetric/engine';
import { Bar, Empty, How, More, TableWrap } from '@/components/ui';
import type { Dashboard } from '@/lib/dashboard';
import type { SerializedPerson } from '@dripmetric/db';
import { revealAction } from '../actions';

/**
 * The eight dashboard modules (brief §9).
 *
 * Two rules run through all of them. Every number can show how it is computed, so a
 * figure is never alone on the page — it has the rule or the formula beside it, in a
 * "How this was worked out" that is in the HTML whether it is open or shut. And
 * nothing here decides what to mask: the rows arrive already serialized by the
 * data-access layer, and a module can only render what it was given.
 *
 * A third rule was added at M27: a list of people shows the first few and puts the
 * rest behind one press. Twenty-five rows of tags is not information, and three such
 * lists on one page is why this screen used to be nine thousand pixels tall.
 */

/** How many rows of a list of people to show before "Show all". */
const FIRST_FEW = 6;

/** A person, masked or not, with the reveal button when one can be spent. */
export function Person({
  person,
  publicId,
  canReveal,
}: {
  person: SerializedPerson;
  publicId: string;
  canReveal: boolean;
}) {
  if (!person.masked) {
    return (
      <>
        <strong>{person.name ?? person.email ?? person.userId}</strong>
        {person.email !== null && <span className="note"> {person.email}</span>}
        <br />
        {/*
         * Their id in the founder's own system, which is the join key back to it.
         * A name and an email are who they are; the id is how the founder finds
         * them in their own database, and it is the thing they will paste.
         */}
        <code className="note">{person.userId}</code>
        {person.company !== null && <span className="note"> · {person.company}</span>}
      </>
    );
  }

  return (
    <>
      <code>{person.tag}</code>{' '}
      <span className="note">
        {[person.emailHint, person.country, person.traitsHint].filter(Boolean).join(' · ')}
      </span>
      {canReveal && (
        <form action={revealAction} className="inline-form">
          <input type="hidden" name="publicId" value={publicId} />
          {/* The tag is the handle: the row carries no id, by design. */}
          <input type="hidden" name="tag" value={person.tag} />
          <button type="submit" className="secondary btn--sm">
            Reveal
          </button>
        </form>
      )}
    </>
  );
}

/** One row of a list of people: who they are, what happened, when. */
function PersonRows({
  rows,
  publicId,
  canReveal,
}: {
  rows: { person: SerializedPerson; says: string; when: string }[];
  publicId: string;
  canReveal: boolean;
}) {
  return (
    <table>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            <td>
              <Person person={row.person} publicId={publicId} canReveal={canReveal} />
            </td>
            <td className="note">{row.says}</td>
            <td className="note cell-when">{row.when}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Module 1: this week's leaks, with the money and its formula (brief §9). */
export function LeakSummary({ data }: { data: Dashboard }) {
  const { leaks } = data;
  const biggest = Math.max(
    1,
    ...leaks.byType.map((entry) => entry.potentialRevenue?.amountMinor ?? 0),
  );

  return (
    <section id="leaks">
      <div className="section-head">
        <h2>Where you are losing people</h2>
        <span className="note">Biggest first</span>
      </div>
      {leaks.byType.length === 0 ? (
        <div className="card">
          <Empty>
            Nothing is leaking yet. Either things are going very well, or we are still waiting for
            enough events to judge.
          </Empty>
        </div>
      ) : (
        <div className="card">
          <TableWrap label="Leaks by kind">
            <table>
              <thead>
                <tr>
                  <th>What</th>
                  <th className="cell-num">Now</th>
                  <th className="cell-num">This week</th>
                  <th className="cell-num">At your price</th>
                </tr>
              </thead>
              <tbody>
                {[...leaks.byType]
                  .sort(
                    (a, b) =>
                      (b.potentialRevenue?.amountMinor ?? -1) -
                      (a.potentialRevenue?.amountMinor ?? -1),
                  )
                  .map((entry) => (
                    <tr key={entry.type}>
                      <td>
                        <span className="row-head">{entry.type.replace(/-/g, ' ')}</span>
                        <br />
                        <span className="note">{entry.rule}</span>
                      </td>
                      <td className="cell-num">{entry.open}</td>
                      <td className="cell-num">{entry.firedThisWeek}</td>
                      <td className="cell-num cell-money">
                        {entry.potentialRevenue === null ? (
                          <span className="note">not about people</span>
                        ) : (
                          <>
                            <strong>
                              {formatMoney(
                                entry.potentialRevenue.amountMinor,
                                entry.potentialRevenue.currency,
                              )}
                            </strong>
                            <Bar share={entry.potentialRevenue.amountMinor / biggest} />
                            <How>{entry.potentialRevenue.formula}</How>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </TableWrap>
          <p className="note">
            Potential revenue is leaked people × your list price. It is what the leak could be
            worth, not money you have lost.
          </p>
        </div>
      )}

      {leaks.off.length > 0 && (
        <div className="card card--quiet">
          <p className="note">These are switched off until the events arrive:</p>
          <ul className="plain-list">
            {leaks.off.map((off) => (
              <li key={off.type} className="note">
                <strong>{off.type.replace(/-/g, ' ')}</strong> — {off.because}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Module 2: the funnel (brief §9). */
export function FunnelModule({ data, publicId }: { data: Dashboard; publicId: string }) {
  const { funnel, trend } = data;
  const widest = Math.max(1, ...funnel.steps.map((step) => step.entered));
  const warnings = funnel.steps.flatMap((step) =>
    step.segmentWarnings.map((warning) => ({
      step: step.label,
      says: warning.says,
      key: `${step.stepId}-${warning.dimension}-${warning.value}`,
    })),
  );

  return (
    <section id="funnel">
      <h2>Your funnel</h2>
      {funnel.steps.length === 0 ? (
        <div className="card">
          <Empty>
            You have no steps yet. <Link href={`/projects/${publicId}/setup`}>Set them up</Link> and
            this fills in.
          </Empty>
        </div>
      ) : (
        <div className="card">
          <TableWrap label="Every step, with its timing">
            <table>
              <thead>
                <tr>
                  <th>Step</th>
                  <th className="cell-num">Reached</th>
                  <th className="cell-num">Finished</th>
                  <th className="cell-num">Dropped</th>
                  <th>Typical time</th>
                  <th className="cell-num">Stuck now</th>
                </tr>
              </thead>
              <tbody>
                {funnel.steps.map((step) => (
                  <tr key={step.stepId}>
                    <td>
                      <span className="row-head">{step.label}</span>
                      {step.highlight.highlighted && (
                        <>
                          <br />
                          <span className="note">{step.highlight.says}</span>
                        </>
                      )}
                    </td>
                    <td className="cell-num">
                      {step.entered}
                      <Bar share={step.entered / widest} tone="ok" />
                    </td>
                    <td className="cell-num">{step.completed}</td>
                    <td className="cell-num">
                      {step.droppedOff}
                      {step.dropOffRate !== null && (
                        <>
                          <br />
                          <span className="note">{Math.round(step.dropOffRate * 100)}%</span>
                          <Bar share={step.dropOffRate} />
                        </>
                      )}
                    </td>
                    <td>
                      {step.elapsed.median === null ? (
                        <span className="note">{step.percentilesNote}</span>
                      ) : (
                        <>
                          {minutes(step.elapsed.median)}
                          <br />
                          <span className="note">
                            middle half {minutes(step.elapsed.p25!)}–{minutes(step.elapsed.p75!)},
                            slowest tenth over {minutes(step.elapsed.p90!)}
                          </span>
                        </>
                      )}
                    </td>
                    <td className="cell-num">{step.stuckNow}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="card card--quiet">
          <p className="note">Where one group does much worse than another:</p>
          <ul className="plain-list">
            {warnings.map((warning) => (
              <li key={warning.key} className="note">
                <strong>{warning.step}</strong> — {warning.says}
              </li>
            ))}
          </ul>
        </div>
      )}

      {trend.length > 0 && (
        <More label="Completions per week, by step, over the last 8 weeks">
          <div className="card">
            <TableWrap label="Weekly completions by step">
              <table>
                <thead>
                  <tr>
                    <th>Week</th>
                    {funnel.steps.map((step) => (
                      <th key={step.stepId} className="cell-num">
                        {step.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...new Set(trend.map((row) => row.weekStart))].sort().map((week) => (
                    <tr key={week}>
                      <td className="row-head">{week}</td>
                      {funnel.steps.map((step) => {
                        const row = trend.find(
                          (t) => t.weekStart === week && t.stepId === step.stepId,
                        );
                        return (
                          <td key={step.stepId} className="cell-num">
                            {row === undefined ? (
                              <span className="note">—</span>
                            ) : (
                              `${row.completed}/${row.entered}`
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <p className="note">Finished out of reached, for each step, each week.</p>
          </div>
        </More>
      )}
    </section>
  );
}

/** Module 3: intent (brief §9). */
export function IntentModule({ data, publicId }: { data: Dashboard; publicId: string }) {
  const { intent, highIntent, reveals } = data;
  const canReveal = !reveals.everyone && reveals.remaining > 0;
  const first = highIntent.slice(0, FIRST_FEW);
  const rest = highIntent.slice(FIRST_FEW);

  return (
    <section id="intent">
      <h2>Who looks ready to buy</h2>
      <div className="card">
        <p className="bands">
          <span className="band band--high">
            <strong>{intent.bands.high}</strong> high
          </span>
          <span className="band band--warm">
            <strong>{intent.bands.warm}</strong> warm
          </span>
          <span className="band band--low">
            <strong>{intent.bands.low}</strong> low
          </span>
          <span className="note">out of {intent.users} people, as they stand today</span>
        </p>
        <How label="How a score works">
          A score is 0 to 100 from what someone has done, and it halves for every week they are away
          — so someone who was at 80 a month ago is near zero now. The list below is everyone who
          ever reached 60, which is why their scores there can read 0 beside a high peak.
        </How>

        {intent.didntPay.note !== null ? (
          <p className="notice notice--warn">{intent.didntPay.note}</p>
        ) : (
          <p>
            <strong>{intent.didntPay.pastWindow}</strong> looked ready and did not pay, more than{' '}
            {intent.didntPay.windowDays} days ago. <strong>{intent.didntPay.insideWindow}</strong>{' '}
            still have time.
            {intent.didntPay.potentialRevenue !== null && (
              <How>{intent.didntPay.potentialRevenue.formula}</How>
            )}
          </p>
        )}
      </div>

      <div className="card">
        {highIntent.length === 0 ? (
          <Empty>Nobody has reached 60 yet.</Empty>
        ) : (
          <>
            <TableWrap label="People who reached 60 on buying intent">
              <table>
                <thead>
                  <tr>
                    <th>Who</th>
                    <th>Band</th>
                    <th className="cell-num">Score</th>
                    <th>Why</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {first.map((row, index) => (
                    <IntentRow key={index} row={row} publicId={publicId} canReveal={canReveal} />
                  ))}
                </tbody>
              </table>
            </TableWrap>
            {rest.length > 0 && (
              <More label={`Show the other ${rest.length}`}>
                <TableWrap label="The rest of the people who reached 60">
                  <table>
                    <tbody>
                      {rest.map((row, index) => (
                        <IntentRow
                          key={index}
                          row={row}
                          publicId={publicId}
                          canReveal={canReveal}
                        />
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </More>
            )}
            <p className="note">{reveals.note}</p>
          </>
        )}
      </div>
    </section>
  );
}

function IntentRow({
  row,
  publicId,
  canReveal,
}: {
  row: Dashboard['highIntent'][number];
  publicId: string;
  canReveal: boolean;
}) {
  return (
    <tr>
      <td>
        <Person person={row.person} publicId={publicId} canReveal={canReveal} />
      </td>
      {/* Brief §9: "a masked list with tag, band, leak and a coarse time". */}
      <td>{row.band}</td>
      <td className="cell-num">
        {row.score}
        <br />
        <span className="note">peak {row.peakScore}</span>
      </td>
      <td className="note">{row.leak ?? `${row.signalCount} signals`}</td>
      <td className="note cell-when">{row.lastSeen}</td>
    </tr>
  );
}

/** Module 4: checkout (brief §9). */
export function CheckoutModule({ data, publicId }: { data: Dashboard; publicId: string }) {
  const { checkout, drops, reveals } = data;
  const canReveal = !reveals.everyone && reveals.remaining > 0;
  const first = drops.slice(0, FIRST_FEW);
  const rest = drops.slice(FIRST_FEW);

  return (
    <section id="checkout">
      <h2>Checkout</h2>
      <div className="card">
        {checkout.started === 0 ? (
          <Empty>Nobody has started a checkout yet.</Empty>
        ) : (
          <p>
            <strong>{checkout.started}</strong> started, <strong>{checkout.completed}</strong>{' '}
            finished, <strong>{checkout.dropped}</strong> did not.
            {checkout.completionRate !== null && (
              <>
                <br />
                <span className="note">
                  {Math.round(checkout.completionRate * 100)}% of people who start a checkout finish
                  it. Trial-only checkouts are not counted.
                </span>
              </>
            )}
          </p>
        )}
        {checkout.note !== null && <p className="notice notice--warn">{checkout.note}</p>}
      </div>

      {drops.length > 0 && (
        <div className="card">
          <p className="note">Last-moment drops still worth chasing:</p>
          <TableWrap label="Last-moment drops">
            <PersonRows rows={first} publicId={publicId} canReveal={canReveal} />
          </TableWrap>
          {rest.length > 0 && (
            <More label={`Show the other ${rest.length}`}>
              <TableWrap label="The rest of the last-moment drops">
                <PersonRows rows={rest} publicId={publicId} canReveal={canReveal} />
              </TableWrap>
            </More>
          )}
        </div>
      )}
    </section>
  );
}

/** Module 5: retention (brief §9). */
export function RetentionModule({ data }: { data: Dashboard }) {
  const { retention, cohorts, plan } = data;
  const showTable = plan.features.cohort_table;

  return (
    <section id="retention">
      <h2>Do they come back</h2>
      <div className="card">
        {retention.week1 === null && retention.week4 === null ? (
          <Empty>
            No cohort has finished its first week yet. These numbers appear once one has.
          </Empty>
        ) : (
          <p>
            {retention.week1 !== null && (
              <>
                <strong>{Math.round(retention.week1.rate * 100)}%</strong> came back in week 1{' '}
                <span className="note">
                  ({retention.week1.users} people who signed up in the week of{' '}
                  {retention.week1.cohortWeek})
                </span>
                <br />
              </>
            )}
            {retention.week4 !== null ? (
              <>
                <strong>{Math.round(retention.week4.rate * 100)}%</strong> came back in week 4{' '}
                <span className="note">
                  ({retention.week4.users} people from the week of {retention.week4.cohortWeek})
                </span>
              </>
            ) : (
              <span className="note">Week 4 appears once a cohort is four weeks old.</span>
            )}
          </p>
        )}
      </div>

      {showTable ? (
        <div className="card">
          <TableWrap label="Every signup week">
            <table>
              <thead>
                <tr>
                  <th>Signed up in the week of</th>
                  <th className="cell-num">People</th>
                  <th className="cell-num">Week 1</th>
                  <th className="cell-num">Week 4</th>
                </tr>
              </thead>
              <tbody>
                {cohorts.map((cohort) => (
                  <tr key={cohort.cohortWeek}>
                    <td className="row-head">{cohort.cohortWeek}</td>
                    <td className="cell-num">{cohort.users}</td>
                    <td className="cell-num">{percentOrWaiting(cohort.week1Rate)}</td>
                    <td className="cell-num">{percentOrWaiting(cohort.week4Rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </div>
      ) : (
        <div className="card card--quiet">
          <Empty>
            The full cohort table — every signup week, not just the two headline numbers — is part
            of the paid plan.
          </Empty>
        </div>
      )}
    </section>
  );
}

function percentOrWaiting(rate: number | null): React.ReactNode {
  if (rate === null) return <span className="note">not yet</span>;
  return `${Math.round(rate * 100)}%`;
}

/** Module 6: payers going quiet (brief §9). */
export function QuietPayersModule({ data, publicId }: { data: Dashboard; publicId: string }) {
  const { quietPayers, reveals } = data;
  const canReveal = !reveals.everyone && reveals.remaining > 0;
  const first = quietPayers.slice(0, FIRST_FEW);
  const rest = quietPayers.slice(FIRST_FEW);

  return (
    <section id="quiet-payers">
      <h2>Paying customers going quiet</h2>
      <div className="card">
        {quietPayers.length === 0 ? (
          <Empty>
            None of your paying customers has dropped off against their own usual pattern.
          </Empty>
        ) : (
          <>
            <p>
              <strong>{quietPayers.length}</strong> of your paying customers are using it much less
              than they used to.
            </p>
            <TableWrap label="Paying customers going quiet">
              <PersonRows rows={first} publicId={publicId} canReveal={canReveal} />
            </TableWrap>
            {rest.length > 0 && (
              <More label={`Show the other ${rest.length}`}>
                <TableWrap label="The rest of the paying customers going quiet">
                  <PersonRows rows={rest} publicId={publicId} canReveal={canReveal} />
                </TableWrap>
              </More>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/** Module 7: tracking health (brief §9). The full version lands at M11. */
export function TrackingHealthModule({ data, publicId }: { data: Dashboard; publicId: string }) {
  const { coverage: cov, sources } = data;

  return (
    <section id="tracking">
      <h2>Is the tracking healthy</h2>
      <div className="card">
        <p>
          <strong>{cov.score}%</strong> of the events we can use.
          {cov.unmappedCount > 0 && (
            <>
              {' '}
              <Link href={`/projects/${publicId}/inbox`}>
                {cov.unmappedCount} name{cov.unmappedCount === 1 ? '' : 's'} waiting in the Inbox
              </Link>
              .
            </>
          )}
        </p>
        {cov.switchedOff.length > 0 && (
          <>
            <p className="note">Off until the events arrive:</p>
            <ul className="plain-list">
              {cov.switchedOff.map((off) => (
                <li key={off.metric} className="note">
                  <strong>{off.metric}</strong> — {off.because}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="card">
        <p className="note">Where your events come from, over the last 7 days:</p>
        {sources.length === 0 ? (
          <Empty>No events in the last 7 days.</Empty>
        ) : (
          <TableWrap label="Events by source">
            <table>
              <tbody>
                {sources.map((row) => (
                  <tr key={row.source}>
                    <td className="row-head">{row.source}</td>
                    <td className="cell-num">{row.events}</td>
                    <td className="cell-num cell-share">
                      {Math.round(row.share * 100)}%
                      <Bar share={row.share} tone="ok" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <p className="note">
          A product whose signups arrive only from a browser is losing the people who block scripts.
          Sending the important events from your server fixes that.
        </p>
      </div>
    </section>
  );
}

/** Module 8: changes (brief §9). */
export function ChangesModule({ data, publicId }: { data: Dashboard; publicId: string }) {
  const { changes } = data;

  return (
    <section id="changes">
      <h2>Did your changes work</h2>
      <div className="card">
        {changes.length === 0 ? (
          <Empty>
            You have not marked any changes yet.{' '}
            <Link href={`/projects/${publicId}/settings#mark-a-change`}>Mark one</Link> when you
            ship something, and we freeze the thresholds so the before and after are measured
            against the same bar.
          </Empty>
        ) : (
          <TableWrap label="Changes you have marked">
            <table>
              <thead>
                <tr>
                  <th>What you changed</th>
                  <th>When</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((change) => (
                  <tr key={change.id}>
                    <td className="row-head">{change.note}</td>
                    <td className="note cell-when">
                      {change.happenedAt.toISOString().slice(0, 10)}
                    </td>
                    <td className="note">
                      {change.result === null ? (
                        <>
                          Measuring. Thresholds for {change.frozenSteps}{' '}
                          {change.frozenSteps === 1 ? 'step are' : 'steps are'} frozen at what they
                          were.
                        </>
                      ) : (
                        <Result value={change.result} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </div>
    </section>
  );
}

/**
 * A frozen result, in words.
 *
 * It used to be `JSON.stringify(change.result)`, which put `{"step":3,"before":0.81}`
 * on a founder's screen. The engine does not write a result yet (M9 freezes the
 * thresholds; the comparison itself is a later milestone), so the shape is not fixed
 * — which is exactly why this reads whatever keys are there rather than assuming any.
 */
function Result({ value }: { value: unknown }) {
  if (value === null || typeof value !== 'object') return <>{String(value)}</>;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return <>Measured, with nothing to report.</>;
  return (
    <>
      {entries.map(([key, item], index) => (
        <span key={key}>
          {index > 0 && ' · '}
          {key.replace(/[_-]/g, ' ')}:{' '}
          {typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item)}
        </span>
      ))}
    </>
  );
}

function minutes(seconds: number): string {
  if (seconds < 90) return `${Math.round(seconds)}s`;
  if (seconds < 90 * 60) return `${Math.round(seconds / 60)}m`;
  if (seconds < 48 * 3_600) return `${Math.round(seconds / 3_600)}h`;
  return `${Math.round(seconds / 86_400)}d`;
}
