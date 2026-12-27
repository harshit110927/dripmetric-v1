'use client';

import { useEffect, useState } from 'react';

/**
 * The unread badge (brief §9: "an unread badge that updates live").
 *
 * Polls every 30 seconds, and stops while the tab is hidden — a background tab
 * polling forever is how a dashboard ends up as the reason someone's laptop fan is
 * on. It starts from the count the server rendered, so the badge is right before any
 * JavaScript runs and the poll only keeps it right.
 *
 * It lives in the tab row as well as on the feed itself, which is the whole point of
 * a badge: a founder should see that something arrived without being on the page.
 */
export function UnreadBadge({
  publicId,
  initial,
  className = 'badge',
}: {
  publicId: string;
  initial: number;
  className?: string;
}) {
  const [unread, setUnread] = useState(initial);

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch(`/projects/${publicId}/alerts/unread`, {
          cache: 'no-store',
        });
        if (!response.ok) return;
        const body = (await response.json()) as { unread: number };
        if (!cancelled) setUnread(body.unread);
      } catch {
        // A failed poll is not worth showing: the number simply stays as it was.
      }
    };

    const timer = setInterval(() => void poll(), 30_000);
    const onVisible = () => void poll();
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [publicId]);

  if (unread === 0) return null;

  return (
    <span
      className={className}
      aria-label={`${unread} unread ${unread === 1 ? 'alert' : 'alerts'}`}
    >
      {unread > 99 ? '99+' : unread}
    </span>
  );
}
