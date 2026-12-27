import Link from 'next/link';
import { listMembers, pendingInvites, roleOf } from '@dripmetric/db';
import { withOwnedProject } from '@/lib/project-access';
import { PageHead, Scroll } from '@/ui/kit';
import { cancelInviteAction, inviteAction, removeAction } from './actions';

export const dynamic = 'force-dynamic';

/**
 * People on this project. The owner sees the invite and remove controls; a member
 * does not — and could not use them anyway, because the rule is enforced below the
 * page, in `members.ts`.
 */

const NOTICES: Record<string, string> = {
  invited: 'Invitation sent. It waits a week; signing in with that address accepts it.',
  removed: 'Removed. Their access ended immediately, and invitations they sent were cancelled.',
  cancelled: 'Invitation cancelled. Signing in with that address no longer adds anyone.',
};
const REFUSALS: Record<string, string> = {
  invite: 'Only an owner can invite people, and it needs a real email address.',
  remove: 'Only an owner can remove people, and a project always keeps at least one owner.',
  cancel: 'Only an owner can cancel an invitation, and only one that is still open.',
};

export default async function PeoplePage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { publicId } = await params;
  const query = await searchParams;
  const now = new Date();
  const view = await withOwnedProject(publicId, async (db, project, user) => ({
    project,
    me: user.id,
    myRole: await roleOf(db, user.id),
    members: await listMembers(db),
    invites: await pendingInvites(db, now),
  }));
  const isOwner = view.myRole === 'owner';
  const notice = Object.keys(NOTICES).find((key) => query[key] === '1');
  const refused = typeof query['refused'] === 'string' ? REFUSALS[query['refused']] : undefined;

  return (
    <>
      <PageHead
        title="People on this project"
        lede="Who can sign in and see this project's numbers."
        actions={
          <Link className="button secondary" href={`/projects/${publicId}/settings`}>
            Back to settings
          </Link>
        }
      />
      {notice && <p className="note">{NOTICES[notice]}</p>}
      {refused && <p className="warn">{refused}</p>}

      <h2>Who can see this project</h2>
      <Scroll>
        <table>
          <tbody>
            {view.members.map((member) => (
              <tr key={member.userId}>
                <td>{member.email}</td>
                <td>{member.role === 'owner' ? 'Owner' : 'Member'}</td>
                <td>
                  {isOwner && member.userId !== view.me && (
                    <form action={removeAction}>
                      <input type="hidden" name="publicId" value={publicId} />
                      <input type="hidden" name="userId" value={member.userId} />
                      <button type="submit" className="secondary">
                        Remove
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {view.invites.map((invite) => (
              <tr key={invite.id}>
                <td>{invite.email}</td>
                <td>Invited as {invite.role}</td>
                <td className="note">
                  until {invite.expiresAt.toISOString().slice(0, 10)}
                  {isOwner && (
                    <form action={cancelInviteAction}>
                      <input type="hidden" name="publicId" value={publicId} />
                      <input type="hidden" name="inviteId" value={invite.id} />
                      <button type="submit" className="secondary">
                        Cancel
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <p className="note">
        The owner decides who is here and can remove anyone, including whoever set the project up.
        Inviting someone as owner hands the project over to them, and cancels every other open
        invitation: the new owner decides who else to invite.
      </p>

      {isOwner && (
        <div className="card">
          <h2>Invite someone</h2>
          <form action={inviteAction}>
            <input type="hidden" name="publicId" value={publicId} />
            <label htmlFor="email">Their email</label>
            <input id="email" name="email" type="email" required autoComplete="off" />
            <label htmlFor="role">As</label>
            <select id="role" name="role" defaultValue="member">
              <option value="member">Member: sees everything, can do the work</option>
              <option value="owner">Owner: hand the project over to them</option>
            </select>
            <button type="submit">Send the invitation</button>
          </form>
        </div>
      )}
    </>
  );
}
