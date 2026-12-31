'use client';
import { useEffect, useState } from 'react';
import { Icon } from './ui';

export function ThemeButton() {
  const [night, setNight] = useState(false);
  function apply(dark: boolean) {
    document.documentElement.dataset.theme = dark ? 'night' : 'light';
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', dark ? '#141818' : '#ffffff');
    setNight(dark);
  }
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    function refresh() {
      let saved = null;
      try {
        saved = localStorage.getItem('becoming.theme');
      } catch {}
      apply(saved ? saved === 'night' : system.matches);
    }
    refresh();
    system.addEventListener('change', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      system.removeEventListener('change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return (
    <button
      className="circle theme-toggle"
      aria-label="Night mode"
      aria-pressed={night}
      title={night ? 'Use light mode' : 'Use night mode'}
      onClick={() => {
        try {
          localStorage.setItem('becoming.theme', night ? 'light' : 'night');
        } catch {}
        apply(!night);
      }}
    >
      <Icon name={night ? 'sun' : 'moon'} size={19} />
    </button>
  );
}
