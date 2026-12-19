/* FirstGear sync: moves shared data between devices through Supabase.
 * The screens still read their local store (fast). This file
 *   1) PULLS new rows from the database into those stores (every few seconds), and
 *   2) PUSHES every booking, payment and enquiry to the database.
 * Every call is wrapped so a network problem never breaks a screen. */
import { sb } from './supabase.js';
import * as A from './admin/adata.js';
import * as S from './instructor/data.js';
import * as LS from './learner/store.js';

const warn = (what, err) => console.warn('[FirstGear sync]', what, err && err.message ? err.message : err);
const session = () => { try { return JSON.parse(localStorage.getItem('fg_session')); } catch (e) { return null; } };
let timers = [];
export function stopSync() { timers.forEach(clearInterval); timers = []; }
function every(ms, fn) { fn(); timers.push(setInterval(() => { if (!document.hidden) fn(); }, ms)); }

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
        newP.forEach((p) => a.payments.push({
          id: p.id, date: p.paid_on, learner: p.learner_id, amount: p.amount, method: p.method, course: p.course_id, desc: p.descr || '', inv: p.invoice_id || '', govt: !!p.govt_fee,
        }));
      });
    }

    /* lessons booked elsewhere (a learner on a phone) appear on the timetable; status changes follow */
    const localIds = new Map(s0.lessons.map((x) => [x.id, x]));
    const aaravIds = new Set(l0.lessons.map((x) => x.id));
    const addL = lessons.filter((x) => !localIds.has(x.id) && !aaravIds.has(x.id));
    const chg = lessons.filter((x) => { const y = localIds.get(x.id); return y && x.learner_id !== 'aarav' && (y.status !== x.status || y.date !== x.day || y.start !== x.start_min) && x.status !== 'done'; });
    if (addL.length || chg.length) {
      S.set((s) => {
        addL.forEach((x) => s.lessons.push({ id: x.id, date: x.day, start: x.start_min, dur: x.dur, instr: x.instr_id, car: x.vehicle_id, learner: x.learner_id, status: x.status, noteDone: false, fromDb: true }));
        chg.forEach((x) => { const y = s.lessons.find((z) => z.id === x.id); if (y && y.fromDb) { y.status = x.status; y.date = x.day; y.start = x.start_min; } });
      });
    }
  } catch (e) { warn('pullAdmin', e); }
}
export const startAdminSync = () => every(6000, pullAdmin);

/* ---------------- LEARNER: pull my own lessons ---------------- */
async function pullLearner() {
  try {
    const me = session(); if (!me || me.role !== 'learner' || !me.id) return;
    const { data, error } = await sb.from('lessons').select('*').eq('learner_id', me.id);
    if (error || !data) return;
    const mine = new Map(LS.get().lessons.map((x) => [x.id, x]));
    const add = data.filter((x) => !mine.has(x.id));
    const chg = data.filter((x) => { const y = mine.get(x.id); return y && y.status !== 'done' && (y.status !== x.status || y.date !== x.day || y.start !== x.start_min); });
    if (add.length || chg.length) {
      LS.set((s) => {
        add.forEach((x) => s.lessons.push({ id: x.id, no: null, date: x.day, start: x.start_min, dur: x.dur, instr: x.instr_id, car: x.vehicle_id, pickup: '', status: x.status, deducted: true }));
        chg.forEach((x) => { const y = s.lessons.find((z) => z.id === x.id); if (y) { y.status = x.status; y.date = x.day; y.start = x.start_min; } });
      });
    }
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

/* ---------------- PUSH: office payments and enquiries ---------------- */
export async function pushPayment(p, newPaid) {
  try {
    const { error } = await sb.from('payments').insert({ id: p.id, paid_on: p.date, learner_id: p.learner, amount: p.amount, method: p.method, course_id: p.course, descr: p.desc, invoice_id: p.inv, govt_fee: !!p.govt });
    if (error) return warn('payment', error);
    const { error: e2 } = await sb.from('learners').update({ paid: newPaid }).eq('id', p.learner); if (e2) warn('learner paid', e2);
  } catch (e) { warn('payment', e); }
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
