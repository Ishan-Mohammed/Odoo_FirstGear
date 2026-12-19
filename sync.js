/* FirstGear sync: moves shared data between devices through Supabase.
 * The screens still read their local store (fast). This file
 *   1) PULLS new rows from the database into those stores (every few seconds), and
 *   2) PUSHES every booking, payment and enquiry to the database.
 * Every call is wrapped so a network problem never breaks a screen. */
import { sb } from './supabase.js';
import * as A from './admin/adata.js';
import * as S from './instructor/data.js';
import * as LS from './learner/store.js';
import { fresh as freshLearner, TODAY } from './learner/seed.js';

/* A failed save is shown to the person (small chip, bottom left) and kept in the console, so nothing fails silently. */
function chip(text) {
  try {
    let c = document.getElementById('fgSyncChip');
    if (!c) { c = document.createElement('div'); c.id = 'fgSyncChip'; c.setAttribute('role', 'status'); c.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99999;max-width:min(92vw,420px);padding:10px 14px;border-radius:12px;background:#2a1216;border:1px solid #ff6b7a;color:#ffb3bb;font:500 13px/1.35 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)'; document.body.append(c); }
    c.textContent = text; c.hidden = false; clearTimeout(c._t); c._t = setTimeout(() => { c.hidden = true; }, 9000);
  } catch (e) { /* no page yet */ }
}
const warn = (what, err) => {
  const msg = err && err.message ? err.message : String(err);
  console.warn('[FirstGear sync]', what, err);
  try { localStorage.setItem('fg_sync_last_error', `${what}: ${msg} (${new Date().toLocaleTimeString()})`); } catch (e) { /* ignore */ }
  chip(`Not saved to the database (${what}): ${msg}`);
};
const session = () => { try { return JSON.parse(localStorage.getItem('fg_session')); } catch (e) { return null; } };
let timers = [];
export function stopSync() { timers.forEach(clearInterval); timers = []; }
function every(ms, fn) { fn(); timers.push(setInterval(() => { if (!document.hidden) fn(); }, ms)); }

/* lessons booked elsewhere appear in the school store; status or time changes follow */
function mergeSchoolLessons(lessons) {
  const s0 = S.get(), l0 = LS.get();
  const localIds = new Map(s0.lessons.map((x) => [x.id, x]));
  const aaravIds = new Set(l0.lessons.map((x) => x.id));
  const addL = lessons.filter((x) => !localIds.has(x.id) && !aaravIds.has(x.id));
  const chg = lessons.filter((x) => { const y = localIds.get(x.id); return y && y.fromDb && (y.status !== x.status || y.date !== x.day || y.start !== x.start_min || y.instr !== x.instr_id); });
  if (!addL.length && !chg.length) return;
  S.set((s) => {
    addL.forEach((x) => s.lessons.push({ id: x.id, date: x.day, start: x.start_min, dur: x.dur, instr: x.instr_id, car: x.vehicle_id, learner: x.learner_id, status: x.status, noteDone: false, fromDb: true }));
    chg.forEach((x) => { const y = s.lessons.find((z) => z.id === x.id); if (y) { y.status = x.status; y.date = x.day; y.start = x.start_min; y.instr = x.instr_id; y.car = x.vehicle_id; } });
  });
}

/* ---------------- OFFICE and OWNER: pull ---------------- */
async function pullAdmin() {
  try {
    const [lr, er, nr, pr, ssr] = await Promise.all([
      sb.from('learners').select('*'), sb.from('enquiries').select('*').order('created_at', { ascending: false }),
      sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40),
      sb.from('payments').select('*'), sb.from('lessons').select('*'),
    ]);
    const learners = lr.data || [], enqs = er.data || [], notifs = nr.data || [], pays = pr.data || [], lessons = ssr.data || [];
    const a0 = A.get(), s0 = S.get(), l0 = LS.get();

    /* learners: add website signups; keep money in step */
    const have = new Set(a0.roster.map((r) => r.id));
    const newL = learners.filter((l) => !have.has(l.id));
    const paidUp = learners.filter((l) => { const r = a0.roster.find((x) => x.id === l.id); return r && r.id !== 'aarav' && l.paid > r.paid; });

    /* enquiries and notifications */
    const haveE = new Set(a0.enquiries.map((e) => e.id));
    const newE = enqs.filter((e) => !haveE.has(e.id));
    const haveN = new Set(a0.notifs.map((n) => n.id));
    const newN = notifs.filter((n) => !haveN.has('db' + n.id));
    const haveP = new Set(a0.payments.map((p) => p.id));
    const newP = pays.filter((p) => !haveP.has(p.id));

    if (newL.length || paidUp.length || newE.length || newN.length || newP.length) {
      A.set((a) => {
        a.live.learners += newL.length;
        newL.forEach((l) => a.roster.push({
          id: l.id, name: l.name, area: l.area || 'Pune', phone: l.phone || '', course: l.course_id || 'carlic', vehicle: l.vehicle || 'car',
          instr: l.instr_id || 'ramesh', parent: l.parent || '', women: !!l.woman_only, fee: l.fee || 0, paid: l.paid || 0, ll: l.ll_issue || null,
          applied: !!l.ll_applied, docs: ['pend', 'pend', 'pend'], stage: l.stage || 'docs', test: null, joined: l.joined, car: l.car_id || 'car3',
          extra: 0, notes: [], retest: null, fromWebsite: true,
        }));
        paidUp.forEach((l) => { const r = a.roster.find((x) => x.id === l.id); r.paid = l.paid; });
        newE.forEach((e) => a.enquiries.unshift({
          id: e.id, col: e.col, name: e.name, phone: e.phone || '', area: e.area || 'Pune', vehicle: e.vehicle || 'car', source: e.source,
          ll: false, pickup: '', notes: e.notes || '', trial: null, parent: e.parent || '',
        }));
        newN.slice().reverse().forEach((n) => a.notifs.unshift({ id: 'db' + n.id, kind: n.kind || 'info', text: n.body, when: 'Just now', read: !!n.read }));
        newP.forEach((p) => a.payments.unshift({
          id: p.id, date: p.paid_on, learner: p.learner_id, amount: p.amount, method: p.method, course: p.course_id, desc: p.descr || '', inv: p.invoice_id || '', govt: !!p.govt_fee,
        }));
      });
    }

    mergeSchoolLessons(lessons);
  } catch (e) { warn('pullAdmin', e); }
}
export const startAdminSync = () => every(6000, pullAdmin);

/* ---------------- INSTRUCTOR: pull my lessons ---------------- */
async function pullInstructor() {
  try { const { data, error } = await sb.from('lessons').select('*'); if (!error && data) mergeSchoolLessons(data); } catch (e) { warn('pullInstructor', e); }
}
export const startInstructorSync = () => every(7000, pullInstructor);

/* ---------------- LEARNER: pull my own lessons ---------------- */
const COURSE = (id) => A.COURSES.find((c) => c.id === id);
const split = (amt) => { const gst = Math.round((amt * 18) / 118); return { base: amt - gst, gst }; };
async function pullLearner() {
  try {
    const me = session(); if (!me || me.role !== 'learner' || !me.id) return;
    const [lr, ser, pr, nr] = await Promise.all([
      sb.from('learners').select('*').eq('id', me.id).maybeSingle(),
      sb.from('lessons').select('*').eq('learner_id', me.id),
      sb.from('payments').select('*').eq('learner_id', me.id),
      sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(30),
    ]);
    const l = lr.data; if (!l || ser.error) return;
    const lessons = ser.data || [], pays = pr.data || [], notifs = nr.data || [];
    const course = COURSE(l.course_id), cname = course ? course.name : 'Not enrolled yet', total = course ? course.lessons : 20;
    const paidSum = pays.reduce((t, p) => t + p.amount, 0), dueAmt = Math.max(0, (l.fee || 0) - paidSum);
    const invoices = pays.slice().sort((x, y) => (x.paid_on < y.paid_on ? -1 : 1)).map((p) => ({ id: p.invoice_id || p.id, date: p.paid_on, ...split(p.amount), amount: p.amount, status: 'paid', method: p.method, kind: 'course', desc: p.descr || 'Payment', paidOn: p.paid_on }));
    if (dueAmt > 0) invoices.push({ id: 'DUE-' + me.id, date: TODAY, ...split(dueAmt), amount: dueAmt, status: 'due', kind: 'course', desc: `${cname}, balance (due before test)` });
    const mapL = (x) => ({ id: x.id, no: null, date: x.day, start: x.start_min, dur: x.dur, instr: x.instr_id, car: x.vehicle_id, pickup: '', status: x.status, deducted: true });
    const st = LS.get(), init = st.realFor !== me.id;
    const sig = JSON.stringify([l.name, l.fee, l.course_id, l.instr_id, invoices.map((i) => i.id + i.amount + i.status), lessons.map((x) => x.id + x.status + x.day + x.start_min), notifs.map((n) => n.id)]);
    if (!init && st.syncSig === sig) return;
    LS.set((s) => {
      if (init) {      // first visit of a real learner: an empty account, not the demo learner's history
        const b = freshLearner();
        Object.assign(s, b, { realFor: me.id, lessons: [], invoices: [], skills: b.skills.map(([n]) => [n, 0]), ready: 0, licence: { issue: l.ll_issue || TODAY },
          docs: b.docs.map((d) => ({ ...d, status: 'pending' })), journey: { stage: 'wait', testBooked: false, testDate: null, result: null, rated: false, changed: null },
          notifications: [{ id: 'nw', text: 'Welcome to FirstGear! The school office will set up your course and instructor.', when: 'Just now', read: false }] });
      }
      Object.assign(s.learner, { name: l.name, phone: l.phone || '', area: l.area ? `${l.area}, Pune` : 'Pune', pickup: l.area || '', parent: l.parent || '', usual: l.instr_id || 'ramesh', course: cname, fee: l.fee || 0, total, courseId: l.course_id || null });
      if (l.ll_issue) s.licence.issue = l.ll_issue;
      // lessons: database wins for ones it knows; keep any not yet saved
      const known = new Map(lessons.map((x) => [x.id, x]));
      s.lessons = s.lessons.filter((x) => !known.has(x.id)).concat(lessons.map(mapL));
      s.left = Math.max(0, total - s.lessons.filter((x) => x.status !== 'cancelled' && x.status !== 'refunded').length);
      s.invoices = invoices.concat(s.invoices.filter((i) => i.kind === 'extra'));
      const haveN = new Set(s.notifications.map((n) => n.id));
      notifs.slice().reverse().forEach((n) => { if (!haveN.has('db' + n.id)) s.notifications.unshift({ id: 'db' + n.id, text: n.body, when: 'Just now', read: !!n.read }); });
      s.syncSig = sig;
    });
  } catch (e) { warn('pullLearner', e); }
}
export const startLearnerSync = () => every(8000, pullLearner);

/* ---------------- PUSH: learner bookings ---------------- */
const learnerRef = () => { const me = session(); return me && me.role === 'learner' ? me.id : null; };
export async function pushLessonBooked(l, onReject) {
  const ref = learnerRef(); if (!ref) return;
  try {
    const { error } = await sb.from('lessons').insert({ id: l.id, learner_id: ref, instr_id: l.instr, vehicle_id: l.car, day: l.date, start_min: l.start, dur: l.dur, status: 'upcoming' });
    if (error) { warn('book', error); const m = (error.message || '').toLowerCase(); onReject && onReject(m.includes('no_double') || m.includes('conflict') || m.includes('exclusion') ? 'That slot was just taken. Please pick another time.' : 'Could not save your booking. Please try again.'); }
  } catch (e) { warn('book', e); }
}
export async function pushLessonChanged(l) {
  if (!learnerRef()) return;
  try { const { error } = await sb.from('lessons').update({ status: l.status, day: l.date, start_min: l.start }).eq('id', l.id); if (error) warn('change', error); } catch (e) { warn('change', e); }
}

/* office changed a lesson that lives in the database (a real learner's booking) */
export async function pushLessonRow(id) {
  const l = S.get().lessons.find((x) => x.id === id); if (!l || !l.fromDb) return;
  try { const { error } = await sb.from('lessons').update({ status: l.status, day: l.date, start_min: l.start, instr_id: l.instr, vehicle_id: l.car }).eq('id', id); if (error) warn('lesson change', error); } catch (e) { warn('lesson change', e); }
}

/* ---------------- PUSH: office payments and enquiries ---------------- */
export async function pushPayment(p) {
  try {
    const { error } = await sb.from('payments').insert({ id: p.id, paid_on: p.date, learner_id: p.learner, amount: p.amount, method: p.method, course_id: p.course, descr: p.desc, invoice_id: p.inv, govt_fee: !!p.govt });
    if (error) return warn('payment', error);
    pushNotifyLearner(p.learner, `Payment of Rs ${p.amount.toLocaleString('en-IN')} received by the office (${p.method}). Thank you`);
  } catch (e) { warn('payment', e); }
}
export async function pushNotifyLearner(id, body) {
  try { const { error } = await sb.from('notifications').insert({ for_role: 'learner', for_ref: id, kind: 'payment', body }); if (error) warn('notify learner', error); } catch (e) { warn('notify learner', e); }
}
export async function pushLearner(r) {     // create or update a learner row (enrol, reassign)
  try {
    const { error } = await sb.from('learners').upsert({ id: r.id, name: r.name, phone: r.phone || null, area: r.area || null, parent: r.parent || null, course_id: r.course, vehicle: r.vehicle, instr_id: r.instr, car_id: r.car || null, fee: r.fee, stage: r.stage, woman_only: !!r.women, joined: r.joined }, { onConflict: 'id' });
    if (error) warn('learner', error);
  } catch (e) { warn('learner', e); }
}
export async function pushEnquiryEnrolled(id) { return pushEnquiryMoved(id, 'enrolled'); }
/* the learner pays the balance online (demo): saves a payment and tells the office */
export async function pushLearnerPaid(amount) {
  const me = session(); if (!me || me.role !== 'learner' || !me.id || !(amount > 0)) return;
  try {
    const cid = LS.get().learner.courseId || null;
    const { error } = await sb.from('payments').insert({ id: 'p' + Date.now().toString(36) + 'w', paid_on: TODAY, learner_id: me.id, amount, method: 'UPI', course_id: cid, descr: 'Paid online by the learner', invoice_id: 'WEB-' + Date.now().toString(36) });
    if (error) return warn('your payment', error);
    await sb.from('notifications').insert({ for_role: 'office', kind: 'payment', body: `${LS.get().learner.name} paid Rs ${amount.toLocaleString('en-IN')} online (UPI).` });
  } catch (e) { warn('your payment', e); }
}
export async function pushEnquiry(q) {
  try {
    const { error } = await sb.from('enquiries').insert({ id: q.id, name: q.name, phone: q.phone, area: q.area, vehicle: q.vehicle, source: q.source, col: q.col, parent: q.parent || null, notes: q.notes || '' });
    if (error) warn('enquiry', error);
  } catch (e) { warn('enquiry', e); }
}
export async function pushEnquiryMoved(id, col) {
  try { const { error } = await sb.from('enquiries').update({ col }).eq('id', id); if (error) warn('enquiry move', error); } catch (e) { warn('enquiry move', e); }
}
