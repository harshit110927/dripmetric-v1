'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/**
 * The project's tabs.
 *
 * Seven places, flat, in the order a founder uses them — the map first, because it is
 * the project's home, and settings last. Flat rather than nested on purpose: the two
 * screens this app had hidden behind nothing at all (the tracking code and the alert
 * feed) were both reachable only by typing a URL, which is the same as not shipping
 * them. The row scrolls sideways on a phone rather than wrapping, so the tabs stay on
 * one line and nothing moves as counts come and go.
 */
export interface Tab {
  href: string;
  label: string;
  /** Matches this tab's own page and anything under it. */
  match: string;
  badge?: ReactNode;
}

export function ProjectTabs({ tabs }: { tabs: Tab[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="This project">
      <ul className="tabs">
        {tabs.map((tab) => {
          const current = pathname === tab.match || pathname.startsWith(`${tab.match}/`);
          return (
            <li key={tab.href}>
              <Link href={tab.href} aria-current={current ? 'page' : undefined}>
                {tab.label}
                {tab.badge}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
