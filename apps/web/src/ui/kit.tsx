import type { ReactNode } from 'react';

/**
 * The founder app's parts (M27).
 *
 * Small, boring, server-rendered. They exist so that every screen says the same
 * things the same way: a number is a stat, a judgement is a badge with a mark on it,
 * and "how this was worked out" is always the same disclosure in the same place.
 *
 * Nothing here decides what a founder may see. Masking happens in the data-access
 * layer; these parts render what they were handed.
 */

export function PageHead({
  title,
  lede,
  actions,
}: {
  title: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div className="grow">
        <h1>{title}</h1>
        {lede !== undefined && <p className="lede tight">{lede}</p>}
      </div>
      {actions !== undefined && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  title,
  aside,
  foot,
  flush = false,
}: {
  children: ReactNode;
  title?: ReactNode;
  aside?: ReactNode;
  foot?: ReactNode;
  flush?: boolean;
}) {
  const head =
    title === undefined && aside === undefined ? null : (
      <div className="card-head">
        <h3>{title}</h3>
        {aside !== undefined && <span className="note">{aside}</span>}
      </div>
    );

  if (head === null && foot === undefined && !flush) {
    return <div className="card">{children}</div>;
  }

  return (
    <div className="card flush">
      {head}
      {flush ? children : <div style={{ padding: '1rem 1.1rem' }}>{children}</div>}
      {foot !== undefined && <div className="card-foot">{foot}</div>}
    </div>
  );
}

export interface StatProps {
  /** The label, in the founder's words: "Paying now", not "MRR". */
  k: ReactNode;
  v: ReactNode;
  /** One short line under the number saying what it means. */
  s?: ReactNode;
  tone?: 'plain' | 'good' | 'bad' | 'warn';
}

export function Stats({ items }: { items: StatProps[] }) {
  return (
    <div className="stats">
      {items.map((item, i) => (
        <div className="stat" key={i}>
          <span className="k">{item.k}</span>
          <span
            className="v"
            style={
              item.tone === undefined || item.tone === 'plain'
                ? undefined
                : { color: `var(--${item.tone === 'bad' ? 'bad-3' : item.tone})` }
            }
          >
            {item.v}
          </span>
          {item.s !== undefined && <span className="s">{item.s}</span>}
        </div>
      ))}
    </div>
  );
}

export type Tone = 'good' | 'bad' | 'warn' | 'quiet' | 'accent';

/**
 * A judgement. The mark is part of it, never only the colour
 * (decisions, 2026-12-10): ✓ fine, ▲ needs attention, ? too few to tell.
 */
export function Badge({
  tone = 'quiet',
  mark,
  children,
}: {
  tone?: Tone;
  mark?: string;
  children: ReactNode;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {mark !== undefined && <span aria-hidden="true">{mark}</span>}
      {children}
    </span>
  );
}

export function Callout({
  tone = 'info',
  mark,
  children,
}: {
  tone?: 'info' | 'good' | 'bad' | 'warn';
  mark?: string;
  children: ReactNode;
}) {
  const className = tone === 'warn' ? 'warn' : `callout ${tone}`;
  return (
    <div className={className}>
      {mark !== undefined && (
        <span className="mark" aria-hidden="true">
          {mark}
        </span>
      )}
      <div className="body">{children}</div>
    </div>
  );
}

/** CLAUDE.md rule 7: every number can show how it is computed. This is where. */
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
      <div className="body">{children}</div>
    </details>
  );
}

export function Empty({
  mark = '○',
  title,
  children,
}: {
  mark?: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="mark" aria-hidden="true">
        {mark}
      </span>
      <h3>{title}</h3>
      {children !== undefined && <div className="note">{children}</div>}
    </div>
  );
}

/** A table that scrolls sideways on a phone instead of squashing. */
export function Scroll({ children }: { children: ReactNode }) {
  return <div className="scroll-x">{children}</div>;
}

export interface Step {
  done: boolean;
  /** The one step to do next. Exactly one, or none when everything is done. */
  now?: boolean;
  title: ReactNode;
  children?: ReactNode;
}

export function Checklist({ steps }: { steps: Step[] }) {
  return (
    <ul className="steps">
      {steps.map((step, i) => (
        <li key={i} className={step.done ? 'done' : step.now === true ? 'now' : ''}>
          <span className="tick" aria-hidden="true">
            {step.done ? '✓' : i + 1}
          </span>
          <span className="what">
            <strong>{step.title}</strong>
            {step.children !== undefined && <div className="note">{step.children}</div>}
          </span>
        </li>
      ))}
    </ul>
  );
}
