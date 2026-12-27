import type { ReactNode } from 'react';

/**
 * The few shapes every screen is built from.
 *
 * Deliberately small. A founder app with fifteen screens needs a card, a figure, a
 * notice and a table that fits on a phone — not a component library. Everything here
 * renders plain HTML with the classes in `globals.css`, so a page can always drop to
 * raw markup without leaving the design behind.
 */

/** A figure with its label, and underneath it the sentence that explains it. */
export function Stat({
  label,
  value,
  note,
  tone = 'plain',
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: 'plain' | 'leak' | 'ok';
}) {
  const toneClass =
    tone === 'leak' ? ' stat__value--leak' : tone === 'ok' ? ' stat__value--ok' : '';
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <strong className={`stat__value${toneClass}`}>{value}</strong>
      {note !== undefined && <span className="stat__note">{note}</span>}
    </div>
  );
}

/** A row of figures that becomes a column on a phone. */
export function Stats({ children }: { children: ReactNode }) {
  return <div className="stats">{children}</div>;
}

export function Card({
  title,
  aside,
  quiet = false,
  children,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  quiet?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={quiet ? 'card card--quiet' : 'card'}>
      {(title !== undefined || aside !== undefined) && (
        <div className="card__head">
          {title !== undefined && <h3 className="card__title">{title}</h3>}
          {aside !== undefined && <span className="note">{aside}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warn' | 'leak' | 'ok';
  children: ReactNode;
}) {
  return <p className={`notice notice--${tone}`}>{children}</p>;
}

/**
 * A table that scrolls sideways instead of squashing.
 *
 * Every table in this app has a column of words and several of figures, and squashing
 * the words to fit a phone makes both unreadable. `tabindex` and the label are what
 * let a keyboard reach the scroll area; without them a founder on a narrow screen can
 * see that there is more and have no way to get to it.
 */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}

/**
 * How big this row is next to the biggest one in its table.
 *
 * Decoration on top of a figure that is already written out beside it, never the only
 * signal — so it is hidden from screen readers, where it would only repeat the number.
 */
export function Bar({ share, tone = 'leak' }: { share: number; tone?: 'leak' | 'ok' }) {
  const width = `${Math.max(2, Math.min(100, Math.round(share * 100)))}%`;
  return (
    <span className={tone === 'ok' ? 'bar bar--ok' : 'bar'} aria-hidden="true">
      <span style={{ width }} />
    </span>
  );
}

/** "How this was worked out", under a figure. Open or closed, the words are in the HTML. */
export function How({
  children,
  label = 'How this was worked out',
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <details className="how">
      <summary>{label}</summary>
      <p className="note">{children}</p>
    </details>
  );
}

/** The rest of a long list, so a page of twenty-five people does not become a scroll. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="more">
      <summary>{label}</summary>
      {children}
    </details>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
