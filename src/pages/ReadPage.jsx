import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SurahList from '../components/SurahList';
import AudioPlayer from '../components/AudioPlayer';
import { getSurahWithTranslation, getTafsir, TRANSLATIONS } from '../services/quranAPI';
import { useBookmarks } from '../hooks/useBookmarks';
import { useReadingProgress } from '../hooks/useReadingProgress';
import { useReadingPrefs, VIEW_MODES, FONT_SIZES } from '../hooks/useReadingPrefs';
import { useStreak } from '../hooks/useStreak';

const TRANS_KEY = 'quranai_translation';

// ── Tafsir Drawer ─────────────────────────────────────────────────────────────
function TafsirDrawer({ ayah, surahId, onClose }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getTafsir(surahId, ayah.numberInSurah)
      .then(t => { setText(t); setLoading(false); })
      .catch(() => { setText('Tafsir unavailable.'); setLoading(false); });
  }, [ayah, surahId]);

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative bg-[#0d1a10] border-t border-[#2d5a3d]/60 rounded-t-3xl w-full max-w-2xl max-h-[75vh] flex flex-col shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-[#2d5a3d] rounded-full" />
        </div>
        <div className="px-5 pb-3 border-b border-[#2d5a3d]/30">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-bold text-sm">📖 Tafsir Ibn Kathir</h3>
            <button onClick={onClose} className="text-gray-500 hover:text-white text-lg">✕</button>
          </div>
          <p className="font-arabic text-right text-xl leading-loose text-emerald-200/80 mt-2">
            {ayah.arabic}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <p className="text-gray-300 text-sm leading-7">{text}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Prefs Panel ───────────────────────────────────────────────────────────────
function PrefsPanel({ prefs, onUpdate, onClose }) {
  return (
    <div className="absolute right-0 top-full mt-1 z-50 bg-[#0d1a10] border border-[#2d5a3d]/60 rounded-2xl shadow-2xl p-4 w-72" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-white font-semibold text-sm">Reading Preferences</span>
        <button onClick={onClose} className="text-gray-600 hover:text-white">✕</button>
      </div>

      {/* View mode */}
      <div className="mb-4">
        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Display</p>
        <div className="flex flex-col gap-1.5">
          {VIEW_MODES.map(m => (
            <button
              key={m.id}
              onClick={() => onUpdate('viewMode', m.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors text-left ${
                prefs.viewMode === m.id
                  ? 'bg-emerald-700 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-[#1a2b1f]'
              }`}
            >
              <span>{m.icon}</span>
              <span>{m.label}</span>
              {prefs.viewMode === m.id && <span className="ml-auto text-xs">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Font size */}
      <div>
        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Arabic Font Size</p>
        <div className="grid grid-cols-4 gap-1.5">
          {Object.entries(FONT_SIZES).map(([id, cfg]) => (
            <button
              key={id}
              onClick={() => onUpdate('fontSize', id)}
              className={`py-1.5 rounded-xl text-xs font-medium transition-colors ${
                prefs.fontSize === id
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#1a2b1f] text-gray-400 hover:text-white'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>
        <p className="font-arabic text-right mt-3 text-emerald-300/60 transition-all" style={{ fontSize: { md: '18px', lg: '22px', xl: '28px', '2xl': '34px' }[prefs.fontSize] }}>
          بِسْمِ اللهِ
        </p>
      </div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ msg }) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-70 bg-emerald-700 text-white text-xs px-4 py-2 rounded-full shadow-lg pointer-events-none">
      {msg}
    </div>
  );
}

function shareAyah(ayah, surahName, showToast) {
  const text = `${ayah.arabic}\n\n"${ayah.translation}"\n\n— ${surahName} · Ayah ${ayah.numberInSurah}`;
  if (navigator.share) {
    navigator.share({ title: 'Quran Ayah', text });
  } else {
    navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!'));
  }
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ReadPage() {
  const { surahId } = useParams();
  const navigate = useNavigate();
  const [ayahs, setAyahs] = useState([]);
  const [surahName, setSurahName] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showSidebar, setShowSidebar] = useState(true);
  const [showPrefs, setShowPrefs] = useState(false);
  const [translation, setTranslation] = useState(
    () => localStorage.getItem(TRANS_KEY) ?? 'en.sahih'
  );
  const [tafsirAyah, setTafsirAyah] = useState(null);
  const [toast, setToast] = useState('');
  const ayahRefs = useRef([]);
  const { toggle, isBookmarked } = useBookmarks();
  const progress = useReadingProgress();
  const { prefs, update: updatePref } = useReadingPrefs();
  const { markRead } = useStreak();

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  useEffect(() => {
    if (!surahId) return;
    setLoading(true);
    setAyahs([]);
    getSurahWithTranslation(Number(surahId), translation).then(data => {
      setAyahs(data);
      setLoading(false);
      markRead(); // count today's reading for streak
      const saved = progress.get(surahId);
      if (saved) setActiveIdx(saved.ayahIdx);
    });
  }, [surahId, translation]);

  useEffect(() => {
    ayahRefs.current[activeIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIdx]);

  useEffect(() => {
    if (surahId && ayahs.length) progress.save(surahId, activeIdx);
  }, [activeIdx, surahId]);

  function changeTranslation(id) {
    setTranslation(id);
    localStorage.setItem(TRANS_KEY, id);
  }

  const arabicSize = FONT_SIZES[prefs.fontSize]?.arabic ?? 'text-3xl';
  const showArabic = prefs.viewMode !== 'translation';
  const showTranslation = prefs.viewMode !== 'arabic';

  return (
    <div className="pt-13 pb-20 flex h-screen overflow-hidden" onClick={() => showPrefs && setShowPrefs(false)}>
      {/* Sidebar */}
      <div className={`${showSidebar ? 'w-64' : 'w-0'} shrink-0 bg-[#0d1a10] border-r border-[#2d5a3d]/40 overflow-hidden transition-all duration-200`}>
        <SurahList basePath="/read" />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[#2d5a3d]/30 shrink-0 bg-[#0a1410]">
          <button onClick={() => setShowSidebar(s => !s)} className="text-gray-400 hover:text-white text-lg p-1">☰</button>

          {surahId && (
            <>
              <span className="text-sm text-gray-400 hidden sm:block font-medium">{surahName || `Surah ${surahId}`}</span>
              <div className="flex-1" />
              <select
                value={translation}
                onChange={e => changeTranslation(e.target.value)}
                className="bg-[#152018] border border-[#2d5a3d]/50 text-xs text-gray-300 rounded-lg px-2 py-1.5 outline-none focus:border-emerald-500"
              >
                {TRANSLATIONS.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>

              {/* Prefs button */}
              <div className="relative">
                <button
                  onClick={e => { e.stopPropagation(); setShowPrefs(s => !s); }}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${
                    showPrefs ? 'bg-emerald-700 border-emerald-600 text-white' : 'bg-[#152018] border-[#2d5a3d]/50 text-gray-300 hover:text-white'
                  }`}
                >
                  ⚙️ <span className="hidden sm:inline">Preferences</span>
                </button>
                {showPrefs && (
                  <PrefsPanel prefs={prefs} onUpdate={updatePref} onClose={() => setShowPrefs(false)} />
                )}
              </div>

              <button onClick={() => navigate(`/memorize/${surahId}`)} className="text-xs bg-[#1a2b1f] border border-[#2d5a3d]/50 text-gray-300 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors hidden sm:block">
                🧠
              </button>
              <button onClick={() => navigate('/voice')} className="text-xs bg-[#1a2b1f] border border-[#2d5a3d]/50 text-gray-300 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors hidden sm:block">
                🎙️
              </button>
            </>
          )}
        </div>

        {/* Ayah list */}
        <div className="flex-1 overflow-y-auto px-4 md:px-10 py-6">
          {!surahId && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4">
              <div className="font-arabic text-5xl text-emerald-300/30">القرآن الكريم</div>
              <p className="text-gray-600 text-sm">Select a surah to begin reading</p>
            </div>
          )}

          {loading && (
            <div className="flex justify-center py-20">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {!loading && ayahs.length > 0 && (
            <div className="max-w-2xl mx-auto space-y-4">
              {surahId !== '9' && showArabic && (
                <div className="text-center py-4">
                  <div className="font-arabic text-3xl text-emerald-300/60">
                    بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
                  </div>
                </div>
              )}

              {ayahs.map((ayah, idx) => {
                const bookmarked = isBookmarked(ayah.number);
                const active = activeIdx === idx;
                return (
                  <div
                    key={ayah.numberInSurah}
                    ref={el => (ayahRefs.current[idx] = el)}
                    onClick={() => setActiveIdx(idx)}
                    className={`rounded-2xl p-5 border cursor-pointer transition-all ${
                      active
                        ? 'bg-emerald-900/25 border-emerald-500/50 shadow-lg shadow-emerald-900/10'
                        : 'bg-[#152018] border-[#2d5a3d]/30 hover:border-[#2d5a3d]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono ${
                        active ? 'bg-emerald-600 text-white' : 'bg-[#1a2b1f] border border-[#2d5a3d]/50 text-emerald-400'
                      }`}>
                        {ayah.numberInSurah}
                      </span>
                      <div className="flex gap-1">
                        <button onClick={e => { e.stopPropagation(); toggle({ ...ayah, surahId }); showToast(bookmarked ? 'Removed' : 'Bookmarked!'); }}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm transition-colors hover:bg-[#1a2b1f] ${bookmarked ? 'text-yellow-400' : 'text-gray-600 hover:text-gray-300'}`}>
                          {bookmarked ? '🔖' : '☆'}
                        </button>
                        <button onClick={e => { e.stopPropagation(); setTafsirAyah(ayah); }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-sm text-gray-600 hover:text-gray-300 hover:bg-[#1a2b1f] transition-colors">
                          📖
                        </button>
                        <button onClick={e => { e.stopPropagation(); shareAyah(ayah, surahName, showToast); }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-sm text-gray-600 hover:text-gray-300 hover:bg-[#1a2b1f] transition-colors">
                          ↗
                        </button>
                      </div>
                    </div>

                    {showArabic && (
                      <p className={`font-arabic text-right leading-loose text-[#f0e6c8] ${arabicSize} ${showTranslation ? 'mb-3' : ''}`}>
                        {ayah.arabic}
                      </p>
                    )}

                    {showTranslation && (
                      <p className={`text-gray-400 text-sm leading-relaxed ${showArabic ? 'border-t border-[#2d5a3d]/20 pt-3' : ''}`}>
                        {ayah.translation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {surahId && ayahs.length > 0 && (
        <AudioPlayer ayahs={ayahs} surahNumber={Number(surahId)} currentAyahIndex={activeIdx} onAyahChange={setActiveIdx} />
      )}

      {tafsirAyah && (
        <TafsirDrawer ayah={tafsirAyah} surahId={Number(surahId)} onClose={() => setTafsirAyah(null)} />
      )}

      {toast && <Toast msg={toast} />}
    </div>
  );
}
