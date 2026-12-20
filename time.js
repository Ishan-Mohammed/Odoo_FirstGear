/* One clock for every notification. A moment is stored as a real instant (milliseconds, or the database's created_at)
 * and is always SHOWN in India time (Asia/Kolkata, IST), whatever time zone the viewer's device is set to.
 * Learner, instructor and office screens all use these two functions, so one booking reads the same everywhere. */
const IST = 'Asia/Kolkata';
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' });   // 2026-12-20
const clock = new Intl.DateTimeFormat('en-US', { timeZone: IST, hour: 'numeric', minute: '2-digit', hour12: true });      // 10:36 AM
const dayName = new Intl.DateTimeFormat('en-GB', { timeZone: IST, day: 'numeric', month: 'short' });                     // 20 Dec
const yearOf = new Intl.DateTimeFormat('en-GB', { timeZone: IST, year: 'numeric' });

/* "Today, 10:36 AM IST", "Yesterday, 4:05 PM IST", "19 Dec, 4:05 PM IST" (the year is added for another year). */
export function istStamp(at, now = Date.now()) {
  const t = typeof at === 'number' ? at : Date.parse(at);
  if (!isFinite(t)) return '';
  if (now - t >= 0 && now - t < 60000) return 'Just now';
  const k = dayKey.format(t), today = dayKey.format(now), yest = dayKey.format(now - 86400000);
  const time = clock.format(t) + ' IST';
  if (k === today) return `Today, ${time}`;
  if (k === yest) return `Yesterday, ${time}`;
  const y = yearOf.format(t);
  return `${dayName.format(t)}${y === yearOf.format(now) ? '' : ' ' + y}, ${time}`;
}
/* the text a notification shows: its real time when it has one, otherwise the label it was saved with */
export const whenOf = (n) => (n && n.at ? istStamp(n.at) : (n && n.when) || '');

/* demo data only: a label like "9:40 AM" or "Yesterday" on the demo day becomes a real instant, so it prints like every other time */
export function seedAt(day, label) {
  const base = Date.parse(day + 'T00:00:00+05:30'), m = /^(\d{1,2}):(\d{2}) (AM|PM)$/i.exec(label || '');
  if (m) return base + (((+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +m[2]) * 60000;
  return base - 86400000 + 18 * 3600000;
}
