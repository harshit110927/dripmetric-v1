import Link from 'next/link';
import { redirect } from 'next/navigation';
import { TopBar } from '@/components/top-bar';
import { currentUser, userProjects } from '@/lib/auth';
import { NewProjectForm } from './new-project-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your projects' };

export default async function HomePage() {
  const user = await currentUser();
  if (!user) redirect('/login');

  const projects = await userProjects(user.id);

  return (
    <>
      <header className="shell">
        <TopBar email={user.email} />
      </header>
      <main id="main" className="page">
        <div className="page-head">
          <h1>Your projects</h1>
          <p className="lede">
            {projects.length === 0
              ? 'One project per product. Make the first one and you get your keys straight away.'
              : 'Each project is one product: its own keys, its own map, its own numbers.'}
          </p>
        </div>

        {projects.length > 0 && (
          <ul className="project-list">
            {projects.map((project) => (
              <li key={project.publicId}>
                <Link href={`/projects/${project.publicId}/journey`}>
                  <span className="project-list__name">{project.name}</span>
                  <span className="note">Open the map →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <section>
          <h2>{projects.length === 0 ? 'Make your first project' : 'New project'}</h2>
          <NewProjectForm />
        </section>
      </main>
    </>
  );
}
