import { useNavigate } from 'react-router-dom';
import { useBookmarks } from '../hooks/useBookmarks';

function timeAgo(ts) {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function BookmarksPage() {
  const { bookmarks, toggle, clear } = useBookmarks();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pt-14 pb-8 bg-[#0f1a14]">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">🔖 Bookmarks</h1>
            <p className="text-gray-500 text-sm mt-0.5">{bookmarks.length} saved ayahs</p>
          </div>
          {bookmarks.length > 0 && (
            <button
              onClick={() => { if (confirm('Clear all bookmarks?')) clear(); }}
              className="text-xs text-red-500 hover:text-red-400 border border-red-900/50 px-3 py-1.5 rounded-lg transition-colors"
            >
              Clear all
            </button>
          )}
        </div>

        {bookmarks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div className="text-5xl opacity-20">🔖</div>
            <p className="text-gray-600 text-sm max-w-xs">
              No bookmarks yet. While reading, tap ☆ on any ayah to save it here.
            </p>
            <button
              onClick={() => navigate('/read')}
              className="mt-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-sm rounded-full transition-colors"
            >
              Go to Reader →
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookmarks.map(ayah => (
              <div
                key={ayah.number}
                className="bg-[#152018] border border-[#2d5a3d]/40 rounded-2xl p-5 group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#1a2b1f] border border-[#2d5a3d]/60 flex items-center justify-center text-xs text-emerald-400 font-mono">
                      {ayah.numberInSurah}
                    </span>
                    <span className="text-xs text-gray-500">{timeAgo(ayah.savedAt)}</span>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => navigate(`/read/${ayah.surahId}`)}
                      className="text-xs text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded-lg hover:bg-emerald-900/30 transition-colors"
                    >
                      Read →
                    </button>
                    <button
                      onClick={() => toggle(ayah)}
                      className="text-xs text-red-500 hover:text-red-400 px-2 py-1 rounded-lg hover:bg-red-900/20 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <p className="font-arabic text-right text-2xl leading-loose text-[#f0e6c8] mb-3">
                  {ayah.arabic}
                </p>
                <p className="text-gray-500 text-xs leading-relaxed border-t border-[#2d5a3d]/20 pt-3">
                  {ayah.translation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
