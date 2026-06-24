import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SurahList from '../components/SurahList';
import { getSurah } from '../services/quranAPI';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { compareRecitation } from '../services/quranAPI';

const LEVELS = [
  { id: 0, label: 'Study',    desc: 'Full ayah visible',        hidden: 0 },
  { id: 1, label: 'Practice', desc: 'Some words hidden',        hidden: 0.4 },
  { id: 2, label: 'Hard',     desc: 'Most words hidden',        hidden: 0.7 },
  { id: 3, label: 'Test',     desc: 'All words hidden',         hidden: 1 },
];

function MaskedAyah({ arabic, hiddenIndices, revealed, onReveal }) {
  const words = arabic.split(/\s+/);
  return (
    <p className="font-arabic text-right text-3xl leading-loose select-none">
      {words.map((word, i) => {
        const isHidden = hiddenIndices.has(i);
        const isRevealed = revealed.has(i);
        if (!isHidden || isRevealed) {
          return <span key={i} className={`inline-block mx-1 ${isRevealed && isHidden ? 'text-emerald-300' : 'text-[#f0e6c8]'}`}>{word}</span>;
        }
        // Blank: tap to peek
        return (
          <button
            key={i}
            onClick={() => onReveal(i)}
            className="inline-flex items-center justify-center mx-1 px-3 h-8 rounded-lg bg-[#1a2b1f] border border-[#2d5a3d]/60 hover:border-emerald-500/60 transition-colors align-middle"
            style={{ minWidth: `${Math.max(word.length * 12, 32)}px` }}
          >
            <span className="text-[#2d5a3d] text-xs">{word.length}•</span>
          </button>
        );
      })}
    </p>
  );
}

function ScorePanel({ correction, onNext, onRetry }) {
  const correct = correction.filter(w => w.status === 'correct').length;
  const score = Math.round((correct / correction.length) * 100);
  return (
    <div className={`rounded-2xl p-4 border ${score === 100 ? 'bg-emerald-900/30 border-emerald-600/40' : 'bg-red-900/20 border-red-700/30'}`}>
      <div className="flex items-center gap-3 mb-3">
        <span className={`text-3xl font-bold ${score === 100 ? 'text-emerald-400' : 'text-red-400'}`}>{score}%</span>
        <div>
          <div className="text-white font-semibold text-sm">{score === 100 ? '✓ Memorized!' : `${correct}/${correction.length} correct`}</div>
          {score < 100 && (
            <div className="text-xs text-gray-500 mt-0.5 font-arabic">
              {correction.filter(w => w.status !== 'correct').map(w => w.word).join(' ')}
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={onRetry} className="flex-1 py-2 rounded-xl border border-[#2d5a3d]/60 text-gray-300 text-sm hover:text-white transition-colors">↺ Try Again</button>
        <button onClick={onNext}  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors">Next Ayah →</button>
      </div>
    </div>
  );
}

export default function MemorizePage() {
  const { surahId } = useParams();
  const navigate = useNavigate();
  const [ayahs, setAyahs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [level, setLevel] = useState(0);
  const [hiddenIndices, setHiddenIndices] = useState(new Set());
  const [revealed, setRevealed] = useState(new Set());
  const [correction, setCorrection] = useState(null);
  const [interimText, setInterimText] = useState('');
  const [showSidebar, setShowSidebar] = useState(true);

  useEffect(() => {
    if (!surahId) return;
    setLoading(true);
    setAyahs([]);
    setCurrentIdx(0);
    getSurah(Number(surahId)).then(data => { setAyahs(data); setLoading(false); });
  }, [surahId]);

  const currentAyah = ayahs[currentIdx];

  // Compute hidden indices when ayah or level changes
  useEffect(() => {
    if (!currentAyah) return;
    setRevealed(new Set());
    setCorrection(null);
    const words = currentAyah.arabic.split(/\s+/);
    const fraction = LEVELS[level].hidden;
    if (fraction === 0) { setHiddenIndices(new Set()); return; }
    if (fraction === 1) { setHiddenIndices(new Set(words.map((_, i) => i))); return; }
    // Randomly select fraction of words to hide (deterministic per ayah+level)
    const hidden = new Set();
    words.forEach((_, i) => { if ((i * 7 + level * 3) % 10 < fraction * 10) hidden.add(i); });
    setHiddenIndices(hidden);
  }, [currentAyah, level]);

  function reveal(i) { setRevealed(prev => new Set([...prev, i])); }
  function revealAll() { setRevealed(new Set([...hiddenIndices])); }

  function goNext() {
    setCurrentIdx(i => Math.min(ayahs.length - 1, i + 1));
    setCorrection(null);
    setInterimText('');
  }
  function goPrev() {
    setCurrentIdx(i => Math.max(0, i - 1));
    setCorrection(null);
    setInterimText('');
  }

  const handleFinal = useCallback((text) => {
    setInterimText('');
    if (!currentAyah) return;
    const result = compareRecitation(text, currentAyah.arabic);
    setCorrection(result);
  }, [currentAyah]);

  const handleInterim = useCallback((text) => setInterimText(text), []);

  const { status, error, start, cancel } = useSpeechRecognition({ onFinal: handleFinal, onInterim: handleInterim });
  const isListening = status === 'listening';

  function toggleMic() {
    if (isListening) { cancel(); setInterimText(''); }
    else { setCorrection(null); setInterimText(''); start(); }
  }

  return (
    <div className="pt-14 flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className={`${showSidebar ? 'w-64' : 'w-0'} shrink-0 bg-[#0d1a10] border-r border-[#2d5a3d]/40 overflow-hidden transition-all duration-200`}>
        <SurahList basePath="/memorize" />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#2d5a3d]/30 shrink-0">
          <button onClick={() => setShowSidebar(s => !s)} className="text-gray-400 hover:text-white text-lg">☰</button>
          <span className="text-sm font-medium text-white">🧠 Memorize</span>
          <div className="flex-1" />
          {/* Level selector */}
          <div className="flex gap-1">
            {LEVELS.map(l => (
              <button
                key={l.id}
                onClick={() => setLevel(l.id)}
                className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                  level === l.id ? 'bg-emerald-600 text-white' : 'text-gray-500 hover:text-white border border-[#2d5a3d]/40'
                }`}
                title={l.desc}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {!surahId ? (
          <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center p-8">
            <div className="text-6xl">🧠</div>
            <h2 className="text-xl font-bold text-white">Memorization Mode</h2>
            <p className="text-gray-500 max-w-xs text-sm leading-relaxed">
              Select a surah, then choose a difficulty level. Words get hidden — tap blanks to peek or use your mic to check your memory.
            </p>
          </div>
        ) : (
          <>
            {/* Ayah area */}
            <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col items-center justify-center">
              {loading ? (
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              ) : currentAyah ? (
                <div className="w-full max-w-2xl flex flex-col gap-5">
                  {/* Nav */}
                  <div className="flex items-center justify-between">
                    <button onClick={goPrev} disabled={currentIdx === 0} className="text-gray-500 hover:text-white disabled:opacity-20 text-sm transition-colors">← Prev</button>
                    <span className="text-xs text-gray-500">{currentIdx + 1} / {ayahs.length}</span>
                    <button onClick={goNext} disabled={currentIdx === ayahs.length - 1} className="text-gray-500 hover:text-white disabled:opacity-20 text-sm transition-colors">Next →</button>
                  </div>

                  {/* Ayah card */}
                  <div className={`rounded-2xl p-7 border transition-all ${
                    correction
                      ? correction.every(w => w.status === 'correct')
                        ? 'bg-emerald-900/20 border-emerald-500/40'
                        : 'bg-[#1a1010] border-red-700/30'
                      : 'bg-[#152018] border-[#2d5a3d]/40'
                  }`}>
                    <MaskedAyah
                      arabic={currentAyah.arabic}
                      hiddenIndices={hiddenIndices}
                      revealed={revealed}
                      onReveal={reveal}
                    />
                    <p className="text-gray-500 text-sm mt-5 pt-4 border-t border-[#2d5a3d]/20 leading-relaxed">
                      {currentAyah.translation}
                    </p>
                  </div>

                  {/* Correction */}
                  {correction && (
                    <ScorePanel correction={correction} onNext={goNext} onRetry={() => { setCorrection(null); setInterimText(''); }} />
                  )}

                  {/* Helper buttons */}
                  {!correction && hiddenIndices.size > 0 && (
                    <button onClick={revealAll} className="text-xs text-gray-600 hover:text-gray-400 transition-colors text-center">
                      Reveal all words
                    </button>
                  )}
                </div>
              ) : null}
            </div>

            {/* Mic bar */}
            <div className="shrink-0 border-t border-[#2d5a3d]/40 bg-[#0a1410] px-6 py-4">
              <div className="max-w-2xl mx-auto flex flex-col items-center gap-2">
                {isListening && interimText && (
                  <div className="font-arabic text-lg text-emerald-200/70 text-center">{interimText}</div>
                )}
                <div className="relative flex items-center justify-center">
                  {isListening && (
                    <>
                      <div className="absolute w-16 h-16 rounded-full bg-red-500/20 pulse-ring" />
                      <div className="absolute w-20 h-20 rounded-full bg-red-500/10 pulse-ring" style={{ animationDelay: '0.5s' }} />
                    </>
                  )}
                  <button
                    onClick={toggleMic}
                    disabled={!currentAyah || status === 'processing'}
                    className={`relative w-12 h-12 rounded-full flex items-center justify-center text-lg transition-all disabled:opacity-40 ${
                      isListening ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'
                    }`}
                  >
                    {status === 'processing' ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : isListening ? '⏹' : '🎙️'}
                  </button>
                </div>
                <p className="text-xs text-gray-600">
                  {isListening ? 'Recite from memory — stops when you pause' : 'Tap mic to check your recitation'}
                </p>
                {error && <p className="text-xs text-red-400">{error}</p>}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
