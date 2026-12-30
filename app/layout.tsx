import type { Metadata, Viewport } from 'next';
import { BeApp } from './shell';
import '../style.css';
export const metadata: Metadata = { title: 'Becoming', icons: { icon: '/assets/leaf.svg' } };
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <BeApp>{children}</BeApp>
      </body>
    </html>
  );
}
