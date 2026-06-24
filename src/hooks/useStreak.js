import { useState, useCallback } from 'react';

const KEY = 'quranai_streak';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayStr() {
  const d = new Date(Date.now() - 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); }
  catch { return {}; }
}

export function useStreak() {
  const [streak, setStreak] = useState(load);

  const markRead = useCallback(() => {
    const today = todayStr();
    const yesterday = yesterdayStr();
    setStreak(prev => {
      if (prev.lastDate === today) return prev; // already counted today
      const current = prev.lastDate === yesterday ? (prev.current ?? 0) + 1 : 1;
      const longest = Math.max(current, prev.longest ?? 0);
      const next = { current, longest, lastDate: today };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const hasReadToday = streak.lastDate === todayStr();

  return { streak, markRead, hasReadToday };
}
