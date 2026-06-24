import { useEffect, useRef, useState } from 'react';
import { getAudioUrl, RECITERS } from '../services/quranAPI';

export default function AudioPlayer({ ayahs, surahNumber, currentAyahIndex, onAyahChange }) {
  const [playing, setPlaying] = useState(false);
  const [reciter, setReciter] = useState('ar.alafasy');
  const [currentIdx, setCurrentIdx] = useState(currentAyahIndex ?? 0);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    if (currentAyahIndex !== undefined) setCurrentIdx(currentAyahIndex);
  }, [currentAyahIndex]);

  useEffect(() => {
    if (!ayahs || !ayahs[currentIdx]) return;
    const audio = audioRef.current;
    const url = getAudioUrl(ayahs[currentIdx].number, reciter);
    audio.src = url;
    audio.load();
    if (playing) audio.play().catch(() => {});
  }, [currentIdx, reciter, ayahs]);

  useEffect(() => {
    const audio = audioRef.current;
    const onEnded = () => {
      const next = currentIdx + 1;
      if (ayahs && next < ayahs.length) {
        setCurrentIdx(next);
        onAyahChange?.(next);
      } else {
        setPlaying(false);
      }
    };
    const onTimeUpdate = () => {
      if (audio.duration) setProgress((audio.currentTime / audio.duration) * 100);
    };
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('timeupdate', onTimeUpdate);
    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [currentIdx, ayahs, onAyahChange]);

  function togglePlay() {
    const audio = audioRef.current;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().catch(() => {});
      setPlaying(true);
    }
  }

  function prev() {
    const idx = Math.max(0, currentIdx - 1);
    setCurrentIdx(idx);
    onAyahChange?.(idx);
  }

  function next() {
    if (!ayahs) return;
    const idx = Math.min(ayahs.length - 1, currentIdx + 1);
    setCurrentIdx(idx);
    onAyahChange?.(idx);
  }

  const currentAyah = ayahs?.[currentIdx];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#0a1410]/95 backdrop-blur border-t border-[#2d5a3d]/50 px-4 py-3 z-40">
      <audio ref={audioRef} />
      <div className="max-w-7xl mx-auto flex items-center gap-4">
        <div className="flex-1 min-w-0">
          {currentAyah && (
            <div className="text-xs text-gray-400 truncate">
              Ayah {currentAyah.numberInSurah} · {currentAyah.translation?.slice(0, 60)}...
            </div>
          )}
          <div className="mt-1 h-1 bg-[#1a2b1f] rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button onClick={prev} className="text-gray-400 hover:text-white transition-colors" title="Previous ayah">
            ⏮
          </button>
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center text-white text-lg transition-colors"
          >
            {playing ? '⏸' : '▶'}
          </button>
          <button onClick={next} className="text-gray-400 hover:text-white transition-colors" title="Next ayah">
            ⏭
          </button>
        </div>

        <select
          value={reciter}
          onChange={e => setReciter(e.target.value)}
          className="bg-[#1a2b1f] border border-[#2d5a3d]/50 text-sm text-gray-300 rounded-lg px-2 py-1 outline-none focus:border-emerald-500 shrink-0"
        >
          {RECITERS.map(r => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
