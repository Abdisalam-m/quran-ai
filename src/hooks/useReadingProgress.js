const KEY = 'quranai_progress';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); }
  catch { return {}; }
}

export function useReadingProgress() {
  function save(surahId, ayahIdx) {
    const data = load();
    data[String(surahId)] = { ayahIdx, savedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function get(surahId) {
    return load()[String(surahId)] ?? null;
  }

  function getAll() {
    return load();
  }

  return { save, get, getAll };
}
