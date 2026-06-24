const BASE = 'https://api.alquran.cloud/v1';

export async function getAllSurahs() {
  const res = await fetch(`${BASE}/surah`);
  const data = await res.json();
  return data.data;
}

export async function getSurah(number) {
  const res = await fetch(`${BASE}/surah/${number}/editions/quran-uthmani,en.sahih`);
  const data = await res.json();
  const arabic = data.data[0];
  const english = data.data[1];
  return arabic.ayahs.map((ayah, i) => ({
    numberInSurah: ayah.numberInSurah,
    number: ayah.number,
    arabic: ayah.text,
    translation: english.ayahs[i].text,
  }));
}

export function getAudioUrl(globalAyahNumber, reciter = 'ar.alafasy') {
  return `https://cdn.islamic.network/quran/audio/128/${reciter}/${globalAyahNumber}.mp3`;
}

export function getSurahAudioUrl(surahNumber, reciter = 'ar.alafasy') {
  return `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${surahNumber}.mp3`;
}

export const TRANSLATIONS = [
  { id: 'en.sahih',     name: 'Sahih International' },
  { id: 'en.yusufali', name: 'Yusuf Ali' },
  { id: 'en.pickthall', name: 'Pickthall' },
  { id: 'en.asad',     name: 'Muhammad Asad' },
  { id: 'ur.maududi',  name: 'Urdu — Maududi' },
  { id: 'fr.hamidullah', name: 'French — Hamidullah' },
];

export async function getSurahWithTranslation(number, translationId = 'en.sahih') {
  const res = await fetch(`${BASE}/surah/${number}/editions/quran-uthmani,${translationId}`);
  const data = await res.json();
  const arabic = data.data[0];
  const translation = data.data[1];
  return arabic.ayahs.map((ayah, i) => ({
    numberInSurah: ayah.numberInSurah,
    number: ayah.number,
    arabic: ayah.text,
    translation: translation.ayahs[i].text,
  }));
}

export async function getTafsir(surahNumber, ayahNumber) {
  const res = await fetch(`${BASE}/ayah/${surahNumber}:${ayahNumber}/en.kathir`);
  const data = await res.json();
  return data.data?.text ?? '';
}

export async function searchInTranslation(query, edition = 'en.sahih') {
  const res = await fetch(`${BASE}/search/${encodeURIComponent(query)}/all/${edition}`);
  const data = await res.json();
  return data.data?.matches ?? [];
}

export async function getDailyAyah() {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const dayOfYear = Math.floor((Date.now() - start) / 86400000);
  const ayahNumber = (dayOfYear % 6236) + 1;
  const res = await fetch(`${BASE}/ayah/${ayahNumber}/editions/quran-uthmani,en.sahih`);
  const data = await res.json();
  const ar = data.data[0];
  const en = data.data[1];
  return {
    number: ar.number,
    surahName: ar.surah.englishName,
    surahNameAr: ar.surah.name,
    surahNumber: ar.surah.number,
    numberInSurah: ar.numberInSurah,
    arabic: ar.text,
    translation: en.text,
  };
}

export const RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Alafasy' },
  { id: 'ar.abdullahbasfar', name: 'Abdullah Basfar' },
  { id: 'ar.abdurrahmanas-sudais', name: 'Sudais' },
  { id: 'ar.husary', name: 'Mahmoud Al-Husary' },
  { id: 'ar.minshawi', name: 'Muhammad Al-Minshawi' },
  { id: 'ar.hanirifai', name: 'Hani Rifai' },
];

// Full Arabic normalization: strip ALL diacritics + normalize letter variants
// This is critical for matching speech-recognized text against Quran text
export function normalizeArabic(text) {
  return text
    // Strip all diacritics (tashkeel, shadda, sukun, etc.)
    .replace(/[ً-ٟؐ-ؚٰۖ-ۭ]/g, '')
    // Normalize alef variants → plain alef (ا)
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize ta marbuta → ha
    .replace(/ة/g, 'ه')
    // Normalize alef maqsura → ya
    .replace(/ى/g, 'ي')
    // Normalize waw variants
    .replace(/ؤ/g, 'و')
    // Normalize ya hamza
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

// Legacy alias used in matchAyah / compareRecitation
export function stripTashkeel(text) {
  return normalizeArabic(text);
}

// Search for ayahs by trying each word individually across multiple editions.
// Ranks results by how many query words appear in the match.
export async function searchAyah(query) {
  const normalized = normalizeArabic(query);
  const original = query.trim();

  // Include 2+ char words — short words like قل هو are meaningful in Arabic
  const normWords = normalized.split(/\s+/).filter(w => w.length >= 2);
  const origWords = original.split(/\s+/).filter(w => w.length >= 2);
  if (!normWords.length) return [];

  // Build candidate search terms: try both normalized and original spellings
  // e.g. "احد" (normalized) + "أحد" (original) — API may only match one
  const seen = new Set();
  const candidates = [];
  const allWords = [
    ...[...normWords].sort((a, b) => b.length - a.length),
    ...[...origWords].sort((a, b) => b.length - a.length),
  ];
  for (const w of allWords) {
    if (!seen.has(w)) { seen.add(w); candidates.push(w); }
  }

  // Try multiple editions — quran-simple first, ar as fallback
  const editions = ['quran-simple', 'ar'];

  for (const word of candidates.slice(0, 6)) {
    for (const edition of editions) {
      try {
        const res = await fetch(
          `${BASE}/search/${encodeURIComponent(word)}/all/${edition}`
        );
        if (!res.ok) continue;
        const data = await res.json();
        const matches = data.data?.matches ?? [];
        if (matches.length > 0) {
          // Score by how many of ALL query words appear in the matched ayah
          return matches
            .map(m => {
              const mNorm = normalizeArabic(m.text);
              const score = normWords.filter(w => mNorm.includes(w)).length;
              return { ...m, score };
            })
            .sort((a, b) => b.score - a.score);
        }
      } catch { /* try next */ }
    }
  }
  return [];
}

// Fetch a single ayah with Arabic + English
export async function getAyahDetails(surahNumber, ayahNumber) {
  const res = await fetch(
    `${BASE}/ayah/${surahNumber}:${ayahNumber}/editions/quran-uthmani,en.sahih`
  );
  const data = await res.json();
  const ar = data.data[0];
  const en = data.data[1];
  return {
    surahNumber: ar.surah.number,
    surahName: ar.surah.englishName,
    surahNameAr: ar.surah.name,
    numberInSurah: ar.numberInSurah,
    globalNumber: ar.number,
    arabic: ar.text,
    translation: en.text,
  };
}

export function matchAyah(recognizedText, ayahs) {
  const normalized = normalizeArabic(recognizedText);
  if (!normalized) return -1;
  const words = normalized.split(/\s+/).filter(Boolean);
  let bestScore = 0;
  let bestIndex = -1;
  ayahs.forEach((ayah, idx) => {
    const ayahClean = normalizeArabic(ayah.arabic);
    let matches = 0;
    words.forEach(w => { if (ayahClean.includes(w)) matches++; });
    const score = matches / words.length;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = idx;
    }
  });
  return bestScore >= 0.3 ? bestIndex : -1;
}

// Compare recognized recitation against correct ayah word-by-word.
// Returns array of { word, status: 'correct'|'wrong'|'missed' }
export function compareRecitation(recognizedText, correctArabic) {
  if (!recognizedText || !correctArabic) {
    return correctArabic
      ? correctArabic.split(/\s+/).map(word => ({ word, status: 'missed' }))
      : [];
  }
  const recWords = normalizeArabic(recognizedText).split(/\s+/).filter(Boolean);
  const correctWords = correctArabic.split(/\s+/).filter(Boolean);
  const correctClean = correctWords.map(w => normalizeArabic(w));
  const used = new Array(recWords.length).fill(false);

  return correctWords.map((originalWord, ci) => {
    const target = correctClean[ci];
    const windowStart = Math.max(0, ci - 2);
    const windowEnd = Math.min(recWords.length - 1, ci + 2);
    for (let ri = windowStart; ri <= windowEnd; ri++) {
      if (!used[ri] && wordMatch(recWords[ri], target)) {
        used[ri] = true;
        return { word: originalWord, status: 'correct' };
      }
    }
    for (let ri = 0; ri < recWords.length; ri++) {
      if (!used[ri] && looseMatch(recWords[ri], target)) {
        used[ri] = true;
        return { word: originalWord, status: 'wrong' };
      }
    }
    return { word: originalWord, status: 'missed' };
  });
}

function wordMatch(a, b) {
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

function looseMatch(a, b) {
  if (!a || !b) return false;
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  return longer.includes(shorter.slice(0, Math.ceil(shorter.length * 0.6)));
}
