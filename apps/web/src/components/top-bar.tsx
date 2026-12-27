import { signOutAction } from '@/app/actions';
import { Brand } from './brand';
import { ProjectSwitcher, type SwitchOption } from './project-switcher';

/**
 * The bar across the top of every signed-in screen.
 *
 * Mark, project, then who you are and the way out. It is the only chrome the app has
 * — the project's own places are the tab row under it — and it is sticky, so there is
 * never a scroll position from which a founder cannot leave the page they are on.
 */
export function TopBar({
  email,
  projects,
  current,
  where = '',
}: {
  email: string | null;
  projects?: SwitchOption[];
  current?: string;
  where?: string;
}) {
  return (
    <div className="shell__bar">
      <Brand />
      {current !== undefined && projects !== undefined && projects.length > 0 && (
        <>
          <span className="shell__sep" aria-hidden="true">
            /
          </span>
          <ProjectSwitcher projects={projects} current={current} where={where} />
        </>
      )}
      <span className="shell__spacer" />
      {email !== null && (
        <>
          <span className="shell__who">{email}</span>
          <form action={signOutAction}>
            <button type="submit" className="linkbtn">
              Sign out
            </button>
          </form>
        </>
      )}
    </div>
  );
}
