import Link from 'next/link';
import { listMembers, pendingInvites, roleOf } from '@dripmetric/db';
import { Card, TableWrap } from '@/components/ui';
import { withOwnedProject } from '@/lib/project-access';
import { cancelInviteAction, inviteAction, removeAction } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'People' };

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
      <p className="crumb">
        <Link href={`/projects/${publicId}/settings`}>Settings</Link> › People
      </p>
      <div className="page-head">
        <h1>People</h1>
        <p className="lede">Who can see {view.project.name}, and who has been invited.</p>
      </div>

      {notice && <p className="notice notice--ok">{NOTICES[notice]}</p>}
      {refused && <p className="notice notice--warn">{refused}</p>}

      <div className="card">
        <TableWrap label="Members and invitations">
          <table>
            <tbody>
              {view.members.map((member) => (
                <tr key={member.userId}>
                  <td className="row-head">{member.email}</td>
                  <td>
                    <span className="pill pill--quiet">
                      {member.role === 'owner' ? 'Owner' : 'Member'}
                    </span>
                  </td>
                  <td className="cell-num">
                    {isOwner && member.userId !== view.me && (
                      <form action={removeAction}>
                        <input type="hidden" name="publicId" value={publicId} />
                        <input type="hidden" name="userId" value={member.userId} />
                        <button type="submit" className="secondary btn--sm">
                          Remove
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {view.invites.map((invite) => (
                <tr key={invite.id}>
                  <td className="row-head">{invite.email}</td>
                  <td>
                    <span className="pill pill--soon">Invited as {invite.role}</span>
                    <br />
                    <span className="note">
                      until {invite.expiresAt.toISOString().slice(0, 10)}
                    </span>
                  </td>
                  <td className="cell-num">
                    {isOwner && (
                      <form action={cancelInviteAction}>
                        <input type="hidden" name="publicId" value={publicId} />
                        <input type="hidden" name="inviteId" value={invite.id} />
                        <button type="submit" className="secondary btn--sm">
                          Cancel
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <p className="note measure">
          The owner decides who is here and can remove anyone, including whoever set the project up.
          Inviting someone as owner hands the project over to them, and cancels every other open
          invitation: the new owner decides who else to invite.
        </p>
      </div>

      {isOwner && (
        <section>
          <h2>Invite someone</h2>
          <Card>
            <form action={inviteAction}>
              <input type="hidden" name="publicId" value={publicId} />
              <div className="field">
                <label htmlFor="email">Their email</label>
                <input id="email" name="email" type="email" required autoComplete="off" />
              </div>
              <div className="field">
                <label htmlFor="role">As</label>
                <select id="role" name="role" defaultValue="member">
                  <option value="member">Member: sees everything, can do the work</option>
                  <option value="owner">Owner: hand the project over to them</option>
                </select>
              </div>
              <div className="actions">
                <button type="submit">Send the invitation</button>
              </div>
            </form>
          </Card>
        </section>
      )}
    </>
  );
}
