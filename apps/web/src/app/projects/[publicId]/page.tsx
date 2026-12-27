import { redirect } from 'next/navigation';
import { readJourney } from '@dripmetric/db';
import { withOwnedProject } from '@/lib/project-access';

export const dynamic = 'force-dynamic';

/**
 * The project's front door, which is a sign-post rather than a screen.
 *
 * Once the journey engine has drawn a map (M23) the map is the home. Until then
 * there is nothing to look at, so a founder lands where the work is: Setup, which
 * holds their keys, their snippet and the five facts.
 *
 * It used to show the keys and the snippet itself, which meant they vanished the
 * moment the map was drawn. They live on Setup now (M27), reachable from the tab row
 * on every screen.
 */
export default async function ProjectPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const drawn = await withOwnedProject(publicId, async (db) => (await readJourney(db)) !== null);
  redirect(`/projects/${publicId}/${drawn ? 'journey' : 'setup'}`);
}
