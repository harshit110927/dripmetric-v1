import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Dripmetric',
  description: 'See where revenue leaks between a first visit and a first payment.',
};

/**
 * The root layout holds no chrome of its own (M27). Signed-in pages wrap themselves
 * in `<Shell>`, which draws the top bar, the project switcher and the tabs; signed-out
 * pages (sign in, the legal pages) wrap themselves in `<Plain>`. Either way the
 * `<main>` element belongs to the page, so no page ends up with two of them.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
