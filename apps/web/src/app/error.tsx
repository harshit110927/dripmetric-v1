'use client';

import Link from 'next/link';

/**
 * The last resort, for anything no nearer boundary caught.
 *
 * Like the dashboard's own error state, it does not print the error's text: a stack
 * trace on a founder's screen helps nobody and can carry a fragment of someone's
 * data. What it does say is the thing they actually want to know — that nothing they
 * have sent us is lost.
 */
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="page page--narrow">
      <h1>Something went wrong</h1>
      <p className="lede">
        Your events are safe — whatever this is, it is a problem showing you a page, not storing
        what you send.
      </p>
      <p className="actions">
        <button type="button" onClick={reset}>
          Try again
        </button>
        <Link className="btn btn--ghost" href="/">
          Your projects
        </Link>
      </p>
    </main>
  );
}
