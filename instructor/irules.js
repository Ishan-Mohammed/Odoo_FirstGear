/* Instructor rules: pure functions with plain messages. No store access here. */
export const OPEN = 360, CLOSE = 1200;           // lessons only 6 AM to 8 PM
export const CAR_MIN = 45, SCOOTER_MIN = 30;
export const inHours = (start, dur) => start >= OPEN && start + dur <= CLOSE;
export const overlap = (a, ad, b, bd) => a < b + bd && b < a + ad;
export const money = (n) => 'Rs ' + Math.round(n).toLocaleString('en-IN');
export const hrs = (h) => String(Math.round(h * 100) / 100);
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* rule 1: a late cancel keeps the learner's lesson used, and is never counted as taught */
export const taught = (l) => l.status === 'done' && l.attend !== 'noshow';
export const lateBadge = 'Late cancel · lesson used';
export const hoursTaught = (lessons) => lessons.filter(taught).reduce((s, l) => s + l.dur, 0) / 60;
export const pendingNotes = (lessons) => lessons.filter((l) => l.status === 'done' && !l.noteDone && l.attend !== 'noshow').length;

/* lesson chip: Done, Note pending, Next, Upcoming, Late cancel (rule 9 for the pending chip) */
export function chip(l, nextId) {
  if (l.status === 'late') return { key: 'late', label: 'Late cancel', icon: 'warn' };
  if (l.status === 'noshow' || l.attend === 'noshow') return { key: 'late', label: 'No-show · lesson used', icon: 'warn' };
  if (l.status === 'done') return l.noteDone ? { key: 'done', label: 'Done', icon: 'check' } : { key: 'pending', label: 'Note pending', icon: 'note' };
  if (l.coverWait) return { key: 'wait', label: 'Waiting for cover', icon: 'clock' };
  if (l.carWait) return { key: 'wait', label: 'Waiting for car', icon: 'clock' };
  if (l.id === nextId) return { key: 'next', label: 'Next', icon: 'flag' };
  return { key: 'up', label: 'Upcoming', icon: 'clock' };
}
export const startsIn = (start, now) => {
  const d = start - now; if (d <= 0) return 'Starting now';
  if (d < 60) return `Starts in ${d} min`;
  const h = Math.floor(d / 60), m = d % 60; return `Starts in ${h} h${m ? ' ' + m + ' min' : ''}`;
};
export const pulse = (start, now) => start - now > 0 && start - now < 15;

export const greeting = (now) => (now < 720 ? 'Good morning' : now < 1020 ? 'Good afternoon' : 'Good evening');
export const shiftLine = (shift, now) => (now < shift[0] ? `Your shift starts at ${t12(shift[0])}` : now >= shift[1] ? 'Your shift has ended' : `On shift until ${t12(shift[1])}`);
export const t12 = (m) => { const h = Math.floor(m / 60), mm = m % 60; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

/* rule 3: leave */
export const leaveMessage = (n) => `${plural(n, 'lesson')} will be moved to other instructors. Learners will be told.`;
export const onLeave = (instr, date) => (instr.leave || []).some((r) => date >= r[0] && date <= (r[1] || r[0]));
/* who can take this lesson: free, on shift for the whole lesson, not on leave. Women first for a learner who asked for one. */
export function pickCover({ lesson, learner, instrs, lessons, cars }) {
  const names = Object.keys(instrs).filter((id) => id !== lesson.instr);
  const ok = names.filter((id) => {
    const i = instrs[id];
    return lesson.start >= i.shift[0] && lesson.start + lesson.dur <= i.shift[1] && !onLeaveDay(i, lesson.date)
      && !lessons.some((x) => x.instr === id && x.date === lesson.date && x.status !== 'late' && overlap(x.start, x.dur, lesson.start, lesson.dur))
      && carFree(i.car, lesson, lessons, cars);
  });
  const women = new Set(['sunita', 'meera']);
  ok.sort((a, b) => (learner && learner.women ? (women.has(b) ? 1 : 0) - (women.has(a) ? 1 : 0) : 0) || a.localeCompare(b));
  return ok[0] || null;
}
const onLeaveDay = (i, date) => (i.leave || []).some((r) => (typeof r === 'string' ? r === date : date >= r[0] && date <= (r[1] || r[0])));
export const leaveDays = (i, date) => onLeaveDay(i, date);

/* rule 4: vehicle problem */
export const PROBLEMS = ["Won't start", 'Brakes', 'Tyre', 'Warning light', 'Other'];
export const problemBanner = (n) => `Office has been alerted. Your ${plural(n, 'remaining lesson')} will move to a free car.`;
export const movedMessage = (car, k) => `Moved to ${car} · ${plural(k, 'learner')} notified`;
export const waitMessage = 'Waiting for office to assign a car';
export function carFree(carId, lesson, lessons, cars) {
  if (!cars[carId] || cars[carId].status !== 'ok') return false;
  return !lessons.some((x) => x.id !== lesson.id && x.car === carId && x.date === lesson.date && x.status !== 'late' && !x.carWait && overlap(x.start, x.dur, lesson.start, lesson.dur));
}
export const pickCar = (lesson, lessons, cars) => Object.keys(cars).find((c) => carFree(c, lesson, lessons, cars)) || null;

/* rule 5: check-in */
export const checkinLine = (name, time) => `Driver today: ${name} · checked in ${time}`;

/* rule 6, 7, 8 tags */
export const newToYou = (prev) => `New to you · notes from ${prev} are shown below`;
export const womanTag = 'Prefers a woman instructor';
export const readyMsg = 'Marked ready · office will book the RTO test';
export const readyLabel = (l) => (l.ready >= 85 ? 'Ready' : l.ready >= 55 ? 'Almost' : 'Not yet');

/* lesson note: new skill % = round(old x 0.7 + rating x 20 x 0.3) */
export const newSkill = (old, rating) => Math.round(old * 0.7 + rating * 20 * 0.3);
export const avgSkills = (sk) => Math.round(sk.reduce((s, x) => s + x[1], 0) / Math.max(1, sk.length));
export const learnerSkillName = (n) => (n === 'Clutch control' ? 'Clutch' : n);
export const QUICK = ['Good progress', 'Needs more practice', 'Nervous today', 'Confident'];
