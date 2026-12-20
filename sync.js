/* FirstGear sync: moves shared data between devices through Supabase.
 * The screens still read their local store (fast). This file
 *   1) PULLS new rows from the database into those stores (every few seconds), and
 *   2) PUSHES every booking, payment and enquiry to the database.
 * Every call is wrapped so a network problem never breaks a screen. */
import { sb, hardSignOut } from './supabase.js';
import * as A from './admin/adata.js';
import * as S from './instructor/data.js';
import * as LS from './learner/store.js';
import { fresh as freshLearner, TODAY, OTHERS, INSTRUCTORS, CARS } from './learner/seed.js';
import * as LR from './learner/rules.js';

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
let timers = [], channels = [];
export function stopSync() { timers.forEach(clearInterval); timers = []; channels.forEach((c) => { try { sb.removeChannel(c); } catch (e) { /* ignore */ } }); channels = []; }
/* Realtime: the database tells every open screen the moment a lesson row changes (no waiting for the timer). */
function live(name, tables, kick) {
  try {
    let t = 0; const go = () => { clearTimeout(t); t = setTimeout(kick, 150); };
    const ch = sb.channel('fg-' + name);
    tables.forEach((table) => ch.on('postgres_changes', { event: '*', schema: 'public', table }, go));
    ch.subscribe(); channels.push(ch);
  } catch (e) { console.warn('[FirstGear sync] realtime off', e); }
}
function every(ms, fn) { fn(); timers.push(setInterval(() => { if (!document.hidden) fn(); }, ms)); }

/* The people and vehicles the school keeps in the database (added, edited, deactivated) are mirrored into every screen on this device.
   A screen only redraws when something really changed (a signature is compared first). */
const staffSession = () => { const me = session(); return !!me && !!me.role && me.role !== 'learner'; };
const instrSig = {};
function registerInstructors(rows, emails) {
  const cur = S.get().instrs, fresh = [], changed = [];
  (rows || []).forEach((r) => {
    const em = (emails && emails[r.id]) || '';
    const sig = [r.name, r.phone, r.years, r.woman, r.shift_start, r.shift_end, r.car, r.active, em].join('|');
    if (instrSig[r.id] === sig && cur[r.id]) return;
    instrSig[r.id] = sig;
    A.INSTR_NAMES[r.id] = r.name;                                                  // a renamed instructor shows the new name everywhere
    const wi = A.WOMEN.indexOf(r.id); if (r.woman && wi < 0) A.WOMEN.push(r.id); else if (!r.woman && wi >= 0) A.WOMEN.splice(wi, 1);
    if (r.active === false) A.INACTIVE.add(r.id); else A.INACTIVE.delete(r.id);
    const L = INSTRUCTORS.find((i) => i.id === r.id);
    if (L) Object.assign(L, { name: r.name, w: !!r.woman, years: r.years || 0, active: r.active !== false });
    else INSTRUCTORS.push({ id: r.id, name: r.name, w: !!r.woman, fit: 85, years: r.years || 0, active: r.active !== false });
    (cur[r.id] ? changed : fresh).push([r, em]);
  });
  if (!fresh.length && !changed.length) return;
  const carFor = (s, id) => { if (!s.cars[id]) { const f = (A.get().fleet || []).find((c) => c.id === id) || {}; s.cars[id] = { id, name: f.name || id, model: f.model || 'Car', plate: f.plate || '', status: f.status === 'off' ? 'off' : 'ok', service: '—', insurance: '—' }; } };
  S.set((s) => {
    fresh.forEach(([r, em]) => {
      carFor(s, r.car);
      s.instrs[r.id] = { name: r.name, shift: [r.shift_start, r.shift_end], car: r.car, checkin: null, leave: [], phone: r.phone || '', email: em, years: r.years || 0, active: r.active !== false, daily: [0, 0, 0, 0, 0, 0], monthBase: 0 };
      s.notifs[r.id] = s.notifs[r.id] || [];
    });
    changed.forEach(([r, em]) => {
      const x = s.instrs[r.id];
      Object.assign(x, { name: r.name, phone: r.phone || '', years: r.years || 0, shift: [r.shift_start, r.shift_end], email: em || x.email || '', active: r.active !== false });
      if (r.car && r.car !== x.car) { carFor(s, r.car); x.car = r.car; }
    });
  });
}
async function instructorEmails() {        // the login email is private: only the instructor (own) and the office/owner can read it
  if (!staffSession()) return {};
  try { const { data } = await sb.from('profiles').select('ref_id,email').eq('role', 'instructor'); const m = {}; (data || []).forEach((p) => { if (p.ref_id) m[p.ref_id] = p.email || ''; }); return m; } catch (e) { return {}; }
}
export async function loadInstructors() {
  try { const [r, em] = await Promise.all([sb.from('instructors').select('*'), instructorEmails()]); registerInstructors(r.data, em); } catch (e) { /* offline: the built-in list still works */ }
}

/* Vehicles: id, name, model, registration, type, active and on/off the road follow the database in every screen. */
const short = (d) => (d ? `${+d.slice(8, 10)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+d.slice(5, 7) - 1]}` : '');
const longD = (d) => (d ? LR.fmtDate(d) : '—');
function fleetAlert(c) {            // the paper that runs out first, if it is due within 30 days (or already past)
  const due = (d) => d && LR.diffDays(d, TODAY) < 30, past = (d) => LR.diffDays(d, TODAY) < 0;
  if (due(c.service)) return `${c.name} service ${past(c.service) ? 'was due' : 'due'} ${short(c.service)}`;
  if (c.kind === 'car' && due(c.puc)) return `${c.name} pollution certificate ${past(c.puc) ? 'expired' : 'due'} ${short(c.puc)}`;
  if (due(c.insurance)) return `${c.name} insurance ${past(c.insurance) ? 'expired' : 'expires'} ${short(c.insurance)}`;
  return '';
}
let vehSig = '';
function applyVehicles(rows) {
  const sig = JSON.stringify(rows); if (sig === vehSig) return; vehSig = sig;
  rows.forEach((r) => {                                                    // learner booking list (read by the booking rules)
    let c = CARS.find((x) => x.id === r.id); if (!c) { c = { id: r.id }; CARS.push(c); }
    Object.assign(c, { name: r.name, model: r.model || '', plate: r.plate || '', kind: r.kind, active: r.active !== false, off: r.status === 'off' });
  });
  A.set((a) => rows.forEach((r) => {                                       // office fleet
    let f = a.fleet.find((x) => x.id === r.id); if (!f) { f = { id: r.id, fuel: [], svc: [], breaks: [], alert: '' }; a.fleet.push(f); }
    Object.assign(f, { name: r.name, model: r.model || (r.kind === 'car' ? 'Car' : 'Scooter'), plate: r.plate || '', kind: r.kind, active: r.active !== false, status: r.status === 'off' ? 'off' : 'ok', problem: r.status === 'off' ? (r.problem || 'Off road') : '' });
    if ('service_due' in r) { f.service = r.service_due || null; f.insurance = r.insurance_due || null; f.puc = r.puc_due || null; }
    f.alert = fleetAlert(f);
  }));
  S.set((s) => rows.forEach((r) => {                                       // instructor / schedule store (only the vehicles it already tracks)
    const c = s.cars[r.id]; if (!c) return;
    Object.assign(c, { name: r.name, model: r.model || c.model, plate: r.plate || c.plate, status: r.status === 'off' ? 'off' : 'ok' });
    if (r.status === 'off') c.problem = r.problem || c.problem || 'Off road'; else delete c.problem;
    if ('service_due' in r) { c.service = longD(r.service_due); c.insurance = longD(r.insurance_due); }
  }));
  LS.set(() => {});                                                        // wake the learner screens
}
export async function loadVehicles() {
  try {
    const { data, error } = await (staffSession() ? sb.from('vehicles').select('*') : sb.rpc('fleet_public'));
    if (!error && Array.isArray(data) && data.length) applyVehicles(data);
  } catch (e) { /* offline: the built-in list still works */ }
}
const friendlyMsg = (e, fallback) => {
  const m = (e && e.message) || '';
  if (/Could not find the function|schema cache/i.test(m)) return 'This is not switched on in the database yet (run file 19).';
  return m.replace(/^.*?(Only |Enter |Pick |Choose |A vehicle|Another vehicle|An account|An instructor|That |This |You can|Car |Scooter |[A-Z][a-z]+ [A-Za-z]+ (has|already))/, '$1') || fallback;
};
const rpc = async (name, args, what) => {
  try { const { data, error } = await sb.rpc(name, args); if (error) { warn(what, error); return { ok: false, msg: friendlyMsg(error, 'That did not save. Please try again.') }; } return { ok: true, data }; }
  catch (e) { return { ok: false, msg: 'Could not reach the database. Check your internet and try again.' }; }
};
/* office: vehicles */
export async function addVehicle(v) { const r = await rpc('add_vehicle', { p_kind: v.kind, p_model: v.model, p_plate: v.plate, p_service: v.service || null, p_insurance: v.insurance || null, p_puc: v.puc || null, p_name: v.name || null }, 'add vehicle'); if (r.ok) await loadVehicles(); return r; }
export async function updateVehicle(v) { const r = await rpc('update_vehicle', { p_id: v.id, p_name: v.name, p_kind: v.kind, p_model: v.model, p_plate: v.plate, p_service: v.service || null, p_insurance: v.insurance || null, p_puc: v.puc || null }, 'edit vehicle'); if (r.ok) await loadVehicles(); return r; }
export async function setVehicleActive(id, active) { const r = await rpc('set_vehicle_active', { p_id: id, p_active: !!active }, 'vehicle in use'); if (r.ok) await loadVehicles(); return r; }
export async function pushVehicleStatus(id, status, problem) { const r = await rpc('set_vehicle_status', { p_id: id, p_status: status, p_problem: problem || null }, 'vehicle status'); if (!r.ok) chip(r.msg); else vehSig = ''; return r; }
/* office / owner / instructor: people */
export async function updateInstructor(v) { const r = await rpc('update_instructor', { p_id: v.id, p_name: v.name, p_phone: v.phone, p_email: v.email, p_years: v.years, p_woman: !!v.woman, p_shift: v.shift, p_car: v.car }, 'edit instructor'); if (r.ok) { Object.keys(instrSig).forEach((k) => delete instrSig[k]); await loadInstructors(); } return r; }
export async function updateMyProfile(v) { const r = await rpc('update_my_profile', { p_name: v.name, p_phone: v.phone, p_email: v.email, p_years: v.years }, 'edit profile'); if (r.ok) { try { const ss = JSON.parse(localStorage.getItem('fg_session') || 'null'); if (ss && ss.role === 'instructor') { ss.name = v.name; localStorage.setItem('fg_session', JSON.stringify(ss)); } } catch (e) { /* private mode */ } Object.keys(instrSig).forEach((k) => delete instrSig[k]); await loadInstructors(); } return r; }
export async function setInstructorActive(id, active) { const r = await rpc('set_instructor_active', { p_id: id, p_active: !!active }, 'instructor active'); if (r.ok) { Object.keys(instrSig).forEach((k) => delete instrSig[k]); await loadInstructors(); } return r; }
/* read state: opening the bell marks the saved notifications as read in the database too (RLS limits this to your own) */
export async function pushNotifsRead() { try { const { error } = await sb.from('notifications').update({ read: true }).eq('read', false); if (error) warn('mark read', error); } catch (e) { warn('mark read', e); } }

/* Office: get (or renew) the private parent-progress link for a learner */
export async function parentLink(learnerId, renew = false) {
  try {
    const { data, error } = await sb.rpc('parent_link', { p_learner: learnerId, p_new: !!renew });
    if (error) { warn('parent link', error); return { ok: false, msg: /Could not find the function|schema cache/i.test(error.message || '') ? 'Parent links are not switched on in the database yet (run file 16).' : String(error.message || 'Could not make the link.').replace(/^.*?(Only |This learner)/, '$1') }; }
    const base = location.href.replace(/[^/]*([?#].*)?$/, '');
    return { ok: true, url: base + 'parent.html?t=' + data };
  } catch (e) { warn('parent link', e); return { ok: false, msg: 'No connection. Try again.' }; }
}

/* Office / Owner: add an instructor and their login (a secure database function checks the caller's role) */
export async function addInstructor(v) {
  try {
    const { data, error } = await sb.rpc('add_instructor', { p_name: v.name, p_email: v.email, p_password: v.password, p_phone: v.phone, p_years: v.years, p_woman: v.woman, p_shift: v.shift, p_car: v.car });
    if (error) { warn('add instructor', error); return { ok: false, msg: friendlyDb(error.message) }; }
    await loadInstructors(); return { ok: true, id: data };
  } catch (e) { return { ok: false, msg: 'Could not reach the database. Check your internet and try again.' }; }
}
const friendlyDb = (m) => (/Could not find the function|schema cache/i.test(m || '') ? 'Add-instructor is not switched on in the database yet (run file 14).' : String(m || 'Could not add the instructor.').replace(/^.*?(Only |Enter |The password|An account|Pick )/, '$1'));

/* lessons booked elsewhere appear in the school store; status, time and notes follow */
const SKILL_NAMES = ['Steering', 'Clutch control', 'Gear change', 'Lane change', 'Reverse parking', 'Hill start', 'Mirrors', 'Parking'];
const dbStatus = (x) => (x.status === 'late' && /^No-show/i.test(x.note || '') ? 'noshow' : x.status);
function mergeSchoolLessons(lessons, learnerRows) {
  const s0 = S.get(), l0 = LS.get();
  const aaravIds = new Set(l0.lessons.map((x) => x.id));
  lessons = lessons.filter((x) => !aaravIds.has(x.id));
  const localIds = new Map(s0.lessons.map((x) => [x.id, x]));
  const sig = (x) => [x.status, x.day, x.start_min, x.instr_id, x.vehicle_id, x.note, x.stars].join('|');
  const addL = lessons.filter((x) => !localIds.has(x.id));
  const chg = lessons.filter((x) => { const y = localIds.get(x.id); return y && y.fromDb && y.sig !== sig(x); });
  const rowIds = new Set((learnerRows || []).map((r) => r.id));
  // a learner the database will not show us (not assigned to this instructor yet) still gets a placeholder, so their booked lesson is never hidden
  const ghost = [...new Set(lessons.map((x) => x.learner_id))].filter((id) => id && id !== 'aarav' && !rowIds.has(id)).map((id) => ({ id, name: 'New learner', area: '', phone: '', instr_id: null }));
  const needStub = [...(learnerRows || []), ...ghost].filter((r) => r.id !== 'aarav' && !s0.learners.some((y) => y.id === r.id && !y.ghost) && lessons.some((x) => x.learner_id === r.id));
  if (!addL.length && !chg.length && !needStub.length) return false;
  S.set((s) => {
    needStub.forEach((r) => { const k = s.learners.findIndex((y) => y.id === r.id && y.ghost); if (k >= 0) s.learners.splice(k, 1); s.learners.push({ id: r.id, ghost: r.name === 'New learner' && !rowIds.has(r.id), name: r.name, area: r.area || 'Pune', pickup: (r.area || 'Pune') + ', Pune', phone: r.phone || '', instr: r.instr_id, done: 0, total: 20, ready: 0, skills: SKILL_NAMES.map((n) => [n, 0]), women: !!r.woman_only, test: null, stage: 'wait', prev: null, reassigned: null, linked: false, notes: [], fromDb: true }); });
    const put = (x, y) => Object.assign(y, { date: x.day, start: x.start_min, dur: x.dur, instr: x.instr_id, car: x.vehicle_id, learner: x.learner_id, status: dbStatus(x), noteDone: !!x.note, text: x.note || '', stars: x.stars || 0, attend: dbStatus(x) === 'noshow' ? 'noshow' : (x.note ? 'present' : undefined), fromDb: true, sig: sig(x) });
    addL.forEach((x) => { const y = { id: x.id }; put(x, y); s.lessons.push(y); });
    chg.forEach((x) => put(x, s.lessons.find((z) => z.id === x.id)));
    // each learner's progress and notes come from their finished lessons
    s.learners.filter((r) => r.fromDb).forEach((r) => {
      const dn = s.lessons.filter((z) => z.learner === r.id && (z.status === 'done' || z.status === 'noshow')).sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1));
      const good = dn.filter((z) => z.status === 'done' && z.stars);
      const avg = good.length ? good.reduce((t, z) => t + z.stars, 0) / good.length : 0;
      r.done = dn.length; r.ready = Math.min(100, Math.round(avg * 20 * Math.min(1, good.length / 10)));
      r.skills = SKILL_NAMES.map((n) => [n, r.ready]);
      r.notes = dn.filter((z) => z.text).map((z, i) => ({ id: z.id + 'n', no: i + 1, date: z.date, instr: z.instr, text: z.text, stars: z.stars || 3 })).reverse();
    });
  });
  return true;
}

/* the instructor saves a lesson as done or no-show, with a note and stars */
export async function pushLessonDone(id, noshow, note, stars) {
  try {
    const row = noshow ? { status: 'late', note: 'No-show. ' + (note || ''), stars: null } : { status: 'done', note: note || 'Lesson completed.', stars };
    const { error } = await sb.from('lessons').update(row).eq('id', id); if (error) warn('lesson note', error);
  } catch (e) { warn('lesson note', e); }
}

/* ---------------- OFFICE and OWNER: pull ---------------- */
async function pullAdmin() {
  try {
    const [lr, er, nr, pr, ssr, ir, em, vr] = await Promise.all([
      sb.from('learners').select('*'), sb.from('enquiries').select('*').order('created_at', { ascending: false }),
      sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40),
      sb.from('payments').select('*'), sb.from('lessons').select('*'), sb.from('instructors').select('*'), instructorEmails(), sb.from('vehicles').select('*'),
    ]);
    if (Array.isArray(vr.data) && vr.data.length) applyVehicles(vr.data);   // vehicles first: instructors may use a car added a moment ago
    registerInstructors(ir.data, em);
    const learners = lr.data || [], enqs = er.data || [], notifs = nr.data || [], pays = pr.data || [], lessons = ssr.data || [];
    const a0 = A.get(), s0 = S.get(), l0 = LS.get();

    /* learners: add website signups; keep money in step */
    const have = new Set(a0.roster.map((r) => r.id));
    const newL = learners.filter((l) => !have.has(l.id));
    const paidUp = learners.filter((l) => { const r = a0.roster.find((x) => x.id === l.id); return r && r.id !== 'aarav' && l.paid > r.paid; });
    const docKey = (arr, files) => arr.join() + JSON.stringify(files || {});
    const docUp = learners.filter((l) => { const r = a0.roster.find((x) => x.id === l.id); if (!r || r.id === 'aarav') return false; const d = docsFromDb(l.docs); if (!d.any) return false; const merged = DOC_IDS.map((id, i) => d.present[id] || r.docs[i]); return docKey(merged, d.files) !== docKey(r.docs, r.docFiles); });

    /* enquiries and notifications */
    const haveE = new Set(a0.enquiries.map((e) => e.id));
    const newE = enqs.filter((e) => !haveE.has(e.id));
    const haveN = new Set(a0.notifs.map((n) => n.id));
    const newN = notifs.filter((n) => !haveN.has('db' + n.id));
    const haveP = new Set(a0.payments.map((p) => p.id));
    const newP = pays.filter((p) => !haveP.has(p.id));

    if (newL.length || paidUp.length || docUp.length || newE.length || newN.length || newP.length) {
      A.set((a) => {
        a.live.learners += newL.length;
        newL.forEach((l) => a.roster.push({
          id: l.id, name: l.name, area: l.area || 'Pune', phone: l.phone || '', course: l.course_id || 'carlic', vehicle: l.vehicle || 'car',
          instr: l.instr_id || 'ramesh', parent: l.parent || '', women: !!l.woman_only, fee: l.fee || 0, paid: l.paid || 0, ll: l.ll_issue || null,
          applied: !!l.ll_applied, docs: DOC_IDS.map((id) => docsFromDb(l.docs).present[id] || 'pend'), docFiles: docsFromDb(l.docs).files, stage: l.stage || 'docs', test: null, joined: l.joined, car: l.car_id || 'car3',
          extra: 0, notes: [], retest: null, fromWebsite: true,
        }));
        paidUp.forEach((l) => { const r = a.roster.find((x) => x.id === l.id); r.paid = l.paid; });
        docUp.forEach((l) => { const r = a.roster.find((x) => x.id === l.id), d = docsFromDb(l.docs); r.docs = DOC_IDS.map((id, i) => d.present[id] || r.docs[i]); r.docFiles = d.files; });
        newE.forEach((e) => a.enquiries.unshift({
          id: e.id, col: e.col, name: e.name, phone: e.phone || '', area: e.area || 'Pune', vehicle: e.vehicle || 'car', source: e.source,
          ll: false, pickup: '', notes: e.notes || '', trial: null, parent: e.parent || '',
        }));
        newN.slice().reverse().forEach((n) => a.notifs.unshift({ id: 'db' + n.id, kind: n.kind || 'info', text: n.body, when: '', at: Date.parse(n.created_at), read: !!n.read }));
        newP.forEach((p) => a.payments.unshift({
          id: p.id, date: p.paid_on, learner: p.learner_id, amount: p.amount, method: p.method, course: p.course_id, desc: p.descr || '', inv: p.invoice_id || '', govt: !!p.govt_fee,
        }));
      });
    }

    mergeSchoolLessons(lessons, learners);
  } catch (e) { warn('pullAdmin', e); }
}
export const startAdminSync = () => { every(3000, pullAdmin); live('admin', ['lessons', 'payments', 'learners', 'enquiries', 'notifications', 'vehicles', 'instructors'], pullAdmin); };

/* ---------------- INSTRUCTOR: pull my lessons ---------------- */
let onInstrChange = null;
export const onInstructorData = (f) => { onInstrChange = f; };      // the instructor screen redraws itself when a new booking arrives
async function pullInstructor() {
  try {
    const me = session();
    const [a, b, c, em, nr, vr] = await Promise.all([sb.from('lessons').select('*'), sb.from('learners').select('*'), sb.from('instructors').select('*'), instructorEmails(),
      sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40), sb.from('vehicles').select('*')]);
    if (Array.isArray(vr.data) && vr.data.length) applyVehicles(vr.data);
    registerInstructors(c.data, em);
    let redraw = false;
    const mine = me && me.id && (c.data || []).find((r) => r.id === me.id);
    if (mine && mine.active === false) { try { localStorage.setItem('fg_deactivated', '1'); } catch (e) { /* ignore */ } hardSignOut(); location.href = 'index.html'; return; }
    /* saved notifications (new bookings, office messages) join this instructor's bell, with the time they were really made */
    if (me && me.id && Array.isArray(nr.data)) {
      const have = new Set((S.get().notifs[me.id] || []).map((n) => n[4]).filter(Boolean)), fresh = nr.data.filter((n) => !have.has('db' + n.id));
      if (fresh.length) { S.set((st) => { st.notifs[me.id] = st.notifs[me.id] || []; fresh.slice().reverse().forEach((n) => st.notifs[me.id].unshift([n.body, '', !!n.read, Date.parse(n.created_at), 'db' + n.id])); }); redraw = true; }
    }
    if (!a.error && a.data && mergeSchoolLessons(a.data, b.data || [])) redraw = true;
    if (redraw && onInstrChange) onInstrChange();
  } catch (e) { warn('pullInstructor', e); }
}
export const startInstructorSync = () => { every(2000, pullInstructor); live('instr', ['lessons', 'learners', 'notifications', 'vehicles', 'instructors'], pullInstructor); };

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
      loadInstructors(), loadVehicles(),      // names, availability and the fleet follow the database
    ]);
    const l = lr.data; if (!l || ser.error) return;
    const lessons = ser.data || [], pays = pr.data || [], notifs = nr.data || [];
    const course = COURSE(l.course_id), cname = course ? course.name : 'Not enrolled yet', total = course ? course.lessons : 20;
    const paidSum = pays.reduce((t, p) => t + p.amount, 0), dueAmt = Math.max(0, (l.fee || 0) - paidSum);
    const invoices = pays.slice().sort((x, y) => (x.paid_on < y.paid_on ? -1 : 1)).map((p) => ({ id: p.invoice_id || p.id, date: p.paid_on, ...split(p.amount), amount: p.amount, status: 'paid', method: p.method, kind: 'course', desc: p.descr || 'Payment', paidOn: p.paid_on }));
    if (dueAmt > 0) invoices.push({ id: 'DUE-' + me.id, date: TODAY, ...split(dueAmt), amount: dueAmt, status: 'due', kind: 'course', desc: `${cname}, balance (due before test)` });
    const mapL = (x, i) => ({ id: x.id, no: null, date: x.day, start: x.start_min, dur: x.dur, instr: x.instr_id, car: x.vehicle_id, pickup: '', status: x.status, deducted: true, note: x.note && !/^No-show/i.test(x.note) ? x.note : undefined, stars: x.stars || undefined, attend: /^No-show/i.test(x.note || '') ? 'noshow' : (x.status === 'done' ? 'present' : undefined) });
    const st = LS.get(), init = st.realFor !== me.id;
    const sig = JSON.stringify([JSON.stringify(l.docs || []), l.name, l.fee, l.course_id, l.instr_id, lessons.map((x) => x.note + x.stars), invoices.map((i) => i.id + i.amount + i.status), lessons.map((x) => x.id + x.status + x.day + x.start_min), notifs.map((n) => n.id)]);
    if (!init && st.syncSig === sig) return;
    LS.set((s) => {
      if (init) {      // first visit of a real learner: an empty account, not the demo learner's history
        const b = freshLearner();
        Object.assign(s, b, { realFor: me.id, lessons: [], invoices: [], skills: b.skills.map(([n]) => [n, 0]), ready: 0, licence: { issue: l.ll_issue || TODAY, none: !l.ll_issue },
          docs: b.docs.map((d) => ({ ...d, status: 'pending' })), journey: { stage: 'wait', testBooked: false, testDate: null, result: null, rated: false, changed: null },
          notifications: [] });
      }
      Object.assign(s.learner, { name: l.name, phone: l.phone || '', area: l.area ? `${l.area}, Pune` : 'Pune', pickup: l.area || '', parent: l.parent || '', usual: l.instr_id || '', vehicle: l.vehicle || (COURSE(l.course_id) && COURSE(l.course_id).veh) || 'car', course: cname, fee: l.fee || 0, total, courseId: l.course_id || null });
      { const d = docsFromDb(l.docs); s.docs.forEach((x) => { const st = d.present[x.id]; x.status = st === 'ok' ? 'verified' : st === 'up' ? 'uploaded' : 'pending'; x.file = d.files[x.id] ? d.files[x.id].name : ''; }); }
      if (l.ll_issue) { s.licence.issue = l.ll_issue; s.licence.none = false; } else { s.licence.none = true; s.licence.step = l.stage === 'applied' || l.ll_applied ? 1 : 0; }
      // lessons: database wins for ones it knows; keep any not yet saved
      const known = new Map(lessons.map((x) => [x.id, x]));
      s.lessons = s.lessons.filter((x) => !known.has(x.id)).concat(lessons.map(mapL));
      s.lessons.filter((x) => x.status === 'done').sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1)).forEach((x, i) => { x.no = i + 1; });
      const rated = s.lessons.filter((x) => x.status === 'done' && x.stars);
      if (rated.length) { const avg = rated.reduce((t, x) => t + x.stars, 0) / rated.length, lvl = Math.min(100, Math.round(avg * 20 * Math.min(1, rated.length / 10))); s.skills = s.skills.map(([n]) => [n, lvl]); s.ready = lvl; }
      s.left = Math.max(0, total - s.lessons.filter((x) => x.status !== 'cancelled' && x.status !== 'refunded').length);
      s.invoices = invoices.concat(s.invoices.filter((i) => i.kind === 'extra'));
      const haveN = new Set(s.notifications.map((n) => n.id));
      notifs.slice().reverse().forEach((n) => { if (!haveN.has('db' + n.id)) s.notifications.unshift({ id: 'db' + n.id, text: n.body, when: '', at: Date.parse(n.created_at), read: !!n.read }); });
      s.syncSig = sig;
    });
  } catch (e) { warn('pullLearner', e); }
}
/* Slots other learners have taken: names stay private, only "this instructor and car are busy then". */
let busySig = '';
async function pullBusy() {
  try {
    const me = session(); if (!me || me.role !== 'learner' || LS.get().realFor !== me.id) return;
    const { data, error } = await sb.rpc('busy_slots', { p_from: TODAY }); if (error || !data) return;
    const sig = JSON.stringify(data); if (sig === busySig) return; busySig = sig;
    OTHERS.length = 0; data.forEach((r) => OTHERS.push({ date: r.day, start: r.start_min, dur: r.dur, instr: r.instr_id, car: r.vehicle_id }));
    LS.set(() => {});   // wake the screens
    if ((location.hash || '').startsWith('#/book')) dispatchEvent(new HashChangeEvent('hashchange'));
  } catch (e) { warn('slots', e); }
}
export const startLearnerSync = () => {
  loadInstructors();
  every(5000, async () => { await pullLearner(); await pullBusy(); });
  timers.push(setInterval(() => { if (!document.hidden) pullBusy(); }, 2500));
  live('learner', ['lessons', 'payments', 'notifications'], async () => { await pullLearner(); await pullBusy(); });
};

/* ---------------- PUSH: learner bookings ---------------- */
const learnerRef = () => { const me = session(); return me && me.role === 'learner' ? me.id : null; };
export async function pushLessonBooked(l, onReject) {
  const ref = learnerRef(); if (!ref) return;
  try {
    const { error } = await sb.from('lessons').insert({ id: l.id, learner_id: ref, instr_id: l.instr, vehicle_id: l.car, day: l.date, start_min: l.start, dur: l.dur, status: 'upcoming' });
    if (error) {
      warn('book', error); const m = (error.message || '').toLowerCase();
      onReject && onReject(m.includes('no_double') || m.includes('conflict') || m.includes('exclusion') ? 'That slot was just taken. Please pick another time.'
        : m.includes('no longer') || m.includes('off the road') ? 'That instructor or vehicle is not available now. Please pick another.' : 'Could not save your booking. Please try again.');
    } else if (realAccount()) pullLearner();      // the database wrote the booking notification: fetch it now so it shows at once

  } catch (e) { warn('book', e); }
}
/* status guard: a change is applied only to a lesson that is still "upcoming" in the database, so repeating the action
   (double tap, second device, page refresh) can never deduct or move the same lesson twice */
const realAccount = () => { const me = learnerRef(); return !!me && LS.get().realFor === me; };
export async function pushLessonChanged(l, onReject) {
  if (!learnerRef()) return;
  try {
    const { data, error } = await sb.from('lessons').update({ status: l.status, day: l.date, start_min: l.start, vehicle_id: l.car }).eq('id', l.id).eq('status', 'upcoming').select('id');
    if (error) { warn('change', error); onReject && onReject('Could not save that change. Please try again.'); }
    else if (Array.isArray(data) && !data.length && realAccount()) onReject && onReject('This lesson was already changed. Your screen has been refreshed.');
  } catch (e) { warn('change', e); onReject && onReject('Could not save that change. Check your connection and try again.'); }
}
/* move a lesson: new time first (the database checks for clashes), then record the used lesson at the old slot (late moves) */
export async function pushLessonMoved(l, usedRow, onReject) {
  const ref = learnerRef(); if (!ref) return;
  try {
    const { data, error } = await sb.from('lessons').update({ day: l.date, start_min: l.start, vehicle_id: l.car }).eq('id', l.id).eq('status', 'upcoming').select('id');
    if (error) { warn('move', error); const m = (error.message || '').toLowerCase(); return onReject && onReject(m.includes('no_double') || m.includes('exclusion') ? 'That slot was just taken, so the lesson was not moved.' : 'Could not move the lesson. Please try again.'); }
    if (Array.isArray(data) && !data.length && realAccount()) return onReject && onReject('This lesson was already changed, so it was not moved.');
    if (usedRow) {
      const r = await sb.from('lessons').insert({ id: usedRow.id, learner_id: ref, instr_id: usedRow.instr, vehicle_id: usedRow.car, day: usedRow.date, start_min: usedRow.start, dur: usedRow.dur, status: 'late' });
      if (r.error) warn('move-used', r.error);
    }
  } catch (e) { warn('move', e); onReject && onReject('Could not move the lesson. Check your connection and try again.'); }
}

/* office changed a lesson that lives in the database (a real learner's booking) */
export async function pushLessonRow(id) {
  const l = S.get().lessons.find((x) => x.id === id); if (!l || !l.fromDb) return;
  try { const { error } = await sb.from('lessons').update({ status: l.status, day: l.date, start_min: l.start, instr_id: l.instr, vehicle_id: l.car }).eq('id', id); if (error) warn('lesson change', error); } catch (e) { warn('lesson change', e); }
}

/* ---------------- DOCUMENTS: real files in Supabase Storage, status saved on the learner row ---------------- */
const DOC_IDS = ['aadhaar', 'address', 'photos'];
const docsFromDb = (docs) => {
  const arr = Array.isArray(docs) ? docs.filter((e) => e && typeof e === 'object') : [], files = {}, present = {};
  arr.forEach((e) => { present[e.id] = e.status === 'verified' ? 'ok' : 'up'; if (e.path) files[e.id] = { path: e.path, name: e.name || e.id }; });
  return { present, files, any: arr.length > 0 };
};
const DOC_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
export async function uploadDoc(docId, file) {
  const me = learnerRef(); if (!me) return { ok: false, msg: 'Please log in again.' };
  if (!file) return { ok: false, msg: 'No file chosen.' };
  if (!DOC_TYPES[file.type]) return { ok: false, msg: 'Choose a JPG, PNG or PDF file.' };
  if (file.size > 5 * 1024 * 1024) return { ok: false, msg: 'That file is over 5 MB. Choose a smaller one.' };
  const path = `${me}/${docId}-${Date.now()}.${DOC_TYPES[file.type]}`;
  try {
    const up = await sb.storage.from('documents').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { warn('upload', up.error); return { ok: false, msg: 'Could not upload the file. Please try again.' }; }
    const r = await sb.rpc('set_doc', { p_doc: docId, p_name: file.name, p_path: path });
    if (r.error) {      // not saved: remove the file we just put up, so nothing is left behind, and keep the old document as it was
      warn('set_doc', r.error); sb.storage.from('documents').remove([path]).catch(() => {});
      return { ok: false, msg: 'The file went up but could not be saved. Your existing document was kept. Please try again.' };
    }
    const oldPath = r.data;   // the file this one replaces: deleted only now that the new one is safely saved
    if (oldPath && oldPath !== path) { try { const d = await sb.storage.from('documents').remove([oldPath]); if (d.error) warn('old file', d.error); } catch (e) { warn('old file', e); } }
    const replaced = !!oldPath;
    return { ok: true, name: file.name, replaced };
  } catch (e) { warn('upload', e); return { ok: false, msg: 'No connection. Check the internet and try again.' }; }
}
export async function pushDocStatus(learnerId, docId, status) {      // office: 'verified' or 'pending' (send back)
  try { const { error } = await sb.rpc('verify_doc', { p_learner: learnerId, p_doc: docId, p_status: status }); if (error) { warn('verify_doc', error); return false; } return true; } catch (e) { warn('verify_doc', e); return false; }
}
export async function docUrl(path) {                                 // office: a link to the learner's file that works for 5 minutes
  try { const { data, error } = await sb.storage.from('documents').createSignedUrl(path, 300); if (error) { warn('doc url', error); return null; } return data.signedUrl; } catch (e) { warn('doc url', e); return null; }
}
export const DOC_ORDER = DOC_IDS;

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
/* office changes a learner's licence step (test booked, passed, failed, documents done): keep the database, and so the parent link, in step */
export async function pushLearnerStage(id) {
  try {
    const x = A.get().roster.find((r) => r.id === id); if (!x) return;
    const { error } = await sb.from('learners').update({ stage: x.stage, test_date: (x.test && x.test.date) || null, ll_applied: x.stage !== 'docs' }).eq('id', id);
    if (error) warn('learner stage', error);
  } catch (e) { warn('learner stage', e); }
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
