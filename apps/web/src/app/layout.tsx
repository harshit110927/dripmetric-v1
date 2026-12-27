import './globals.css';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

/*
 * The same two faces as dripmetric.com (SIL OFL 1.1, 52 KB together): Geist for
 * everything a person reads, Geist Mono for keys, code and event names. Self-hosted,
 * so a founder's dashboard never asks a font CDN for anything.
 */
const sans = localFont({
  src: './fonts/geist-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-sans-face',
  display: 'swap',
  fallback: ['Arial', 'Helvetica', 'sans-serif'],
});
const mono = localFont({
  src: './fonts/geist-mono-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-mono-face',
  display: 'swap',
  preload: false,
  fallback: ['ui-monospace', 'Menlo', 'Consolas', 'monospace'],
});

export const metadata: Metadata = {
  title: { default: 'Dripmetric', template: '%s · Dripmetric' },
  description: 'See where revenue leaks between a first visit and a first payment.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
  robots: { index: false, follow: false },
};

/* The page background, --bg in globals.css. Light only, as the site is. */
export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#fbfaf7',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
