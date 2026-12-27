import Link from 'next/link';
import { BrandMark } from '@/components/brand';

export const metadata = { title: 'Not found' };

/**
 * Where `notFound()` lands, which in this app is mostly "that project is not yours".
 *
 * It does not distinguish between a project that does not exist and one this founder
 * may not see, deliberately: telling someone which of the two it is turns a guessed
 * id into a way of discovering other people's projects.
 */
export default function NotFound() {
  return (
    <main id="main" className="page page--narrow">
      <div className="signin-mark">
        <BrandMark className="signin-mark__svg" />
      </div>
      <h1>There is nothing here</h1>
      <p className="lede">That page does not exist, or it belongs to a project you are not on.</p>
      <p className="actions">
        <Link className="btn" href="/">
          Your projects
        </Link>
      </p>
    </main>
  );
}
