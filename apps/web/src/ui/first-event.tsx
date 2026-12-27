'use client';

import { useEffect, useState } from 'react';

interface State {
  arrived: boolean;
  events: number;
  names: string[];
  /**
   * When a key of this project was last used, whatever came of the request. A Date
   * when the server passes it straight in, a string once a poll has brought it back
   * as JSON.
   */
  keyUsedAt?: string | Date | null;
}

/**
 * "Are my events arriving?" — answered on the install page while you watch (M27).
 *
 * This is the one moment where a founder is holding two windows open: their own app
 * and ours. Until the first event lands they cannot tell a wrong key from a wrong
 * place to call from, so the page polls and then says what it can SEE — the event
 * names, not a tick — because "we can see Signed Up" is the only answer that proves
 * the key, the host and the call are all right.
 *
 * It polls every three seconds while something is still missing, pauses with the tab,
 * and stops once the names it was waiting for have arrived.
 */
export function FirstEvent({
  publicId,
  initial,
  /** Event names the page has already asked for, so it can tick them off. */
  wanted = [],
}: {
  publicId: string;
  initial: State;
  wanted?: string[];
}) {
  const [state, setState] = useState<State>(initial);
  const done = state.arrived && wanted.every((name) => state.names.includes(name));

  useEffect(() => {
    if (done) return;
    let stopped = false;

    const poll = async () => {
      if (document.hidden || stopped) return;
      try {
        const response = await fetch(`/projects/${publicId}/setup/first-event`, {
          cache: 'no-store',
        });
        if (!response.ok) return;
        const body = (await response.json()) as State;
        if (!stopped) setState(body);
      } catch {
        // A failed poll means the page simply says what it last knew.
      }
    };

    const timer = setInterval(() => void poll(), 3000);
    void poll();
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [publicId, done]);

  /*
   * The key was used but nothing was stored. This is the one failure that looks
   * exactly like "nothing has happened yet", and it is common: a headless browser,
   * your own email on the internal list, or a visitor who said no to the banner are
   * all filtered on purpose. Say so rather than spin for ever.
   */
  if (!state.arrived && state.keyUsedAt) {
    return (
      <div className="callout warn">
        <span className="mark" aria-hidden="true">
          !
        </span>
        <div className="body">
          <p>
            <strong>Your key reached us {ago(state.keyUsedAt)}, but nothing was stored.</strong> The
            call is working — the events were filtered on the way in.
          </p>
          <p className="note">
            Three things do that, all on purpose: the browser looks like a crawler (a headless
            browser or a preview bot), the person is on your internal list in Settings, or the
            visitor has not given consent and your code still waits for it. The reply to each call
            says which — open your browser&rsquo;s network tab and look at the answer to{' '}
            <code>/v1/batch</code>.
          </p>
        </div>
      </div>
    );
  }

  if (!state.arrived) {
    return (
      <div className="callout info">
        <span className="mark" aria-hidden="true">
          <span className="pulse" />
        </span>
        <div className="body">
          <p>
            <strong>Waiting for your first event.</strong> Leave this open, use your app, and this
            box turns green on its own.
          </p>
          <p className="note">
            Nothing yet. If a minute passes, check that the key matches the one above and that the
            host in your code is this server.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="callout good">
      <span className="mark" aria-hidden="true">
        ✓
      </span>
      <div className="body">
        <p>
          <strong>
            {state.events.toLocaleString()} {state.events === 1 ? 'event' : 'events'} arrived.
          </strong>{' '}
          We can see {state.names.slice(0, 6).join(', ')}
          {state.names.length > 6 ? ` and ${state.names.length - 6} more` : ''}.
        </p>
        {wanted.length > 0 && (
          <p className="note ticks">
            {wanted.map((name) => {
              const got = state.names.includes(name);
              return (
                <span key={name} className="tick">
                  <span aria-hidden="true">{got ? '✓' : '○'}</span> {name}
                </span>
              );
            })}
          </p>
        )}
      </div>
    </div>
  );
}

/** "4 seconds ago" in the plainest words that are still true. */
function ago(at: string | Date): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 1000));
  if (seconds < 10) return 'just now';
  if (seconds < 90) return `${seconds} seconds ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 36) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}
