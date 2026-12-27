import Link from 'next/link';
import type { ReactNode } from 'react';
import { signOutAction } from '@/app/actions';
import { TabsNav } from './tabs';

/**
 * The frame every signed-in page sits in (M27).
 *
 * Before this, each screen was a bare column of HTML with a row of links in its
 * first paragraph: you could not tell where you were, and the only way to anything
 * else was to find the right word in a sentence. The shell gives the app the two
 * things a tool needs before it needs anything else — where am I, and what else is
 * there — and it is the same on every page so neither question is asked twice.
 *
 * Server-rendered and JavaScript-free: the project switcher is a <details>, the tabs
 * are links. Nothing here needs to hydrate to work.
 */

export interface Tab {
  href: string;
  label: string;
  /** Matched against the current path to mark the tab you are on. */
  match: string;
  /** A small number on the tab (unread alerts, names waiting in the Inbox). */
  count?: number;
  quietCount?: boolean;
}

export interface ShellProject {
  publicId: string;
  name: string;
}

function Mark() {
  // Three drops falling into a line: the journey, in 22 pixels.
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6 3.5c1.6 2 2.6 3.5 2.6 4.7a2.6 2.6 0 1 1-5.2 0C3.4 7 4.4 5.5 6 3.5Z"
        fill="var(--accent)"
      />
      <path
        d="M14.5 3.5c1.6 2 2.6 3.5 2.6 4.7a2.6 2.6 0 1 1-5.2 0c0-1.2 1-2.7 2.6-4.7Z"
        fill="var(--accent)"
        opacity="0.55"
      />
      <path d="M3 17.5h18" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="9" cy="17.5" r="2.6" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
    </svg>
  );
}

export function Shell({
  children,
  project,
  projects = [],
  tabs = [],
  email,
  wide = true,
}: {
  children: ReactNode;
  project?: ShellProject;
  projects?: ShellProject[];
  tabs?: Tab[];
  email?: string;
  wide?: boolean;
}) {
  const others = projects.filter((p) => p.publicId !== project?.publicId);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" href="/">
            <Mark />
            Dripmetric
          </Link>

          {project !== undefined && (
            <details className="project-pick">
              <summary>{project.name}</summary>
              <div className="menu">
                {others.map((p) => (
                  <Link key={p.publicId} href={`/projects/${p.publicId}`}>
                    {p.name}
                  </Link>
                ))}
                {others.length > 0 && <hr />}
                <Link href="/">All projects</Link>
              </div>
            </details>
          )}

          <span className="spacer" />

          {email !== undefined && <span className="who">{email}</span>}
          <form action={signOutAction}>
            <button type="submit" className="quiet small who">
              Sign out
            </button>
          </form>
        </div>
      </header>

      {tabs.length > 0 && <TabsNav tabs={tabs} />}

      <main className={wide ? 'wide' : undefined}>{children}</main>
    </>
  );
}

/**
 * The frame for pages with no project behind them: sign in, the legal pages, the
 * dev mailbox. The brand, and a reading column.
 */
export function Plain({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" href="/">
            <Mark />
            Dripmetric
          </Link>
        </div>
      </header>
      <main className={wide ? 'wide' : undefined}>{children}</main>
    </>
  );
}
