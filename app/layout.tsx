import type { Metadata, Viewport } from 'next';
import { BeApp } from './shell';
import '../style.css';
import './growth.css';
import './garden.css';
import './guest.css';
import './theme.css';
export const metadata: Metadata = { title: 'Becoming', icons: { icon: '/assets/leaf.svg' } };
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('becoming.theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'night':'light')}catch{}",
          }}
        />
      </head>
      <body>
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
          <defs>
            <filter id="paper" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -4 -4 -4 11.7 0" />
            </filter>
          </defs>
        </svg>
        <BeApp>{children}</BeApp>
      </body>
    </html>
  );
}
