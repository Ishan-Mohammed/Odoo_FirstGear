/* The screens only call these functions. Later each one becomes a fetch() to the real backend. */
import { get, set, reset as resetStore } from './store.js';
import { TODAY, INSTRUCTORS } from './seed.js';
import * as R from './rules.js';
import { makeQuestions } from './questions.js';
import * as SYNC from '../sync.js';

const guard = () => { if (get().demo.fail) throw new Error('Network error'); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const warnToast = (m) => import('./ui.js').then((u) => u.toast(m, 'warn')).catch(() => {});   // the database said no: tell the learner on screen too
const stamp = (st, text) => st.notifications.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 5), text, when: '', at: Date.now(), read: false });

export function getHome() {
  guard(); const st = get(); const next = R.upcoming(st)[0] || null;
  const tomorrow = R.upcoming(st).find((l) => l.date === R.addDays(TODAY, 1));
  return { st, next, reminder: tomorrow || null, banner: R.expiryBanner(st), note: st.lessons.filter((l) => l.status === 'done').sort((a, b) => b.no - a.no)[0] };
}
export function getSlots(date, { instr, woman, car, excludeId }) {
  guard(); const st = get();
  const ids = woman ? R.womenIds() : [instr];
  return R.slotStarts().map((start) => ({ start, ...R.slotStatus(st, { date, start, instrIds: ids, carId: car, excludeId }) }));
}
export function bookLesson({ date, start, instr, car, pickup }) {
  guard(); const st = get();
  const why = R.bookingProblem(st, { date, start, instr, car });
  if (why) return { ok: false, msg: why };
  const extra = R.courseComplete(st), noCourse = R.notEnrolled(st);
  let lesson;
  set((s) => {
    lesson = { id: 'l' + Date.now(), no: null, date, start, dur: R.CAR_MIN, instr, car, pickup, status: 'upcoming', deducted: !extra && !noCourse };
    s.lessons.push(lesson);
    if (extra) {
      const n = s.invoices.length + 2041;
      s.invoices.push({ id: 'INV-' + n, date: TODAY, base: R.EXTRA_BASE, gst: R.EXTRA_GST, amount: R.EXTRA_TOTAL, status: 'due', kind: 'extra', desc: 'Extra lesson' });
    } else if (!noCourse) s.left = Math.max(0, s.left - 1);   // no course yet: nothing is deducted, the office adds it to the course on enrolment
    // a real account gets this notification from the database (saved, with the exact booking time); the demo learner keeps it here
    if (!s.realFor) stamp(s, `${noCourse ? 'Your first lesson is booked' : 'Lesson booked'}: ${R.fmtDay(date)} ${date.slice(0, 4)}, ${R.fmtRange(start, R.CAR_MIN)} · ${R.carLabel(car)} with ${R.instrOf(instr).name} · Status: Confirmed`);
  });
  SYNC.pushLessonBooked(lesson, (msg) => set((s) => {   // the database said no (for example, someone else took the slot): undo here
    const i = s.lessons.findIndex((x) => x.id === lesson.id); if (i >= 0) s.lessons.splice(i, 1);
    if (!extra && !noCourse) s.left = Math.min(R.maxLeft(s), s.left + 1);
    stamp(s, msg); warnToast(msg);
  }));
  return { ok: true, lesson, extra };
}
export function cancelLesson(id) {
  guard(); const st = get(); const l = st.lessons.find((x) => x.id === id); if (!l || l.status !== 'upcoming') return { ok: false };
  const info = R.cancelInfo(l), before = { status: l.status, left: st.left };
  set((s) => {
    const x = s.lessons.find((y) => y.id === id);
    if (info.late) { x.status = 'late'; if (!x.deducted) s.left = Math.max(0, s.left - 1); x.deducted = true; }   // used for good: the count stays down and the slot stays booked
    else { x.status = 'cancelled'; if (x.deducted) s.left = Math.min(Math.max(R.maxLeft(s), s.left), s.left + 1); }   // free cancel gives the lesson back
    stamp(s, info.late ? 'Late cancel · lesson used' : 'Lesson cancelled. Your lesson is back');
  });
  SYNC.pushLessonChanged(get().lessons.find((y) => y.id === id), (msg) => set((s) => {   // the database said no: undo here
    const x = s.lessons.find((y) => y.id === id); if (x) x.status = before.status; s.left = before.left; stamp(s, msg); warnToast(msg);
  }));
  return { ok: true, late: info.late };
}
export function moveLesson(id, { date, start }) {
  guard(); const st = get(); const l = st.lessons.find((x) => x.id === id); if (!l) return { ok: false, msg: 'Lesson not found.' };
  if (l.status !== 'upcoming') return { ok: false, msg: 'Only an upcoming lesson can be moved.' };
  const car = R.pickCar(st, { date, start, car: l.car, excludeId: id });
  if (!car) return { ok: false, msg: 'No car is free at that time. Pick another time.' };
  const why = R.bookingProblem(st, { date, start, instr: l.instr, car, excludeId: id });
  if (why) return { ok: false, msg: why };
  const info = R.cancelInfo(l), old = { date: l.date, start: l.start, car: l.car, status: l.status }, usedId = info.late ? 'l' + Date.now() + 'm' : null;
  set((s) => {
    const x = s.lessons.find((y) => y.id === id);
    if (info.late) {                                   // a late move uses up one lesson and the old slot stays booked
      s.lessons.push({ id: usedId, no: null, date: old.date, start: old.start, dur: x.dur, instr: x.instr, car: old.car, pickup: x.pickup, status: 'late', deducted: true });
      s.left = Math.max(0, s.left - 1);
    }
    x.date = date; x.start = start; x.car = car;
    stamp(s, `Lesson moved to ${R.relDay(date)}, ${R.fmtMin(start)}`);
  });
  const moved = get().lessons.find((y) => y.id === id), usedRow = usedId && get().lessons.find((y) => y.id === usedId);
  SYNC.pushLessonMoved(moved, usedRow, (msg) => set((s) => {   // the database said no: put everything back
    const x = s.lessons.find((y) => y.id === id); if (x) { x.date = old.date; x.start = old.start; x.car = old.car; }
    if (usedId) { const i = s.lessons.findIndex((y) => y.id === usedId); if (i >= 0) s.lessons.splice(i, 1); s.left = Math.min(R.maxLeft(s), s.left + 1); }
    stamp(s, msg); warnToast(msg);
  }));
  return { ok: true, late: info.late };
}
export function getProgress() {
  guard(); const st = get();
  const done = st.lessons.filter((l) => l.status === 'done').sort((a, b) => b.no - a.no);
  const history = st.lessons.filter((l) => l.status === 'late' || l.status === 'cancelled').sort((a, b) => (a.date < b.date ? 1 : -1));
  const weak = [...st.skills].sort((a, b) => a[1] - b[1]).slice(0, 2).map((s) => s[0].toLowerCase());
  return { st, last5: done.slice(0, 5), history, weak };
}
export const getQuestions = () => { guard(); return makeQuestions(20); };
export function submitAttempt(score) {
  guard(); set((s) => { s.practice.attempts += 1; if (s.practice.best == null || score > s.practice.best) s.practice.best = score; stamp(s, `Practice test: you scored ${score}/20`); });
  return get().practice;
}
export function getBills() { guard(); const st = get(); return { st, plan: R.planBar(st), due: R.balanceDue(st) }; }
export function payBalance() {
  guard(); const method = 'UPI'; const owed = R.balanceDue(get());
  SYNC.pushLearnerPaid(owed);
  set((s) => { s.invoices.forEach((i) => { if (i.status === 'due') { i.status = 'paid'; i.method = method; i.paidOn = TODAY; } }); stamp(s, 'Payment received. Thank you'); });
  return { ok: true };
}
export function getJourney() { guard(); return get(); }
export function uploadDocument(id) {     // demo learner only: a pretend upload
  guard(); set((s) => { const d = s.docs.find((x) => x.id === id); if (d && d.status !== 'verified') d.status = 'uploaded'; stamp(s, 'Document uploaded. We will check it soon'); });
}
export async function uploadDocumentFile(id, file) {     // real account: the file goes to the database storage
  guard(); const r = await SYNC.uploadDoc(id, file); if (!r.ok) return r;
  set((s) => { const d = s.docs.find((x) => x.id === id); if (d) { d.status = 'uploaded'; d.file = r.name; } stamp(s, r.replaced ? 'Document replaced. The school office will check the new file' : 'Document uploaded. The school office will check it soon'); });
  return r;
}
export function setPickup(v) { guard(); set((s) => { s.learner.pickup = v; s.learner.area = v + ', Pune'; }); }
export function setUsual(id) { guard(); set((s) => { s.learner.usual = id; }); }
export function readNotifications() { set((s) => s.notifications.forEach((n) => { n.read = true; })); if (get().realFor) SYNC.pushNotifsRead(); }
export function bookTest() {
  guard(); const st = get(); const g = R.testGate(st);
  if (g.locked) return { ok: false, msg: g.dateLock ? g.dateText : g.balText };
  const date = R.addDays(TODAY, 3);
  set((s) => { s.journey.testBooked = true; s.journey.testDate = date; stamp(s, `RTO test booked for ${R.fmtDate(date)}`); });
  return { ok: true, date };
}
export function rateExperience(stars, comment) { set((s) => { s.journey.rated = true; s.journey.rating = stars; s.journey.comment = comment; }); }

/* ----- demo controls ----- */
export function setLicenceDay(n) { set((s) => { s.licence.issue = R.addDays(TODAY, -n); if (s.journey.stage !== 'wait') s.journey.stage = 'wait'; s.journey.changed = null; }); }
export function setStage(stage) { set((s) => { if (R.daysToUnlock(s) > 0) s.licence.issue = R.addDays(TODAY, -30); s.journey.stage = stage; s.journey.changed = stage; if (stage === 'passed') s.journey.result = 'pass'; if (stage === 'failed') s.journey.result = 'fail'; }); }
export function demoScenario(name) {
  set((s) => {
    s.journey.changed = null;
    if (name === 'complete') { s.left = 0; }
    if (name === 'expiring') { s.licence.issue = R.addMonths(R.addDays(TODAY, 20), -6); s.journey.stage = 'wait'; }
    if (name === 'paid') { s.invoices.forEach((i) => { if (i.status === 'due') { i.status = 'paid'; i.method = 'UPI'; i.paidOn = TODAY; } }); }
    if (name === 'pass') { s.licence.issue = R.addDays(TODAY, -31); s.invoices.forEach((i) => { i.status = 'paid'; }); s.journey.stage = 'passed'; s.journey.result = 'pass'; s.journey.changed = 'passed'; }
    if (name === 'fail') { s.licence.issue = R.addDays(TODAY, -31); s.invoices.forEach((i) => { i.status = 'paid'; }); s.journey.stage = 'failed'; s.journey.result = 'fail'; s.journey.changed = 'failed'; }
  });
}
export const setFail = (v) => set((s) => { s.demo.fail = !!v; });
export const resetDemo = () => resetStore();
export const instructors = () => INSTRUCTORS;
export const snapshot = () => clone(get());

export const clearChanged = () => set((s) => { s.journey.changed = null; });
