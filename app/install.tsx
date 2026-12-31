'use client';
import { useEffect, createContext, useContext, useState, type ReactNode } from 'react';

interface Prompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const InstallContext = createContext<{ installed: boolean; prompt?: Prompt; clear: () => void }>({
  installed: false,
  clear: () => {},
});
export function InstallProvider({ children }: { children: ReactNode }) {
  const [prompt, capture] = useState<Prompt>();
  const [installed, mark] = useState(false);
  useEffect(() => {
    const standalone = matchMedia('(display-mode: standalone)');
    const changed = () =>
      mark(
        standalone.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
      );
    changed();
    const offer = (e: Event) => {
      e.preventDefault();
      capture(e as Prompt);
    };
    const complete = () => {
      mark(true);
      capture(undefined);
    };
    standalone.addEventListener('change', changed);
    window.addEventListener('beforeinstallprompt', offer);
    window.addEventListener('appinstalled', complete);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        /* Browser storage may be unavailable. */
      });
    }
    return () => {
      standalone.removeEventListener('change', changed);
      window.removeEventListener('beforeinstallprompt', offer);
      window.removeEventListener('appinstalled', complete);
    };
  }, []);
  return (
    <InstallContext.Provider value={{ installed, prompt, clear: () => capture(undefined) }}>
      {children}
    </InstallContext.Provider>
  );
}

export function InstallButton({ compact = false }: { compact?: boolean }) {
  const { installed, prompt, clear } = useContext(InstallContext);
  const [help, show] = useState(false);
  if (installed) return null;
  async function install() {
    if (!prompt) {
      show(!help);
      return;
    }
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      show(true);
    } finally {
      clear();
    }
  }
  return (
    <div className={compact ? 'install compact' : 'install'}>
      <button type="button" className={compact ? 'link' : 'secondary full'} onClick={install}>
        {compact ? 'Install' : 'Install Becoming'}
      </button>
      {help && (
        <div className="install-help panel">
          <strong>Add Becoming to your home screen</strong>
          <p>On iPhone or iPad, open this page in Safari and choose Share → Add to Home Screen.</p>
          <p>In Chrome or Edge, look for Install app or Add to Home screen in the browser menu.</p>
          <button className="link" onClick={() => show(false)}>
            Got it
          </button>
        </div>
      )}
    </div>
  );
}
