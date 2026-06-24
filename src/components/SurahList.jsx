import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAllSurahs } from '../services/quranAPI';

export default function SurahList({ basePath = '/read' }) {
  const [surahs, setSurahs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { surahId } = useParams();

  useEffect(() => {
    getAllSurahs().then(data => {
      setSurahs(data);
      setLoading(false);
    });
  }, []);

  const filtered = surahs.filter(s =>
    s.englishName.toLowerCase().includes(search.toLowerCase()) ||
    s.name.includes(search) ||
    String(s.number).includes(search)
  );

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-[#2d5a3d]/50">
        <input
          type="text"
          placeholder="Search surah..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-[#1a2b1f] border border-[#2d5a3d]/50 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-emerald-500"
        />
      </div>
      <div className="overflow-y-auto flex-1">
        {loading ? (
          <div className="p-4 text-gray-500 text-sm text-center">Loading surahs...</div>
        ) : (
          filtered.map(s => (
            <button
              key={s.number}
              onClick={() => navigate(`${basePath}/${s.number}`)}
              className={`w-full text-left px-4 py-3 flex items-center gap-3 border-b border-[#2d5a3d]/20 hover:bg-[#1e3028] transition-colors ${
                String(s.number) === String(surahId) ? 'bg-emerald-900/40 border-l-2 border-l-emerald-500' : ''
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-[#1a2b1f] border border-[#2d5a3d]/50 flex items-center justify-center text-xs text-emerald-400 font-mono shrink-0">
                {s.number}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white truncate">{s.englishName}</div>
                <div className="text-xs text-gray-500">{s.englishNameTranslation} · {s.numberOfAyahs} ayahs</div>
              </div>
              <span className="font-arabic text-lg text-emerald-300/80">{s.name}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
