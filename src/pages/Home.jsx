import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getDailyAyah } from '../services/quranAPI';
import { useStreak } from '../hooks/useStreak';
import {
  notificationsSupported,
  notificationsEnabled,
  enableNotifications,
  disableNotifications,
  scheduleReminder,
  getReminderHour,
  setReminderHour,
} from '../services/notificationService';

const features = [
  { icon: '📖', title: 'Mushaf Reader',  desc: 'Full Quran with translations, bookmarks, tafsir & custom font size.', to: '/read',         cta: 'Start Reading' },
  { icon: '🧠', title: 'Memorize',       desc: 'Progressive word-hiding across 4 difficulty levels.',                  to: '/memorize',     cta: 'Start Memorizing' },
  { icon: '🎙️', title: 'Voice Search',  desc: 'Recite any ayah — detected & graded automatically.',                  to: '/voice',        cta: 'Try Reciting' },
  { icon: '🔍', title: 'Search',         desc: 'Search in Arabic or English across all 6,236 ayahs.',                 to: '/search-quran', cta: 'Search Now' },
  { icon: '🕌', title: 'Prayer Times',   desc: 'Accurate daily prayer times based on your location.',                  to: '/prayer',       cta: 'View Times' },
  { icon: '🤖', title: 'AI Assistant',   desc: 'Ask anything about the Quran, Tafsir, or Islamic topics.',            to: '/chat',         cta: 'Ask AI' },
];

function shareAyah(ayah) {
  const text = `${ayah.arabic}\n\n"${ayah.translation}"\n\n— ${ayah.surahName} (${ayah.numberInSurah})`;
  if (navigator.share) navigator.share({ title: 'Daily Ayah', text });
  else navigator.clipboard.writeText(text).then(() => alert('Copied!'));
}

// ── Streak card ───────────────────────────────────────────────────────────────
function StreakCard({ streak, hasReadToday }) {
  const [notifOn, setNotifOn] = useState(notificationsEnabled);
  const [hour, setHour] = useState(getReminderHour);
  const [showTimePicker, setShowTimePicker] = useState(false);

  async function toggleNotif() {
    if (notifOn) {
      disableNotifications();
      setNotifOn(false);
    } else {
      const granted = await enableNotifications();
      setNotifOn(granted);
      if (granted) scheduleReminder(false);
    }
  }

  function handleHourChange(h) {
    setHour(h);
    setReminderHour(h);
  }

  const current = streak.current ?? 0;
  const longest = streak.longest ?? 0;

  return (
    <div className="max-w-2xl mx-auto px-4 mb-8">
      <div className={`rounded-2xl p-5 border ${hasReadToday ? 'bg-orange-900/20 border-orange-600/40' : 'bg-[#152018] border-[#2d5a3d]/40'}`}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-orange-400 leading-none">🔥 {current}</div>
              <div className="text-xs text-gray-500 mt-1">day streak</div>
            </div>
            <div className="w-px h-10 bg-[#2d5a3d]/40" />
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-300">{longest}</div>
              <div className="text-xs text-gray-500 mt-1">best streak</div>
            </div>
            {hasReadToday && (
              <span className="text-xs bg-emerald-800/50 border border-emerald-600/40 text-emerald-400 px-2.5 py-1 rounded-full">
                ✓ Read today
              </span>
            )}
            {!hasReadToday && current > 0 && (
              <span className="text-xs bg-red-900/30 border border-red-700/30 text-red-400 px-2.5 py-1 rounded-full">
                ⚠️ Read today to keep streak!
              </span>
            )}
          </div>

          {/* Notification toggle */}
          {notificationsSupported() && (
            <div className="flex flex-col items-end gap-1">
              <button
                onClick={toggleNotif}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  notifOn
                    ? 'bg-emerald-800/50 border-emerald-600/50 text-emerald-300'
                    : 'border-[#2d5a3d]/50 text-gray-500 hover:text-white'
                }`}
              >
                🔔 {notifOn ? 'Reminder ON' : 'Enable Reminder'}
              </button>
              {notifOn && (
                <button
                  onClick={() => setShowTimePicker(s => !s)}
                  className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
                >
                  ⏰ {hour}:00 reminder
                </button>
              )}
              {notifOn && showTimePicker && (
                <div className="absolute mt-16 right-4 bg-[#0d1a10] border border-[#2d5a3d]/60 rounded-xl p-3 shadow-xl z-10">
                  <p className="text-xs text-gray-400 mb-2">Reminder time</p>
                  <div className="flex flex-wrap gap-1">
                    {[6,8,10,12,14,16,18,20,21,22].map(h => (
                      <button
                        key={h}
                        onClick={() => { handleHourChange(h); setShowTimePicker(false); }}
                        className={`text-xs px-2 py-1 rounded-lg ${hour === h ? 'bg-emerald-600 text-white' : 'bg-[#1a2b1f] text-gray-400 hover:text-white'}`}
                      >
                        {h}:00
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {!hasReadToday && (
          <Link
            to="/read"
            className="mt-4 block w-full text-center py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            Read Now to Keep Streak →
          </Link>
        )}
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Home() {
  const [daily, setDaily] = useState(null);
  const navigate = useNavigate();
  const { streak, hasReadToday } = useStreak();

  useEffect(() => {
    getDailyAyah().then(setDaily).catch(() => {});
    // Schedule reminder on app open
    if (notificationsEnabled()) scheduleReminder(hasReadToday);
  }, []);

  return (
    <div className="min-h-screen pt-14 pb-12">
      {/* Hero */}
      <div className="flex flex-col items-center text-center px-4 py-12">
        <div className="text-5xl mb-4">☽</div>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-3 leading-tight">
          Your Personal <span className="text-emerald-400">Quran AI</span>
        </h1>
        <p className="text-gray-400 text-base max-w-lg mb-8">
          Read, memorize, recite, search and learn the Quran — completely free.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link to="/read" className="px-7 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-full transition-colors text-sm">
            Start Reading
          </Link>
          <Link to="/voice" className="px-7 py-2.5 bg-[#1a2b1f] hover:bg-[#1e3028] text-emerald-400 border border-[#2d5a3d] font-semibold rounded-full transition-colors text-sm">
            Try Voice Mode
          </Link>
        </div>
      </div>

      {/* Streak */}
      <StreakCard streak={streak} hasReadToday={hasReadToday} />

      {/* Daily Ayah */}
      {daily && (
        <div className="max-w-2xl mx-auto px-4 mb-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-xs text-emerald-400 font-semibold uppercase tracking-widest">Ayah of the Day</span>
          </div>
          <div className="bg-[#152018] border border-[#2d5a3d]/50 rounded-2xl p-6">
            <p className="font-arabic text-right text-3xl leading-loose text-[#f0e6c8] mb-4">{daily.arabic}</p>
            <p className="text-gray-400 text-sm leading-relaxed border-t border-[#2d5a3d]/30 pt-3 mb-3">{daily.translation}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-500 font-medium">{daily.surahName} · Ayah {daily.numberInSurah}</span>
              <div className="flex gap-2">
                <button onClick={() => shareAyah(daily)} className="text-xs text-gray-500 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors">↗ Share</button>
                <button onClick={() => navigate(`/read/${daily.surahNumber}`)} className="text-xs text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded-lg hover:bg-emerald-900/30 transition-colors">Read Surah →</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bismillah */}
      <div className="font-arabic text-3xl text-emerald-300/30 text-center mb-10 px-4">
        بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto px-4">
        {features.map(f => (
          <Link key={f.title} to={f.to} className="bg-[#152018] border border-[#2d5a3d]/40 rounded-2xl p-5 hover:border-emerald-500/60 hover:bg-[#1a2b1f] transition-all group">
            <div className="text-3xl mb-2">{f.icon}</div>
            <h2 className="text-white font-bold text-base mb-1">{f.title}</h2>
            <p className="text-gray-500 text-xs mb-3 leading-relaxed">{f.desc}</p>
            <span className="text-emerald-400 text-xs font-medium group-hover:underline">{f.cta} →</span>
          </Link>
        ))}
      </div>

      <p className="mt-10 text-xs text-gray-700 text-center">
        Quran text &amp; audio from alquran.cloud · Free · No account required
      </p>
    </div>
  );
}
