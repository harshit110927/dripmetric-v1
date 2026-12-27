import type { ReactNode } from 'react';
import { inboxCount, unreadAlertCount } from '@dripmetric/db';
import { TopBar } from '@/components/top-bar';
import { ProjectTabs, type Tab } from '@/components/project-tabs';
import { UnreadBadge } from '@/components/unread-badge';
import { currentUser, userProjects } from '@/lib/auth';
import { withOwnedProject } from '@/lib/project-access';

export const dynamic = 'force-dynamic';

/**
 * The chrome around every screen of one project (M27).
 *
 * Before this, each page printed its own row of links in a sentence of prose — a
 * different row on every page, none of them complete, and three screens (the tracking
 * code, the alert feed and the audit log) in no row at all. One tab row, rendered
 * once, is the fix: every place is one press away from every other place, and a
 * founder can tell where they are because the current tab is marked.
 *
 * The counts are read here rather than on the pages that own them, so the badge on
 * Inbox and Alerts is right wherever you are standing.
 */
export default async function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const user = await currentUser();

  const { waiting, unread } = await withOwnedProject(publicId, async (db) => ({
    waiting: await inboxCount(db),
    unread: await unreadAlertCount(db),
  }));

  const projects = user ? await userProjects(user.id) : [];
  const base = `/projects/${publicId}`;

  const tabs: Tab[] = [
    { href: `${base}/journey`, match: `${base}/journey`, label: 'Journey' },
    { href: `${base}/dashboard`, match: `${base}/dashboard`, label: 'Dashboard' },
    { href: `${base}/money-audit`, match: `${base}/money-audit`, label: 'Money audit' },
    {
      href: `${base}/inbox`,
      match: `${base}/inbox`,
      label: 'Inbox',
      badge:
        waiting > 0 ? (
          <span className="badge badge--quiet" aria-label={`${waiting} waiting`}>
            {waiting > 99 ? '99+' : waiting}
          </span>
        ) : undefined,
    },
    {
      href: `${base}/alerts`,
      match: `${base}/alerts`,
      label: 'Alerts',
      badge: <UnreadBadge publicId={publicId} initial={unread} />,
    },
    { href: `${base}/setup`, match: `${base}/setup`, label: 'Setup' },
    { href: `${base}/settings`, match: `${base}/settings`, label: 'Settings' },
  ];

  return (
    <>
      <header className="shell">
        <TopBar
          email={user?.email ?? null}
          projects={projects.map((p) => ({ publicId: p.publicId, name: p.name }))}
          current={publicId}
          where="/journey"
        />
        <ProjectTabs tabs={tabs} />
      </header>
      <main id="main" className="page">
        {children}
      </main>
    </>
  );
}
