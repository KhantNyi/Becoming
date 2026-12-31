import type { Metadata, Viewport } from 'next';
import { InstallProvider } from './install';
import { BeApp } from './shell';
import '../style.css';
import './growth.css';
import './garden.css';
import './guest.css';
import './shelf.css';
import './theme.css';
import './personal.css';
import './vision.css';
import './sessions.css';
export const metadata: Metadata = {
  title: 'Becoming',
  appleWebApp: { capable: true, title: 'Becoming', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/assets/app-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/assets/leaf.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    apple: { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  },
};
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
            <filter id="path-art" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 9 -9 -0.8 0" />
            </filter>
          </defs>
        </svg>
        <InstallProvider>
          <BeApp>{children}</BeApp>
        </InstallProvider>
      </body>
    </html>
  );
}
