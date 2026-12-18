import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dev Wrapped 2026',
  description:
    'Your year in code, told back to you. Then roasted by an AI host. A Netlify Unwrapped Track 2 prototype.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          defer
          src="https://tracklio.fastapicloud.dev/tracklio.js"
          data-site-key="trk_9Su7eXWvqOE0HLBFzhhZcvbOUGvW7g1_ZrmbuSNo_j4"
          data-api="https://tracklio.fastapicloud.dev"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
