import { notFound } from 'next/navigation';
import { requestMagicLink } from '@/lib/auth';
import { mailbox, mailboxEnabled } from '@/lib/mailer';

/**
 * Dev-only: asks for a magic link and hands back the link itself.
 *
 * It exists so the whole signup-to-first-event flow can be walked by a script
 * without driving a browser, which is how the M0 exit checks are shown to be true.
 * It is gated on there being NO email provider configured, so it cannot exist in
 * production, where RESEND_API_KEY is set.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!mailboxEnabled()) notFound();

  const email = new URL(request.url).searchParams.get('email');
  if (!email) return Response.json({ error: 'pass ?email=' }, { status: 400 });

  /*
   * Nothing is sent when the address is over the sign-in limit, and nothing is said
   * about it — that silence is deliberate in `requestMagicLink`, so the limit cannot
   * be used to find out who has an account. Here in dev it is a trap: the mailbox
   * still holds older messages, so handing one back looks like success and then
   * fails at the link with "that link is not one of ours". Watching the newest
   * message change tells us whether this call actually sent anything — the mailbox
   * is capped at 50, so its LENGTH stops changing once it is full.
   */
  const before = mailbox()[0];
  await requestMagicLink(email);
  if (mailbox()[0] === before) {
    return Response.json(
      {
        email,
        link: null,
        sent: false,
        why: 'Over the sign-in limit for this address (5 an hour). Wait, or use another address.',
      },
      { status: 429 },
    );
  }
  // The mailbox is newest first (`sendEmail` unshifts), so the first match is the
  // link this call just created.
  const link = mailbox()
    .find((m) => m.to === email.toLowerCase())
    ?.text.match(/https?:\/\/\S+/)?.[0];

  return Response.json({ email, link: link ?? null });
}
