/* Every business rule as a pure function that returns a plain message. No DOM in this file. */
import { NOW_MS, TODAY, OTHERS, INSTRUCTORS, CARS } from './seed.js';

export const DAY_START = 360, DAY_END = 1200, CAR_MIN = 45, SCOOTER_MIN = 30, FREE_CANCEL_H = 3, STEP = 30;
export const EXTRA_BASE = 450, EXTRA_GST = 81, EXTRA_TOTAL = 531;

/* ---------- formatting ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const inr = (n) => 'Rs ' + Math.round(n).toLocaleString('en-IN');
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
export function addMonths(d, n) {
  const [y, m, dd] = d.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(dd, last))).toISOString().slice(0, 10);
}
const F = (o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o });
const asDate = (d) => new Date(d + 'T00:00:00Z');
export const fmtDate = (d) => F({ day: 'numeric', month: 'short', year: 'numeric' }).format(asDate(d));
export const fmtDay = (d) => F({ weekday: 'short', day: 'numeric', month: 'short' }).format(asDate(d)).replace(',', '');
export const weekday3 = (d) => F({ weekday: 'short' }).format(asDate(d));
export const dayNum = (d) => String(+d.slice(8));
export const monthShort = (d) => F({ month: 'short' }).format(asDate(d));
export function fmtMin(m) { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), ap = h >= 12 ? 'PM' : 'AM'; return `${h % 12 || 12}:${pad(m % 60)} ${ap}`; }
export function fmtRange(s, dur) {
  const a = fmtMin(s), b = fmtMin(s + dur);
  return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} to ${b}` : `${a} to ${b}`;
}
export const relDay = (d) => (d === TODAY ? 'Today' : d === addDays(TODAY, 1) ? 'Tomorrow' : fmtDay(d));
export const first = (name) => name.split(' ')[0];
export const startTs = (l) => Date.parse(l.date + 'T00:00:00+05:30') + l.start * 60000;
export const instrOf = (id) => INSTRUCTORS.find((i) => i.id === id);
export const carOf = (id) => CARS.find((c) => c.id === id);
export const carLabel = (id) => { const c = carOf(id); return c ? (c.kind === 'scooter' ? `${c.name} (${c.plate})` : `${c.name} (${c.model})`) : ''; };
export const vehicleKind = (st) => (st && st.learner && st.learner.vehicle === 'scooter' ? 'scooter' : 'car');
/* a vehicle can be booked when the school has not removed it and it is not off the road (both come from the database) */
export const usable = (c) => !!c && c.active !== false && !c.off;
export const myVehicles = (st) => CARS.filter((c) => c.kind === vehicleKind(st) && usable(c));

/* ---------- rule 1: lesson hours ---------- */
export const inHours = (start, dur) => start >= DAY_START && start + dur <= DAY_END;
export const slotStarts = (dur = CAR_MIN) => { const a = []; for (let s = DAY_START; s + dur <= DAY_END; s += STEP) a.push(s); return a; };
export const isPast = (date, start) => Date.parse(date + 'T00:00:00+05:30') + start * 60000 <= NOW_MS;

/* ---------- rule 2: no double booking ---------- */
const ov = (a, al, b, bl) => a < b + bl && b < a + al;
export const upcoming = (st) => st.lessons.filter((l) => l.status === 'upcoming').sort((a, b) => startTs(a) - startTs(b));
/* a lesson that is booked, done, or late-cancelled (used) keeps its slot: nobody can book it again */
const HOLDS = ['upcoming', 'late', 'done', 'noshow'];
export function blocksOn(st, date, excludeId) {
  const mine = st.lessons.filter((l) => HOLDS.includes(l.status) && l.date === date && l.id !== excludeId).map((l) => ({ ...l, mine: true }));
  return [...OTHERS.filter((o) => o.date === date), ...mine];
}
const instrBusy = (blocks, instr, s, d) => blocks.find((b) => b.instr === instr && ov(s, d, b.start, b.dur));
const carBusy = (blocks, car, s, d) => blocks.find((b) => b.car === car && ov(s, d, b.start, b.dur));
const learnerBusy = (st, date, s, d, excludeId) => st.lessons.find((l) => HOLDS.includes(l.status) && l.date === date && l.id !== excludeId && ov(s, d, l.start, l.dur));
export const carMessage = (b, car) => `${carOf(car).name} is already booked ${fmtRange(b.start, b.dur)}. Pick another car or time.`;
export const takenMessage = (instrId) => `Taken · ${first(instrOf(instrId).name)} is busy`;

/* state of one slot chip. instrIds = instructors the learner would accept for this slot. */
export function slotStatus(st, { date, start, instrIds, carId = 'auto', excludeId, dur = CAR_MIN }) {
  if (isPast(date, start)) return { state: 'past', reason: 'Passed' };
  if (!inHours(start, dur)) return { state: 'out', reason: 'Outside 6 AM to 8 PM' };
  const lb = learnerBusy(st, date, start, dur, excludeId);
  if (lb) return { state: 'mine', reason: lb.status === 'late' ? 'Late cancel · counts as booked' : 'Your lesson' };
  const blocks = blocksOn(st, date, excludeId);
  const free = instrIds.filter((id) => !instrBusy(blocks, id, start, dur));
  if (!free.length) return { state: 'taken', reason: instrIds.length === 1 ? takenMessage(instrIds[0]) : 'Taken · no woman instructor free' };
  let car = carId;
  if (carId === 'auto') {
    const kind = vehicleKind(st), c = CARS.find((x) => x.kind === kind && usable(x) && !carBusy(blocks, x.id, start, dur));
    if (!c) return { state: 'taken', reason: 'Taken · no car free' };
    car = c.id;
  }
  return { state: 'free', instr: free[0], freeInstr: free, car, carClash: carId === 'auto' ? null : carBusy(blocks, carId, start, dur) || null };
}

/* ---------- rule 6: woman instructor ---------- */
export const womenIds = () => INSTRUCTORS.filter((i) => i.w && i.active !== false).map((i) => i.id);
export const activeInstructors = () => INSTRUCTORS.filter((i) => i.active !== false);
export function nextFreeTime(st, { date, start, instrIds, carId = 'auto', excludeId }) {
  for (const s of slotStarts()) if (s > start) { const r = slotStatus(st, { date, start: s, instrIds, carId, excludeId }); if (r.state === 'free') return s; }
  return null;
}
export function womanMessage(st, { date, start, excludeId }) {
  const ids = womenIds();
  if (slotStatus(st, { date, start, instrIds: ids, excludeId }).state === 'free') return '';
  const nx = nextFreeTime(st, { date, start, instrIds: ids, excludeId });
  return `No woman instructor free at ${fmtMin(start)}.` + (nx != null ? ` Try ${fmtMin(nx)}.` : ' Try another day.');
}

/* one message for a booking attempt ('' = fine) */
export function bookingProblem(st, { date, start, instr, car, excludeId }) {
  if (!inHours(start, CAR_MIN)) return 'Lessons run 6:00 AM to 8:00 PM and must end by 8 PM.';
  if (isPast(date, start)) return 'That time has already passed. Pick a later slot.';
  const lb = learnerBusy(st, date, start, CAR_MIN, excludeId);
  if (lb) return lb.status === 'late' ? 'That slot counts as booked because you cancelled it late. Pick another time.' : 'You already have a lesson at that time.';
  const blocks = blocksOn(st, date, excludeId);
  if (instrBusy(blocks, instr, start, CAR_MIN)) return takenMessage(instr);
  const b = carBusy(blocks, car, start, CAR_MIN);
  if (b) return carMessage(b, car);
  return '';
}

/* the car to use for a move: keep the same car if it is free, else any free car of the learner's kind */
export function pickCar(st, { date, start, car, excludeId }) {
  const blocks = blocksOn(st, date, excludeId);
  if (car && car !== 'auto' && usable(carOf(car) || {}) && !carBusy(blocks, car, start, CAR_MIN)) return car;
  const kind = vehicleKind(st), c = CARS.find((x) => x.kind === kind && usable(x) && !carBusy(blocks, x.id, start, CAR_MIN));
  return c ? c.id : null;
}

/* ---------- rule 3: cancel or move ---------- */
export function freeCancelClosedAt(l) {
  const m = l.start - FREE_CANCEL_H * 60;
  return m >= 0 ? fmtMin(m) : `${fmtDay(addDays(l.date, -1))}, ${fmtMin(m + 1440)}`;
}
export function cancelInfo(l) {
  const late = startTs(l) - NOW_MS < FREE_CANCEL_H * 3600000;
  const closedAt = freeCancelClosedAt(l);
  return {
    late, closedAt,
    cancelText: late ? `Cancelling now will use up this lesson. Free cancellation closed at ${closedAt}.` : `Free cancellation until ${closedAt}. You get this lesson back.`,
    moveText: late ? `Moving now will use up one lesson. Free changes closed at ${closedAt}.` : `Free to move until ${closedAt}.`,
  };
}
export const doneCount = (st) => st.lessons.filter((l) => l.status === 'done').length;
export const usedCount = (st) => st.lessons.filter((l) => l.status === 'done' || l.status === 'late' || l.status === 'noshow').length;
export const maxLeft = (st) => st.learner.total - usedCount(st);   // done and late-cancelled lessons are used for good   // lessons left can never be more than this

/* ---------- rule 5: course complete ---------- */
export const courseComplete = (st) => !notEnrolled(st) && st.left <= 0;   // only an enrolled learner can run out of lessons
export const extraStrip = () => `Course complete · extra lessons are ${inr(EXTRA_BASE)} each (+${inr(EXTRA_GST)} GST)`;
export const extraConfirm = () => `${inr(EXTRA_TOTAL)} will be charged`;

/* ---------- rules 7, 8, 9: licence and test ---------- */
export const licenceDays = (st) => diffDays(TODAY, st.licence.issue);
export const testUnlockDate = (st) => addDays(st.licence.issue, 30);
/* a real account with no course yet, and no learner's licence yet: show what is true, not demo numbers */
export const notEnrolled = (st) => !!st.realFor && !(st.learner && st.learner.courseId);
export const noLicenceYet = (st) => !!(st.licence && st.licence.none);
export const daysToUnlock = (st) => Math.max(0, 30 - licenceDays(st));
export const licenceExpiry = (st) => addMonths(st.licence.issue, 6);
export const expiryDaysLeft = (st) => diffDays(licenceExpiry(st), TODAY);
export function expiryBanner(st) {
  const n = expiryDaysLeft(st);
  if (n >= 30) return null;
  const text = n < 0 ? `Learner's licence expired on ${fmtDate(licenceExpiry(st))}. Renew it before booking a test.` : `Learner's licence expires in ${n} days (${fmtDate(licenceExpiry(st))}). Book your test before then.`;
  return { level: n < 7 ? 'danger' : 'warn', text };
}
export const balanceDue = (st) => st.invoices.filter((i) => i.status === 'due').reduce((a, i) => a + i.amount, 0);
export function testGate(st) {
  const n = daysToUnlock(st);
  const dateLock = n > 0;
  const bal = balanceDue(st) > 0;
  return {
    locked: dateLock || bal, dateLock, bal,
    dateText: dateLock ? `Test unlocks on ${fmtDate(testUnlockDate(st))} · ${n} days to go` : '',
    tip: "RTO needs 30 days after your learner's licence.",
    balText: bal ? 'Pay the balance to book your RTO test.' : '',
  };
}
export const planBar = (st) => {
  const course = st.invoices.filter((i) => i.kind === 'course');
  const paid = course.filter((i) => i.status === 'paid').reduce((a, i) => a + i.amount, 0);
  const due = course.filter((i) => i.status === 'due').reduce((a, i) => a + i.amount, 0);
  const total = paid + due;
  return { paid, due, total, pct: total ? Math.round((paid / total) * 100) : 0, text: `${inr(paid)} paid · ${inr(due)} due before test booking` };
};

/* ---------- practice test verdict ---------- */
export const PASS_MARK = 12;
export const verdict = (score) => (score >= 16 ? { level: 'ok', text: 'Ready for the real test' } : score >= PASS_MARK ? { level: 'warn', text: 'Almost there' } : { level: 'bad', text: 'Not yet. Practise more' });

/* ---------- journey ---------- */
export const STOPS = ['Documents', "Learner's licence", '30-day wait', 'Test', 'Result'];
export function currentStop(st) {
  if (st.licence && st.licence.none) return st.licence.step || 0;
  const g = st.journey;
  if (g.stage === 'passed') return 4;
  if (g.stage === 'failed') return 3;   // back to the Test stop for the retake
  if (g.stage === 'testday') return 3;
  return daysToUnlock(st) > 0 ? 2 : 3;
}
export const greeting = () => 'Good morning';
