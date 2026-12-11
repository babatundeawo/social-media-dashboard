import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readStore, writeStore } from './storage.js';

const ThemeContext = createContext(null);
export const useTheme = () => useContext(ThemeContext);

const BG = { light: '#f6f7fb', dark: '#0c0e1d' };

function resolve(mode) {
  if (mode === 'light' || mode === 'dark') return mode;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeColor(mode, resolved) {
  const light = document.querySelector('meta[name="theme-color"][media*="light"]');
  const dark = document.querySelector('meta[name="theme-color"][media*="dark"]');
  if (mode === 'system') {
    light?.setAttribute('content', BG.light);
    dark?.setAttribute('content', BG.dark);
  } else {
    light?.setAttribute('content', BG[resolved]);
    dark?.setAttribute('content', BG[resolved]);
  }
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(() => readStore('pulse.theme', 'system'));
  const [resolved, setResolved] = useState(() => resolve(readStore('pulse.theme', 'system')));

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => {
      const r = resolve(mode);
      setResolved(r);
      document.documentElement.dataset.theme = r;
      applyThemeColor(mode, r);
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [mode]);

  const setMode = useCallback((m) => {
    writeStore('pulse.theme', m);
    setModeState(m);
  }, []);

  const toggle = useCallback(() => setMode(resolved === 'dark' ? 'light' : 'dark'), [resolved, setMode]);

  const value = useMemo(() => ({ mode, resolved, setMode, toggle }), [mode, resolved, setMode, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
