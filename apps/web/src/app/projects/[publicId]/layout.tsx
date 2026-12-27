import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import { inbox, unreadAlertCount, withProjectByPublicId, currentProject } from '@dripmetric/db';
import { currentUser, userOwnsProject, userProjects } from '@/lib/auth';
import { Shell, type Tab } from '@/ui/shell';

export const dynamic = 'force-dynamic';

/**
 * Every project screen sits in the same frame (M27): the project's name, a switcher
 * for the others, and one row of sections with live counts on the two that can be
 * waiting for you — unread alerts, and event names the Inbox has not been told about.
 *
 * The membership check runs here as well as in each page's own `withOwnedProject`.
 * A layout cannot be the only guard (a page can be requested without it), so this is
 * the cheap one that keeps a stranger from seeing a project NAME in the top bar.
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
  if (!user) redirect('/login');

  const view = await withProjectByPublicId(publicId, async (db) => {
    const project = await currentProject(db);
    if (!(await userOwnsProject(user.id, project.id))) return null;
    return {
      project: { publicId: project.publicId, name: project.name },
      unread: await unreadAlertCount(db),
      waiting: (await inbox(db)).length,
    };
  });

  if (!view) notFound();

  const base = `/projects/${publicId}`;
  const tabs: Tab[] = [
    { href: `${base}/journey`, label: 'Journey', match: `${base}/journey` },
    { href: `${base}/dashboard`, label: 'Details', match: `${base}/dashboard` },
    { href: `${base}/money-audit`, label: 'Money', match: `${base}/money-audit` },
    {
      href: `${base}/alerts`,
      label: 'Alerts',
      match: `${base}/alerts`,
      count: view.unread,
    },
    {
      href: `${base}/inbox`,
      label: 'Events',
      match: `${base}/inbox`,
      count: view.waiting,
      quietCount: true,
    },
    { href: `${base}/install`, label: 'Install', match: `${base}/install` },
    { href: `${base}/settings`, label: 'Settings', match: `${base}/settings` },
  ];

  const projects = await userProjects(user.id);

  return (
    <Shell
      project={view.project}
      projects={projects.map((p) => ({ publicId: p.publicId, name: p.name }))}
      tabs={tabs}
      email={user.email}
    >
      {children}
    </Shell>
  );
}
