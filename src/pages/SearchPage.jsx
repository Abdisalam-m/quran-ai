import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchAyah, searchInTranslation, normalizeArabic } from '../services/quranAPI';

function AyahResult({ match, onClick }) {
  const surahName = match.surah?.englishName ?? '';
  const ayahNum   = match.numberInSurah;
  const text      = match.text ?? '';
  return (
    <button
      onClick={() => onClick(match)}
      className="w-full text-left bg-[#152018] border border-[#2d5a3d]/30 hover:border-emerald-500/50 rounded-2xl p-4 transition-all"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-emerald-400">{surahName} · {ayahNum}</span>
        <span className="text-xs text-gray-600">Surah {match.surah?.number}</span>
      </div>
      <p className={`leading-relaxed text-gray-200 text-sm ${/[؀-ۿ]/.test(text) ? 'font-arabic text-right text-xl' : ''}`}>
        {text}
      </p>
    </button>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('english'); // 'arabic' | 'english'
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const navigate = useNavigate();

  async function doSearch(e) {
    e?.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const matches = mode === 'arabic'
        ? await searchAyah(query)
        : await searchInTranslation(query);
      setResults(matches.slice(0, 30));
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function handleResult(match) {
    navigate(`/read/${match.surah.number}`);
  }

  // Auto-detect Arabic input
  function handleInput(val) {
    setQuery(val);
    if (/[؀-ۿ]/.test(val)) setMode('arabic');
    else if (val && !/[؀-ۿ]/.test(val)) setMode('english');
  }

  return (
    <div className="min-h-screen pt-14 pb-8 bg-[#0f1a14]">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-1">🔍 Search the Quran</h1>
        <p className="text-gray-500 text-sm mb-6">Type in Arabic or English — auto-detected</p>

        {/* Search form */}
        <form onSubmit={doSearch} className="flex gap-2 mb-4">
          <input
            type="text"
            value={query}
            onChange={e => handleInput(e.target.value)}
            placeholder="e.g. mercy, patience, الرحمن..."
            dir="auto"
            autoFocus
            className="flex-1 bg-[#152018] border border-[#2d5a3d]/50 focus:border-emerald-500 text-white rounded-2xl px-4 py-3 text-sm outline-none placeholder-gray-600 transition-colors"
          />
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-2xl text-sm font-medium transition-colors"
          >
            {loading ? '...' : 'Search'}
          </button>
        </form>

        {/* Mode badge */}
        <div className="flex gap-2 mb-6">
          {['english', 'arabic'].map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                mode === m
                  ? 'bg-emerald-700 border-emerald-600 text-white'
                  : 'border-[#2d5a3d]/50 text-gray-500 hover:text-white'
              }`}
            >
              {m === 'english' ? '🌐 English' : '🕌 Arabic'}
            </button>
          ))}
        </div>

        {/* Results */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && searched && results.length === 0 && (
          <div className="text-center py-12 text-gray-600">
            No results found. Try different keywords.
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-gray-600 mb-3">{results.length} results</p>
            {results.map((m, i) => (
              <AyahResult key={i} match={m} onClick={handleResult} />
            ))}
          </div>
        )}

        {!searched && (
          <div className="text-center py-16 text-gray-700">
            <div className="font-arabic text-4xl mb-3 text-emerald-300/20">ابحث</div>
            <p className="text-sm">Search across all 6,236 ayahs of the Quran</p>
          </div>
        )}
      </div>
    </div>
  );
}
