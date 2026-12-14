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
      <body>{children}</body>
    </html>
  );
}
