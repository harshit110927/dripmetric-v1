import { BrandMark } from '@/components/brand';
import { LoginForm } from './login-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in' };

/** What went wrong with a link, in the founder's words rather than ours. */
const PROBLEMS: Record<string, string> = {
  unknown: 'That link is not one of ours. Ask for a new one below.',
  expired: 'That link has expired. Links last 15 minutes; ask for a new one below.',
  used: 'That link has already been used. Ask for a new one below.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string }>;
}) {
  const { problem } = await searchParams;
  const message = problem ? PROBLEMS[problem] : undefined;

  return (
    <main id="main" className="page page--narrow">
      <div className="signin-mark">
        <BrandMark className="signin-mark__svg" />
      </div>
      <h1>Sign in to Dripmetric</h1>
      <p className="lede">No password. We email you a link that works once.</p>
      {message ? <p className="notice notice--warn">{message}</p> : null}
      <LoginForm />
    </main>
  );
}
