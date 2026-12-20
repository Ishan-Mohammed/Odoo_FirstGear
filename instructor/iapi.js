/* Everything the instructor screens call. Each function reads or changes the school store, and, for Aarav,
   the learner store, so both sides stay in sync. Later each one becomes a fetch(). */
import * as S from './data.js';
import * as LS from '../learner/store.js';
import { TODAY } from '../learner/seed.js';
import * as LR from '../learner/rules.js';
import * as R from './irules.js';
import * as SYNC from '../sync.js';

export const NOW = S.NOW_MIN;
const guard = () => { if (sessionStorage.getItem('fg_ifail') === '1') throw new Error('Network error'); };
export const setFail = (on) => sessionStorage.setItem('fg_ifail', on ? '1' : '0');
export const failing = () => sessionStorage.getItem('fg_ifail') === '1';
const addDays = LR.addDays;
export const weekStart = () => addDays(TODAY, -6);          // the demo Sunday ends a Mon to Sun week
const clone = (x) => JSON.parse(JSON.stringify(x));

/* the demo clock keeps ticking from 10:00, one minute per real minute, only for countdown text */
export const liveNow = () => { let t = +sessionStorage.getItem('fg_iclock'); if (!t) { t = Date.now(); sessionStorage.setItem('fg_iclock', t); } return NOW + Math.min(180, Math.floor((Date.now() - t) / 60000)); };

export const me = () => { try { const s = JSON.parse(localStorage.getItem('fg_session')); return s && s.role === 'instructor' ? s : null; } catch (e) { return null; } };

/* ---------- merged views ---------- */
const aaravLessons = () => LS.get().lessons.filter((l) => l.date >= TODAY && ['upcoming', 'done', 'late'].includes(l.status))
  .map((l) => ({ id: 'L:' + l.id, src: l.id, date: l.date, start: l.start, dur: l.dur, instr: l.instr, car: l.car, learner: 'aarav', status: l.status, noteDone: l.status === 'done' && !!l.note, pickup: l.pickup, carWait: !!l.carPending, coverWait: !!l.coverWait, movedFrom: l.movedFrom || null, cancelledAt: l.status === 'late' ? '8:45 AM' : null, no: l.no }));
export const allLessons = () => [...S.get().lessons, ...aaravLessons()];
export const lessonById = (id) => allLessons().find((l) => l.id === id);

export function learnerView(id) {
  const st = S.get(); const l = st.learners.find((x) => x.id === id); if (!l) return null;
  if (!l.linked) return { ...l, notes: [...l.notes].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.no - a.no)) };
  const ls = LS.get();
  const done = ls.lessons.filter((x) => x.status === 'done');
  const notes = done.filter((x) => x.note).map((x) => ({ id: 'A' + x.id, no: x.no, date: x.date, instr: x.instr, text: x.note, stars: x.stars || 3 })).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.no - a.no));
  const stageMap = { wait: 'wait', unlocked: 'wait', testday: 'test', passed: 'test', failed: 'test' };
  return { ...l, name: ls.learner.name, area: ls.learner.area, pickup: ls.learner.pickup, phone: ls.learner.phone || l.phone, done: done.length, total: ls.learner.total, ready: ls.ready, skills: ls.skills.map((s) => [s[0], s[1]]), notes, stage: stageMap[ls.journey.stage] || 'wait', instr: ls.learner.usual || 'ramesh' };
}
export const learnerName = (id) => (S.get().learners.find((x) => x.id === id) || {}).name || '';
const iname = (id) => S.get().instrs[id].name;
export const firstName = (n) => n.split(' ')[0];

const sortL = (a, b) => (a.date === b.date ? a.start - b.start : a.date < b.date ? -1 : 1);

/* ---------- Today ---------- */
export function getToday(iid) {
  guard(); const st = S.get(); const ins = st.instrs[iid]; const car = st.cars[ins.car];
  const all = allLessons();
  const mine = all.filter((l) => l.instr === iid && l.date === TODAY).sort(sortL);
  const nextL = mine.find((l) => l.status === 'upcoming' && !l.carWait && l.start >= NOW) || mine.find((l) => l.status === 'upcoming' && l.start >= NOW);
  const alerts = [];
  Object.values(st.cars).filter((c) => c.status === 'off').forEach((c) => alerts.push({ kind: c.id === ins.car ? 'danger' : 'warn', icon: 'car', text: c.id === ins.car ? `Your car (${c.name}) is off road` : `${c.name} is off road` }));
  st.learners.filter((l) => l.reassigned === iid).forEach((l) => alerts.push({ kind: 'info', icon: 'profile', text: `New learner: ${l.name} (from ${l.prev})` }));
  mine.filter((l) => l.status === 'late').forEach((l) => alerts.push({ kind: 'warn', icon: 'warn', text: `Late cancel: ${learnerName(l.learner)} ${LR.fmtMin(l.start)} · lesson used` }));
  const movedOut = all.filter((l) => l.movedFrom === iid);
  const onLeave = R.leaveDays(ins, TODAY);
  const tests = st.learners.filter((l) => l.instr === iid && l.test).map((l) => learnerView(l.id));
  return { ins, iid, car, lessons: mine, nextL, alerts, movedOut, onLeave, tests, pending: R.pendingNotes(mine),
    hoursSoFar: R.hoursTaught(mine), hoursAll: mine.filter((l) => l.status !== 'late').reduce((s, l) => s + l.dur, 0) / 60 };
}
export function notesPendingFor(iid) { return R.pendingNotes(allLessons().filter((l) => l.instr === iid && l.date === TODAY)); }

/* ---------- Schedule ---------- */
export function getWeek(iid, start) {
  guard(); const st = S.get(); const ins = st.instrs[iid]; const all = allLessons().filter((l) => l.instr === iid);
  const mon = start || weekStart();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(mon, i), past = date < TODAY;
    const list = past ? [] : all.filter((l) => l.date === date).sort(sortL);
    const summary = past ? (i < 6 && mon === weekStart() ? ins.daily[i] : 0) : null;
    const hrs = date === TODAY ? R.hoursTaught(all.filter((l) => l.date === TODAY)) : summary;
    return { date, past, list, count: past ? Math.round((summary || 0) / 0.75) : list.length, hrs, leave: R.leaveDays(ins, date) };
  });
  return { mon, days, ins };
}

/* ---------- Learners ---------- */
export function getLearners(iid) {
  guard(); const st = S.get();
  const mine = st.learners.filter((l) => l.instr === iid || (iid === 'anil' && l.prev === 'Anil Gaikwad')).map((l) => learnerView(l.id));
  return mine.map((l) => ({ ...l, last: l.notes[0] || null, newToMe: !!l.prev && l.reassigned === iid, reassignedTo: iid === 'anil' && l.reassigned ? st.instrs[l.reassigned].name : null }));
}
export function getLearner(id) {
  guard(); const l = learnerView(id); if (!l) return null;
  const lastLesson = allLessons().filter((x) => x.learner === id && x.status === 'done').sort(sortL).pop() || allLessons().filter((x) => x.learner === id && x.status === 'upcoming').sort(sortL)[0];
  return { l, lastLesson, instrName: iname(l.instr) };
}

/* ---------- Note (shared with the learner side) ---------- */
export function getNoteLesson(lid) {
  guard(); const l = lessonById(lid); if (!l) return null;
  return { l, learner: learnerView(l.learner), instrName: iname(l.instr) };
}
export function submitNote(lid, { attend, ratings, chips, text, ready }) {
  guard(); const l = lessonById(lid); if (!l) return { ok: false, msg: 'Lesson not found.' };
  const noshow = attend === 'noshow';
  const rated = Object.entries(ratings);
  const note = [...chips, text.trim()].filter(Boolean).join('. ').replace(/\.\./g, '.') || (noshow ? 'No-show. Lesson used.' : 'Lesson completed.');
  const stars = rated.length ? Math.max(1, Math.min(5, Math.round(rated.reduce((s, r) => s + r[1], 0) / rated.length))) : 3;
  if (l.src) {                                                // Aarav: write into the learner store
    LS.set((s) => {
      const x = s.lessons.find((y) => y.id === l.src); if (!x) return;
      if (x.status === 'upcoming') { x.status = 'done'; if (!x.deducted) { s.left = Math.max(0, s.left - 1); x.deducted = true; } }
      x.attend = attend; x.note = note; x.stars = stars; x.instr = l.instr;
      if (!noshow) {
        rated.forEach(([name, r]) => { const n = R.learnerSkillName(name); const sk = s.skills.find((q) => q[0] === n); if (sk) sk[1] = R.newSkill(sk[1], r); else s.skills.push([n, R.newSkill(50, r)]); });
        s.ready = ready ? Math.max(90, R.avgSkills(s.skills)) : Math.max(s.ready, R.avgSkills(s.skills));
      }
      if (ready) s.learner.readyForTest = true;
      s.notifications.unshift({ id: 'n' + Date.now(), text: `New note from ${firstName(iname(l.instr))} on your lesson ${x.no || ''}`.replace('  ', ' '), when: '', at: Date.now(), read: false });
    });
  } else {
    S.set((st) => {
      const x = st.lessons.find((y) => y.id === l.id); const lr = st.learners.find((y) => y.id === x.learner);
      const wasUp = x.status === 'upcoming';
      x.status = noshow ? 'noshow' : 'done'; x.attend = attend; x.noteDone = true; x.text = note; x.stars = stars;
      if (wasUp && !noshow) lr.done = Math.min(lr.total, lr.done + 1);
      if (wasUp && noshow) lr.done = Math.min(lr.total, lr.done + 1);
      if (!noshow) {
        rated.forEach(([name, r]) => { const sk = lr.skills.find((q) => q[0] === name); if (sk) sk[1] = R.newSkill(sk[1], r); });
        lr.ready = ready ? Math.max(90, R.avgSkills(lr.skills)) : Math.max(lr.ready, R.avgSkills(lr.skills));
      }
      if (ready) lr.test = 'Ready';
      lr.notes.push({ id: `${lr.id}-n${Date.now()}`, no: lr.done, date: TODAY, instr: x.instr, text: note, stars });
    });
  }
  if (l.fromDb) SYNC.pushLessonDone(l.id, noshow, note, stars);
  return { ok: true, ready, noshow };
}

/* ---------- Check-in, notifications ---------- */
export function checkIn(iid) {
  guard(); const car = S.get().instrs[iid].car;
  if (S.get().cars[car].status !== 'ok') return { ok: false, msg: `${S.get().cars[car].name} is off road. You cannot check in.` };
  const time = LR.fmtMin(NOW);
  S.set((st) => { st.instrs[iid].checkin = { time, car }; });
  return { ok: true, time, car };
}
export const notifsOf = (iid) => (S.get().notifs[iid] || []).map((n, i) => ({ i, text: n[0], when: n[1], at: n[3] || 0, read: !!n[2] }));
export const unread = (iid) => notifsOf(iid).filter((n) => !n.read).length;
export function markAllRead(iid) { S.set((st) => { st.notifs[iid].forEach((n) => { n[2] = true; }); }); SYNC.pushNotifsRead(); }
const ping = (st, iid, text) => { (st.notifs[iid] = st.notifs[iid] || []).unshift([text, '', false, Date.now()]); };
const aaravPing = (text) => LS.set((s) => { s.notifications.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 4), text, when: '', at: Date.now(), read: false }); });

/* ---------- Rule 3: leave ---------- */
export function leavePlan(iid, from, to) {
  const days = []; for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const lessons = allLessons().filter((l) => l.instr === iid && days.includes(l.date) && l.status === 'upcoming').sort(sortL);
  return { lessons, days };
}
export function markLeave(iid, from, to) {
  guard(); const plan = leavePlan(iid, from, to); const moved = [];
  const st0 = S.get();
  plan.lessons.forEach((l) => {
    const lr = learnerView(l.learner);
    const cur = allLessons();
    const to_ = R.pickCover({ lesson: l, learner: lr, instrs: withLeave(st0.instrs, iid, from, to), lessons: cur, cars: st0.cars });
    moved.push({ lesson: l, to: to_ });
    if (!to_) { if (l.src) LS.set((q) => { const x = q.lessons.find((y) => y.id === l.src); x.coverWait = true; }); else S.set((st) => { st.lessons.find((y) => y.id === l.id).coverWait = true; }); return; }
    const car = st0.instrs[to_].car;
    if (l.src) {
      LS.set((s) => { const x = s.lessons.find((y) => y.id === l.src); x.instr = to_; x.car = car; x.movedFrom = iid; x.carPending = false; });
    } else S.set((st) => { const x = st.lessons.find((y) => y.id === l.id); x.instr = to_; x.car = car; x.movedFrom = iid; });
  });
  S.set((st) => {
    st.instrs[iid].leave.push([from, to]);
    moved.forEach(({ lesson, to: t }) => {
      if (!t) return;
      ping(st, t, `Lesson moved to you: ${learnerName(lesson.learner)}, ${LR.relDay(lesson.date)} ${LR.fmtMin(lesson.start)} (from ${iname(iid)}, on leave)`);
      st.pings.unshift({ learner: lesson.learner, text: `Your lesson ${LR.relDay(lesson.date)} ${LR.fmtMin(lesson.start)} moved to ${iname(t)}`, when: 'Just now' });
    });
    ping(st, iid, `Leave marked ${from === to ? LR.fmtDate(from) : LR.fmtDate(from) + ' to ' + LR.fmtDate(to)}. ${R.plural(moved.filter((m) => m.to).length, 'lesson')} moved.`);
  });
  moved.filter((m) => m.to && m.lesson.src).forEach(({ lesson, to: t }) => aaravPing(`Your lesson ${LR.relDay(lesson.date)} ${LR.fmtMin(lesson.start)} has moved to ${iname(t)} (${firstName(iname(iid))} is on leave)`));
  return { moved, notified: moved.filter((m) => m.to).length, stuck: moved.filter((m) => !m.to).length };
}
const withLeave = (instrs, iid, from, to) => ({ ...instrs, [iid]: { ...instrs[iid], leave: [...instrs[iid].leave, [from, to]] } });

/* ---------- Rule 4: vehicle problem ---------- */
export function reportProblem(iid, kind, note) {
  guard(); const st0 = S.get(); const ins = st0.instrs[iid]; const carId = ins.car;
  if (st0.cars[carId].status !== 'ok') return { ok: false, msg: `${st0.cars[carId].name} is already off road.` };
  const remaining = allLessons().filter((l) => l.instr === iid && l.date === TODAY && l.status === 'upcoming' && l.start >= NOW).sort(sortL);
  S.set((st) => { st.cars[carId].status = 'off'; st.cars[carId].problem = kind + (note ? ': ' + note : ''); });
  SYNC.pushVehicleStatus(carId, 'off', kind + (note ? ': ' + note : ''));      // saved in the database for every screen
  const cars = S.get().cars; const res = [];
  remaining.forEach((l) => {
    const car = R.pickCar(l, allLessons().filter((x) => x.id !== l.id), cars);
    res.push({ lesson: l, car });
    if (l.src) LS.set((s) => { const x = s.lessons.find((y) => y.id === l.src); if (car) { x.car = car; x.carPending = false; } else x.carPending = true; });
    else S.set((st) => { const x = st.lessons.find((y) => y.id === l.id); if (car) { x.car = car; x.carWait = false; } else x.carWait = true; });
  });
  const ok = res.filter((r) => r.car); const wait = res.filter((r) => !r.car);
  S.set((st) => {
    ping(st, iid, `Car problem reported: ${kind}. ${st.cars[carId].name} is off road.`);
    ok.forEach(({ lesson, car }) => st.pings.unshift({ learner: lesson.learner, text: `Your car changed to ${st.cars[car].name}`, when: 'Just now' }));
  });
  ok.filter((r) => r.lesson.src).forEach((r) => aaravPing(`Your car for ${LR.fmtMin(r.lesson.start)} today changed to ${cars[r.car].name} (${R.problemBanner(0) && 'vehicle problem'})`.replace(' (vehicle problem)', '')));
  wait.filter((r) => r.lesson.src).forEach(() => aaravPing('Your car for today is being assigned by the office. We will tell you as soon as it is ready.'));
  const carNames = [...new Set(ok.map((r) => cars[r.car].name))].join(' and ');
  return { ok: true, remaining: remaining.length, moved: ok.length, waiting: wait.length, carNames, carId };
}

/* ---------- Pay ---------- */
export function getPay(iid) {
  guard(); const st = S.get(); const ins = st.instrs[iid];
  const mine = allLessons().filter((l) => l.instr === iid && l.date === TODAY).sort(sortL);
  const today = R.hoursTaught(mine);
  const bars = [...ins.daily, today];
  const week = bars.reduce((s, x) => s + x, 0);
  const month = ins.monthBase + today;
  const prevWeeks = Math.max(0, month - week);
  return { today, week, month, bars, monthBars: [prevWeeks / 3, prevWeeks / 3, prevWeeks / 3, week], taughtToday: mine.filter(R.taught), lateToday: mine.filter((l) => l.status === 'late') };
}

/* ---------- Vehicle ---------- */
export function getVehicle(iid) {
  guard(); const st = S.get(); const ins = st.instrs[iid]; const car = st.cars[ins.car];
  const driver = Object.entries(st.instrs).find(([, v]) => v.checkin && v.checkin.car === car.id);
  return { ins, car, driver: driver ? { name: driver[1].name, time: driver[1].checkin.time } : null, fines: st.fines.filter((f) => f.car === car.id || f.driver === ins.name), fuel: st.fuel[car.id].slice(0, 3), cars: st.cars,
    remaining: allLessons().filter((l) => l.instr === iid && l.date === TODAY && l.status === 'upcoming' && l.start >= NOW).length, waiting: allLessons().filter((l) => l.instr === iid && l.carWait) };
}

/* ---------- Demo controls ---------- */
export function demo(kind, iid) {
  if (kind === 'pending') {
    S.set((st) => { ['s2', 's3', 's6'].forEach((id) => { const x = st.lessons.find((l) => l.id === id); if (x) { x.status = 'done'; x.noteDone = false; delete x.attend; } }); });
    return 'Two notes are pending now';
  }
  if (kind === 'breakdown') { const r = reportProblem(iid, 'Brakes', 'Demo'); return r; }
  if (kind === 'leave') { return markLeave(iid, addDays(TODAY, 1), addDays(TODAY, 1)); }
  if (kind === 'newlearner') {
    const id = 'mihir' + Date.now() % 1000;
    S.set((st) => {
      st.learners.push({ id, name: 'Mihir Sathe', area: 'Karve Nagar', pickup: 'Karve Nagar, Pune', phone: '9822077777', instr: iid, done: 4, total: 20, ready: 30, skills: S.SKILLS.map((n, i) => [n, [45, 35, 30, 25, 12, 14, 38, 20][i]]), women: false, test: null, stage: 'wait', prev: 'Anil Gaikwad', reassigned: iid, linked: false,
        notes: [[2, 'Smooth moving off. Keep the clutch steady.', 3], [3, 'Good observation at junctions.', 3], [4, 'Needs more practice on slopes.', 3]].map(([no, text, stars]) => ({ id: `m-${no}`, no, date: addDays(TODAY, -(5 - no)), instr: 'anil', text, stars })) });
      ping(st, iid, 'Learner reassigned to you: Mihir Sathe (from Anil Gaikwad, on leave)');
    });
    return id;
  }
  return null;
}
export function resetAll() { S.reset(); LS.reset(); }
export const learnerPings = () => S.get().pings;

/* ---------- Office: a car breaks down, whoever reports it. Same rule 7 as reportProblem, but keyed by car. ---------- */
export const notifyInstr = (iid, text) => S.set((st) => ping(st, iid, text));
export const notifyAarav = aaravPing;
export function breakCar(carId, kind, note, by = 'The office') {
  guard(); const car0 = S.get().cars[carId];
  if (!car0) return { ok: false, msg: 'No lessons are planned on that car.', none: true };
  if (car0.status !== 'ok') return { ok: false, msg: `${car0.name} is already off road.` };
  const remaining = allLessons().filter((l) => l.car === carId && l.date === TODAY && l.status === 'upcoming' && l.start >= NOW).sort(sortL);
  S.set((st) => { st.cars[carId].status = 'off'; st.cars[carId].problem = kind + (note ? ': ' + note : ''); });
  const cars = S.get().cars; const res = [];
  remaining.forEach((l) => {
    const car = R.pickCar(l, allLessons().filter((x) => x.id !== l.id), cars);
    res.push({ lesson: l, car });
    if (l.src) LS.set((s) => { const x = s.lessons.find((y) => y.id === l.src); if (car) { x.car = car; x.carPending = false; } else x.carPending = true; });
    else S.set((st) => { const x = st.lessons.find((y) => y.id === l.id); if (car) { x.car = car; x.carWait = false; } else x.carWait = true; });
  });
  const ok = res.filter((r) => r.car), wait = res.filter((r) => !r.car);
  S.set((st) => {
    [...new Set(remaining.map((l) => l.instr))].forEach((iid) => ping(st, iid, `${by} marked ${car0.name} off road: ${kind}. Your lessons were moved or are waiting for a car.`));
    ok.forEach(({ lesson, car }) => st.pings.unshift({ learner: lesson.learner, text: `Your car changed to ${st.cars[car].name}`, when: 'Just now' }));
  });
  ok.filter((r) => r.lesson.src).forEach((r) => aaravPing(`Your car for ${LR.fmtMin(r.lesson.start)} today changed to ${cars[r.car].name}`));
  wait.filter((r) => r.lesson.src).forEach(() => aaravPing('Your car for today is being assigned by the office. We will tell you as soon as it is ready.'));
  const to = {}; ok.forEach((r) => { to[r.car] = (to[r.car] || 0) + 1; });
  const top = Object.keys(to).sort((a, b) => to[b] - to[a])[0];
  return { ok: true, remaining: remaining.length, moved: ok.length, waiting: wait.length, carNames: [...new Set(ok.map((r) => cars[r.car].name))].join(' and '), topCar: top ? cars[top].name : '', carId, learnersMoved: ok.length };
}
export function restoreCar(carId) {
  guard(); const c = S.get().cars[carId]; if (!c) return { ok: true };
  S.set((st) => { st.cars[carId].status = 'ok'; delete st.cars[carId].problem; });
  let fixed = 0;
  allLessons().filter((l) => l.carWait).forEach((l) => {
    const car = R.pickCar(l, allLessons().filter((x) => x.id !== l.id), S.get().cars); if (!car) return;
    fixed++;
    if (l.src) LS.set((s) => { const x = s.lessons.find((y) => y.id === l.src); x.car = car; x.carPending = false; });
    else S.set((st) => { const x = st.lessons.find((y) => y.id === l.id); x.car = car; x.carWait = false; });
  });
  return { ok: true, fixed };
}
