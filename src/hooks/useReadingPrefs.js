import { useState, useCallback } from 'react';

const KEY = 'quranai_prefs';

const DEFAULTS = {
  viewMode: 'both',   // 'both' | 'arabic' | 'translation'
  fontSize: 'lg',     // 'md' | 'lg' | 'xl' | '2xl'
};

export const FONT_SIZES = {
  md:  { arabic: 'text-2xl',  label: 'Small' },
  lg:  { arabic: 'text-3xl',  label: 'Medium' },
  xl:  { arabic: 'text-4xl',  label: 'Large' },
  '2xl': { arabic: 'text-5xl', label: 'X-Large' },
};

export const VIEW_MODES = [
  { id: 'both',        label: 'Arabic + Translation', icon: '📖' },
  { id: 'arabic',      label: 'Arabic Only',          icon: '🕌' },
  { id: 'translation', label: 'Translation Only',     icon: '🌐' },
];

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch { return DEFAULTS; }
}

export function useReadingPrefs() {
  const [prefs, setPrefs] = useState(load);

  const update = useCallback((key, value) => {
    setPrefs(prev => {
      const next = { ...prev, [key]: value };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { prefs, update };
}
