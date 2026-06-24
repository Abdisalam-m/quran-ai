import { useEffect, useState } from 'react';
import { getPrayerTimes, getLocationName, getNextPrayer, formatCountdown } from '../services/prayerAPI';

const PRAYER_ICONS = { Fajr: '🌅', Sunrise: '☀️', Dhuhr: '🌞', Asr: '🌤', Maghrib: '🌆', Isha: '🌙' };
const SHOW_PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export default function PrayerPage() {
  const [timings, setTimings] = useState(null);
  const [location, setLocation] = useState('');
  const [next, setNext] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | error | done
  const [errorMsg, setErrorMsg] = useState('');
  const [countdown, setCountdown] = useState('');

  function fetchTimes(lat, lon) {
    setStatus('loading');
    Promise.all([
      getPrayerTimes(lat, lon),
      getLocationName(lat, lon),
    ]).then(([data, locName]) => {
      setTimings(data.timings);
      setLocation(locName);
      const n = getNextPrayer(data.timings);
      setNext(n);
      setStatus('done');
    }).catch(() => {
      setErrorMsg('Failed to load prayer times. Please try again.');
      setStatus('error');
    });
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    navigator.geolocation.getCurrentPosition(
      pos => fetchTimes(pos.coords.latitude, pos.coords.longitude),
      () => { setErrorMsg('Location access denied. Please allow location to see prayer times.'); setStatus('error'); }
    );
  }

  // Live countdown timer
  useEffect(() => {
    if (!next) return;
    const tick = () => {
      const n = getNextPrayer(timings);
      setNext(n);
      setCountdown(formatCountdown(n.inMinutes));
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, [timings]);

  return (
    <div className="min-h-screen pt-14 pb-8 bg-[#0f1a14]">
      <div className="max-w-md mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-1">🕌 Prayer Times</h1>
        <p className="text-gray-500 text-sm mb-8">Accurate times based on your location</p>

        {status === 'idle' && (
          <div className="flex flex-col items-center gap-5 py-16 text-center">
            <div className="text-6xl">📍</div>
            <p className="text-gray-400 text-sm max-w-xs">
              Allow location access to get accurate prayer times for your city.
            </p>
            <button
              onClick={requestLocation}
              className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-full transition-colors"
            >
              Get My Prayer Times
            </button>
          </div>
        )}

        {status === 'loading' && (
          <div className="flex flex-col items-center gap-4 py-20">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-500 text-sm">Getting your location…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <p className="text-red-400 text-sm">{errorMsg}</p>
            <button
              onClick={requestLocation}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-sm rounded-full transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {status === 'done' && timings && next && (
          <>
            {/* Location */}
            <div className="flex items-center gap-2 mb-5">
              <span className="text-emerald-400 text-sm">📍</span>
              <span className="text-gray-300 text-sm">{location}</span>
              <button onClick={requestLocation} className="ml-auto text-xs text-gray-600 hover:text-gray-400">Refresh</button>
            </div>

            {/* Next prayer card */}
            <div className="bg-emerald-900/30 border border-emerald-600/40 rounded-2xl p-5 mb-6 text-center">
              <p className="text-gray-400 text-xs mb-1">Next Prayer</p>
              <div className="text-4xl mb-1">{PRAYER_ICONS[next.name] ?? '🕌'}</div>
              <h2 className="text-white text-2xl font-bold">{next.name}</h2>
              <p className="text-emerald-300 text-3xl font-mono mt-1">{next.time}</p>
              <p className="text-gray-500 text-sm mt-2">in {countdown}</p>
            </div>

            {/* All prayers */}
            <div className="bg-[#152018] border border-[#2d5a3d]/40 rounded-2xl overflow-hidden divide-y divide-[#2d5a3d]/20">
              {SHOW_PRAYERS.map(name => {
                const isNext = next.name === name;
                return (
                  <div
                    key={name}
                    className={`flex items-center justify-between px-5 py-4 ${isNext ? 'bg-emerald-900/20' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{PRAYER_ICONS[name]}</span>
                      <span className={`font-medium text-sm ${isNext ? 'text-emerald-300' : 'text-gray-300'}`}>
                        {name}
                      </span>
                      {isNext && <span className="text-xs bg-emerald-700 text-white px-2 py-0.5 rounded-full">Next</span>}
                    </div>
                    <span className={`font-mono text-sm ${isNext ? 'text-emerald-400 font-bold' : 'text-gray-400'}`}>
                      {timings[name]}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-center text-xs text-gray-700 mt-4">
              Times calculated using Islamic Society of North America (ISNA) method
            </p>
          </>
        )}
      </div>
    </div>
  );
}
