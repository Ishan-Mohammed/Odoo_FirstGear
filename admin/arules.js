/* Admin rules. Pure functions with plain messages. No screens, no storage. */
import { TODAY } from '../learner/seed.js';
import * as LR from '../learner/rules.js';
import * as R from '../instructor/irules.js';
import { GOV_FEE, EXTRA, WOMEN, INSTR_NAMES } from './adata.js';

export const inr = LR.inr;
export const dm = (d) => `${LR.dayNum(d)} ${LR.monthShort(d)}`;
export const first = (n) => n.split(' ')[0];
export const plural = R.plural;
export const t12 = R.t12;

/* rule 10: who can do what */
export const can = (kind, what) => {
  if (what === 'edit') return kind === 'office';                              // owner is view and share only
  if (['income', 'running-cost', 'instr-pay'].includes(what)) return kind === 'owner';   // staff never see money totals
  return true;
};
export const RESTRICTED = { title: 'Access restricted', text: 'This area is for the owner only.' };

/* rules 1 and 2: no double booking, 6 AM to 8 PM, 45 min car / 30 min scooter */
export const lessonMinutes = (vehicle) => (vehicle === 'scooter' ? LR.SCOOTER_MIN : LR.CAR_MIN);
const live = (x) => x.status !== 'late' && x.status !== 'refunded';
export function bookingProblem({ lessons, cars, instrs }, { instr, car, date, start, dur = LR.CAR_MIN, excludeId }) {
  if (!LR.inHours(start, dur)) return { kind: 'hours', msg: 'Lessons run from 6:00 AM to 8:00 PM. Pick a time in that window.' };
  const others = lessons.filter((x) => x.id !== excludeId && x.date === date && live(x));
  const cb = others.find((x) => x.car === car && R.overlap(x.start, x.dur, start, dur));
  if (cb) return { kind: 'car', msg: LR.carMessage(cb, car) };
  if (cars[car] && cars[car].status !== 'ok') return { kind: 'off', msg: `${cars[car].name} is off road. Pick another car.` };
  const ib = others.find((x) => x.instr === instr && R.overlap(x.start, x.dur, start, dur));
  if (ib) return { kind: 'instr', msg: `${first(INSTR_NAMES[instr])} is busy ${LR.fmtRange(ib.start, ib.dur)}. Pick another instructor or time.` };
  const ins = instrs[instr];
  if (ins && R.leaveDays(ins, date)) return { kind: 'leave', msg: `${first(INSTR_NAMES[instr])} is on leave that day. Pick another instructor.` };
  if (ins && (start < ins.shift[0] || start + dur > ins.shift[1])) return { kind: 'shift', msg: `${first(INSTR_NAMES[instr])} works ${t12(ins.shift[0])} to ${t12(ins.shift[1])}. Pick a time in that shift.` };
  return null;
}
/* instructors who can take this lesson now */
export const freeInstructors = (ctx, lesson, { womanOnly = false } = {}) => Object.keys(ctx.instrs)
  .filter((id) => id !== lesson.instr && (!womanOnly || WOMEN.includes(id)) && !bookingProblem(ctx, { instr: id, car: null, date: lesson.date, start: lesson.start, dur: lesson.dur, excludeId: lesson.id }));
/* rule 9 */
export function womanProblem(ctx, lesson) {
  if (freeInstructors(ctx, { ...lesson, instr: '' }, { womanOnly: true }).length) return null;
  for (let s = lesson.start + 15; s + lesson.dur <= LR.DAY_END; s += 15) {
    if (freeInstructors(ctx, { ...lesson, instr: '', start: s }, { womanOnly: true }).length) return `No woman instructor free at ${t12(lesson.start)}. Try ${t12(s)}.`;
  }
  return `No woman instructor free at ${t12(lesson.start)}. Try another day.`;
}

/* rule 3 */
export const lateBadge = R.lateBadge;
export const refundProblem = (reason) => (String(reason || '').trim().length >= 5 ? '' : 'Write an override reason (at least 5 letters) before refunding this lesson.');

/* rule 5: licence alerts */
export const llExpiry = (issue) => LR.addMonths(issue, 6);
export const expiryDays = (issue) => LR.diffDays(llExpiry(issue), TODAY);
export function licenceBadge(issue) {
  if (!issue) return null;
  const d = expiryDays(issue);
  if (d <= 0) return { kind: 'bad', text: 'Expired' };
  if (d < 7) return { kind: 'bad', text: `Expires in ${plural(d, 'day')}` };
  if (d < 30) return { kind: 'warn', text: `Expires in ${plural(d, 'day')}` };
  return null;
}
export const licenceDay = (issue) => (issue ? LR.diffDays(TODAY, issue) : null);

/* rule 4: test booking gate. Returns the first reason that blocks, in the order the school checks them. */
export function testGate(l) {
  if (!l.ll) return { ok: false, reason: l.stage === 'docs' || l.docs.some((d) => d !== 'ok') ? 'Verify documents to book your RTO test.' : "Learner's licence is not issued yet." };
  const dl = expiryDays(l.ll), age = licenceDay(l.ll);
  if (dl <= 0) return { ok: false, reason: "Learner's licence has expired. Apply for a new one." };
  if (age < 30) return { ok: false, reason: `Test unlocks on ${LR.fmtDate(LR.addDays(l.ll, 30))} · ${plural(30 - age, 'day')} to go` };
  if (l.due > 0) return { ok: false, reason: 'Pay the balance to book your RTO test.' };
  if (l.docs.some((d) => d !== 'ok')) return { ok: false, reason: 'Verify documents to book your RTO test.' };
  return { ok: true, warn: dl < 30 ? `Learner's licence expires in ${plural(dl, 'day')} (${dm(llExpiry(l.ll))}). Book before then.` : '' };
}

/* rule 6 */
export const planLine = (paid, due) => `${inr(paid)} paid · ${inr(due)} due before test booking`;
/* invoices: course fees include GST 18%. The Rs 200 RTO fee is a separate line with no GST. */
export function split(amount) { const base = Math.round(amount / 1.18); return { base, gst: amount - base }; }
export function invoiceLines(p) {
  const { base, gst } = split(p.amount); const lines = [[p.desc || 'School fee', base, 'fee'], ['GST 18%', gst, 'gst']];
  if (p.govt) lines.push(['Government fee · paid to RTO · no GST', GOV_FEE, 'govt']);
  return { lines, total: p.amount + (p.govt ? GOV_FEE : 0), base, gst };
}
export const GST_NOTE = 'Includes GST 18%';
export const extraMessage = (n) => `${plural(n, 'extra lesson')} at ${inr(EXTRA.base)} + ${inr(EXTRA.gst)} GST = ${inr(EXTRA.total)} each`;

/* rule 7 */
export const movedMessage = R.movedMessage;
export const waitMessage = R.waitMessage;
/* rule 8: a fine belongs to the driver who checked in to that car that day */
export function traceDriver(instrs, carId) {
  const e = Object.values(instrs).find((i) => i.checkin && i.checkin.car === carId);
  return e ? { name: e.name, time: e.checkin.time } : null;
}

/* readiness chips */
export const readyChip = (r) => ({ ready: ['ok', 'Ready'], almost: ['warn', 'Almost'], notyet: ['bad', 'Not yet'] }[r] || ['info', '—']);
export const readyOf = (n) => (n >= 85 ? 'ready' : n >= 60 ? 'almost' : 'notyet');
export const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const ago = (d) => (d === TODAY ? 'Today' : LR.fmtDay(d));
