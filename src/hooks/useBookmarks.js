import { useState, useCallback } from 'react';

const KEY = 'quranai_bookmarks';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); }
  catch { return []; }
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState(load);

  const toggle = useCallback((ayah) => {
    setBookmarks(prev => {
      const exists = prev.some(b => b.number === ayah.number);
      const next = exists
        ? prev.filter(b => b.number !== ayah.number)
        : [{ ...ayah, savedAt: Date.now() }, ...prev];
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isBookmarked = useCallback((number) => {
    return bookmarks.some(b => b.number === number);
  }, [bookmarks]);

  const clear = useCallback(() => {
    localStorage.removeItem(KEY);
    setBookmarks([]);
  }, []);

  return { bookmarks, toggle, isBookmarked, clear };
}
