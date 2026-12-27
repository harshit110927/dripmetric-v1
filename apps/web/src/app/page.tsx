import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser, userProjects } from '@/lib/auth';
import { Shell } from '@/ui/shell';
import { Card, Empty, PageHead } from '@/ui/kit';
import { NewProjectForm } from './new-project-form';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await currentUser();
  if (!user) redirect('/login');

  const projects = await userProjects(user.id);

  // One project and nothing to choose: go straight to it. A list of one is a
  // decision nobody needs to make.
  if (projects.length === 1) redirect(`/projects/${projects[0]!.publicId}`);

  return (
    <Shell email={user.email} wide={false}>
      <PageHead
        title="Your projects"
        lede="One project per product. Each has its own keys, its own map and its own messages."
      />

      {projects.length === 0 ? (
        <Card>
          <Empty mark="◇" title="No projects yet">
            Name your product below. You get your keys on the next screen, and the install page
            walks you through the first event.
          </Empty>
        </Card>
      ) : (
        <div className="card flush">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th className="num">Open</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.publicId}>
                  <td>
                    <Link href={`/projects/${p.publicId}`}>
                      <strong>{p.name}</strong>
                    </Link>
                  </td>
                  <td className="num">
                    <Link href={`/projects/${p.publicId}/journey`}>Journey</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>New project</h2>
      <NewProjectForm />
    </Shell>
  );
}
