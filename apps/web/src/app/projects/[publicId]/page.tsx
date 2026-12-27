import { redirect } from 'next/navigation';
import { readJourney } from '@dripmetric/db';
import { withOwnedProject } from '@/lib/project-access';

export const dynamic = 'force-dynamic';

/**
 * A project's front door is whichever screen is true for it (M27).
 *
 * With a map drawn, the map is the home. Before that there is nothing to show and
 * one thing to do, so the install screen is the home — not a page of keys with a
 * "waiting for your first event" box at the bottom, which is what this used to be
 * and which left the one next step below the fold.
 */
export default async function ProjectPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const drawn = await withOwnedProject(publicId, async (db) => (await readJourney(db)) !== null);
  redirect(`/projects/${publicId}/${drawn ? 'journey' : 'install'}`);
}
