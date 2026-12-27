'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Tab } from './shell';

/**
 * The project's sections, with the one you are on marked.
 *
 * A client component for one reason: only the browser knows the path a layout is
 * wrapping. Everything it renders is a plain link, so without JavaScript the row is
 * still a working menu — it simply does not know which link you came from.
 */
export function TabsNav({ tabs }: { tabs: Tab[] }) {
  const path = usePathname() ?? '';

  return (
    <nav className="tabs" aria-label="Sections of this project">
      <div className="tabs-inner">
        {tabs.map((tab) => {
          const on = path === tab.match || path.startsWith(`${tab.match}/`);
          return (
            <Link
              key={tab.href}
              className="tab"
              href={tab.href}
              aria-current={on ? 'page' : undefined}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`count${tab.quietCount === true ? ' quiet' : ''}`}>
                  {tab.count > 99 ? '99+' : tab.count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
