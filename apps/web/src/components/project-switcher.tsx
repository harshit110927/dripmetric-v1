'use client';

import { useRouter } from 'next/navigation';

export interface SwitchOption {
  publicId: string;
  name: string;
}

/**
 * The project switcher in the top bar.
 *
 * A founder with one project sees their project's name and nothing to press; a
 * founder with several gets a select that moves them, keeping whichever screen they
 * were on. "New project…" is the last option so making one is always one press away
 * from anywhere.
 *
 * `where` is the path to land on inside the project that was picked. It is the map,
 * not the screen you were on: half the screens here carry an id in their path (a
 * person, a place on the map) that means nothing in another project.
 */
export function ProjectSwitcher({
  projects,
  current,
  where,
}: {
  projects: SwitchOption[];
  current: string;
  where: string;
}) {
  const router = useRouter();
  const here = projects.find((p) => p.publicId === current);

  if (projects.length <= 1) {
    return <span className="switcher switcher--one">{here?.name ?? 'Project'}</span>;
  }

  return (
    <span className="switcher">
      <label className="visually-hidden" htmlFor="project-switcher">
        Project
      </label>
      <select
        id="project-switcher"
        value={current}
        onChange={(event) => {
          const value = event.target.value;
          router.push(value === 'new' ? '/' : `/projects/${value}${where}`);
        }}
      >
        {projects.map((project) => (
          <option key={project.publicId} value={project.publicId}>
            {project.name}
          </option>
        ))}
        <option value="new">New project…</option>
      </select>
    </span>
  );
}
