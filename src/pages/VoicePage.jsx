import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchAyah, getAyahDetails, compareRecitation, stripTashkeel } from '../services/quranAPI';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

const STORAGE_KEY = 'quranai_recent_searches';
const MAX_RECENT = 10;

function loadRecent() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'); }
  catch { return []; }
}

function saveRecent(entry) {
  const prev = loadRecent().filter(r => !(r.surahNumber === entry.surahNumber && r.numberInSurah === entry.numberInSurah));
  const updated = [entry, ...prev].slice(0, MAX_RECENT);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

function timeAgo(ts) {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ── Result card ──────────────────────────────────────────────────────────────
function ResultCard({ result, onReadFull }) {
  const { correction } = result;
  const correct = correction.filter(w => w.status === 'correct').length;
  const total = correction.length;
  const score = total ? Math.round((correct / total) * 100) : null;

  return (
    <div className="bg-[#152018] border border-[#2d5a3d]/50 rounded-2xl overflow-hidden">
      {/* Surah banner */}
      <div className="flex items-center justify-between px-5 py-3 bg-emerald-900/30 border-b border-emerald-700/30">
        <div>
          <span className="text-emerald-400 font-semibold text-sm">{result.surahName}</span>
          <span className="text-gray-500 text-xs ml-2">Ayah {result.numberInSurah}</span>
        </div>
        <span className="font-arabic text-xl text-emerald-300/70">{result.surahNameAr}</span>
      </div>

      {/* Arabic — word-highlighted */}
      <div className="px-6 pt-6 pb-4">
        <p className="font-arabic text-right text-3xl leading-loose">
          {correction.map((w, i) => (
            <span key={i} className={`inline-block mx-1 ${
              w.status === 'correct' ? 'text-emerald-300' :
              w.status === 'wrong'   ? 'text-red-400 underline decoration-red-400 decoration-2 underline-offset-4' :
                                       'text-[#f0e6c8]'
            }`}>{w.word}</span>
          ))}
        </p>

        <p className="text-gray-400 text-sm mt-4 pt-4 border-t border-[#2d5a3d]/25 leading-relaxed">
          {result.translation}
        </p>
      </div>

      {/* Score row */}
      {score !== null && (
        <div className={`mx-5 mb-4 px-4 py-3 rounded-xl flex items-center gap-3 text-sm ${
          score === 100
            ? 'bg-emerald-900/40 border border-emerald-600/40'
            : 'bg-red-900/20 border border-red-700/30'
        }`}>
          <span className={`text-2xl font-bold ${score === 100 ? 'text-emerald-400' : 'text-red-400'}`}>{score}%</span>
          <div className="flex-1">
            <div className={`font-medium ${score === 100 ? 'text-emerald-300' : 'text-red-300'}`}>
              {score === 100 ? '✓ Perfect recitation!' : `${correct}/${total} words correct`}
            </div>
            {score < 100 && (
              <div className="text-xs text-gray-500 mt-0.5">
                {correction.filter(w => w.status === 'wrong').map(w => w.word).join(' ')}
                {correction.filter(w => w.status === 'missed').length > 0 && (
                  <span className="ml-2 opacity-60">
                    (missed: {correction.filter(w => w.status === 'missed').map(w => w.word).join(' ')})
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 px-5 pb-5">
        <button
          onClick={onReadFull}
          className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
        >
          Read Full Surah →
        </button>
      </div>
    </div>
  );
}

// ── Recent search item ───────────────────────────────────────────────────────
function RecentItem({ item, onClick }) {
  return (
    <button
      onClick={() => onClick(item)}
      className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[#1a2b1f] transition-colors group"
    >
      <div className="w-8 h-8 rounded-full bg-[#1a2b1f] border border-[#2d5a3d]/50 flex items-center justify-center text-xs text-emerald-400 font-mono shrink-0 group-hover:border-emerald-500/60">
        {item.numberInSurah}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-white font-medium truncate">{item.surahName} · {item.numberInSurah}</div>
        <div className="text-xs text-gray-500 truncate mt-0.5">{item.translation?.slice(0, 55)}…</div>
      </div>
      <div className="text-xs text-gray-600 shrink-0">{timeAgo(item.timestamp)}</div>
    </button>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function VoicePage() {
  const navigate = useNavigate();
  const [recent, setRecent] = useState(loadRecent);
  const [textQuery, setTextQuery] = useState('');
  const [interimText, setInterimText] = useState('');
  const [phase, setPhase] = useState('idle'); // idle | listening | processing | result | error
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef(null);

  async function processQuery(rawText) {
    if (!rawText?.trim()) return;
    setPhase('processing');
    setInterimText(rawText);
    try {
      const matches = await searchAyah(rawText);
      if (!matches.length) {
        throw new Error(
          `Couldn't identify the ayah. Try reciting louder or slower — recognized: "${rawText}"`
        );
      }
      const top = matches[0];
      const details = await getAyahDetails(top.surah.number, top.numberInSurah);
      const correction = compareRecitation(rawText, details.arabic);
      const entry = { ...details, correction, query: rawText, timestamp: Date.now() };
      setResult(entry);
      setRecent(saveRecent(entry));
      setPhase('result');
    } catch (e) {
      setErrorMsg(e.message ?? 'Something went wrong. Please try again.');
      setPhase('error');
    }
  }

  const handleFinal = useCallback((text) => {
    processQuery(text);
  }, []);

  const handleInterim = useCallback((text) => {
    setInterimText(text);
  }, []);

  const { status, error: srError, start, cancel } = useSpeechRecognition({
    onFinal: handleFinal,
    onInterim: handleInterim,
  });

  function openListening() {
    setResult(null);
    setTextQuery('');
    setInterimText('');
    setErrorMsg('');
    setPhase('listening');
    start();
  }

  function cancelListening() {
    cancel();
    setPhase('idle');
    setInterimText('');
  }

  function reset() {
    setPhase('idle');
    setResult(null);
    setTextQuery('');
    setInterimText('');
    setErrorMsg('');
  }

  function handleTextSearch(e) {
    e.preventDefault();
    if (!textQuery.trim()) return;
    processQuery(textQuery.trim());
  }

  function openRecent(item) {
    const correction = compareRecitation(item.query ?? '', item.arabic);
    setResult({ ...item, correction });
    setPhase('result');
  }

  function clearRecent() {
    localStorage.removeItem(STORAGE_KEY);
    setRecent([]);
  }

  // Keep status in sync
  useEffect(() => {
    if (status === 'idle' && phase === 'listening') {
      // recognition ended but no result yet (handled by onFinal/onError)
    }
  }, [status, phase]);

  // ── Listening overlay ──────────────────────────────────────────────────────
  if (phase === 'listening') {
    return (
      <div className="fixed inset-0 bg-[#050e08] flex flex-col items-center justify-center z-50">
        {/* Cancel */}
        <button
          onClick={cancelListening}
          className="absolute top-5 right-5 text-gray-500 hover:text-white text-2xl leading-none"
        >
          ✕
        </button>

        {/* Waveform rings */}
        <div className="relative flex items-center justify-center mb-10">
          <div className="absolute w-32 h-32 rounded-full bg-emerald-500/10 pulse-ring" />
          <div className="absolute w-44 h-44 rounded-full bg-emerald-500/07 pulse-ring" style={{ animationDelay: '0.4s' }} />
          <div className="absolute w-56 h-56 rounded-full bg-emerald-500/04 pulse-ring" style={{ animationDelay: '0.8s' }} />
          <div className="w-24 h-24 rounded-full bg-emerald-700 flex items-center justify-center text-4xl shadow-2xl shadow-emerald-900">
            🎙️
          </div>
        </div>

        <p className="text-white text-xl font-semibold mb-2">Listening…</p>
        <p className="text-gray-500 text-sm mb-8">Recite any ayah — stops automatically when you pause</p>

        {/* Live recognized text */}
        <div className="min-h-16 max-w-sm text-center px-6">
          {interimText ? (
            <p className="font-arabic text-2xl text-emerald-200/80 leading-loose">{interimText}</p>
          ) : (
            <div className="flex gap-1.5 justify-center mt-4">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          )}
        </div>

        {srError && <p className="mt-4 text-xs text-red-400">{srError}</p>}

        <button
          onClick={cancelListening}
          className="mt-10 px-6 py-2.5 rounded-full border border-[#2d5a3d]/60 text-gray-400 hover:text-white text-sm transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  // ── Processing overlay ─────────────────────────────────────────────────────
  if (phase === 'processing') {
    return (
      <div className="fixed inset-0 bg-[#050e08] flex flex-col items-center justify-center z-50 gap-5">
        <div className="w-12 h-12 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-white text-lg font-medium">Finding your ayah…</p>
        {interimText && (
          <p className="font-arabic text-xl text-emerald-300/70 max-w-xs text-center">{interimText}</p>
        )}
      </div>
    );
  }

  // ── Main page ──────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen pt-14 bg-[#0f1a14]">
      <div className="max-w-xl mx-auto px-4 py-8 flex flex-col gap-6">

        {/* Header */}
        <div className="text-center mb-2">
          <h1 className="text-2xl font-bold text-white">🔍 Search by Recitation</h1>
          <p className="text-gray-500 text-sm mt-1">Press the mic and recite any ayah — we'll find it instantly</p>
        </div>

        {/* Search bar */}
        <form onSubmit={handleTextSearch} className="relative flex items-center gap-2">
          <div className="flex-1 relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">🔍</span>
            <input
              ref={inputRef}
              type="text"
              value={textQuery}
              onChange={e => setTextQuery(e.target.value)}
              placeholder="Type Arabic text or press mic to recite…"
              className="w-full bg-[#152018] border border-[#2d5a3d]/50 focus:border-emerald-500 text-white rounded-2xl pl-11 pr-4 py-3.5 text-sm outline-none placeholder-gray-600 transition-colors"
              dir="auto"
            />
          </div>
          {/* Mic button */}
          <button
            type="button"
            onClick={openListening}
            className="w-12 h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center text-xl shrink-0 transition-colors shadow-lg shadow-emerald-900/40"
            title="Recite to search"
          >
            🎙️
          </button>
          {textQuery && (
            <button
              type="submit"
              className="px-4 py-3 rounded-2xl bg-[#1a2b1f] border border-[#2d5a3d]/60 text-emerald-400 hover:text-white text-sm font-medium shrink-0 transition-colors"
            >
              Search
            </button>
          )}
        </form>

        {/* Error */}
        {phase === 'error' && (
          <div className="bg-red-900/20 border border-red-700/40 rounded-2xl px-4 py-4 flex flex-col gap-3">
            <p className="text-red-300 text-sm">{errorMsg}</p>
            <div className="flex gap-2">
              <button
                onClick={openListening}
                className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-medium transition-colors"
              >
                🎙️ Try Again
              </button>
              <button
                onClick={reset}
                className="px-4 py-2 rounded-xl border border-[#2d5a3d]/60 text-gray-400 hover:text-white text-sm transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Result */}
        {phase === 'result' && result && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-500 font-medium uppercase tracking-wide">Ayah found</span>
              <button onClick={reset} className="text-xs text-gray-500 hover:text-white transition-colors">
                ✕ Clear
              </button>
            </div>
            <ResultCard
              result={result}
              onReadFull={() => navigate(`/read/${result.surahNumber}`)}
            />
            <button
              onClick={openListening}
              className="w-full py-3 rounded-2xl border border-[#2d5a3d]/50 text-gray-400 hover:text-white hover:border-emerald-600/50 text-sm transition-colors flex items-center justify-center gap-2"
            >
              🎙️ Search Again
            </button>
          </div>
        )}

        {/* Recent searches */}
        {phase !== 'result' && recent.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs text-gray-500 uppercase tracking-wide font-medium">Recent Searches</span>
              <button
                onClick={clearRecent}
                className="text-xs text-gray-600 hover:text-red-400 transition-colors"
              >
                Clear all
              </button>
            </div>
            <div className="bg-[#0d1a10] border border-[#2d5a3d]/30 rounded-2xl overflow-hidden divide-y divide-[#2d5a3d]/20">
              {recent.map((item, i) => (
                <RecentItem key={i} item={item} onClick={openRecent} />
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {phase === 'idle' && recent.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="font-arabic text-5xl text-emerald-300/20">اقرأ</div>
            <p className="text-gray-600 text-sm max-w-xs">
              Press the mic icon and recite any ayah you know.<br />
              The app will detect it and show you the full ayah with a score.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
