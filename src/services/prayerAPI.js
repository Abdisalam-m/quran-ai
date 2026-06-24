const BASE = 'https://api.aladhan.com/v1';

export const PRAYER_NAMES = {
  Fajr: 'Fajr',
  Sunrise: 'Sunrise',
  Dhuhr: 'Dhuhr',
  Asr: 'Asr',
  Maghrib: 'Maghrib',
  Isha: 'Isha',
};

export async function getPrayerTimes(lat, lon) {
  const now = new Date();
  const day   = now.getDate();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();
  const res = await fetch(
    `${BASE}/timings/${day}-${month}-${year}?latitude=${lat}&longitude=${lon}&method=2`
  );
  const data = await res.json();
  return data.data;
}

export async function getLocationName(lat, lon) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
    );
    const data = await res.json();
    const parts = data.display_name?.split(',') ?? [];
    return parts.slice(0, 2).join(', ');
  } catch {
    return 'Your Location';
  }
}

export function getNextPrayer(timings) {
  const keys = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const key of keys) {
    const [h, m] = timings[key].split(':').map(Number);
    const prayerMinutes = h * 60 + m;
    if (prayerMinutes > nowMinutes) {
      const diff = prayerMinutes - nowMinutes;
      return { name: key, time: timings[key], inMinutes: diff };
    }
  }
  // All prayers passed — next is Fajr tomorrow
  const [h, m] = timings['Fajr'].split(':').map(Number);
  const fajrTomorrow = (24 * 60 - nowMinutes) + h * 60 + m;
  return { name: 'Fajr', time: timings['Fajr'], inMinutes: fajrTomorrow };
}

export function formatCountdown(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
