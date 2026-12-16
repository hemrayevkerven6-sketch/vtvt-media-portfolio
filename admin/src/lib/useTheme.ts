import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const KEY = 'kerven-admin-theme';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  });

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    media.addEventListener('change', apply);
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* ignore */
    }
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const cycle = () =>
    setTheme((current) => (current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system'));

  return { theme, setTheme, cycle };
}
