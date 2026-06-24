const PERM_KEY = 'quranai_notif_enabled';
const TIME_KEY = 'quranai_notif_hour';

export function notificationsSupported() {
  return 'Notification' in window;
}

export function notificationsEnabled() {
  return localStorage.getItem(PERM_KEY) === 'true' && Notification.permission === 'granted';
}

export async function enableNotifications() {
  if (!notificationsSupported()) return false;
  const perm = await Notification.requestPermission();
  const granted = perm === 'granted';
  localStorage.setItem(PERM_KEY, String(granted));
  return granted;
}

export function disableNotifications() {
  localStorage.removeItem(PERM_KEY);
}

export function getReminderHour() {
  return Number(localStorage.getItem(TIME_KEY) ?? 20); // default 8pm
}

export function setReminderHour(hour) {
  localStorage.setItem(TIME_KEY, String(hour));
}

// Call once per app load. Schedules a reminder for today if user hasn't read yet.
export function scheduleReminder(hasReadToday) {
  if (!notificationsEnabled() || hasReadToday) return;
  const hour = getReminderHour();
  const now = new Date();
  const target = new Date();
  target.setHours(hour, 0, 0, 0);
  const delay = target - now;
  if (delay <= 0) return; // time already passed today
  setTimeout(() => {
    if (document.visibilityState === 'visible') return; // app open, no need
    new Notification("📖 Don't break your streak!", {
      body: "Open Quran AI and read today's ayahs to keep your streak alive.",
      icon: '/favicon.svg',
      tag: 'quranai-streak', // prevents duplicate notifications
    });
  }, delay);
}
