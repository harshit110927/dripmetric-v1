import type { Metadata } from 'next';
import Link from 'next/link';

/**
 * No `robots` here: Next.js already marks every not-found response `noindex`, and setting
 * it again printed the tag twice (seen live on 22 Nov 2026). `pnpm site:check` still fails
 * if the built 404 page is not noindex.
 */
export const metadata: Metadata = {
  title: { absolute: 'Page not found — Dripmetric' },
};

export default function NotFound() {
  return (
    <main id="main" className="page">
      <div className="wrap">
        <p className="label">404</p>
        <h1>That page isn’t here.</h1>
        <p>
          It may have moved, or the link may be wrong. The home page says what Dripmetric is and
          links to the nine leaks, the buying-intent score and the docs.
        </p>
        <p>
          <Link prefetch={false} className="btn btn--primary" href="/">
            Go to dripmetric.com
          </Link>
        </p>
      </div>
    </main>
  );
}
