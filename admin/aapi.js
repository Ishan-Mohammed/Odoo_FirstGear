/* Everything the office and owner screens call. Reads merge the admin, school and learner stores; writes keep them in sync.
   Later each function becomes a fetch(). Owner is view only: every write calls guardEdit(). */
import * as A from './adata.js';
import * as S from '../instructor/data.js';
import * as LS from '../learner/store.js';
import * as IA from '../instructor/iapi.js';
import * as R from '../instructor/irules.js';
import * as LR from '../learner/rules.js';
import * as AR from './arules.js';
import { TODAY } from '../learner/seed.js';
import * as SYNC from '../sync.js';
import { COURSES, GOV_FEE, EXTRA, INSTR_NAMES, INACTIVE, OWNER } from './adata.js';

export const NOW = A.NOW_MIN;
const failOn = () => sessionStorage.getItem('fg_afail') === '1';
export const setFail = (on) => sessionStorage.setItem('fg_afail', on ? '1' : '0');
export const failing = failOn;
const guard = () => { if (failOn()) throw new Error('Network error'); };
export const me = () => { try { const s = JSON.parse(localStorage.getItem('fg_session')); return s && s.role === 'admin' ? s : null; } catch (e) { return null; } };
export const kind = () => (me() || {}).kind;
const guardEdit = () => { if (!AR.can(kind(), 'edit')) throw new Error('The owner area is view only.'); };
export const inr = AR.inr;
const addDays = LR.addDays;
const iname = (id) => INSTR_NAMES[id] || id;
const adminNote = (kindN, text) => A.set((a) => { a.notifs.unshift({ id: 'a' + (++a.seq), kind: kindN, text, when: '', at: Date.now(), read: false }); });
const instrNote = (iid, text) => IA.notifyInstr(iid, text);

/* ---------- learners: one merged record each ---------- */
function merge(r) {
  const ss = S.get(), ls = LS.get(), course = COURSES.find((c) => c.id === r.course), sl = ss.learners.find((x) => x.id === r.id);
  const o = { ...r, courseName: course.name, total: course.lessons, done: r.done || 0, ready: r.ready || 0, notes: r.notes || [], lessonsLeft: null, skills: [] };
  if (r.id === 'aarav') {
    const paid = ls.invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
    Object.assign(o, { done: LR.doneCount(ls), total: ls.learner.total, ready: ls.ready, skills: ls.skills, ll: ls.licence.issue, paid, fee: ls.learner.fee, phone: ls.learner.phone, instr: ls.learner.usual,
      docs: ['aadhaar', 'address', 'photos'].map((k) => ({ verified: 'ok', uploaded: 'up', pending: 'pend' }[ls.docs.find((d) => d.id === k).status])), lessonsLeft: ls.left });
    if (ls.journey.testBooked) { o.stage = 'booked'; o.test = { date: ls.journey.testDate, time: 540, ready: AR.readyOf(ls.ready) }; }
    if (ls.journey.result === 'passed') o.stage = 'passed'; if (ls.journey.result === 'failed') o.stage = 'failed';
    o.late = ls.lessons.filter((x) => x.status === 'late').length;
  } else {
    if (sl) Object.assign(o, { done: sl.done, ready: sl.ready, instr: sl.instr, notes: sl.notes, skills: sl.skills, women: sl.women || r.women });
    const mine = IA.allLessons().filter((x) => x.learner === r.id);      // same rule as the learner's own screen: done + late-cancelled + booked lessons are used
    o.late = mine.filter((x) => x.status === 'late').length;
    o.lessonsLeft = Math.max(0, o.total - o.done - o.late - mine.filter((x) => x.status === 'upcoming').length);
  }
  o.due = Math.max(0, o.fee - o.paid + (o.extra || 0));
  o.ready = o.ready || 0;
  return o;
}
export function roster() { guard(); return A.get().roster.map(merge); }
export const learnerById = (id) => { const r = A.get().roster.find((x) => x.id === id); return r ? merge(r) : null; };
export const practiceCar = (l) => {
  if (l.id === 'aarav') return 'car3';
  const m = {}; IA.allLessons().filter((x) => x.learner === l.id).forEach((x) => { m[x.car] = (m[x.car] || 0) + 1; });
  return Object.keys(m).sort((a, b) => m[b] - m[a])[0] || l.car;
};
export function lessonHistory(id) {
  const out = [];
  if (id === 'aarav') LS.get().lessons.forEach((l) => out.push({ id: l.id, date: l.date, start: l.start, instr: l.instr, car: l.car, status: l.status, no: l.no, note: l.note, stars: l.stars }));
  else {
    const l0 = learnerById(id); (l0.notes || []).forEach((n) => out.push({ id: n.id, date: n.date, start: 480, instr: n.instr, car: '', status: 'done', no: n.no, note: n.text, stars: n.stars }));
    IA.allLessons().filter((x) => x.learner === id).forEach((x) => out.push({ id: x.id, date: x.date, start: x.start, instr: x.instr, car: x.car, status: x.status, no: null, note: '' }));
  }
  return out.sort((a, b) => (a.date === b.date ? b.start - a.start : a.date < b.date ? 1 : -1));
}
export const notesOf = (id) => (id === 'aarav' ? lessonHistory(id).filter((x) => x.note).map((x) => ({ id: x.id, no: x.no, date: x.date, instr: x.instr, text: x.note, stars: x.stars || 3 })) : (learnerById(id).notes || []).map((n) => ({ ...n }))).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.no || 0) - (a.no || 0)));
export const paymentsOf = (id) => A.get().payments.filter((p) => p.learner === id);
export function search(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  return roster().filter((l) => l.name.toLowerCase().includes(q) || l.phone.replace(/\s/g, '').includes(q.replace(/\s/g, ''))).slice(0, 6);
}

/* ---------- money ---------- */
export function dues() {
  const rows = roster().filter((l) => l.due > 0).sort((a, b) => b.due - a.due || a.name.localeCompare(b.name));
  const others = OWNER.dues - 47250;   // 13 learners who are not in the 20 shown
  const total = rows.reduce((s, l) => s + l.due, 0) + others;
  return { rows, shown: rows.slice(0, 10), othersAmount: others, othersCount: OWNER.duesCount - 10, total, count: rows.length + (OWNER.duesCount - 10) };
}
export const allPayments = () => A.get().payments.slice();
export const paymentsToday = () => A.get().payments.filter((p) => p.date === TODAY);
export const collectedToday = () => ({ amount: paymentsToday().reduce((s, p) => s + p.amount, 0), count: paymentsToday().length, govt: paymentsToday().filter((p) => p.govt).length * GOV_FEE });
export function recordPayment({ learner, amount, method }) {
  guardEdit(); guard();
  const l = learnerById(learner); if (!l) return { ok: false, msg: 'Pick a learner first.' };
  amount = Math.round(+amount);
  if (!(amount > 0)) return { ok: false, msg: 'Enter an amount above Rs 0.' };
  if (amount > l.due) return { ok: false, msg: `That is more than the balance of ${inr(l.due)}.` };
  const left = l.due - amount, rec = { id: '', amount, left };
  A.set((a) => {
    const x = a.roster.find((r) => r.id === learner); x.paid += amount; x.extra = Math.max(0, (x.extra || 0) - Math.max(0, amount - (l.fee - l.paid)));
    rec.id = 'p' + Date.now().toString(36) + (++a.seq);
    a.payments.unshift({ id: rec.id, date: TODAY, learner, amount, method, course: l.course, desc: `${l.courseName}, ${left === 0 ? 'balance' : 'part payment'}`, inv: 'INV-' + (2060 + a.seq) });
  });
  { const pr = A.get().payments.find((p) => p.id === rec.id), rr = A.get().roster.find((r) => r.id === learner); if (pr) SYNC.pushPayment(pr, rr.paid); }
  if (learner === 'aarav') LS.set((s) => {
    let rest = amount;
    s.invoices.filter((i) => i.status === 'due').forEach((i) => {
      if (rest >= i.amount) { i.status = 'paid'; i.method = method; i.paidOn = TODAY; rest -= i.amount; }
      else if (rest > 0) { const sp = AR.split(i.amount - rest); s.invoices.push({ id: 'INV-' + (2070 + s.invoices.length), date: TODAY, ...AR.split(rest), amount: rest, status: 'paid', method, paidOn: TODAY, kind: 'course', desc: 'Part payment recorded by the office' }); i.amount -= rest; i.base = sp.base; i.gst = sp.gst; rest = 0; }
    });
    s.notifications.unshift({ id: 'n' + Date.now(), text: `Payment of ${inr(amount)} received by the office (${method}). Thank you`, when: '', at: Date.now(), read: false });
  });
  return { ok: true, ...rec, learner: l, method };
}
export const invoiceOf = (pid) => { const p = A.get().payments.find((x) => x.id === pid); return p ? { p, learner: learnerById(p.learner), ...AR.invoiceLines(p) } : null; };
export const sendReminder = (learner) => { guardEdit(); A.set((a) => { a.sentReminders.push(learner); }); if (learner === 'aarav') IA.notifyAarav('Reminder from the office: your balance is due before test booking'); return true; };

/* ---------- licence tracker ---------- */
export function tracker() {
  const rs = roster();
  const counts = Object.fromEntries(A.STAGES.map(([k]) => [k, rs.filter((l) => l.stage === k).length]));
  return { rows: rs, counts };
}
export const testsNextWeek = () => roster().filter((l) => l.test && l.test.date > TODAY && l.test.date <= addDays(TODAY, 7) && l.stage === 'booked').sort((a, b) => (a.test.date < b.test.date ? -1 : 1));
export function bookTest(id, date, time = 540) {
  guardEdit(); guard();
  const l = learnerById(id), g = AR.testGate(l);
  if (l.stage === 'booked') return { ok: false, msg: `Test already booked for ${LR.fmtDate(l.test.date)}.` };
  if (!g.ok) return { ok: false, msg: g.reason };
  if (date <= TODAY) return { ok: false, msg: 'Pick a test date after today.' };
  A.set((a) => { const x = a.roster.find((r) => r.id === id); x.stage = 'booked'; x.test = { date, time, ready: AR.readyOf(l.ready) }; });
  SYNC.pushLearnerStage(id);
  if (id === 'aarav') LS.set((s) => { s.journey.testBooked = true; s.journey.testDate = date; s.notifications.unshift({ id: 'n' + Date.now(), text: `RTO test booked for ${LR.fmtDate(date)}`, when: '', at: Date.now(), read: false }); });
  return { ok: true, warn: g.warn };
}
export function markResult(id, res) {
  guardEdit(); guard(); const l = learnerById(id);
  if (!l.test) return { ok: false, msg: 'There is no test booked for this learner.' };
  if (res === 'passed') {
    A.set((a) => { const x = a.roster.find((r) => r.id === id); x.stage = 'passed'; x.passedOn = TODAY; });
    SYNC.pushLearnerStage(id);
    if (id === 'aarav') LS.set((s) => { s.journey.result = 'passed'; s.journey.stage = 'passed'; });
    return { ok: true, msg: `${l.name} passed. Review request and next-course offer sent.` };
  }
  const retest = '2027-01-24', add = EXTRA.total * 2;
  A.set((a) => { const x = a.roster.find((r) => r.id === id); x.stage = 'failed'; x.extra = (x.extra || 0) + add; x.test = { date: retest, time: 540, ready: 'almost' }; x.retest = retest; });
  SYNC.pushLearnerStage(id);
  if (id === 'aarav') LS.set((s) => { s.journey.result = 'failed'; s.journey.stage = 'failed'; s.left += 2; });
  return { ok: true, msg: `${AR.extraMessage(2)} added. New test date ${LR.fmtDate(retest)}.`, retest, add };
}
export function markDoc(id, idx, status) {
  guardEdit(); guard();
  if (id === 'aarav') LS.set((s) => { const d = s.docs[idx]; if (d) d.status = status === 'ok' ? 'verified' : status === 'up' ? 'uploaded' : 'pending'; });
  else A.set((a) => { const x = a.roster.find((r) => r.id === id); x.docs[idx] = status; if (x.docs.every((d) => d === 'ok') && x.stage === 'docs') x.stage = 'applied'; });
  if (id !== 'aarav') { SYNC.pushDocStatus(id, SYNC.DOC_ORDER[idx], status === 'ok' ? 'verified' : 'pending'); SYNC.pushLearnerStage(id); }
  return true;
}

/* ---------- enquiries ---------- */
export const enquiries = () => { guard(); return A.get().enquiries; };
export function addEnquiry(f) {
  guardEdit(); guard();
  if (!f.name || !f.name.trim()) return { ok: false, msg: 'Enter the name.' };
  if (!/^\d[\d\s]{8,}$/.test((f.phone || '').trim())) return { ok: false, msg: 'Enter a 10 digit phone number.' };
  let id; A.set((a) => { id = 'q' + Date.now().toString(36) + (++a.seq); a.enquiries.unshift({ id, col: 'new', name: f.name.trim(), phone: f.phone.trim(), area: f.area || 'Kothrud', vehicle: f.vehicle || 'car', source: f.source || 'call', ll: !!f.ll, pickup: f.pickup || '', notes: f.notes || '', trial: null, women: !!f.women }); });
  SYNC.pushEnquiry(A.get().enquiries.find((e) => e.id === id));
  if (f.trialDate) { const r = bookTrial(id, f.trialDate, f.trialTime); if (!r.ok) return { ok: true, id, trialMsg: r.msg }; }
  return { ok: true, id };
}
export function moveEnquiry(id, col) {
  guardEdit(); guard(); const q = A.get().enquiries.find((x) => x.id === id); if (!q || q.col === col) return { ok: true };
  if (col === 'trialbooked' && !q.trial) return { ok: false, msg: 'Pick a trial date and time first. Use "Book trial".', needTrial: true };
  A.set((a) => { const x = a.enquiries.find((e) => e.id === id); x.col = col; if (col === 'enrolled' && !x.learner) x.pendingEnrol = true; });
  SYNC.pushEnquiryMoved(id, col);
  return { ok: true, enrol: col === 'enrolled' && !q.learner };
}
export function bookTrial(id, date, time) {
  guardEdit(); guard(); const q = A.get().enquiries.find((x) => x.id === id);
  const start = typeof time === 'number' ? time : (+String(time || '8:00').split(':')[0]) * 60 + (+String(time || '8:00').split(':')[1] || 0);
  const dur = AR.lessonMinutes(q.vehicle); const ctx = tctx();
  if (!date || date <= TODAY) return { ok: false, msg: 'Pick a trial day after today.' };
  const order = (q.women ? ['sunita', 'meera', ...AR.WOMEN.filter((w) => !['sunita', 'meera'].includes(w)), 'ramesh'] : Object.keys(S.get().instrs).filter((i) => i !== 'anil')).filter((i) => !INACTIVE.has(i));
  let pick = null, msg = '';
  for (const iid of order) {
    const car = q.vehicle === 'scooter' ? null : S.get().instrs[iid].car;
    const p = AR.bookingProblem(ctx, { instr: iid, car, date, start, dur });
    if (!p) { pick = { iid, car }; break; } if (!msg || p.kind === 'hours') msg = p.msg;
  }
  if (!pick) return { ok: false, msg: msg || `No instructor is free at ${AR.t12(start)}. Pick another time.` };
  A.set((a) => { const x = a.enquiries.find((e) => e.id === id); x.trial = { date, start, instr: pick.iid, car: pick.car }; x.col = 'trialbooked'; });
  instrNote(pick.iid, `Trial lesson booked: ${q.name}, ${LR.fmtDay(date)} ${AR.t12(start)}`);
  return { ok: true, instr: pick.iid, car: pick.car, start };
}
const tctx = () => ({ lessons: [...IA.allLessons(), ...A.get().enquiries.filter((e) => e.trial && e.col === 'trialbooked').map((e) => ({ id: 't:' + e.id, date: e.trial.date, start: e.trial.start, dur: AR.lessonMinutes(e.vehicle), instr: e.trial.instr, car: e.trial.car, status: 'upcoming', trial: e.name }))], cars: S.get().cars, instrs: S.get().instrs });
export function enrol(f) {
  guardEdit(); guard();
  const c = COURSES.find((x) => x.id === f.course); if (!c) return { ok: false, msg: 'Pick a course.' };
  const st = S.get(); const counts = {}; A.get().roster.forEach((r) => { counts[r.instr] = (counts[r.instr] || 0) + 1; });
  const pool = (f.women ? AR.WOMEN : Object.keys(st.instrs).filter((i) => i !== 'anil')).filter((i) => !INACTIVE.has(i)).filter((i) => !R.leaveDays(st.instrs[i], TODAY)); const instr = pool.sort((a, b) => (counts[a] || 0) - (counts[b] || 0))[0] || 'ramesh';
  const web = A.get().roster.find((r) => r.fromWebsite && r.name.trim().toLowerCase() === f.name.trim().toLowerCase());   // a website signup: fill in their record instead of making a second one
  let id = web ? web.id : AR.slug(f.name); if (!web && A.get().roster.some((r) => r.id === id)) id += '-' + (A.get().seq + 1);
  const pay = f.plan === 'full' ? c.price : Math.ceil(c.price / 2 / 50) * 50;
  const docsOk = f.docs.every((d) => d === 'ok');
  A.set((a) => {
    const entry = { id, name: f.name.trim(), area: f.area || 'Kothrud', phone: f.phone, course: c.id, vehicle: c.veh, instr, parent: f.parent || '', women: !!f.women, fee: c.price, paid: pay, ll: null, applied: false, docs: f.docs.slice(), stage: docsOk && f.ll ? 'applied' : 'docs', test: null, done: 0, ready: 0, joined: TODAY, car: st.instrs[instr].car, extra: 0, notes: [], retest: null, signed: true };
    if (web) Object.assign(a.roster.find((r) => r.id === id), entry, { fromWebsite: true }); else a.roster.push(entry);
    a.payments.unshift({ id: 'p' + Date.now().toString(36) + (++a.seq), date: TODAY, learner: id, amount: pay, method: f.method, course: c.id, desc: `${c.name}, ${pay >= c.price ? 'full fee' : 'first half'}`, inv: 'INV-' + (2060 + a.seq), govt: c.id === 'carlic' });
    if (f.enquiry) { const q = a.enquiries.find((e) => e.id === f.enquiry); if (q) { q.col = 'enrolled'; q.learner = id; q.pendingEnrol = false; } }
    else a.enquiries.push({ id: 'e' + (++a.seq), col: 'enrolled', name: f.name.trim(), area: f.area, vehicle: c.veh, source: 'walk-in', ll: !!f.ll, learner: id, phone: f.phone, notes: '', trial: null });
    a.live.learners += 1;
  });
  { const r = A.get().roster.find((x) => x.id === id); const pr = A.get().payments.find((p) => p.learner === id); SYNC.pushLearner(r).then(() => { if (pr && pay > 0) SYNC.pushPayment(pr); }); if (f.enquiry) SYNC.pushEnquiryEnrolled(f.enquiry); }
  instrNote(instr, `New learner assigned: ${f.name.trim()} (${c.name})`);
  adminNote('doc', `New learner enrolled · ${f.name.trim()} · ${c.name}`);
  return { ok: true, id, paid: pay, balance: c.price - pay, instr, govt: c.id === 'carlic' ? GOV_FEE : 0 };
}
export function reassignLearner(id, instr) {
  guardEdit(); guard(); const l = learnerById(id), ins = S.get().instrs[instr];
  if (!ins || R.leaveDays(ins, TODAY)) return { ok: false, msg: `${iname(instr)} is on leave today. Pick another instructor.` };
  let moved = 0, kept = 0;
  const ctx = () => tctx();
  IA.allLessons().filter((x) => x.learner === id && x.date > TODAY && x.status === 'upcoming').forEach((x) => {
    const p = AR.bookingProblem(ctx(), { instr, car: ins.car, date: x.date, start: x.start, dur: x.dur, excludeId: x.id });
    if (p) { kept++; return; } moved++;
    if (x.src) LS.set((s) => { const y = s.lessons.find((z) => z.id === x.src); y.instr = instr; y.car = ins.car; y.movedFrom = x.instr; });
    else S.set((st) => { const y = st.lessons.find((z) => z.id === x.id); y.movedFrom = y.instr; y.instr = instr; y.car = ins.car; });
  });
  A.set((a) => { a.roster.find((r) => r.id === id).instr = instr; });
  SYNC.pushLearner(A.get().roster.find((r) => r.id === id));
  S.set((st) => { const sl = st.learners.find((r) => r.id === id); if (sl) { sl.prev = iname(l.instr); sl.reassigned = instr; sl.instr = instr; } });
  if (id === 'aarav') LS.set((s) => { s.learner.usual = instr; });
  instrNote(instr, `Learner reassigned to you: ${l.name} (from ${iname(l.instr)})`);
  return { ok: true, moved, kept, name: iname(instr) };
}
export const setLearnerNote = (id, text, by = 'ramesh') => { guardEdit(); A.set((a) => { a.roster.find((r) => r.id === id).office = text; }); };

/* ---------- timetable ---------- */
export const lessonsOn = (date) => tctx().lessons.filter((l) => l.date === date).map((l) => ({ ...l, who: l.trial ? l.trial : (learnerById(l.learner) || { name: l.learner }).name, area: l.trial ? '' : (learnerById(l.learner) || {}).area || '' }));
export const lessonInfo = (id) => { const l = tctx().lessons.find((x) => x.id === id); return l ? { ...l, who: l.trial || (learnerById(l.learner) || {}).name, area: (learnerById(l.learner) || {}).area || '', learnerRec: learnerById(l.learner) } : null; };
export const schedCtx = () => tctx();
export function conflicts() {
  const ctx = tctx(), out = []; const live = ctx.lessons.filter((l) => l.date >= TODAY && l.status === 'upcoming');
  live.forEach((l) => {
    const name = (learnerById(l.learner) || { name: l.trial || '' }).name;
    if (l.carWait) out.push({ id: l.id, kind: 'car', text: `${name} ${LR.relDay(l.date)} ${AR.t12(l.start)} · ${AR.waitMessage}` });
    else if (l.coverWait) out.push({ id: l.id, kind: 'cover', text: `${name} ${LR.relDay(l.date)} ${AR.t12(l.start)} · waiting for a free instructor` });
    else if (l.date === TODAY && ctx.cars[l.car] && ctx.cars[l.car].status !== 'ok') out.push({ id: l.id, kind: 'car', text: `${name} ${LR.relDay(l.date)} ${AR.t12(l.start)} · ${ctx.cars[l.car].name} is off road` });
    else if (live.some((x) => x.id < l.id && x.date === l.date && (x.car === l.car || x.instr === l.instr) && R.overlap(x.start, x.dur, l.start, l.dur))) out.push({ id: l.id, kind: 'overlap', text: `${name} ${LR.relDay(l.date)} ${AR.t12(l.start)} · double booked` });
  });
  return out;
}
export function fixConflict(id) {
  guardEdit(); const l = tctx().lessons.find((x) => x.id === id); if (!l || l.trial) return { ok: false, msg: 'Fix that one by hand.' };
  const others = IA.allLessons().filter((x) => x.id !== id), cars = S.get().cars;
  const car = R.pickCar(l, others, cars);
  if (!car) return { ok: false, msg: AR.waitMessage };
  if (l.src) LS.set((s) => { const x = s.lessons.find((y) => y.id === l.src); x.car = car; x.carPending = false; }); else S.set((st) => { const x = st.lessons.find((y) => y.id === id); x.car = car; x.carWait = false; });
  return { ok: true, msg: `Moved to ${cars[car].name}` };
}
function applyLesson(l, patch, note) {
  if (l.src) LS.set((s) => { Object.assign(s.lessons.find((y) => y.id === l.src), patch); });
  else S.set((st) => { Object.assign(st.lessons.find((y) => y.id === l.id), patch); });
  if (l.learner === 'aarav') IA.notifyAarav(note);
  else S.set((st) => st.pings.unshift({ learner: l.learner, text: note, when: 'Just now' }));
}
export function moveLesson(id, start, date) {
  guardEdit(); guard(); const l = lessonInfo(id); if (!l || l.trial) return { ok: false, msg: 'That lesson cannot be moved here.' };
  date = date || l.date; const p = AR.bookingProblem(tctx(), { instr: l.instr, car: l.car, date, start, dur: l.dur, excludeId: id });
  if (p) return { ok: false, msg: p.msg, kind: p.kind };
  applyLesson(l, { start, date }, `Your lesson moved to ${LR.relDay(date)} ${AR.t12(start)}`);
  instrNote(l.instr, `Lesson moved: ${l.who} now ${LR.relDay(date)} ${AR.t12(start)}`);
  SYNC.pushLessonRow(id);
  return { ok: true, msg: `Moved to ${AR.t12(start)}` };
}
export function reassignLesson(id, instr) {
  guardEdit(); guard(); const l = lessonInfo(id); if (!l || l.trial) return { ok: false, msg: 'That lesson cannot be reassigned here.' };
  const ins = S.get().instrs[instr], car = ins.car;
  const p = AR.bookingProblem(tctx(), { instr, car, date: l.date, start: l.start, dur: l.dur, excludeId: id });
  if (p) return { ok: false, msg: p.msg, kind: p.kind };
  applyLesson(l, { instr, car, movedFrom: l.instr, coverWait: false, carWait: false, carPending: false, coverPending: false }, `Your lesson ${LR.relDay(l.date)} ${AR.t12(l.start)} moved to ${iname(instr)}`);
  instrNote(instr, `Lesson moved to you: ${l.who}, ${LR.relDay(l.date)} ${AR.t12(l.start)}`);
  SYNC.pushLessonRow(id);
  return { ok: true, msg: `Reassigned to ${iname(instr)}` };
}
export function refundLesson(id, reason) {
  guardEdit(); const bad = AR.refundProblem(reason); if (bad) return { ok: false, msg: bad };
  const l = lessonInfo(id);
  if (l.src) LS.set((s) => { Object.assign(s.lessons.find((y) => y.id === l.src), { status: 'refunded', refundReason: reason }); s.left = Math.min(LR.maxLeft(s), s.left + 1); s.notifications.unshift({ id: 'n' + Date.now(), text: 'The office gave your lesson back after a late cancel', when: '', at: Date.now(), read: false }); });
  else S.set((st) => { Object.assign(st.lessons.find((y) => y.id === id), { status: 'refunded', refundReason: reason }); });
  SYNC.pushLessonRow(id);
  return { ok: true, msg: 'Lesson refunded with an override reason' };
}
export const woman = (id) => { const l = lessonInfo(id); return AR.womanProblem(tctx(), l); };
export const freeFor = (id, womanOnly) => { const l = lessonInfo(id); return AR.freeInstructors(tctx(), l, { womanOnly }); };

/* ---------- vehicles ---------- */
export function fleet() {
  guard(); const ss = S.get();
  return A.get().fleet.map((c) => {
    const sc = ss.cars[c.id];
    const o = { ...c, breaks: c.breaks, status: sc ? sc.status : c.status, problem: sc ? sc.problem : c.problem };
    o.driver = c.kind === 'car' ? AR.traceDriver(ss.instrs, c.id) : null;
    o.fines = ss.fines.filter((f) => f.car === c.id);
    o.remaining = c.kind === 'car' ? IA.allLessons().filter((l) => l.car === c.id && l.date === TODAY && l.status === 'upcoming' && l.start >= NOW).length : 0;
    return o;
  });
}
export function markBreakdown(carId, reason, note) {
  guardEdit(); guard(); const c = fleet().find((x) => x.id === carId);
  if (c.status !== 'ok') return { ok: false, msg: `${c.name} is already off road.` };
  const r = S.get().cars[carId] ? IA.breakCar(carId, reason, note, 'The office') : { ok: true, remaining: 0, moved: 0, waiting: 0, carNames: '', none: true };
  if (!r.ok) return r;
  A.set((a) => { const x = a.fleet.find((f) => f.id === carId); x.status = 'off'; x.problem = reason + (note ? ': ' + note : ''); x.breaks.unshift([TODAY, reason]); });
  SYNC.pushVehicleStatus(carId, 'off', reason + (note ? ': ' + note : ''));      // saved in the database, so every screen and the booking page agree
  adminNote('breakdown', `${c.name} marked off road · ${reason}`);
  const msg = r.moved ? AR.movedMessage(r.topCar, r.moved) : r.remaining ? '' : `${c.name} had no more lessons today`;
  return { ...r, msg, waitMsg: r.waiting ? AR.waitMessage : '', name: c.name };
}
export function backOnRoad(carId) { guardEdit(); IA.restoreCar(carId); A.set((a) => { const x = a.fleet.find((f) => f.id === carId); x.status = 'ok'; x.problem = ''; }); SYNC.pushVehicleStatus(carId, 'ok'); return { ok: true }; }
export function addFuel(carId, amount) {
  guardEdit(); amount = Math.round(+amount); if (!(amount > 0)) return { ok: false, msg: 'Enter the fuel amount in rupees.' };
  A.set((a) => { a.fleet.find((f) => f.id === carId).fuel.unshift([TODAY, amount]); });
  if (S.get().fuel[carId]) S.set((st) => st.fuel[carId].unshift([LR.fmtDay(TODAY).replace(/^\w+ /, ''), amount]));
  return { ok: true };
}
export function addService(carId, desc, amount) {
  guardEdit(); amount = Math.round(+amount); if (!desc || !desc.trim()) return { ok: false, msg: 'Write what was done.' };
  A.set((a) => { a.fleet.find((f) => f.id === carId).svc.unshift([TODAY, desc.trim(), amount || 0]); });
  return { ok: true };
}
export function addFine(carId, amount, reason) {
  guardEdit(); amount = Math.round(+amount); if (!(amount > 0)) return { ok: false, msg: 'Enter the fine amount.' };
  const d = AR.traceDriver(S.get().instrs, carId); if (!d) return { ok: false, msg: 'Nobody checked in to this car today, so the driver cannot be traced. Add the fine from the check-in log.' };
  S.set((st) => st.fines.unshift({ id: 'f' + Date.now(), car: carId, amount, reason: reason || 'Traffic fine', date: LR.fmtDate(TODAY).replace(' 2026', ' 2026'), driver: d.name }));
  return { ok: true, driver: d.name };
}
export function alerts() {
  const out = [];
  fleet().filter((c) => c.status === 'off').forEach((c) => out.push({ kind: 'bad', icon: 'car', text: `${c.name} off road`, to: 'vehicles' }));
  roster().filter((l) => l.ll && !['passed', 'failed'].includes(l.stage)).forEach((l) => { const b = AR.licenceBadge(l.ll); if (b) out.push({ kind: b.kind, icon: 'warn', text: `${l.name} licence ${AR.expiryDays(l.ll) <= 0 ? 'has expired' : 'expires in ' + AR.plural(AR.expiryDays(l.ll), 'day')}`, to: 'licence' }); });
  const order = ['s4', 'car9', 'car2'];
  fleet().filter((c) => c.alert).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).forEach((c) => out.push({ kind: 'warn', icon: 'warn', text: c.alert, to: 'vehicles' }));
  return out;
}

/* ---------- today (office) ---------- */
export function today() {
  guard(); const all = IA.allLessons().filter((l) => l.date === TODAY).sort((a, b) => a.start - b.start);
  const tomorrow = IA.allLessons().filter((l) => l.date === addDays(TODAY, 1));
  return { lessons: all, count: all.filter((l) => l.status !== 'late' && l.status !== 'refunded').length, newEnq: A.get().enquiries.filter((q) => q.col === 'new').length, collected: collectedToday(), tests: testsNextWeek(), alerts: alerts(), reminders: A.get().reminders, tomorrow };
}
export const notifs = () => A.get().notifs;
export const unread = () => A.get().notifs.filter((n) => !n.read).length;
export const markAllRead = () => { A.set((a) => a.notifs.forEach((n) => { n.read = true; })); SYNC.pushNotifsRead(); };
export const nameOfLearner = (id) => (learnerById(id) || { name: id }).name;

/* ---------- demo controls ---------- */
export function demo(k) {
  guardEdit();
  if (k === 'late') {
    const t = IA.allLessons().find((l) => l.date === TODAY && l.status === 'upcoming' && l.start >= NOW && !l.src);
    if (!t) return { ok: false, msg: 'No upcoming lesson is left to cancel today.' };
    S.set((st) => { const x = st.lessons.find((y) => y.id === t.id); x.status = 'late'; x.cancelledAt = '9:55 AM'; });
    const n = nameOfLearner(t.learner); adminNote('late', `Late cancel · ${n} ${AR.t12(t.start)} · lesson used`); instrNote(t.instr, `Cancelled late: ${n} ${AR.t12(t.start)} (lesson used)`);
    return { ok: true, msg: `${n} cancelled ${AR.t12(t.start)} with under 3 hours notice. Lesson used.` };
  }
  if (k === 'car7') {
    const f = A.get().fleet.find((c) => c.id === 'car7'); const was = S.get().cars.car7.status;
    A.set((a) => { a.fleet.find((c) => c.id === 'car7').breaks.unshift([TODAY, "Won't start"]); });
    adminNote('breakdown', 'Breakdown reported by Anil Gaikwad · Car 7'); instrNote('anil', 'Car 7 breakdown logged by the office');
    return { ok: true, msg: `Car 7 breakdown reported (${f.breaks.length + 1} this month). ${was === 'off' ? 'It is already off road.' : ''}` };
  }
  if (k === 'licence') {
    const exp = LR.addDays(TODAY, 5); A.set((a) => { a.roster.find((r) => r.id === 'rohan').ll = LR.addMonths(exp, -6); });
    adminNote('licence', "Licence expiring · Rohan Shinde's learner licence in 5 days"); return { ok: true, msg: "Rohan Shinde's licence now expires in 5 days (red)." };
  }
  if (k === 'walkin') {
    const names = ['Mihir Deshpande', 'Gauri Kulkarni', 'Pratik Wagh', 'Sakshi Jadhav', 'Tejas Naik']; const n = names[A.get().seq % names.length];
    A.set((a) => { a.enquiries.unshift({ id: 'q' + (++a.seq), col: 'new', name: n, phone: '98' + String(10000000 + a.seq * 7919).slice(0, 8), area: AR.dm ? A.AREAS[a.seq % 8] : 'Kothrud', vehicle: a.seq % 3 ? 'car' : 'scooter', source: 'walk-in', ll: false, notes: 'Walked in today', trial: null }); });
    adminNote('doc', `New walk-in enquiry · ${n}`); return { ok: true, msg: `${n} walked in. See Enquiries, New.` };
  }
  return { ok: false, msg: '' };
}
export function resetAll() { A.reset(); IA.resetAll(); ['fg_aseen', 'fg_started', 'fg_iseen', 'fg_justdone', 'fg_afail'].forEach((k) => sessionStorage.removeItem(k)); }

/* ---------- owner numbers: all from the same data ---------- */
const SEED_TODAY_COURSE = { carlic: 11250, carlearn: 4500, two: 2750 }, SEED_TODAY_METHOD = { UPI: 8000, Card: 6000, Cash: 4500 };
const COURSE_LABEL = { carlic: 'Car + Licence', carlearn: 'Car Learner', two: 'Two-Wheeler', refresh: 'Refresher' };
export function owner(period) {
  guard(); const a = A.get(), today = a.payments.filter((p) => p.date === TODAY);
  const tot = today.reduce((s, p) => s + p.amount, 0);
  const sum = (key, fn) => { const m = {}; today.forEach((p) => { m[fn(p)] = (m[fn(p)] || 0) + p.amount; }); return m; };
  const tc = sum('c', (p) => COURSE_LABEL[p.course]), tm = sum('m', (p) => p.method);
  const baseC = Object.fromEntries(OWNER.course.map(([n, v]) => [n, v])), baseM = Object.fromEntries(OWNER.method.map(([n, v]) => [n, v]));
  Object.entries(SEED_TODAY_COURSE).forEach(([k, v]) => { baseC[COURSE_LABEL[k]] -= v; }); Object.entries(SEED_TODAY_METHOD).forEach(([k, v]) => { baseM[k] -= v; });
  const f = period === 'today' ? 0 : (OWNER.income[period] - OWNER.income.today) / (OWNER.income.month - OWNER.income.today);
  const course = OWNER.course.map(([n]) => [n, Math.round(baseC[n] * f) + (tc[n] || 0)]), method = OWNER.method.map(([n]) => [n, Math.round(baseM[n] * f) + (tm[n] || 0)]);
  const income = OWNER.income[period] - OWNER.income.today + tot;
  const fix = (arr) => { const d = income - arr.reduce((s, x) => s + x[1], 0); if (arr.length) arr[0][1] += d; return arr; };
  fix(course); fix(method);
  const learners = OWNER.learners[period] + a.live.learners;
  const d = dues(), hours = Object.keys(INSTR_NAMES).map((id) => { const p = IA.getPay(id); const h = period === 'today' ? p.today : period === 'week' ? p.week : p.month; return { id, name: INSTR_NAMES[id], hours: h, pay: h * A.RATE, done: OWNER.lessonsDone[id], util: OWNER.util[id], pass: OWNER.instrPass[id] }; });
  const school = income - course.find((c) => c[0] === 'Licence services')[1];
  const gst = Math.round(income * 18 / 118), enrolsPeriod = learners;
  const fl = fleet();
  const funnel = OWNER.funnel.map(([n, v], i) => [n, period === 'month' ? v : Math.max(i === 0 ? 4 : 1, Math.round(v * (period === 'week' ? 0.25 : 0.07)))]);
  return { period, income, learners, passRate: OWNER.passRate, conversion: OWNER.conversion, dues: d, course, method, hours, gst, govt: enrolsPeriod * GOV_FEE, schoolFees: income, net: income - gst, funnel, trend: OWNER.trend, offRoad: fl.filter((c) => c.status === 'off').length, school,
    cost: OWNER.cost, breaks: OWNER.breaks.map(([n, v]) => [n, v + (n === 'Car 7' ? Math.max(0, (fl.find((c) => c.id === 'car7').breaks.length - 3)) : 0)]), fines: S.get().fines, payUsed: hours.reduce((s, h) => s + h.pay, 0), fleet: fl, ageing: ageing(d.total), recent: a.payments.slice(0, 8), retake: OWNER.retake, tests: testsNextWeek() };
}
function ageing(total) { const b = OWNER.duesAge.slice(); let cut = OWNER.dues - total; for (let i = 0; i < 3 && cut > 0; i++) { const t = Math.min(b[i], cut); b[i] -= t; cut -= t; } return b; }
export const clearTracking = () => {};
