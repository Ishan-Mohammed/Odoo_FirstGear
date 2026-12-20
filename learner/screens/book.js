import { TODAY } from '../seed.js';
import { get } from '../store.js';
import * as R from '../rules.js';
import * as api from '../api.js';
import { INSTRUCTORS } from '../seed.js';
import { ic, esc, sheet, toast, $, countUp, reduce } from '../ui.js';
import { dateStrip, slotGrid } from './shared.js';

const S = { date: TODAY, start: null, instr: null, wpick: null, woman: false, car: 'auto', pick: true, addr: null };

function model() {
  const st = get(), lr = st.learner;
  if (!S.instr) S.instr = lr.usual || api.instructors()[0].id;
  if (S.addr == null) S.addr = lr.pickup;
  const rows = api.getSlots(S.date, { instr: S.instr, woman: S.woman, car: S.car });
  const sel = S.start != null ? rows.find((r) => r.start === S.start) : null;
  const ok = !!sel && sel.state === 'free';
  const effInstr = !ok ? null : S.woman ? (sel.freeInstr.includes(S.wpick) ? S.wpick : sel.freeInstr[0]) : S.instr;
  let msg = '';
  if (sel && !ok) msg = S.woman ? R.womanMessage(st, { date: S.date, start: S.start }) || sel.reason : sel.reason;
  if (ok && sel.carClash) msg = R.carMessage(sel.carClash, S.car);
  const carId = ok ? (S.car === 'auto' ? sel.car : S.car) : null;
  const can = ok && !sel.carClash;
  return { st, rows, sel, ok, can, effInstr, carId, msg };
}

function inner() {
  const m = model(), { st } = m, left = st.left, people = null, noCourse = R.notEnrolled(st);
  const cards = (S.woman ? R.womenIds() : R.activeInstructors().map((i) => i.id)).map((id) => {
    const i = R.instrOf(id);
    const busy = S.start != null && R.slotStatus(st, { date: S.date, start: S.start, instrIds: [id], carId: 'auto' }).state !== 'free';
    const on = m.ok && m.effInstr === id;
    return `<button class="icard ${on ? 'is-sel' : ''}" data-i="${id}" ${busy ? 'disabled' : ''} aria-pressed="${on}">
      <span class="av">${esc(i.name.split(' ').map((w) => w[0]).join(''))}</span>
      <span class="icard__t"><b>${esc(i.name)}</b><small>${i.w ? 'Woman instructor · ' : ''}${i.years} yrs${id === st.learner.usual ? ' · your usual' : ''}</small>
      ${on && S.woman ? `<em class="match">Matched: ${esc(i.name)} ✓ your preference</em>` : ''}${busy ? `<em class="busy">Busy at ${R.fmtMin(S.start)}</em>` : ''}</span>
      ${st.realFor ? '' : `<span class="fit" title="How well this instructor fits your course and usual times">Fit ${i.fit}%</span>`}</button>`;
  }).join('');
  const sum = m.can ? `${R.relDay(S.date)} · ${R.fmtMin(S.start)} · ${esc(R.first(R.instrOf(m.effInstr).name))} · ${R.carOf(m.carId).name}` : 'Pick a date and a time';
  const price = noCourse ? 'First lesson · the office confirms your course and fee' : left > 0 ? `Uses 1 of your ${left} lessons` : R.extraConfirm();
  return `
    ${noCourse ? `<div class="banner banner--info" role="status">${ic.info}<span>You have not joined a course yet. You can still book a first lesson now. The school office will set up your course and fee when you enrol.</span></div>` : left <= 0 ? `<div class="banner banner--info" role="status">${ic.info}<span>${esc(R.extraStrip())}</span></div>` : ''}
    ${dateStrip(S.date)}
    <div class="toggles">
      <label class="switch"><input type="checkbox" id="tWoman" ${S.woman ? 'checked' : ''}><i></i><span>${ic.woman} Woman instructor</span></label>
      <label class="switch"><input type="checkbox" id="tPick" ${S.pick ? 'checked' : ''}><i></i><span>${ic.pin} Home pick-up</span></label>
    </div>
    ${S.pick ? `<label class="field"><span>Pick-up address</span><input id="addr" value="${esc(S.addr)}" maxlength="80" autocomplete="street-address"></label>` : ''}
    <label class="field"><span>Car</span><select id="carSel"><option value="auto" ${S.car === 'auto' ? 'selected' : ''}>Any free vehicle</option>${R.myVehicles(st).map((x) => x.id).map((c) => `<option value="${c}" ${S.car === c ? 'selected' : ''}>${esc(R.carLabel(c))}</option>`).join('')}</select></label>
    <h2 class="h2">Pick a time</h2>
    ${slotGrid(m.rows, S.start)}
    <p class="inline-err" id="inl" role="alert" ${m.msg ? '' : 'hidden'}>${ic.warn}<span>${esc(m.msg)}</span></p>
    <h2 class="h2">Instructor</h2>
    <div class="icards">${cards}</div>
    <div class="cbar" role="region" aria-label="Booking summary"><div><b>${sum}</b><small>${esc(price)}</small></div>
      <button class="btn btn--primary" id="go" ${m.can ? '' : 'disabled'}>${noCourse || left > 0 ? 'Review and confirm' : 'Review · ' + R.inr(R.EXTRA_TOTAL)}</button></div>`;
}

export default {
  title: 'Book a lesson',
  render() {
    const st = get();
    const html = `<div class="head"><h1 class="h1">Book a lesson</h1>${R.notEnrolled(st) ? '<span class="chip chip--big">First lesson</span>' : `<span class="chip chip--big" aria-live="polite"><b data-count="${st.left}">0</b> left</span>`}</div><div id="bk">${inner()}</div>`;
    return {
      html,
      mount(el, { refresh }) {
        const box = $('#bk', el);
        const paint = (popStart) => { const y = scrollY; box.innerHTML = inner(); scrollTo(0, y); if (popStart != null) { const c = box.querySelector(`.slot[data-s="${popStart}"]`); c && c.classList.add('pop'); } };
        box.addEventListener('click', (e) => {
          const d = e.target.closest('.date'); if (d) { S.date = d.dataset.d; S.start = null; return paint(); }
          const c = e.target.closest('.slot'); if (c && !c.disabled) { S.start = +c.dataset.s; return paint(c.classList.contains('is-taken') ? null : S.start); }
          const i = e.target.closest('.icard'); if (i && !i.disabled) {
            if (S.woman) S.wpick = i.dataset.i; else { S.instr = i.dataset.i; S.start = S.start; }
            return paint();
          }
          if (e.target.closest('#go')) openConfirm(refresh);
        });
        box.addEventListener('change', (e) => {
          if (e.target.id === 'tWoman') { S.woman = e.target.checked; S.wpick = null; return paint(); }
          if (e.target.id === 'tPick') { S.pick = e.target.checked; return paint(); }
          if (e.target.id === 'carSel') { S.car = e.target.value; return paint(); }
        });
        box.addEventListener('input', (e) => { if (e.target.id === 'addr') S.addr = e.target.value; });
      },
    };
  },
};

function openConfirm(refresh) {
  const m = model(); if (!m.can) return;
  const left = m.st.left, i = R.instrOf(m.effInstr), noCourse = R.notEnrolled(m.st), extra = !noCourse && left <= 0;
  sheet({
    title: 'Confirm your lesson', cls: 'sheet--modal',
    html: `<dl class="sum"><div><dt>When</dt><dd>${R.relDay(S.date)}, ${R.fmtRange(S.start, R.CAR_MIN)}</dd></div><div><dt>Instructor</dt><dd>${esc(i.name)}</dd></div><div><dt>Car</dt><dd>${esc(R.carLabel(m.carId))}</dd></div><div><dt>Pick-up</dt><dd>${S.pick ? esc(S.addr || 'Not set') : 'Meet at the school'}</dd></div></dl>
      ${extra ? `<div class="infobox">${ic.info}<span><b>${esc(R.extraConfirm())}</b> (${R.inr(R.EXTRA_BASE)} + ${R.inr(R.EXTRA_GST)} GST)</span></div>` : noCourse ? `<div class="okbox">${ic.check}<span>This is your first lesson. The school office will add it to your course when you enrol.</span></div>` : `<div class="okbox">${ic.check}<span>This uses 1 lesson: ${left} left becomes ${left - 1} left.</span></div>`}
      <div class="sheet__btns"><button class="btn btn--ghost" data-x>Back</button><button class="btn btn--primary" id="yes" data-autofocus>${extra ? 'Confirm · ' + R.inr(R.EXTRA_TOTAL) : 'Confirm booking'}</button></div>`,
    mount(el, close) {
      $('#yes', el).addEventListener('click', (ev) => {
        const yes = ev.currentTarget; if (yes.disabled) return; yes.disabled = true;      // one tap, one booking
        let r;
        try { r = api.bookLesson({ date: S.date, start: S.start, instr: m.effInstr, car: m.carId, pickup: S.pick ? S.addr || get().learner.pickup : 'School' }); }
        catch (e) { yes.disabled = false; toast('Could not book. Check your connection and retry.', 'bad'); return; }
        if (!r.ok) { close(); toast(r.msg, 'warn'); refresh({ keep: true }); return; }
        $('.sheet__body', el).innerHTML = `<div class="success"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" fill="none" stroke="var(--success)" stroke-width="3" class="success__c"/><path d="M15 27l8 8 15-17" fill="none" stroke="var(--success)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" class="success__t"/></svg>
          <h3>Lesson booked</h3><p>${R.relDay(S.date)}, ${R.fmtMin(S.start)} with ${esc(R.first(i.name))}${r.extra ? ` · ${R.inr(R.EXTRA_TOTAL)} added to Bills` : ''}</p></div>`;
        const lbl = document.querySelector('.chip--big b'); lbl && countUp(lbl, get().left);
        toast(r.extra ? `Lesson booked. ${R.inr(R.EXTRA_TOTAL)} added to Bills` : 'Lesson booked');
        S.start = null;
        setTimeout(() => { close(); refresh({ keep: true }); }, reduce ? 600 : 1100);
      });
    },
  });
}
